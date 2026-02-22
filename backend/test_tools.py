import livekit.agents.llm as llm
import asyncio

class AssistantFnc:
    @llm.function_tool(description="test")
    async def book_order(self, item_name: str, quantity: int):
        print(f"Booked {quantity} of {item_name}")

fnc = AssistantFnc()
print("Tool instantiated:", isinstance(fnc.book_order, llm.Tool))
