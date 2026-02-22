from rest_framework import views, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.http import HttpResponse
from twilio.twiml.voice_response import VoiceResponse
from twilio.twiml.messaging_response import MessagingResponse
from .services import KimiAgentService, ConversationManager
from .translation import detect_language, translate_text
from products.models import Product
from orders.models import Cart, CartItem, Order, OrderItem
from django.contrib.auth import get_user_model
from django.conf import settings
import re
import razorpay

class AIAgentChatView(views.APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        # Expected input: {"message": "I want a pizza please"}
        # Or context-rich format: {"history": [{"role": "user", "content": "I want a pizza please"}]}
        
        user_message = request.data.get('message', '')
        history = request.data.get('history', [])

        if not history and user_message:
            history = [{"role": "user", "content": user_message}]
            
        if not history:
            return Response({"error": "No message provided"}, status=status.HTTP_400_BAD_REQUEST)
            
        # Detect the primary language of the user from the latest message
        detected_lang = detect_language(user_message) if user_message else 'en'

        # Process with Kimi Agent (Kimi inherently understands multiple languages, 
        # so we pass the native text but we log the language).
        agent_service = KimiAgentService()
        agent_reply = agent_service.generate_reply(history)

        # Check for order confirmation flag
        order_confirmed = False
        if "<[ORDER_CONFIRMED]>" in agent_reply:
            order_confirmed = True
            agent_reply = agent_reply.replace("<[ORDER_CONFIRMED]>", "").strip()

        # Enforce output language if Kimi replied in English but user spoke Odia/Hindi
        # Though the prompt tells Kimi to reply in the user's language, this is a fallback.
        try:
            detected_reply_lang = detect_language(agent_reply)
            if detected_lang != 'en' and detected_reply_lang == 'en':
                agent_reply = translate_text(agent_reply, detected_lang)
        except Exception:
            pass # Use the original agent_reply if translation parsing fails

        return Response({
            "reply": agent_reply,
            "detected_lang": detected_lang,
            "order_confirmed": order_confirmed
        }, status=status.HTTP_200_OK)


def execute_agent_actions(phone_number, agent_reply):
    """
    Parses XML tags from Kimi's reply and executes backend order actions.
    Returns a cleaned string without the tags to send back to the user.
    """
    try:
        User = get_user_model()
        # Find or create a user based on phone number (using a dummy password/email for agent guests)
        user, created = User.objects.get_or_create(
            phone_number=phone_number,
            defaults={'username': phone_number, 'email': f"{phone_number}@guest.com", 'first_name': 'Guest'}
        )
        cart, _ = Cart.objects.get_or_create(user=user)

        # 1. Parse ADD_TO_CART tags: <ADD_TO_CART item="Margherita Pizza" qty="2">
        add_tags = re.finditer(r'<ADD_TO_CART\s+item="([^"]+)"\s+qty="(\d+)">', agent_reply)
        for match in add_tags:
            item_name = match.group(1)
            qty = int(match.group(2))
            
            # Try to find the closest product match
            product = Product.objects.filter(name__icontains=item_name).first()
            if product:
                cart_item, created = CartItem.objects.get_or_create(cart=cart, product=product)
                if not created:
                    cart_item.quantity += qty
                else:
                    cart_item.quantity = qty
                cart_item.save()

        # 2. Parse CHECKOUT tag: <CHECKOUT>
        checkout_match = re.search(r'<CHECKOUT>', agent_reply)
        if checkout_match:
            if cart.items.exists():
                # Calculate total
                subtotal = sum(item.total_price for item in cart.items.all())
                
                # Setup Razorpay Client
                rzp_key = getattr(settings, 'RAZORPAY_KEY_ID', 'rzp_test_dummy')
                rzp_secret = getattr(settings, 'RAZORPAY_KEY_SECRET', 'dummy_secret')
                
                try:
                    client = razorpay.Client(auth=(rzp_key, rzp_secret))
                    
                    # Create Payment Link via Razorpay API
                    payment_link_data = {
                        "amount": int(subtotal * 100), # Amount in paise
                        "currency": "INR",
                        "accept_partial": False,
                        "description": f"Zomato Restaurant Order for {phone_number}",
                        "customer": {
                            "contact": phone_number,
                            "name": user.first_name
                        },
                        "notify": {"sms": False, "email": False},
                        "reminder_enable": True
                    }
                    
                    payment_link = client.payment_link.create(payment_link_data)
                    short_url = payment_link.get('short_url')
                    
                    # Append checkout link to Kimi's response
                    agent_reply = agent_reply.replace('<CHECKOUT>', f'\n\n💳 *Click here to Pay securely:* {short_url}')
                    
                except Exception as e:
                    agent_reply = agent_reply.replace('<CHECKOUT>', f'\n\n[Payment Link Generation temporarily unavailable]')
                    print(f"Razorpay Link Error: {e}")
            else:
                agent_reply = agent_reply.replace('<CHECKOUT>', '\n\nYour cart is currently empty! Please add some items first.')

    except Exception as e:
        import traceback
        print("Error executing agent actions:")
        traceback.print_exc()

    # Clean the reply of all tags regardless of success/failure
    clean_reply = re.sub(r'<[^>]+>', '', agent_reply).replace('  ', ' ').strip()
    return clean_reply


class TwilioVoiceWebhookView(views.APIView):
    """
    Handles incoming phone calls from Twilio.
    Transcribes voice using Twilio's <Gather> and passes it to Kimi.
    """
    permission_classes = [AllowAny] # Twilio webhooks are public

    def post(self, request, *args, **kwargs):
        response = VoiceResponse()
        
        # If SpeechResult is present, it means Twilio transcribed user audio
        user_speech = request.data.get('SpeechResult')
        phone_number = request.data.get('From', 'Unknown')
        
        if user_speech:
            prompt_manager = ConversationManager()
            prompt_manager.add_message(phone_number, "user", user_speech)
            history = prompt_manager.get_history(phone_number)
            
            agent_service = KimiAgentService()
            agent_reply = agent_service.generate_reply(history)
            
            # Execute DB actions and clean tags
            clean_reply = execute_agent_actions(phone_number, agent_reply)
            
            # Save Agent response to history
            prompt_manager.add_message(phone_number, "assistant", clean_reply)
            
            response.say(clean_reply)
        else:
            # Initial greeting
            response.say("Welcome to the Restaurant. How can I help you today?")
            
        # Keep listening
        response.gather(input='speech', action='/api/ai/twilio/voice/', timeout=3)
        
        return HttpResponse(str(response), content_type='text/xml')


class OpenClawWhatsAppWebhookView(views.APIView):
    """
    Handles incoming WhatsApp messages from the self-hosted OpenClaw Node.js microservice.
    Passes text to Kimi and returns a JSON response dictating the reply for the Node service to dispatch.
    """
    permission_classes = [AllowAny]

    def post(self, request, *args, **kwargs):
        user_message = request.data.get('message', '').strip()
        phone_number = request.data.get('from', 'Unknown')

        if not user_message:
            return Response({"error": "No message provided"}, status=status.HTTP_400_BAD_REQUEST)

        try:
            prompt_manager = ConversationManager()
            prompt_manager.add_message(phone_number, "user", user_message)
            history = prompt_manager.get_history(phone_number)
            
            agent_service = KimiAgentService()
            agent_reply = agent_service.generate_reply(history)
            
            # Execute DB actions (Cart updates, Checkout Razorpay links) and clean XML tags
            clean_reply = execute_agent_actions(phone_number, agent_reply)
            
            # Save Agent response to history
            prompt_manager.add_message(phone_number, "assistant", clean_reply)
            
            # Return JSON to the Node.js Microservice, which will then use client.sendMessage()
            return Response({"reply": clean_reply}, status=status.HTTP_200_OK)
            
        except Exception as e:
            import logging
            logger = logging.getLogger(__name__)
            logger.error(f"OpenClaw Webhook Error: {e}", exc_info=True)
            return Response({"error": "Internal server error"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
