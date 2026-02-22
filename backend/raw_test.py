import requests, base64

invoke_url = "https://integrate.api.nvidia.com/v1/chat/completions"
stream = False

headers = {
  "Authorization": "Bearer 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",
  "Accept": "text/event-stream" if stream else "application/json"
}

payload = {
  "model": "moonshotai/kimi-k2.5",
  "messages": [{"role":"user","content":"Hi"}],
  "max_tokens": 16384,
  "temperature": 1.00,
  "top_p": 1.00,
  "stream": stream,
}

print("Pinging Nvidia API...")
try:
    response = requests.post(invoke_url, headers=headers, json=payload, timeout=60)
    print("Status:", response.status_code)
    print(response.json())
except Exception as e:
    print("Error:", e)
