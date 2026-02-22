import os
import django
import sys

# Setup Django Environment
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
django.setup()

from ai_agent.services import KimiAgentService

def run_tests():
    service = KimiAgentService()
    
    print("----- TEST 1: English Order -----")
    history_en = [{"role": "user", "content": "I would like to order two pepperoni pizzas."}]
    reply_en = service.generate_reply(history_en)
    print(f"Agent Reply:\n{reply_en}\n")

    print("----- TEST 2: Hindi Order -----")
    history_hi = [{"role": "user", "content": "मुझे दो पिज्जा चाहिए। (I want two pizzas)"}]
    reply_hi = service.generate_reply(history_hi)
    print(f"Agent Reply:\n{reply_hi}\n")
    
    print("----- TEST 3: Odia Order -----")
    history_or = [{"role": "user", "content": "ମୋତେ ୨ ଟା ପିଜା ଦରକାର। (I need 2 pizzas)"}]
    reply_or = service.generate_reply(history_or)
    print(f"Agent Reply:\n{reply_or}\n")

if __name__ == '__main__':
    run_tests()
