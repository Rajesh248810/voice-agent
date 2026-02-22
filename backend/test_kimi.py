import os
import django

# Setup Django environment so we can import models and settings
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from ai_agent.services import KimiAgentService

def test_kimi():
    print("Testing Kimi 2.5 API...")
    
    try:
        service = KimiAgentService()
        history = [
            {"role": "user", "content": "Hello Kimi, what is on the menu today?"}
        ]
        
        reply = service.generate_reply(history)
        print("\n[SUCCESS] Kimi API Connected!")
        print("-" * 50)
        print("Response:")
        print(reply)
        print("-" * 50)
        
    except Exception as e:
        print("\n[FAILED] Kimi API Test Failed!")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_kimi()
