import logging
import os
import sys
import io

# Force UTF-8 encoding for Windows console (fixes emoji crashes)
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

from dotenv import load_dotenv
from livekit.agents import JobContext, WorkerOptions, cli, llm
from livekit.agents.voice import Agent, AgentSession
from livekit.plugins import openai, sarvam

# Load environment variables
load_dotenv()

# ==========================================
# DJANGO SETUP
# ==========================================
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from products.models import Product
from orders.models import Order, OrderItem
from users.models import CustomUser

# Set up logging
logger = logging.getLogger("voice-agent")
logger.setLevel(logging.INFO)


class RestaurantAgent(Agent):
    def __init__(self) -> None:
        
        # 1. Generate Dynamic Menu from Database
        import os
        os.environ["DJANGO_ALLOW_ASYNC_UNSAFE"] = "true"
        menu_items = []
        try:
            products = Product.objects.filter(is_available=True)
            for p in products:
                menu_items.append(f"- {p.name} - ₹{p.price}")
        except Exception as e:
            logger.error(f"Error loading menu: {e}")
            
        menu_text = "\n".join(menu_items)

        # 2. Define the Agent's Brain & Instructions
        agent_instructions = f"""
            You are the official Voice AI Order Taking Agent for our restaurant.
            Your primary languages are Odia, Hindi, and English.
            You MUST reply in the same language the user speaks to you in (if they speak Odia, reply in Odia).
            
            CURRENT MENU:
            {menu_text}
            
            INSTRUCTIONS:
            1. Greet the user friendly and ask what they would like to order.
            2. If they ask for prices or availability, read from your CURRENT MENU.
            3. Once they confirm what they want, ask for their PHONE NUMBER and DELIVER ADDRESS to register the order.
            4. Once they provide their address and number, tell them their order is confirmed.
            5. Keep responses conversational and brief. Do not act like a robot.
        """

        super().__init__(
            instructions=agent_instructions,
            
            # Ears: Saaras v3 STT - Converts speech to text (Handles Odia flawlessly)
            stt=sarvam.STT(
                language="unknown", 
                model="saaras:v3",
                mode="transcribe",
                flush_signal=True
            ),
            
            # Brain: Sarvam AI Model (Optimized for Odia, no native tools support)
            llm=openai.LLM(
                model="sarvam-m", 
                api_key=os.environ.get("SARVAM_API_KEY", "dummy"),
                base_url="https://api.sarvam.ai/v1"
            ),
            
            # Mouth: Bulbul TTS - Converts text to speech (Odia accents)
            tts=sarvam.TTS(
                target_language_code="en-IN",
                model="bulbul:v3",
                speaker="advait" 
            ),
        )
    
    async def on_enter(self):
        """Called when user joins - agent starts the conversation"""
        self.session.generate_reply()

class AssistantFnc:
    # Define Tools (Functions the AI can call silently)
    @llm.function_tool(description="Call this tool when the user confirms they want to place an order.")
    async def book_order(
        self,
        item_name: str,
        quantity: int,
        phone_number: str,
        delivery_address: str
    ):
        """Saves a confirmed order dynamically into the Django PostgreSQL Database"""
        logger.info(f"AI requested to book {quantity}x {item_name} for {phone_number} at {delivery_address}")
        
        from asgiref.sync import sync_to_async
        
        # Async Wrapper to run Django ORM functions safely
        @sync_to_async
        def create_order_in_db():
            from users.models import Address
            try:
                # 1. Get or create the Customer based on phone number
                user, _ = CustomUser.objects.get_or_create(
                    phone_number=phone_number,
                    defaults={'name': 'Voice Customer', 'role': 'customer'}
                )
                
                # 2. Add or Get the Delivery Address
                address, _ = Address.objects.get_or_create(
                    user=user,
                    street_address=delivery_address,
                    defaults={'title': 'Voice Order Address', 'city': 'Unknown', 'state': 'Unknown', 'postal_code': '000000'}
                )
                
                # 3. Find the product
                product = Product.objects.filter(name__icontains=item_name).first()
                if not product:
                    return f"Failed: Could not find '{item_name}' on the menu."
                
                # 4. Create the Order
                order = Order.objects.create(
                    customer=user,
                    delivery_address=address,
                    status='pending',
                    source_channel='Voice Call'
                )
                
                # 4. Create the OrderItem
                OrderItem.objects.create(
                    order=order,
                    product=product,
                    item_name=product.name,
                    quantity=quantity,
                    price_per_unit=product.price
                )
                
                return f"Successfully booked {quantity}x {product.name} for the customer! Tell them their order has been sent to the kitchen."
            except Exception as e:
                logger.error(f"DB Error: {e}")
                return f"Failed to book order due to an internal system error."

        # Execute DB call
        return await create_order_in_db()


