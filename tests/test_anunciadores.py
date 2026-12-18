"""The two authenticated transports share one daily claim on the server."""

import asyncio
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import AsyncMock, patch

from aiohttp.test_utils import TestClient, TestServer

import main
from portal import COOKIE
from web_bridge import WebBridge, _anunciadores_snapshot


START = datetime(2026, 12, 17, 23, tzinfo=timezone.utc)
TOKEN = "offline-anunciadores-test-token-for-bridge"
ORIGIN = "https://casa.example"
PROXY = "/castori-web/"
PORTAL = "/api/bridge/"
AUTH = {"Authorization": f"Bearer {TOKEN}", "X-Castori-Actor": "sandra"}
SESSION = {"Origin": ORIGIN, "Cookie": f"{COOKIE}=session-a"}


class CalendarTests(unittest.TestCase):
    def test_madrid_midnights_and_no_recurrence(self):
        epsilon = timedelta(microseconds=1)
        for i in range(3):
            expected = {"day": f"2026-12-{18+i}", "scene": i+1, "available": True}
            for now in (START + timedelta(days=i), START + timedelta(days=i+1) - epsilon):
                self.assertEqual(_anunciadores_snapshot({}, 11, now), expected)
        for now in (START - epsilon, START + timedelta(days=3), START.replace(year=2027)):
            self.assertIsNone(_anunciadores_snapshot({}, 11, now))

    def test_receipts_are_scoped_to_user_and_day(self):
        data = {"web_anunciadores": {"11": ["2026-12-18"]}}
        self.assertFalse(_anunciadores_snapshot(data, 11, START)["available"])
        self.assertTrue(_anunciadores_snapshot(data, 11, START, read_only=True)["available"])
        self.assertTrue(_anunciadores_snapshot(data, 33, START)["available"])
        self.assertTrue(_anunciadores_snapshot(data, 11, START + timedelta(days=1))["available"])


class AnunciadoresTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        temp = self.enterContext(tempfile.TemporaryDirectory())
        self.enterContext(patch.object(main, "DATA_FILE", Path(temp) / "data.json"))
        self.clock = self.enterContext(patch("web_bridge.datetime", wraps=datetime))
        self.clock.now.return_value = START
        self.before = {"vaca_campaigns": {"plans": {"private": "do-not-share"}},
                       "history": {"vaca": []}, "schedules": [{"text": "do-not-share"}]}
        main.save_data(self.before)
        await self.open_bridge()

    async def open_bridge(self):
        accounts = AsyncMock()
        accounts.get_session.side_effect = {
            "session-a": {"actor": "sandra", "chat_id": 11},
            "session-b": {"actor": "sandra", "chat_id": 11},
            "owner": {"actor": "owner", "chat_id": 22},
        }.get
        self.bridge = WebBridge(main.load_data, main.save_data, lambda: {},
                                {"sandra": 11, "owner": 22}.get, token=TOKEN,
                                portal_origin=ORIGIN, account_service=accounts)
        self.client = TestClient(TestServer(self.bridge.create_app()))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.client.close()
        await self.bridge.close()

    async def state(self, route, headers):
        response = await self.client.get(route + "state", headers=headers)
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        payload = await response.json()
        self.assertNotIn("do-not-share", str(payload))
        return payload["anunciadores"]

    async def claim(self, route, headers, day="2026-12-18"):
        response = await self.client.post(route + "anunciadores", headers=headers, json={"day": day})
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        body = await response.json()
        self.assertEqual(set(body), {"show"})
        self.assertIs(type(body["show"]), bool)
        return body["show"]

    async def test_simultaneous_sessions_and_proxy_then_restart(self):
        expected = {"day": "2026-12-18", "scene": 1, "available": True}
        self.assertEqual(await self.state(PORTAL, SESSION), expected)
        self.assertEqual(await self.state(PROXY, AUTH), expected)
        self.assertEqual(main.load_data(), self.before)
        other = {**SESSION, "Cookie": f"{COOKIE}=session-b"}
        results = await asyncio.gather(self.claim(PORTAL, SESSION), self.claim(PORTAL, other),
                                       self.claim(PROXY, AUTH), self.claim(PROXY, AUTH))
        self.assertEqual(sum(results), 1)
        self.assertEqual(main.load_data(), {**self.before, "web_anunciadores": {"11": [expected["day"]]}})
        await self.client.close()
        await self.bridge.close()
        await self.open_bridge()
        for route, headers in ((PROXY, AUTH), (PORTAL, SESSION)):
            self.assertEqual(await self.state(route, headers), {**expected, "available": False})
            self.assertFalse(await self.claim(route, headers))
        self.assertEqual(await self.state(PROXY, {**AUTH, "X-Castori-Actor": "owner"}), expected)
        self.assertEqual(await self.state(PORTAL, {**SESSION, "Cookie": f"{COOKIE}=owner"}), expected)

    async def test_old_tabs_future_days_and_end_of_campaign(self):
        self.clock.now.return_value = START - timedelta(seconds=1)
        self.assertIsNone(await self.state(PORTAL, SESSION))
        self.assertFalse(await self.claim(PROXY, AUTH))
        for i in range(3):
            self.clock.now.return_value = START + timedelta(days=i)
            day = f"2026-12-{18+i}"
            self.assertFalse(await self.claim(PORTAL, SESSION, f"2026-12-{17+i}"))
            self.assertFalse(await self.claim(PROXY, AUTH, f"2026-12-{19+i}"))
            self.assertEqual(await self.state(PROXY, AUTH), {"day": day, "scene": i+1, "available": True})
            self.assertTrue(await self.claim(PORTAL, SESSION, day))
            self.assertFalse(await self.claim(PROXY, AUTH, day))
        self.clock.now.return_value = START + timedelta(days=3)
        self.assertIsNone(await self.state(PROXY, AUTH))
        self.assertFalse(await self.claim(PORTAL, SESSION, "2026-12-21"))

    async def test_authentication_write_permissions_origin_and_exact_body(self):
        for route, headers, code in (
                (PROXY, {}, 401), (PORTAL, {"Origin": ORIGIN}, 401),
                (PROXY, {**AUTH, "X-Castori-Actor": "owner"}, 403),
                (PORTAL, {**SESSION, "Cookie": f"{COOKIE}=owner", **AUTH}, 403),
                (PORTAL, {**SESSION, "Origin": "https://other.example"}, 403)):
            r = await self.client.post(route + "anunciadores", json={"day": "2026-12-18"}, headers=headers)
            self.assertEqual(r.status, code)
        for route, headers in ((PROXY, AUTH), (PORTAL, SESSION)):
            endpoint = route + "anunciadores"
            for payload in ({}, [], {"day": True}, {"day": "20261218"}, {"day": "2026-12-32"},
                            {"day": "2026-12-18", "chat_id": 11}, {"day": "2026-12-18", "scene": 1}):
                self.assertEqual((await self.client.post(endpoint, json=payload, headers=headers)).status, 400)
            duplicate = '{"day":"2026-12-18","day":"2026-12-18"}'
            r = await self.client.post(endpoint, data=duplicate, headers={**headers, "Content-Type": "application/json"})
            self.assertEqual(r.status, 400)
            r = await self.client.post(endpoint + "?day=2026-12-18", json={"day": "2026-12-18"}, headers=headers)
            self.assertEqual(r.status, 400)
        self.assertEqual(main.load_data(), self.before)

    async def test_failed_write_never_acknowledges_or_consumes_the_claim(self):
        with patch.object(self.bridge, "save", side_effect=OSError("offline")):
            response = await self.client.post(PROXY + "anunciadores", json={"day": "2026-12-18"}, headers=AUTH)
        self.assertEqual(response.status, 503)
        self.assertEqual(main.load_data(), self.before)
        self.assertTrue(await self.claim(PROXY, AUTH))
