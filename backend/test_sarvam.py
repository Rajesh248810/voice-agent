import os
import requests
from dotenv import load_dotenv

load_dotenv()

def test_sarvam_tts():
    api_key = os.environ.get("SARVAM_API_KEY")
    url = "https://api.sarvam.ai/text-to-speech"
    
    payload = {
        "inputs": ["Hello, this is a test."],
        "target_language_code": "hi-IN",
        "speaker": "meera",
        "pitch": 0,
        "pace": 1.65,
        "loudness": 1.5,
        "speech_sample_rate": 8000,
        "enable_preprocessing": True,
        "model": "bulbul:v1"
    }
    headers = {
        "api-subscription-key": api_key,
        "Content-Type": "application/json"
    }

    try:
        response = requests.post(url, json=payload, headers=headers)
        print("Status Code:", response.status_code)
        if response.status_code != 200:
            print("Error Reaction:", response.text)
        else:
            print("Success!")
    except Exception as e:
        print("Exception:", e)

if __name__ == "__main__":
    test_sarvam_tts()