async def entrypoint(ctx: JobContext):
    """Main entry point - LiveKit calls this when a user connects"""
    logger.info(f"User connected to room: {ctx.room.name}")
    
    session = AgentSession(
        turn_detection="stt",
        min_endpointing_delay=0.07
    )
    
    @ctx.room.on("participant_disconnected")
    def on_participant_disconnected(participant):
        logger.info(f"Participant disconnected. Forwarding transcript to LLaMA 3.1 for Order Extraction...")
        
        # 1. Get the full conversation transcript from the agent's memory
        chat_history = ""
        for msg in session.chat_ctx.messages:
            if msg.role in ["user", "assistant"]:
                chat_history += f"{msg.role.upper()}: {msg.content}\n"
                
        if not chat_history:
            logger.info("No conversation history found to extract.")
            return

        logger.info(f"Transcript to process:\n{chat_history}")
        
        # 2. Run NIM extraction in the background
        import asyncio
        asyncio.create_task(extract_order_with_nim(chat_history))

    await session.start(
        agent=RestaurantAgent(),
        room=ctx.room
    )

async def extract_order_with_nim(chat_history: str):
    import requests
    import json
    
    logger.info("Sending transcript to Nvidia NIM meta/llama-3.1-8b-instruct...")
    
    api_key = os.environ.get("KIMI_API_KEY")
    url = "https://integrate.api.nvidia.com/v1/chat/completions"
    
    # Get the live menu for accurate name mapping
    os.environ.setdefault("DJANGO_ALLOW_ASYNC_UNSAFE", "true")
    from products.models import Product
    menu_items = list(Product.objects.filter(is_available=True).values_list('name', flat=True))
    menu_string = ", ".join(menu_items)

    payload = {
        "model": "meta/llama-3.1-8b-instruct",
        "messages": [
            {
                "role": "system",
                "content": f"You are a backend order extraction AI. Read the transcript between the ASSISTANT and USER. If the user successfully booked an item, call the `book_order` tool. CRITICAL: For `item_name`, you MUST use the EXACT string from this menu list: [{menu_string}]. Do not pluralize."
            },
            {
                "role": "user",
                "content": chat_history
            }
        ],
        "tools": [
            {
                "type": "function",
                "function": {
                    "name": "book_order",
                    "description": "Book a confirmed order from the transcript.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "item_name": {"type": "string", "description": "The name of the food item"},
                            "quantity": {"type": "integer"},
                            "phone_number": {"type": "string", "description": "The customer's 10-digit phone number"},
                            "delivery_address": {"type": "string", "description": "The customer's delivery address"}
                        },
                        "required": ["item_name", "quantity", "phone_number", "delivery_address"]
                    }
                }
            }
        ],
        "tool_choice": "auto"
    }
    
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    
    try:
        # We use sync requests here but run it in an executor to avoid blocking the LiveKit loop
        from asgiref.sync import sync_to_async
        
        @sync_to_async
        def call_nim():
            # Using verify=False just in case the user's Windows environment has self-signed cert issues
            response = requests.post(url, json=payload, headers=headers, verify=False)
            response.raise_for_status()
            return response.json()
            
        result = await call_nim()
        
        message = result.get("choices", [{}])[0].get("message", {})
        tool_calls = message.get("tool_calls", [])
        
        if tool_calls:
            for tool in tool_calls:
                if tool["function"]["name"] == "book_order":
                    args = json.loads(tool["function"]["arguments"])
                    item_name = args.get("item_name")
                    quantity = args.get("quantity")
                    phone_number = args.get("phone_number", "+910000000000")
                    delivery_address = args.get("delivery_address", "Unknown Address")
                    
                    logger.info(f"NIM Extracted Order: {quantity}x {item_name} to {delivery_address}")
                    
                    try:
                        # Call the actual Django DB Book Order logic
                        fnc = AssistantFnc()
                        db_result = await fnc.book_order(
                            item_name=item_name, 
                            quantity=quantity,
                            phone_number=phone_number,
                            delivery_address=delivery_address
                        )
                        logger.info(f"Database Result: {db_result}")
                    except Exception as db_err:
                        logger.error(f"Database insertion failed after NIM extraction: {db_err}")
        else:
            logger.info("NIM decided no order was placed in the transcript.")
            
    except Exception as e:
        logger.error(f"Error during NIM Extraction: {e}")

if __name__ == "__main__":
    cli.run_app(WorkerOptions(entrypoint_fnc=entrypoint))
