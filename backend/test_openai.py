import os
import asyncio
from dotenv import load_dotenv
from openai import AsyncOpenAI

load_dotenv()

async def test_stream():
    client = AsyncOpenAI(
        api_key=os.environ.get("KIMI_API_KEY"),
        base_url=os.environ.get("KIMI_API_URL").replace("/chat/completions", "")
    )
    
    try:
        print("Testing streaming output with meta/llama-3.1-8b-instruct...")
        stream = await client.chat.completions.create(
            model="meta/llama-3.1-8b-instruct",
            messages=[{"role": "user", "content": "Hello!"}],
            stream=True
        )
        async for chunk in stream:
            print(chunk.choices[0].delta.content or "", end="")
        print("\n\nSuccess!")
    except Exception as e:
        print(f"\nError: {e}")

if __name__ == "__main__":
    asyncio.run(test_stream())
