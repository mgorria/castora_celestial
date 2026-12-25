"""Shared-house authorization through HTTP; all accounts and transports are offline."""

import copy
import unittest
from types import SimpleNamespace
from datetime import datetime, timezone
from unittest.mock import AsyncMock, patch

from aiohttp import ClientTimeout
from aiohttp.test_utils import TestClient, TestServer

from portal import COOKIE
from test_web_bridge import FakeApplication
from web_bridge import WebBridge


TOKEN = "shared-house-offline-token-longer-than-32-characters"
ORIGIN = "https://house.example"
OWNER = {"Authorization": "Bearer " + TOKEN, "X-Castori-Actor": "owner",
         "X-Castori-Owner-Id": "owner-test"}
SANDRA = {**OWNER, "X-Castori-Actor": "sandra"}


class SharedHouseTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.data = {"vaca": {"sessions": {
            "11": {"wishes": [{"id": "sandra-wish", "name": "Libro compartido"}]},
            "22": {"wishes": [{"id": "owner-wish", "name": "Prueba de Telegram del dueño"}]}}}}
        self.identities = {"sandra": 11, "owner": 22}
        self.apps = {name: FakeApplication() for name in ("castori", "mimosuga", "vaca", "salchicher", "corte")}
        self.provider = SimpleNamespace(
            page=AsyncMock(return_value={"messages": [{"text": "Historia de Sandra"}], "archive_available": True}),
            stories=AsyncMock(return_value={"stories": [{"id": 7, "title": "Su cuento"}]}),
            story=AsyncMock(return_value={"story": {"id": 7, "full_text": "Cuento completo"}}),
            record_event=AsyncMock(return_value=True), forget=AsyncMock(return_value=True))
        self.state_provider = AsyncMock(return_value={"source": "shared-house"})
        self.admin_provider = AsyncMock(return_value={"system": {"database": True}})
        self.access = SimpleNamespace(status=AsyncMock(return_value={
            "configured": True, "unlocked": False, "expires_at": None}))
        self.sessions = {name: {"actor": name, "chat_id": chat, "username": name,
                              "expires_at": "2099-01-01T00:00:00+00:00"}
                         for name, chat in self.identities.items()}
        self.accounts = SimpleNamespace(get_session=AsyncMock(side_effect=lambda token: self.sessions.get(token)),
            desk_status=AsyncMock(return_value={"configured": True, "unlocked": False,
                                               "expires_at": None, "reauthenticate": True}))

        def save(data):
            self.data = copy.deepcopy(data)

        self.bridge = WebBridge(lambda: copy.deepcopy(self.data), save, lambda: self.apps,
            self.identities.get, token=TOKEN, history_provider=self.provider,
            state_provider=self.state_provider, get_admin_app=lambda: SimpleNamespace(),
            admin_state_provider=self.admin_provider, admin_actor_id=lambda: 22,
            admin_access=self.access, account_service=self.accounts, portal_origin=ORIGIN)
        self.client = TestClient(TestServer(self.bridge.create_app()), timeout=ClientTimeout(total=4))
        await self.client.start_server()

    async def asyncTearDown(self):
        await self.bridge.close()
        await self.client.close()

    async def get(self, path, headers=OWNER, prefix="/castori-web/"):
        return await self.client.get(prefix + path, headers=headers)

    async def test_only_live_readings_and_saved_clippings_reachable_from_both_websites(self):
        reader = {"Cookie": COOKIE + "=sandra", "Origin": ORIGIN}
        with patch("web_bridge.datetime", wraps=datetime) as clock:
            clock.now.return_value = datetime(2027, 1, 6, 19, 0, tzinfo=timezone.utc)
            keys = {"paper": "paper-20270106", "talk": "talk-73-1", "night": "night-73"}
            items = {}
            for prefix, headers in (("/castori-web/", SANDRA), ("/api/bridge/", reader)):
                for kind, key in keys.items():
                    response = await self.get("velada?id=" + kind, headers, prefix)
                    self.assertEqual(response.status, 200)
                    self.assertIn("no-store", response.headers["Cache-Control"])
                    item = await response.json()
                    self.assertEqual(item["index"], 73)
                    self.assertNotIn("choices", item.get("item", {}))
                    self.assertEqual(items.setdefault(kind, item), item)
                    saved = await self.client.post(prefix + "stitch", headers=headers,
                                                   json={"id": key, "keep": True})
                    self.assertEqual(saved.status, 200)
                    self.assertIn(key, (await saved.json())["patches"])
                for key in ("paper-20270107", "talk-73-2", "night-18", "talk-74"):
                    self.assertEqual((await self.get("velada?id=" + key, headers, prefix)).status, 404)
                    result = await self.client.post(prefix + "stitch", headers=headers,
                                                    json={"id": key, "keep": True})
                    self.assertEqual(result.status, 404)
                for query in ("?now=2099", "?id=night&id=talk", "?id=paper&day=2099"):
                    self.assertEqual((await self.get("velada" + query, headers, prefix)).status, 400)
            clock.now.return_value = datetime(2027, 1, 7, 19, 0, tzinfo=timezone.utc)
            for kind, key in keys.items():
                current = await (await self.get("velada?id=" + kind)).json()
                self.assertNotEqual(current["index"], 73)
                replay = await (await self.get("velada?id=" + key)).json()
                self.assertEqual(replay.get("book") or replay["item"], items[kind].get("book") or items[kind]["item"])
                if kind == "talk":
                    self.assertEqual(replay["answer"], items[kind]["answer"])
                    self.assertEqual(replay["choice"], 1)
            titles = (await (await self.get("quilt")).json())["titles"]
            self.assertEqual(titles["paper-20270106"], items["paper"]["item"]["headline"])
            self.assertEqual(titles["night-73"], items["night"]["book"]["title"])
            self.assertEqual(titles["talk-73-1"], items["talk"]["item"]["title"])
        self.assertFalse(self.bridge.tasks)
        self.assertTrue(all(not app.updates for app in self.apps.values()))

    async def test_confirm_return_in_the_unlocked_desk_once_for_both_sites(self):
        body = {"action": "delivered"}
        transports = (("/castori-web/", OWNER, SANDRA),
                      ("/api/bridge/", {"Cookie": COOKIE + "=owner", "Origin": ORIGIN},
                       {"Cookie": COOKIE + "=sandra", "Origin": ORIGIN}))
        with patch("web_bridge.datetime", wraps=datetime) as clock:
            clock.now.return_value = datetime(2027, 1, 6, 8, tzinfo=timezone.utc)
            for prefix, owner, reader in transports:
                for headers, status in ((owner, 423), (reader, 403)):
                    result = await self.client.post(prefix + "admin-return", json=body, headers=headers)
                    self.assertEqual(result.status, status)
                state = await (await self.get("state", reader, prefix)).json()
                self.assertEqual(state["return_trip"]["phase"], "near")
            self.access.status.return_value["unlocked"] = True
            self.accounts.desk_status.return_value["unlocked"] = True
            url = "/castori-web/admin-return"
            for bad in ({"action": "next"}, dict(body, day="2027-01-06"), {}):
                self.assertEqual((await self.client.post(url, json=bad, headers=OWNER)).status, 400)
            self.assertNotIn("return_delivered_at", self.data)
            for prefix, owner, reader in transports:
                result = await self.client.post(prefix + "admin-return", json=body, headers=owner)
                self.assertEqual(result.status, 200)
                state = await (await self.get("state", reader, prefix)).json()
                self.assertEqual(state["return_trip"]["phase"], "delivered")
                self.assertNotIn("return_delivered_at", state)
                self.assertEqual(self.data["return_delivered_at"], "2027-01-06T08:00:00+00:00")
                clock.now.return_value = datetime(2027, 1, 6, 10, tzinfo=timezone.utc)
            clock.now.return_value = datetime(2027, 1, 12, 8, tzinfo=timezone.utc)
            self.assertEqual((await self.client.post(url, json=body, headers=OWNER)).status, 409)
        self.assertFalse(self.bridge.tasks)
        self.assertTrue(all(not app.updates for app in self.apps.values()))

    async def test_cinema_uses_both_desk_locks_and_hides_every_future_scene(self):
        scene = {"action": "schedule", "id": "secret-clock-1234", "kind": "visita",
                 "at": "2098-01-06T08:30", "note": "Prueba de una sorpresa"}
        original = copy.deepcopy(self.data)
        for prefix, owner, reader in (
                ("/castori-web/", OWNER, SANDRA),
                ("/api/bridge/", {"Cookie": COOKIE + "=owner", "Origin": ORIGIN},
                 {"Cookie": COOKIE + "=sandra", "Origin": ORIGIN})):
            for headers, status in ((owner, 423), (reader, 403)):
                self.assertEqual((await self.client.post(prefix + "admin-cinema",
                    headers=headers, json=scene)).status, status)
                self.assertEqual((await self.get("admin-cinema", headers, prefix)).status, status)
        self.assertEqual(self.data, original)
        self.access.status.return_value["unlocked"] = True
        self.accounts.desk_status.return_value["unlocked"] = True
        admin = "/castori-web/admin-cinema"
        portal = "/api/bridge/"
        owner = {"Cookie": COOKIE + "=owner", "Origin": ORIGIN}
        reader = {"Cookie": COOKIE + "=sandra"}
        self.assertEqual((await self.client.post(admin, headers=OWNER, json=scene)).status, 200)
        private = await (await self.get("admin-cinema", owner, portal)).json()
        self.assertEqual(private["scenes"][0]["note"], scene["note"])
        self.assertIn("11", self.data["web_cinema"])
        for prefix, headers in (("/castori-web/", OWNER), ("/castori-web/", SANDRA), (portal, reader)):
            self.assertEqual((await (await self.get("cinema", headers, prefix)).json())["scenes"], [])
            self.assertEqual((await self.get("cinema?id=" + scene["id"], headers, prefix)).status, 404)
            self.assertEqual((await self.get("cinema?time=2099", headers, prefix)).status, 400)
        stitch = "/castori-web/stitch"
        self.assertEqual((await self.client.post(stitch, headers=SANDRA,
            json={"id": "cinema-" + scene["id"], "keep": True})).status, 404)
        current = {**scene, "id": "present-clock-22", "at": ""}
        self.assertEqual((await self.client.post(portal + "admin-cinema", headers=owner, json=current)).status, 200)
        detail = await (await self.get("cinema?id=" + current["id"], SANDRA)).json()
        self.assertEqual(detail["scenes"][0]["note"], current["note"])
        patch = "cinema-" + current["id"]
        self.assertEqual((await self.client.post(stitch, headers=SANDRA,
            json={"id": patch, "keep": True})).status, 200)
        self.assertIn(patch, self.data["web_quilts"]["11"])
        self.assertEqual((await self.client.post(admin, headers=OWNER, json={
            "action": "remove", "id": current["id"]})).status, 200)
        self.assertEqual((await self.get("cinema?id=" + current["id"], reader, portal)).status, 404)
        self.assertNotIn(patch, self.data["web_quilts"]["11"])
        self.assertFalse(self.bridge.tasks)
        self.assertTrue(all(not app.updates for app in self.apps.values()))

    async def test_owner_reads_sandra_house_but_not_owners_telegram_test_data(self):
        self.bridge.record("mimosuga", 11, "Cuento para Sandra", message_id=1)
        self.bridge.record("mimosuga", 22, "Ensayo privado del dueño", message_id=2)
        owner = await (await self.get("state")).json()
        sandra = await (await self.get("state", SANDRA)).json()
        self.assertEqual(owner["actor"], "owner")
        self.assertTrue(owner["read_only"])
        self.assertFalse(sandra["read_only"])
        self.assertEqual(owner["wishes"], sandra["wishes"])
        self.assertEqual(owner["wishes"][0]["id"], "sandra-wish")
        self.assertTrue(all(call.args == ("sandra", 11) for call in self.state_provider.await_args_list))
        for headers in (OWNER, SANDRA):
            events = await (await self.get("events?animal=mimosuga", headers)).json()
            self.assertEqual([event["text"] for event in events["events"]], ["Cuento para Sandra"])
            self.assertEqual((await self.get("history?animal=mimosuga&limit=9", headers)).status, 200)
            self.assertEqual((await self.get("stories?limit=4", headers)).status, 200)
            self.assertEqual((await self.get("story?id=7", headers)).status, 200)
        for call in self.provider.page.await_args_list:
            self.assertEqual(call.args, ("sandra", 11, "mimosuga"))
        for provider in (self.provider.stories, self.provider.story):
            self.assertTrue(all(call.args[:2] == ("sandra", 11) for call in provider.await_args_list))

    async def test_owner_normal_writes_are_denied_before_state_or_dispatch_changes(self):
        original = copy.deepcopy(self.data)
        bodies = [("message", {"animal": animal, "text": "/start", "request_id": "ownerwrite"})
                  for animal in self.apps]
        bodies += [
            ("callback", {"animal": "mimosuga", "event_id": 1, "data": "cuento:7:continue", "request_id": "ownercallback"}),
            ("consultation-action", {"action": "start", "retain_history": True}),
            ("consultation-action", {"action": "delete", "consultation_id": "knownconsultation"}),
            ("consultation-message", {"consultation_id": "knownconsultation", "text": "No escribir por Sandra", "request_id": "ownerconsult"}),
        ]
        for prefix, headers in (("/castori-web/", OWNER),
                ("/api/bridge/", {"Cookie": COOKIE + "=owner", "Origin": ORIGIN})):
            for route, body in bodies:
                with self.subTest(prefix=prefix, route=route, body=body):
                    response = await self.client.post(prefix + route, headers=headers, json=body)
                    self.assertEqual(response.status, 403)
                    self.assertEqual(await response.json(), {"error": "read_only"})
        self.assertEqual(self.data, original)
        self.assertFalse(self.bridge.tasks)
        self.assertTrue(all(not app.updates for app in self.apps.values()))

    async def test_no_query_or_header_can_select_arbitrary_house_identity(self):
        self.bridge.record("vaca", 11, "Deseo de Sandra")
        self.bridge.record("vaca", 22, "No debe aparecer en la casa")
        for headers in (OWNER, SANDRA):
            for query in ("chat_id=22", "actor=owner", "recipient=33"):
                state = await (await self.get("state?" + query, headers)).json()
                self.assertEqual(state["wishes"][0]["id"], "sandra-wish")
                response = await self.get("events?animal=vaca&" + query, headers)
                # Rejecting extra parameters is also safe; accepting them must never rebind.
                if response.status == 200:
                    self.assertEqual([event["text"] for event in (await response.json())["events"]], ["Deseo de Sandra"])
                else:
                    self.assertEqual(response.status, 400)
                self.assertEqual((await self.get("history?animal=vaca&" + query, headers)).status, 400)
                self.assertEqual((await self.get("stories?" + query, headers)).status, 400)
                self.assertEqual((await self.get("story?id=7&" + query, headers)).status, 400)
        for invalid_actor in ("admin", "33", ""):
            self.assertEqual((await self.get("state", {**OWNER, "X-Castori-Actor": invalid_actor})).status, 403)

    async def test_receipts_keep_authenticated_actor_scope_despite_shared_reads(self):
        self.data["web_bridge"] = {"sequence": 0, "inboxes": {}, "requests": {
            "11:sharedreceipt": {"status": "processed"},
            "22:sharedreceipt": {"status": "uncertain"},
            "22:adminreceipt": {"status": "processed", "admin": True}}}
        owner = await (await self.get("request?request_id=sharedreceipt")).json()
        sandra = await (await self.get("request?request_id=sharedreceipt", SANDRA)).json()
        self.assertEqual(owner["status"], "uncertain")
        self.assertEqual(sandra["status"], "processed")
        response = await self.get("request?request_id=sharedreceipt&chat_id=11&actor=sandra")
        if response.status == 200:
            self.assertEqual((await response.json())["status"], "uncertain")
        else:
            self.assertEqual(response.status, 400)
        self.assertEqual((await self.get("request?request_id=adminreceipt", SANDRA)).status, 404)
        self.assertEqual((await self.get("request?request_id=adminreceipt")).status, 423)
        self.access.status.return_value["unlocked"] = True
        self.assertEqual((await self.get("request?request_id=adminreceipt")).status, 200)

    async def test_portal_owner_admin_guard_only_uses_validated_database_session(self):
        self.bridge.record_admin(22, "Sorpresa reservada al propietario")
        valid = {"Cookie": COOKIE + "=owner", "X-Castori-Actor": "sandra"}
        response = await self.get("admin-state", valid, "/api/bridge/")
        self.assertEqual(response.status, 423)
        self.accounts.desk_status.return_value.update(unlocked=True, expires_at="2099-01-01T00:00:00+00:00")
        response = await self.get("admin-state", valid, "/api/bridge/")
        self.assertEqual(response.status, 200)
        self.assertEqual((await response.json())["actor"], "owner")
        auth = await (await self.get("admin-auth", valid, "/api/bridge/")).json()
        self.assertTrue(auth["reauthenticate"])
        self.assertTrue(auth["unlocked"])
        self.access.status.assert_not_awaited()
        for cookie, expected in (("sandra", 403), ("missing", 401)):
            forged = {**OWNER, "Cookie": COOKIE + "=" + cookie,
                      "X-Castori-Portal-Owner": "true", "X-Castori-Admin-Session": "forged"}
            for route in ("admin-state", "admin-events", "admin-auth", "admin-invitation", "admin-owner-invitation"):
                self.assertEqual((await self.get(route, forged, "/api/bridge/")).status, expected)
        self.sessions["mismatch"] = {**self.sessions["owner"], "chat_id": 11}
        self.assertEqual((await self.get("admin-state", {"Cookie": COOKIE + "=mismatch"}, "/api/bridge/")).status, 401)
        # The header name cannot activate the portal-only password bypass on the server bridge.
        self.assertEqual((await self.get("admin-state", {**OWNER, "X-Castori-Portal-Owner": "true"})).status, 423)

    async def test_missing_sandra_mapping_cannot_fall_back_to_owner_house(self):
        for identity in (None, 0, True, 22):
            self.identities["sandra"] = identity
            for route in ("state", "events?animal=vaca", "history?animal=vaca", "stories", "story?id=7"):
                with self.subTest(identity=identity, route=route):
                    self.assertEqual((await self.get(route)).status, 503)
        self.provider.page.assert_not_awaited()
        self.provider.stories.assert_not_awaited()
        self.provider.story.assert_not_awaited()


if __name__ == "__main__":
    unittest.main()
