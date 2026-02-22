import os
import requests
from dotenv import load_dotenv

load_dotenv()

def test_sarvam_llm():
    api_key = os.environ.get("SARVAM_API_KEY")
    url = "https://api.sarvam.ai/v1/chat/completions"
    
    import sys
    import io
    if sys.platform == 'win32':
        sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')
    
    payload = {
        "model": "sarvam-m",
        "messages": [{"role": "user", "content": "How are you in Odia?"}],
        "stream": True
    }
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(url, json=payload, headers=headers, stream=True)
        print("Status Code:", response.status_code)
        for line in response.iter_lines():
            if line:
                print(line.decode('utf-8'))
    except Exception as e:
        print("Exception:", e)

if __name__ == "__main__":
    test_sarvam_llm()
