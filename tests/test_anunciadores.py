"""The two authenticated transports share independent scene and interference limits."""

import asyncio
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path
from unittest.mock import AsyncMock, patch

from aiohttp.test_utils import TestClient, TestServer

import main
import vaca_visit
from portal import COOKIE
from web_bridge import WebBridge, _anunciadores_snapshot, _reserve_interference


START = datetime(2026, 12, 17, 23, tzinfo=timezone.utc)
TOKEN = "offline-anunciadores-test-token-for-bridge"
ORIGIN = "https://casa.example"
PROXY = "/castori-web/"
PORTAL = "/api/bridge/"
AUTH = {"Authorization": f"Bearer {TOKEN}", "X-Castori-Actor": "sandra"}
SESSION = {"Origin": ORIGIN, "Cookie": f"{COOKIE}=session-a"}


class CalendarTests(unittest.TestCase):
    def test_anomaly_stays_separate_from_private_plans_and_past_visit(self):
        epsilon = timedelta(microseconds=1)
        start = datetime(2026, 12, 23, 20, tzinfo=timezone.utc)
        midnight = datetime(2026, 12, 23, 23, tzinfo=timezone.utc)
        end = midnight + timedelta(days=1)
        self.assertIsNone(vaca_visit.radar_anomaly(start - epsilon))
        for now, day in [(start, "2026-12-23"), (midnight - epsilon, "2026-12-23"),
                         (midnight, "2026-12-24"), (end - epsilon, "2026-12-24")]:
            self.assertEqual(vaca_visit.radar_anomaly(now), {"day": day})
            self.assertIsNone(_anunciadores_snapshot({}, 11, now))
            self.assertEqual(vaca_visit.public_visit(now), {"arrived": True, "today": False})
        self.assertIsNone(vaca_visit.radar_anomaly(end))
        self.assertIsNone(vaca_visit.radar_anomaly(start.replace(year=2027)))

    def test_madrid_midnights_and_no_recurrence(self):
        epsilon = timedelta(microseconds=1)
        for i in range(2):
            expected = {"day": f"2026-12-{18+i}", "scene": i+1, "available": True}
            for now in (START + timedelta(days=i), min(vaca_visit.ARRIVAL, START + timedelta(days=i+1)) - epsilon):
                self.assertEqual(_anunciadores_snapshot({}, 11, now), expected)
        for now in (START - epsilon, vaca_visit.ARRIVAL, START + timedelta(days=2), START + timedelta(days=3), START.replace(year=2027)):
            self.assertIsNone(_anunciadores_snapshot({}, 11, now))

    def test_receipts_are_scoped_to_user_and_day(self):
        data = {"web_anunciadores": {"11": ["2026-12-18"]}}
        self.assertFalse(_anunciadores_snapshot(data, 11, START)["available"])
        self.assertTrue(_anunciadores_snapshot(data, 11, START, read_only=True)["available"])
        self.assertTrue(_anunciadores_snapshot(data, 33, START)["available"])
        self.assertTrue(_anunciadores_snapshot(data, 11, START + timedelta(days=1))["available"])

    def test_interference_limits_are_per_user(self):
        data = {}
        self.assertTrue(_reserve_interference(data, 11, "2026-12-18", START))
        self.assertFalse(_reserve_interference(data, 11, "2026-12-18", START))
        self.assertTrue(_reserve_interference(data, 33, "2026-12-18", START))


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

    async def claim(self, route, headers, day="2026-12-18", *, name="anunciadores"):
        response = await self.client.post(route + name, headers=headers, json={"day": day})
        self.assertEqual(response.status, 200)
        self.assertEqual(response.headers["Cache-Control"], "no-store")
        body = await response.json()
        self.assertEqual(set(body), {"show"})
        self.assertIs(type(body["show"]), bool)
        return body["show"]

    async def interference(self, route, headers, day="2026-12-18"):
        return await self.claim(route, headers, day, name="interferencia")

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
        for i in range(2):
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

    async def test_interference_interval_quota_and_independent_scene(self):
        epsilon = timedelta(microseconds=1)
        self.assertTrue(await self.interference(PORTAL, SESSION))
        self.assertTrue((await self.state(PROXY, AUTH))["available"])
        self.assertTrue(await self.claim(PROXY, AUTH))
        self.clock.now.return_value = START + timedelta(minutes=90) - epsilon
        self.assertFalse(await self.interference(PROXY, AUTH))
        self.clock.now.return_value += epsilon
        self.assertTrue(await self.interference(PROXY, AUTH))
        self.clock.now.return_value = START + timedelta(hours=3)
        self.assertTrue(await self.interference(PORTAL, SESSION))
        self.assertFalse((await self.state(PORTAL, SESSION))["available"])
        self.assertFalse(await self.claim(PROXY, AUTH))
        self.clock.now.return_value = START + timedelta(days=1) - epsilon
        self.assertFalse(await self.interference(PROXY, AUTH))
        self.clock.now.return_value += epsilon
        self.assertTrue(await self.interference(PORTAL, SESSION, "2026-12-19"))
        self.assertTrue(await self.claim(PROXY, AUTH, "2026-12-19"))

    async def test_interference_race_and_cooldown_survive_restart_and_midnight(self):
        self.clock.now.return_value = START + timedelta(hours=23, minutes=30)
        other = {**SESSION, "Cookie": f"{COOKIE}=session-b"}
        results = await asyncio.gather(self.interference(PORTAL, SESSION), self.interference(PORTAL, other),
                                       self.interference(PROXY, AUTH), self.interference(PROXY, AUTH))
        self.assertEqual(sum(results), 1)
        saved = main.load_data()
        self.assertEqual(saved["web_interferencias"]["11"]["count"], 1)
        self.assertNotIn("web_anunciadores", saved)
        await self.client.close()
        await self.bridge.close()
        await self.open_bridge()
        self.clock.now.return_value = START + timedelta(days=1)
        self.assertFalse(await self.interference(PROXY, AUTH, "2026-12-19"))
        self.assertTrue(await self.claim(PORTAL, SESSION, "2026-12-19"))
        self.clock.now.return_value += timedelta(hours=1)
        self.assertTrue(await self.interference(PORTAL, other, "2026-12-19"))
        self.assertEqual(main.load_data()["web_interferencias"]["11"]["count"], 1)

    async def test_interference_rejects_outside_campaign_and_stale_dates(self):
        self.clock.now.return_value = START - timedelta(seconds=1)
        self.assertFalse(await self.interference(PORTAL, SESSION, "2026-12-17"))
        self.clock.now.return_value = START + timedelta(days=2)
        self.assertFalse(await self.interference(PROXY, AUTH, "2026-12-19"))
        self.assertFalse(await self.interference(PORTAL, SESSION, "2026-12-21"))
        self.assertEqual(main.load_data(), self.before)
        self.assertFalse(await self.interference(PROXY, AUTH, "2026-12-20"))
        self.clock.now.return_value += timedelta(days=1)
        self.assertFalse(await self.interference(PORTAL, SESSION, "2026-12-21"))

    async def test_end_of_campaign_and_no_private_plans(self):
        self.assertIsNone(vaca_visit.public_visit(vaca_visit.ARRIVAL - timedelta(seconds=1)))
        self.assertIsNone(vaca_visit.public_visit(vaca_visit.SEASON_END))
        for now, day in [(vaca_visit.ARRIVAL, "2026-12-19"), (START + timedelta(days=2), "2026-12-20")]:
            self.clock.now.return_value = now
            for route, headers in ((PROXY, AUTH), (PORTAL, SESSION)):
                self.assertIsNone(await self.state(route, headers))
                self.assertFalse(await self.claim(route, headers, day))
                self.assertFalse(await self.interference(route, headers, day))
                result = await (await self.client.get(route + "state", headers=headers)).json()
                self.assertEqual(result["vaca_visit"], {"arrived": True, "today": day == "2026-12-19"})
        self.assertEqual(main.load_data(), self.before)

    async def test_telegram_letter_mirrored_once_for_sandra_without_push(self):
        now = vaca_visit.LETTER_SENT
        self.assertIsNone(self.bridge.mirror_visit_letter(now))
        self.bridge.portal.origin = "https://oficinacastori.es"
        self.bridge.push_service = AsyncMock()
        self.assertIsNone(self.bridge.mirror_visit_letter(now - timedelta(seconds=1)))
        event = self.bridge.mirror_visit_letter(now)
        self.assertEqual(event["animal"], "vaca")
        self.assertEqual(event["text"], vaca_visit.LETTER)
        self.assertEqual(event["timestamp"], now.timestamp())
        self.bridge.push_service.enqueue.assert_not_called()
        data = main.load_data()
        self.assertEqual(list(data["web_bridge"]["inboxes"]), ["11:vaca"])
        self.assertIsNone(self.bridge.mirror_visit_letter(now))
        self.assertEqual(main.load_data(), data)
        data["web_bridge"]["inboxes"].clear()
        main.save_data(data)
        self.assertIsNone(self.bridge.mirror_visit_letter(now))

    async def test_announcement_is_read_only_for_both_roles_and_ends_on_christmas(self):
        for route, headers in ((PROXY, AUTH), (PORTAL, SESSION),
                               (PROXY, {**AUTH, "X-Castori-Actor": "owner"})):
            for now, expected in ((vaca_visit.ANOMALY_START, {"day":"2026-12-23"}),
                                  (vaca_visit.ANOMALY_END, None)):
                self.clock.now.return_value = now
                result = await (await self.client.get(route + "state", headers=headers)).json()
                self.assertEqual(result["radar_anomaly"], expected)
                self.assertIsNone(result["anunciadores"])
                self.assertNotIn("do-not-share", str(result))
        self.assertEqual(main.load_data(), self.before)

    async def test_authentication_write_permissions_origin_and_exact_body(self):
        for name in ("anunciadores", "interferencia"):
            with self.subTest(name=name):
                await self.check_rejections(name)

    async def check_rejections(self, name):
        for route, headers, code in (
                (PROXY, {}, 401), (PORTAL, {"Origin": ORIGIN}, 401),
                (PROXY, {**AUTH, "X-Castori-Actor": "owner"}, 403),
                (PORTAL, {**SESSION, "Cookie": f"{COOKIE}=owner", **AUTH}, 403),
                (PORTAL, {**SESSION, "Origin": "https://other.example"}, 403)):
            r = await self.client.post(route + name, json={"day": "2026-12-18"}, headers=headers)
            self.assertEqual(r.status, code)
        for route, headers in ((PROXY, AUTH), (PORTAL, SESSION)):
            endpoint = route + name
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
        for name in ("anunciadores", "interferencia"):
            with patch.object(self.bridge, "save", side_effect=OSError("offline")):
                response = await self.client.post(PROXY + name, json={"day": "2026-12-18"}, headers=AUTH)
            self.assertEqual(response.status, 503)
        self.assertEqual(main.load_data(), self.before)
        self.assertTrue(await self.claim(PROXY, AUTH))
        self.assertTrue(await self.interference(PORTAL, SESSION))
