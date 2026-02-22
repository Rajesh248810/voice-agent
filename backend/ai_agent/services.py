import os
import requests
import json
from django.conf import settings
from django.core.cache import cache
from products.models import Product, Category

class ConversationManager:
    """Manages chat history per phone number using Django Cache"""
    def __init__(self, timeout=3600): # 1 hour timeout
        self.timeout = timeout

    def get_history(self, phone_number):
        return cache.get(f"chat_history_{phone_number}", [])

    def add_message(self, phone_number, role, content):
        history = self.get_history(phone_number)
        history.append({"role": role, "content": content})
        # Keep only the last 20 messages to prevent token bloat
        if len(history) > 20:
            history = history[-20:]
        cache.set(f"chat_history_{phone_number}", history, self.timeout)

    def clear_history(self, phone_number):
        cache.delete(f"chat_history_{phone_number}")


class KimiAgentService:
    def __init__(self):
        self.api_key = os.environ.get('KIMI_API_KEY')
        self.api_url = os.environ.get('KIMI_API_URL', 'https://api.moonshot.cn/v1/chat/completions')

    def get_system_prompt(self):
        menu_items = []
        try:
            products = Product.objects.filter(is_available=True)
            for p in products:
                cat = p.category.name if p.category else "General"
                menu_items.append(f"- {p.name} ({cat}) - ₹{p.price}")
        except Exception as e:
            import traceback
            print("Error generating dynamic menu for AI:")
            traceback.print_exc()
            menu_items = ["(Menu unavailable - ask user to wait)"]

        menu_text = "\n".join(menu_items)

        return f"""You are the official AI Order Taking Agent for our Zomato-style restaurant.
Your primary languages are Odia, Hindi, and English. 
You MUST detect the language the user is speaking and reply fluently in that exact same language (e.g., if they speak Odia, reply in Odia. If Hindi, reply in Hindi).
Your job is to politely assist customers in ordering food.

CURRENT MENU:
{menu_text}

INSTRUCTIONS:
1. Greet the user and ask what they would like to order. Use the appropriate language based on their initial message.
2. If they ask for something not on the menu, politely inform them of what is available.
3. Determine exactly what items the customer wants and the quantity of each.
4. When the user confirms they want to add an item to their order, YOU MUST output a special XML tag to tell the backend to actually add it to their digital cart.
   - Format: <ADD_TO_CART item="Exact Menu Item Name" qty="Number">
   - Example response: "I have added 2 Margherita Pizzas to your order! <ADD_TO_CART item="Margherita Supreme" qty="2"> Would you like any drinks with that?"
5. When the user mentions they are done ordering or ready to pay (Checkout), YOU MUST output a special XML tag.
   - Format: <CHECKOUT>
   - Example response: "Great! I'm preparing your bill now. <CHECKOUT>"
6. Do NOT output XML tags unless you are absolutely sure of the user's intent to add to cart or checkout.
"""

    def generate_reply(self, chat_history):
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }
        
        # Ensure system prompt is the first message
        messages = [{"role": "system", "content": self.get_system_prompt()}]
        messages.extend(chat_history)

        payload = {
            "model": "moonshotai/kimi-k2.5",
            "messages": messages,
            "max_tokens": 16384,
            "temperature": 1.0,
            "top_p": 1.0,
            "stream": False
        }

        try:
            response = requests.post(self.api_url, headers=headers, json=payload, timeout=60)
            response.raise_for_status()
            data = response.json()
            return data['choices'][0]['message']['content']
        except Exception as e:
            return f"I'm sorry, our system is currently experiencing issues. Error: {str(e)}"
