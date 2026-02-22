import os
import requests
from dotenv import load_dotenv
import json

load_dotenv()

def test_sarvam_tools():
    api_key = os.environ.get("SARVAM_API_KEY")
    url = "https://api.sarvam.ai/v1/chat/completions"
    
    payload = {
        "model": "sarvam-30b",
        "messages": [{"role": "user", "content": "Book an order for 2 Margherita Pizzas"}],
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
        ]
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
    test_sarvam_tools()
