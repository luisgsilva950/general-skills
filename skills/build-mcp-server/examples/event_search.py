"""Run with Python 3.11 and mcp==1.30.0. All requests stay in memory."""

import json
from typing import Annotated
import unittest

from mcp.server.fastmcp import FastMCP
from mcp.shared.memory import create_connected_server_and_client_session
from mcp.types import ToolAnnotations
from pydantic import BaseModel, Field


server = FastMCP("Event desk")
EVENTS = [
    {"id": "A12", "title": "Book club", "seats": 7, "contact": "a@example.invalid"},
    {"id": "B34", "title": "Running", "seats": 2, "contact": "b@example.invalid"},
    {"id": "C56", "title": "City walks", "seats": 0, "contact": "c@example.invalid"},
]


class PublicEvent(BaseModel):
    id: str
    title: str
    seats: int


@server.tool(annotations=ToolAnnotations(readOnlyHint=True, openWorldHint=False))
def find_events(min_seats: Annotated[int, Field(strict=True, ge=1)] = 1) -> list[PublicEvent]:
    """List events with enough open seats for the group. No seats are reserved."""
    return [
        PublicEvent(id=event["id"], title=event["title"], seats=event["seats"])
        for event in EVENTS
        if event["seats"] >= min_seats
    ]


class EventSearchTests(unittest.IsolatedAsyncioTestCase):
    async def test_discovery_and_public_results(self):
        async with create_connected_server_and_client_session(server) as client:
            tools = {tool.name: tool for tool in (await client.list_tools()).tools}
            search = tools["find_events"]
            self.assertTrue(search.annotations.readOnlyHint)
            self.assertEqual(search.inputSchema["properties"]["min_seats"]["minimum"], 1)
            result = await client.call_tool("find_events", {"min_seats": 7})
            self.assertFalse(result.isError)
            expected = [{"id": "A12", "title": "Book club", "seats": 7}]
            self.assertEqual(result.structuredContent, {"result": expected})
            self.assertEqual([json.loads(item.text) for item in result.content], expected)

    async def test_no_matches_and_invalid_input(self):
        async with create_connected_server_and_client_session(server) as client:
            empty = await client.call_tool("find_events", {"min_seats": 8})
            self.assertFalse(empty.isError)
            self.assertEqual(empty.structuredContent, {"result": []})
            invalid = await client.call_tool("find_events", {"min_seats": 0})
            self.assertTrue(invalid.isError)
            self.assertIsNone(invalid.structuredContent)


if __name__ == "__main__":
    unittest.main()
