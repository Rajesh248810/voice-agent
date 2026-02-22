import os
import requests
from dotenv import load_dotenv

load_dotenv()

def test_nim_tools():
    api_key = os.environ.get("KIMI_API_KEY")
    url = "https://integrate.api.nvidia.com/v1/chat/completions"
    
    payload = {
        "model": "meta/llama-3.1-8b-instruct",
        "messages": [
            {"role": "system", "content": "You are a backend order extraction AI. Read the transcript between the ASSISTANT and USER. If the user successfully booked an item, call the `book_order` tool with the item name, quantity, phone_number, and delivery_address."},
            {"role": "user", "content": "I want to order 2 Margherita Pizzas. My number is 9988776655 and my address is 123 Pizza Street, New Delhi."}
        ],
        "tools": [
            {
                "type": "function",
                "function": {
                    "name": "book_order",
                    "description": "Book an order",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "item": {"type": "string"},
                            "quantity": {"type": "integer"}
                        },
                        "required": ["item", "quantity"]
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
        response = requests.post(url, json=payload, headers=headers)
        print("Status Code:", response.status_code)
        print(response.text)
    except Exception as e:
        print("Exception:", e)

if __name__ == "__main__":
    test_nim_tools()
