"""Offline Web Push contracts, persistence and races; no real endpoints called."""

import asyncio
import base64
import copy
import json
import re
import time
import unittest
from datetime import datetime
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import unread_notifications as unread
from web_push import (
    RADAR_ORDER, RADAR_TAG,
    ARRIVAL_TAG, BODY, MAX_DEVICES, MAX_EVENT_AGE, MAX_TEST_RECEIPTS, NETWORK_TIMEOUT, STORE_KEY, TEST_BODY, TEST_TAG, WebPushError,
    WebPushService, _PushTransport, _arrival_payload, _forecast_payload, _post_webpush, validate_endpoint, validate_subscription,
)


def b64(value):
    return base64.urlsafe_b64encode(value).decode().rstrip("=")


# The public P-256 generator point and scalar 1 are public test fixtures, never
# deployment keys. They let validation exercise actual curve checks offline.
PUBLIC = b64(bytes.fromhex(
    "04" "6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296"
    "4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5"))
PRIVATE = b64((1).to_bytes(32, "big"))


def subscription(name="one", **values):
    return {"endpoint": "https://web.push.apple.com/Q/" + name,
            "keys": {"p256dh": PUBLIC, "auth": b64(bytes(range(16)))},
            "expirationTime": None, "userVisibleOnly": True, **values}


class SubscriptionValidationTests(unittest.TestCase):
    def test_recognized_browser_push_hosts_only(self):
        for endpoint in ("https://web.push.apple.com/Q/capability", "https://a1.push.apple.com/Q/capability",
                         "https://fcm.googleapis.com/fcm/send/capability",
                         "https://updates.push.services.mozilla.com/wpush/v2/capability"):
            self.assertEqual(validate_endpoint(endpoint), endpoint)

    def test_ssrf_credentials_ports_fragments_and_ambiguous_urls_are_rejected(self):
        urls = ("http://web.push.apple.com/Q/x", "https://127.0.0.1/x", "https://[::1]/x",
                "https://localhost/x", "https://169.254.169.254/latest/meta-data",
                "https://web.push.apple.com.evil.test/x", "https://evilpush.apple.com/x",
                "https://push.apple.com@evil.test/x", "https://secret@web.push.apple.com/x",
                "https://web.push.apple.com:443/x", "https://web.push.apple.com:8080/x",
                "https://web.push.apple.com/x#token", "https://web.push.apple.com./x",
                "https://web.push.apple.com\\@127.0.0.1/x", "https://web.push.apple.com/\nx",
                "https://web.push.apple.com/x y", "https://web.push.apple.com", "https://é.push.apple.com/x")
        for endpoint in urls:
            with self.subTest(endpoint=endpoint), self.assertRaises(WebPushError) as error:
                validate_endpoint(endpoint)
            self.assertEqual(error.exception.code, "invalid_subscription")
            self.assertNotIn(endpoint, str(error.exception))

    def test_visibility_encoding_and_real_p256_keys_are_checked(self):
        now = time.time()
        self.assertEqual(validate_subscription(subscription(), now)["contentEncoding"], "aes128gcm")
        invalid = [None, {}, subscription(userVisibleOnly=False), subscription(userVisibleOnly="true"),
                   subscription(contentEncoding="aesgcm"), subscription(expirationTime=now * 1000 - 1),
                   subscription(expirationTime=float("inf")), subscription(expirationTime=10 ** 1000),
                   subscription(keys={"p256dh": PUBLIC, "auth": b64(b"short")}),
                   subscription(keys={"p256dh": b64(b"\x04" + b"\x00" * 64), "auth": b64(bytes(16))}),
                   subscription(keys={"p256dh": PUBLIC, "auth": "!!!"})]
        no_visibility = subscription()
        del no_visibility["userVisibleOnly"]
        invalid.append(no_visibility)
        for item in invalid:
            with self.subTest(item_type=type(item).__name__), self.assertRaises(WebPushError):
                validate_subscription(item, now)

    def test_unknown_fields_are_not_stored(self):
        item = subscription(message="PRIVATE BODY", headers={"Authorization": "PRIVATE TOKEN"})
        cleaned = validate_subscription(item, time.time())
        self.assertEqual(set(cleaned), {"endpoint", "keys", "expirationTime", "userVisibleOnly", "contentEncoding"})

    def test_network_adapter_forces_strict_tls_no_redirect_and_timeout(self):
        session = MagicMock()
        session.post.return_value = SimpleNamespace(status_code=302, headers={"Location": "http://127.0.0.1/"})
        endpoint = subscription()["endpoint"]
        transport = _PushTransport(endpoint, session=session)
        response = transport.post(endpoint, data=b"encrypted", allow_redirects=True, verify=False, timeout=None)
        self.assertEqual(response.status_code, 302)
        self.assertFalse(session.trust_env)
        kwargs = session.post.call_args.kwargs
        self.assertFalse(kwargs["allow_redirects"])
        self.assertTrue(kwargs["verify"])
        self.assertEqual(kwargs["timeout"], NETWORK_TIMEOUT)
        session.post.assert_called_once()
        with self.assertRaises(WebPushError):
            transport.post("http://127.0.0.1/", data=b"encrypted")
        transport.close()
        session.close.assert_called_once()

    def test_real_library_encrypts_and_signs_der_keys_without_any_network(self):
        import http_ece
        from cryptography.hazmat.primitives import hashes, serialization
        from cryptography.hazmat.primitives.asymmetric import ec, utils

        server_key = ec.generate_private_key(ec.SECP256R1())
        client_key = ec.generate_private_key(ec.SECP256R1())
        private = b64(server_key.private_bytes(serialization.Encoding.DER,
                       serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
        public = b64(server_key.public_key().public_bytes(serialization.Encoding.X962,
                      serialization.PublicFormat.UncompressedPoint))
        client_public = b64(client_key.public_key().public_bytes(serialization.Encoding.X962,
                             serialization.PublicFormat.UncompressedPoint))
        auth = bytes(range(16))
        sub = subscription(keys={"p256dh": client_public, "auth": b64(auth)})
        payload = {"title": "Oficina Castori", "body": BODY, "unread_count": 2,
                   "url": "/castori/#chat/mimosuga"}
        session = MagicMock()
        session.post.return_value = SimpleNamespace(status_code=201, text="", headers={})
        with patch("requests.Session", return_value=session):
            result = _post_webpush(sub, payload, private, "https://oficinacastori.es")
        self.assertEqual(result, 201)
        session.post.assert_called_once()
        request = session.post.call_args
        self.assertEqual(request.args[0], sub["endpoint"])
        encrypted = request.kwargs["data"]
        self.assertIsInstance(encrypted, bytes)
        self.assertNotIn(BODY.encode(), encrypted)
        clear = http_ece.decrypt(encrypted, private_key=client_key, auth_secret=auth, version="aes128gcm")
        self.assertEqual(json.loads(clear), payload)
        headers = request.kwargs["headers"]
        self.assertEqual(headers["content-encoding"], "aes128gcm")
        self.assertFalse(request.kwargs["allow_redirects"])
        self.assertTrue(request.kwargs["verify"])
        self.assertEqual(request.kwargs["timeout"], NETWORK_TIMEOUT)
        authorization = headers["Authorization"]
        self.assertTrue(authorization.startswith("vapid "))
        token = re.search(r"\bt=([^,\s]+)", authorization).group(1)
        encoded_header, encoded_claims, encoded_signature = token.split(".")
        decode = lambda value: base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))
        claims = json.loads(decode(encoded_claims))
        self.assertEqual(claims["aud"], "https://web.push.apple.com")
        self.assertEqual(claims["sub"], "https://oficinacastori.es")
        self.assertGreater(claims["exp"], time.time())
        self.assertIn("k=" + public, authorization)
        signature = decode(encoded_signature)
        der_signature = utils.encode_dss_signature(int.from_bytes(signature[:32], "big"),
                                                   int.from_bytes(signature[32:], "big"))
        server_key.public_key().verify(der_signature, (encoded_header + "." + encoded_claims).encode(),
                                       ec.ECDSA(hashes.SHA256()))
        session.close.assert_called_once()


class WebPushServiceTests(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        environment = patch.dict("os.environ", {
            "WEB_PUSH_TEST_REQUEST_ID": "", "WEB_PUSH_TEST_EXPIRES_AT": "",
            "WEB_PUSH_FORECAST_REQUEST_ID": "", "WEB_PUSH_FORECAST_EXPIRES_AT": "",
            "WEB_PUSH_FORECAST_DATE": "", "WEB_PUSH_FORECAST_CHANCE": "",
            "WEB_PUSH_ARRIVAL_REQUEST_ID": "", "WEB_PUSH_ARRIVAL_EXPIRES_AT": ""})
        environment.start()
        self.addCleanup(environment.stop)
        self.now = time.time()
        self.data = {"web_bridge": {"sequence": 0, "inboxes": {}}}
        unread.initialize(self.data)
        self.actors = {"sandra": 11, "owner": 22}
        self.sender = AsyncMock(return_value=201)
        self.service = self.make_service()

    def save(self, data):
        self.data = copy.deepcopy(data)

    def make_service(self, **options):
        return WebPushService(lambda: copy.deepcopy(self.data), self.save, self.actors.get,
                              send=self.sender, clock=lambda: self.now,
                              private_key=options.pop("private_key", PRIVATE), public_key=PUBLIC,
                              subject="https://oficinacastori.es", **options)

    def register(self, name="one", **values):
        return self.service.subscribe(11, subscription(name, **values))["device_id"]

    def put(self, identity, animal="mimosuga", chat_id=11, **values):
        data = copy.deepcopy(self.data)
        item = {"id": identity, "role": "assistant", "animal": animal,
                "timestamp": self.now, "text": "PRIVATE MESSAGE BODY", **values}
        data["web_bridge"]["sequence"] = max(identity, data["web_bridge"]["sequence"])
        data["web_bridge"]["inboxes"].setdefault(f"{chat_id}:{animal}", []).append(item)
        unread.record(data, chat_id, animal, item)
        queued = self.service.enqueue(data, animal, chat_id, item)
        self.save(data)
        return queued

    async def flush(self):
        self.now += 3
        return await self.service.tick()

    def device(self, identity):
        return self.data[STORE_KEY]["devices"]["11"][identity]

    async def test_actor_only_sandra_and_never_owner_or_alias(self):
        for chat_id in (22, 33, True, None, "11"):
            self.assertFalse(self.service.status(chat_id)["available"])
            self.assertEqual(self.service.status(chat_id)["device_ids"], [])
            with self.assertRaises(WebPushError) as error:
                self.service.subscribe(chat_id, subscription())
            self.assertEqual(error.exception.status, 403)
        self.actors["owner"] = 11
        self.assertFalse(self.service.status(11)["available"])
        self.assertFalse(self.put(1))
        await self.flush()
        self.sender.assert_not_awaited()
        self.actors["sandra"] = True
        self.actors["owner"] = 22
        self.assertFalse(self.service.status(1)["available"])

    async def test_registration_baselines_old_messages_and_exposes_only_hashes(self):
        self.put(1)
        identity = self.register()
        self.assertEqual(self.device(identity)["baseline"], 1)
        self.assertEqual(len(identity), 16)
        status = self.service.status(11)
        self.assertEqual(status["device_ids"], [identity])
        self.assertEqual(status["public_key"], PUBLIC)
        self.assertNotIn(subscription()["endpoint"], json.dumps(status))
        self.assertNotIn(subscription()["keys"]["auth"], json.dumps(status))
        self.put(1)
        await self.flush()
        self.sender.assert_not_awaited()
        self.put(2)
        self.assertEqual((await self.flush())["sent"], 1)

    async def test_same_endpoint_is_idempotent_and_limit_does_not_evict_devices(self):
        identity = self.register()
        self.assertEqual(self.register(), identity)
        for index in range(1, MAX_DEVICES):
            self.register(str(index))
        self.assertEqual(self.service.status(11)["device_count"], MAX_DEVICES)
        with self.assertRaises(WebPushError) as error:
            self.register("overflow")
        self.assertEqual((error.exception.code, error.exception.status), ("push_device_limit", 409))
        self.assertIn(identity, self.service.status(11)["device_ids"])

    async def test_unsubscribe_is_scoped_and_does_not_expose_endpoint(self):
        self.register()
        with self.assertRaises(WebPushError):
            self.service.unsubscribe(22, subscription()["endpoint"])
        self.assertTrue(self.service.unsubscribe(11, subscription()["endpoint"])["removed"])
        self.assertFalse(self.service.unsubscribe(11, subscription()["endpoint"])["removed"])
        self.assertFalse(self.service.status(11)["subscribed"])

    async def test_new_fragments_are_debounced_and_payload_never_contains_message(self):
        self.register()
        self.assertTrue(self.put(1))
        self.now += 1
        self.assertTrue(self.put(2))
        await self.service.tick()
        self.sender.assert_not_awaited()
        result = await self.flush()
        self.assertEqual(result["sent"], 1)
        payload = self.sender.call_args.args[1]
        self.assertEqual(payload["body"], BODY)
        self.assertEqual(payload["url"], "/castori/#chat/mimosuga")
        self.assertEqual(payload["unread_count"], 2)
        self.assertNotIn("PRIVATE MESSAGE BODY", json.dumps(payload))
        self.assertNotIn("PRIVATE MESSAGE BODY", json.dumps(self.data[STORE_KEY]))
        self.assertFalse(self.put(2))
        await self.flush()
        self.assertEqual(self.sender.await_count, 1)

    async def test_busy_fragment_stream_has_a_maximum_debounce(self):
        self.register()
        self.put(1)
        for identity in range(2, 12):
            self.now += 1
            self.put(identity)
        self.assertLessEqual(self.data[STORE_KEY]["pending"]["11"]["due_at"], self.now)
        await self.service.tick()
        self.sender.assert_awaited_once()

    async def test_owner_read_does_not_cancel_sandra_but_her_read_does(self):
        self.register()
        self.put(1)
        self.put(2, chat_id=22)
        unread.acknowledge(self.data, 22, "mimosuga", 2)
        await self.flush()
        self.sender.assert_awaited_once()
        self.put(3)
        unread.acknowledge(self.data, 11, "mimosuga", 3)
        await self.flush()
        self.assertEqual(self.sender.await_count, 1)
        self.assertEqual(self.data[STORE_KEY]["pending"], {})

    async def test_user_messages_old_events_and_bad_animal_do_not_enqueue(self):
        self.register()
        self.assertFalse(self.put(1, role="user"))
        self.assertFalse(self.put(2, timestamp=self.now - MAX_EVENT_AGE - 1))
        self.assertFalse(self.put(3, timestamp=self.now + 100))
        self.assertFalse(self.service.enqueue(self.data, "../owner", 11, {"id": 4, "role": "assistant", "timestamp": self.now}))
        await self.flush()
        self.sender.assert_not_awaited()

    async def test_old_durable_queue_expires_without_delivery(self):
        self.register()
        self.put(1)
        self.now += MAX_EVENT_AGE + 1
        await self.service.tick()
        self.sender.assert_not_awaited()
        self.assertFalse(self.data[STORE_KEY]["pending"])

    async def test_fresh_read_event_cannot_wake_an_unrelated_old_unread_item(self):
        self.register()
        self.put(1, animal="castori", timestamp=self.now - MAX_EVENT_AGE - 1)
        self.put(2, animal="mimosuga")
        unread.acknowledge(self.data, 11, "mimosuga", 2)
        await self.flush()
        self.sender.assert_not_awaited()
        self.assertFalse(self.data[STORE_KEY]["pending"])

    async def test_reservation_is_durable_before_send_and_survives_restart(self):
        identity = self.register()
        self.put(1)

        async def check_reserved(sub, payload):
            self.assertEqual(self.device(identity)["last_reserved_seq"], 1)
            self.assertEqual(self.device(identity)["last_attempt"]["status"], "sending")
            return 201

        self.sender.side_effect = check_reserved
        await self.flush()
        # Replay the persisted queue to simulate a crash before queue cleanup.
        self.data[STORE_KEY]["pending"]["11"] = {"event_id": 1, "event_at": self.now, "due_at": self.now}
        await self.make_service().tick()
        self.assertEqual(self.sender.await_count, 1)

    async def test_two_devices_and_two_animals_receive_one_generic_batch_each(self):
        self.register("one")
        self.register("two")
        self.put(1, animal="castori")
        self.put(2, animal="vaca")
        result = await self.flush()
        self.assertEqual(result["sent"], 2)
        self.assertEqual(self.sender.await_count, 2)
        for call in self.sender.call_args_list:
            self.assertEqual(call.args[1]["url"], "/castori/#carta/vaca")

    async def test_new_device_registered_during_debounce_does_not_get_older_event(self):
        self.register("one")
        self.put(1)
        self.register("two")
        await self.flush()
        self.sender.assert_awaited_once()
        self.assertEqual(self.sender.call_args.args[0]["endpoint"], subscription("one")["endpoint"])

    async def test_send_timeout_is_uncertain_and_not_retried(self):
        identity = self.register()
        self.put(1)

        async def slow(sub, payload):
            await asyncio.Event().wait()

        self.sender.side_effect = slow
        with patch("web_push.SEND_TIMEOUT_SECONDS", .01):
            result = await self.flush()
        self.assertEqual(result["uncertain"], 1)
        self.assertEqual(self.device(identity)["last_attempt"]["status"], "uncertain")
        await self.make_service().tick()
        self.assertEqual(self.sender.await_count, 1)

    async def test_expired_provider_response_removes_device_but_other_failure_does_not(self):
        for status in (404, 410, 403, 429, 500, 302):
            with self.subTest(status=status):
                self.data[STORE_KEY] = {"version": 1, "devices": {}, "pending": {}, "last_enqueued": {}}
                identity = self.register()
                self.put(self.data["web_bridge"]["sequence"] + 1)
                self.sender.return_value = status
                self.sender.side_effect = None
                result = await self.flush()
                present = identity in self.service.status(11)["device_ids"]
                self.assertEqual(present, status not in (404, 410))
                self.assertEqual(result["expired" if status in (404, 410) else "uncertain"], 1)

    async def test_exception_status_is_read_without_logging_capability(self):
        self.register()
        self.put(1)
        error = RuntimeError("SECRET_ENDPOINT_CAPABILITY")
        error.response = SimpleNamespace(status_code=410)
        self.sender.side_effect = error
        with patch("web_push.logger") as log:
            result = await self.flush()
        self.assertEqual(result["expired"], 1)
        self.assertNotIn("SECRET_ENDPOINT_CAPABILITY", str(log.mock_calls))

    async def test_new_event_and_read_during_send_are_not_overwritten(self):
        identity = self.register()
        self.put(1)

        async def concurrent_activity(sub, payload):
            unread.acknowledge(self.data, 11, "mimosuga", 1)
            self.put(2)
            self.data["other_writer"] = "preserve me"
            return 201

        self.sender.side_effect = concurrent_activity
        await self.flush()
        self.assertEqual(self.data["other_writer"], "preserve me")
        self.assertEqual(self.data[STORE_KEY]["pending"]["11"]["event_id"], 2)
        self.assertEqual(self.data[unread.STORE_KEY]["scopes"]["11:mimosuga"]["_"]["read_id"], 1)
        self.assertEqual(self.device(identity)["last_reserved_seq"], 1)
        self.sender.side_effect = None
        await self.flush()
        self.assertEqual(self.sender.await_count, 2)

    async def test_410_after_renewal_cannot_delete_new_subscription(self):
        identity = self.register()
        self.put(1)

        async def renew(sub, payload):
            changed = subscription(keys={"p256dh": PUBLIC, "auth": b64(bytes(reversed(range(16))))})
            self.service.subscribe(11, changed)
            return 410

        self.sender.side_effect = renew
        await self.flush()
        self.assertIn(identity, self.service.status(11)["device_ids"])
        self.assertEqual(self.device(identity)["subscription"]["keys"]["auth"], b64(bytes(reversed(range(16)))))

    async def test_unsubscribe_during_send_is_never_restored(self):
        self.register()
        self.put(1)

        async def remove(sub, payload):
            self.service.unsubscribe(11, sub["endpoint"])
            return 201

        self.sender.side_effect = remove
        await self.flush()
        self.assertFalse(self.service.status(11)["subscribed"])

    async def test_actor_change_during_send_stops_remaining_devices(self):
        self.register("one")
        self.register("two")
        self.put(1)

        async def actor_changes(sub, payload):
            self.actors["sandra"] = 33
            return 201

        self.sender.side_effect = actor_changes
        await self.flush()
        self.sender.assert_awaited_once()

    async def test_save_failure_before_reservation_prevents_send(self):
        self.register()
        self.put(1)
        with patch.object(self.service, "save", side_effect=OSError("SECRET_PATH")), patch("web_push.logger") as log:
            result = await self.flush()
        self.sender.assert_not_awaited()
        self.assertEqual(result["status"], "storage_unavailable")
        self.assertNotIn("SECRET_PATH", str(log.mock_calls))

    async def test_cancellation_preserves_reservation_and_restart_does_not_resend(self):
        identity = self.register()
        self.put(1)
        self.now += 3
        started = asyncio.Event()

        async def stalled(sub, payload):
            started.set()
            await asyncio.Event().wait()

        self.sender.side_effect = stalled
        task = asyncio.create_task(self.service.tick())
        await started.wait()
        self.assertEqual((await self.service.tick())["status"], "busy")
        task.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await task
        self.assertEqual(self.device(identity)["last_attempt"]["status"], "sending")
        self.sender.side_effect = None
        await self.make_service().tick()
        self.assertEqual(self.sender.await_count, 1)

    async def test_disabled_keys_baseline_backlog_without_generating_keys(self):
        identity = self.register()
        self.put(1)
        disabled = self.make_service(private_key="")
        self.assertFalse(disabled.status(11)["available"])
        with self.assertRaises(WebPushError) as error:
            disabled.subscribe(11, subscription("other"))
        self.assertEqual(error.exception.status, 503)
        self.now += 3
        self.assertEqual((await disabled.tick())["status"], "unavailable")
        self.assertEqual(self.device(identity)["baseline"], 1)
        await self.service.tick()
        self.sender.assert_not_awaited()
        self.put(2)
        await self.flush()
        self.sender.assert_awaited_once()

    async def test_vapid_mismatched_or_invalid_keys_never_report_available(self):
        for key in ("", "private.pem", b64(bytes(32)), b64((2).to_bytes(32, "big"))):
            service = self.make_service(private_key=key)
            self.assertFalse(service.status(11)["available"])
            self.assertIsNone(service.status(11)["public_key"])


class WebPushTestRequestTests(unittest.IsolatedAsyncioTestCase):
    make_service = WebPushServiceTests.make_service
    save = WebPushServiceTests.save
    register = WebPushServiceTests.register
    put = WebPushServiceTests.put
    device = WebPushServiceTests.device

    async def asyncSetUp(self):
        await WebPushServiceTests.asyncSetUp(self)
        self.request_id = "test-request-one"
        self.expires_at = self.now + 86400
        self.service = self.restart()

    def restart(self):
        return self.make_service(test_request_id=self.request_id, test_expires_at=self.expires_at)

    def receipt(self):
        return self.data[STORE_KEY]["test_receipts"][self.request_id]

    async def test_waits_for_registration_then_reserves_one_attempt_and_survives_restart(self):
        before = copy.deepcopy(self.data)
        with patch("web_push.logger") as log:
            self.assertEqual((await self.service.tick())["test_status"], "waiting")
            self.assertEqual((await self.service.tick())["test_status"], "waiting")
            self.service = self.restart()
            self.assertEqual((await self.service.tick())["test_status"], "waiting")
            self.assertEqual(sum(call.args == ("Web Push test waiting for a registered device",)
                                 for call in log.info.call_args_list), 1)
        self.sender.assert_not_awaited()
        self.assertEqual(self.data["web_bridge"], before["web_bridge"])
        self.assertEqual(self.data[unread.STORE_KEY], before[unread.STORE_KEY])
        identity = self.register()

        async def check_reserved(sub, payload):
            self.assertEqual(self.receipt()["status"], "sending")
            self.assertEqual(self.receipt()["device_id"], identity)
            self.assertEqual(self.device(identity)["last_reserved_seq"], 0)
            self.assertEqual(payload, {"kind": "test", "title": "Oficina Castori", "body": TEST_BODY,
                                       "tag": TEST_TAG, "url": "/castori/#conversations"})
            self.assertNotIn("unread_count", payload)
            return 201

        self.sender.side_effect = check_reserved
        self.assertEqual((await self.service.tick())["test_status"], "sent")
        self.assertEqual((await self.restart().tick())["test_status"], "sent")
        self.sender.assert_awaited_once()
        self.assertEqual(self.data[unread.STORE_KEY], before[unread.STORE_KEY])
        self.assertEqual(self.data[STORE_KEY]["pending"], {})

    async def test_only_latest_current_device_gets_test_and_expired_device_is_skipped(self):
        self.register("older")
        self.now += 1
        self.register("latest")
        self.now += 1
        expired = self.register("expires", expirationTime=(self.now + 1) * 1000)
        self.now += 2
        await self.service.tick()
        self.sender.assert_awaited_once()
        self.assertEqual(self.sender.call_args.args[0]["endpoint"], subscription("latest")["endpoint"])
        self.assertNotIn(expired, self.service.status(11)["device_ids"])

    async def test_refreshed_device_is_the_latest_registration(self):
        self.register("one")
        self.now += 1
        self.register("two")
        self.now += 1
        self.register("one")
        await self.service.tick()
        self.sender.assert_awaited_once()
        self.assertEqual(self.sender.call_args.args[0]["endpoint"], subscription("one")["endpoint"])

    async def test_no_valid_environment_order_means_no_test(self):
        self.register()
        invalid = [("", self.expires_at), ("short", self.expires_at), ("contains space", self.expires_at),
                   ("not-ascii-ñ", self.expires_at), ("x" * 65, self.expires_at),
                   (self.request_id, ""), (self.request_id, "nan"), (self.request_id, "inf"),
                   (self.request_id, True), (self.request_id, -1), (self.request_id, "not a timestamp")]
        for request_id, expiry in invalid:
            service = self.make_service(test_request_id=request_id, test_expires_at=expiry)
            result = await service.tick()
            self.assertNotIn("test_status", result)
        self.assertNotIn("test_status", await self.make_service().tick())
        self.sender.assert_not_awaited()
        self.assertNotIn("test_receipts", self.data[STORE_KEY])

    async def test_environment_uuid_order_is_supported_without_modifying_vapid_configuration(self):
        self.register()
        request_id = "7b32d164-6d70-431c-b388-4b82e9229a76"
        with patch.dict("os.environ", {"WEB_PUSH_TEST_REQUEST_ID": request_id,
                                      "WEB_PUSH_TEST_EXPIRES_AT": str(self.expires_at)}):
            service = self.make_service()
            self.assertEqual((await service.tick())["test_status"], "sent")
            self.assertEqual(service.private_key, PRIVATE)
            self.assertEqual(service.public_key, PUBLIC)
        self.assertEqual(self.data[STORE_KEY]["test_receipts"][request_id]["status"], "sent")

    async def test_disabled_delivery_configuration_cannot_send_an_authorized_test(self):
        self.register()
        service = self.make_service(private_key="", test_request_id=self.request_id,
                                    test_expires_at=self.expires_at)
        self.assertEqual((await service.tick())["status"], "unavailable")
        self.sender.assert_not_awaited()
        self.assertNotIn("test_receipts", self.data[STORE_KEY])

    async def test_expiry_before_device_registration_never_sends_or_rearms_same_request(self):
        await self.service.tick()
        self.now = self.expires_at + 1
        self.register()
        with patch("web_push.logger") as log:
            self.assertEqual((await self.service.tick())["test_status"], "expired")
            self.expires_at = self.now + 86400
            self.assertEqual((await self.restart().tick())["test_status"], "expired")
            self.assertEqual(sum(call.args == ("Web Push test expired",) for call in log.info.call_args_list), 1)
        self.sender.assert_not_awaited()

    async def test_canonical_missing_invalid_or_owner_identity_never_receives_test(self):
        self.register()
        for actor in (None, True, 0, -1, "11", 22, 33):
            self.actors["sandra"] = actor
            result = await self.service.tick()
            self.assertIn(result["test_status"], ("unavailable", "waiting"))
        self.sender.assert_not_awaited()
        self.assertNotIn("attempted_at", self.receipt())

    async def test_ambiguous_failures_and_timeout_are_reserved_once_and_never_retried(self):
        async def stalled(sub, payload):
            await asyncio.Event().wait()

        for index, failure in enumerate((None, 403, 500, RuntimeError("PRIVATE_ENDPOINT_TOKEN"), stalled)):
            self.request_id = f"test-failure-{index}"
            self.service = self.restart()
            self.register()
            self.sender.reset_mock()
            self.sender.side_effect = failure if isinstance(failure, Exception) or callable(failure) else None
            self.sender.return_value = failure if type(failure) is int else None
            with patch("web_push.SEND_TIMEOUT_SECONDS", .01), patch("web_push.logger") as log:
                self.assertEqual((await self.service.tick())["test_status"], "uncertain")
                self.sender.side_effect = None
                self.assertEqual((await self.restart().tick())["test_status"], "uncertain")
            self.sender.assert_awaited_once()
            self.assertNotIn("PRIVATE_ENDPOINT_TOKEN", str(log.mock_calls))
            self.assertNotIn(subscription()["endpoint"], str(log.mock_calls))
            self.assertNotIn(TEST_BODY, str(log.mock_calls))

    async def test_cancelled_attempt_survives_restart_without_another_delivery(self):
        self.register()
        started = asyncio.Event()

        async def stalled(sub, payload):
            started.set()
            await asyncio.Event().wait()

        self.sender.side_effect = stalled
        task = asyncio.create_task(self.service.tick())
        await started.wait()
        self.assertEqual(self.receipt()["status"], "sending")
        task.cancel()
        with self.assertRaises(asyncio.CancelledError):
            await task
        self.sender.side_effect = None
        self.assertEqual((await self.restart().tick())["test_status"], "uncertain")
        self.sender.assert_awaited_once()

    async def test_provider_expiry_prunes_device_but_does_not_retry_another_device(self):
        self.register("older")
        self.now += 1
        latest = self.register("latest")
        self.sender.return_value = 410
        self.assertEqual((await self.service.tick())["test_status"], "expired")
        self.assertNotIn(latest, self.service.status(11)["device_ids"])
        await self.restart().tick()
        self.sender.assert_awaited_once()

    async def test_expiry_response_cannot_delete_a_renewed_subscription(self):
        identity = self.register()

        async def renew(sub, payload):
            self.service.subscribe(11, subscription(keys={"p256dh": PUBLIC, "auth": b64(bytes(reversed(range(16))))}))
            return 410

        self.sender.side_effect = renew
        await self.service.tick()
        self.assertIn(identity, self.service.status(11)["device_ids"])
        self.assertEqual(self.receipt()["status"], "expired")

    async def test_test_receipts_are_bounded_without_changing_pending_normal_delivery(self):
        identity = self.register()
        self.put(1)
        before_pending = copy.deepcopy(self.data[STORE_KEY]["pending"])
        before_unread = copy.deepcopy(self.data[unread.STORE_KEY])
        self.data[STORE_KEY]["extra_config"] = "preserved"
        self.data[STORE_KEY]["test_receipts"] = {
            f"previous-{number}": {"status": "sent", "created_at": self.now - 100 + number}
            for number in range(MAX_TEST_RECEIPTS)
        }
        await self.service.tick()
        self.assertEqual(len(self.data[STORE_KEY]["test_receipts"]), MAX_TEST_RECEIPTS)
        self.assertIn(self.request_id, self.data[STORE_KEY]["test_receipts"])
        self.assertNotIn("previous-0", self.data[STORE_KEY]["test_receipts"])
        self.assertEqual(self.data[STORE_KEY]["pending"], before_pending)
        self.assertEqual(self.data[unread.STORE_KEY], before_unread)
        self.assertEqual(self.data[STORE_KEY]["extra_config"], "preserved")
        self.assertEqual(self.device(identity)["last_reserved_seq"], 0)
        self.sender.assert_awaited_once()

    async def test_concurrent_reads_and_new_messages_during_test_delivery_are_preserved(self):
        self.register()
        self.put(1)

        async def update_other_state(sub, payload):
            unread.acknowledge(self.data, 11, "mimosuga", 1)
            self.put(2)
            self.data["other_writer"] = "preserved"
            return 201

        self.sender.side_effect = update_other_state
        await self.service.tick()
        self.assertEqual(self.data[STORE_KEY]["pending"]["11"]["event_id"], 2)
        self.assertEqual(self.data[unread.STORE_KEY]["scopes"]["11:mimosuga"]["_"]["read_id"], 1)
        self.assertEqual(self.data["other_writer"], "preserved")
        self.sender.assert_awaited_once()

    async def test_storage_failure_before_reservation_blocks_send_and_after_send_cannot_repeat(self):
        self.register()
        with patch.object(self.service, "save", side_effect=OSError("private path")):
            self.assertEqual((await self.service.tick())["status"], "storage_unavailable")
        self.sender.assert_not_awaited()
        original_save, writes = self.service.save, 0

        def fail_after_reserving(data):
            nonlocal writes
            writes += 1
            if writes == 2:
                raise OSError("private path")
            original_save(data)

        with patch.object(self.service, "save", side_effect=fail_after_reserving):
            self.assertEqual((await self.service.tick())["status"], "storage_unavailable")
        self.assertEqual((await self.restart().tick())["test_status"], "uncertain")
        self.sender.assert_awaited_once()


class WebPushForecastRequestTests(unittest.IsolatedAsyncioTestCase):
    make_service = WebPushServiceTests.make_service
    save = WebPushServiceTests.save
    register = WebPushServiceTests.register
    put = WebPushServiceTests.put
    device = WebPushServiceTests.device

    async def asyncSetUp(self):
        await WebPushServiceTests.asyncSetUp(self)
        self.now = datetime.fromisoformat("2026-11-02T12:00:00+01:00").timestamp()
        self.request_id = "forecast-request-one"
        self.expires_at = self.now + 3600
        self.forecast_date = "2026-11-03"
        self.chance = 23
        self.service = self.restart()

    def restart(self, **options):
        return self.make_service(**{
            "forecast_request_id": self.request_id, "forecast_expires_at": self.expires_at,
            "forecast_date": self.forecast_date, "forecast_chance": self.chance, **options})

    def receipt(self):
        return self.data[STORE_KEY]["forecast_receipts"][self.request_id]

    async def test_waits_then_reserves_before_await_sends_exact_payload_once_without_unread_changes(self):
        before = copy.deepcopy(self.data)
        with patch("web_push.logger") as log:
            self.assertEqual((await self.service.tick())["forecast_status"], "waiting")
            self.assertEqual((await self.restart().tick())["forecast_status"], "waiting")
            self.assertEqual(log.log.call_count, 1)
        self.sender.assert_not_awaited()
        identity = self.register()
        self.register("chrome", endpoint="https://fcm.googleapis.com/fcm/send/chrome")

        async def reserved(sub, payload):
            self.assertEqual(self.receipt()["status"], "sending")
            self.assertEqual(self.receipt()["device_id"], identity)
            self.assertEqual(self.device(identity)["last_reserved_seq"], 0)
            self.assertEqual(sub["endpoint"], subscription()["endpoint"])
            self.assertEqual(payload, {"web_push": 8030, "mutable": False, "notification": {
                "title": "Parte vacunológico de mañana",
                "body": "Martes 3 de noviembre: 23 % de probabilidad de visita. Bruma en el establo. La Vaca aún guarda sus sorpresas.",
                "navigate": "https://oficinacastori.es/castori/#inicio", "silent": False,
                "tag": "castori-vaca-forecast-2026-11-03"}, "kind": "vaca-forecast", "date": "2026-11-03", "chance": 23})
            self.data["concurrent_writer"] = {"keep": True}
            return 201

        self.sender.side_effect = reserved
        self.assertEqual((await self.service.tick())["forecast_status"], "sent")
        self.assertEqual((await self.restart().tick())["forecast_status"], "sent")
        self.sender.assert_awaited_once()
        self.assertEqual(self.receipt()["http_status"], 201)
        self.assertEqual(self.data["concurrent_writer"], {"keep": True})
        self.assertEqual(self.data["web_bridge"], before["web_bridge"])
        self.assertEqual(self.data[unread.STORE_KEY], before[unread.STORE_KEY])
        self.assertNotIn("test_receipts", self.data[STORE_KEY])

    async def test_only_sandra_valid_apple_is_eligible(self):
        self.register("chrome", endpoint="https://fcm.googleapis.com/fcm/send/chrome")
        self.register("firefox", endpoint="https://updates.push.services.mozilla.com/wpush/v2/firefox")
        invalid = self.register("expired", expirationTime=(self.now + 10) * 1000)
        self.data[STORE_KEY]["devices"]["22"] = {"other-account": {
            "subscription": subscription("owner"), "generation": "owner"}}
        self.now += 10
        self.assertEqual((await self.service.tick())["forecast_status"], "waiting")
        self.assertEqual(self.receipt()["apple_devices"], 0)
        self.sender.assert_not_awaited()
        self.register("valid")
        self.assertEqual((await self.service.tick())["forecast_status"], "sent")
        self.assertEqual(self.sender.call_args.args[0]["endpoint"], subscription("valid")["endpoint"])
        self.assertIn(invalid, self.data[STORE_KEY]["devices"]["11"])

    async def test_multiple_apple_devices_are_ambiguous_until_one_is_removed(self):
        self.register("one")
        self.register("two")
        self.assertEqual((await self.service.tick())["forecast_status"], "ambiguous")
        self.assertEqual((await self.restart().tick())["forecast_status"], "ambiguous")
        self.assertEqual(self.receipt()["apple_devices"], 2)
        self.sender.assert_not_awaited()
        self.service.unsubscribe(11, subscription("two")["endpoint"])
        self.assertEqual((await self.service.tick())["forecast_status"], "sent")
        self.sender.assert_awaited_once()

    async def test_expiry_is_capped_at_madrid_midnight_and_cannot_be_extended(self):
        self.expires_at = self.now + 7 * 86400
        self.service = self.restart()
        self.assertEqual((await self.service.tick())["forecast_status"], "waiting")
        midnight = datetime.fromisoformat("2026-11-03T00:00:00+01:00").timestamp()
        self.assertEqual(self.receipt()["expires_at"], midnight)
        self.assertLessEqual(self.receipt()["expires_at"] - self.now, 86400)
        self.now = midnight
        self.register()
        self.assertEqual((await self.restart().tick())["forecast_status"], "expired")
        self.now += 86400
        self.expires_at = self.now + 86400
        self.assertEqual((await self.restart().tick())["forecast_status"], "expired")
        self.sender.assert_not_awaited()

    async def test_tomorrow_calendar_in_madrid_including_year_end_and_dst(self):
        cases = (("2026-11-02T23:30:00+00:00", "2026-11-04"),
                 ("2026-12-31T12:00:00+01:00", "2027-01-01"),
                 ("2026-03-28T23:30:00+00:00", "2026-03-30"),
                 ("2026-10-24T22:30:00+00:00", "2026-10-26"))
        for index, (instant, target) in enumerate(cases):
            with self.subTest(instant=instant):
                self.now = datetime.fromisoformat(instant).timestamp()
                service = self.restart(forecast_request_id=f"calendar-{index}", forecast_date=target,
                                       forecast_expires_at=self.now + 3 * 86400)
                self.assertEqual((await service.tick())["forecast_status"], "waiting")
                receipt = self.data[STORE_KEY]["forecast_receipts"][f"calendar-{index}"]
                self.assertLessEqual(receipt["expires_at"] - self.now, 86400)
        self.sender.assert_not_awaited()

    async def test_non_tomorrow_and_expired_orders_are_terminal_without_sending(self):
        self.register()
        for index, target in enumerate(("2026-11-02", "2026-11-04", "2025-11-03")):
            with self.subTest(target=target):
                service = self.restart(forecast_request_id=f"bad-date-{index}", forecast_date=target)
                self.assertEqual((await service.tick())["forecast_status"], "expired")
        self.assertEqual((await self.restart(forecast_expires_at=self.now).tick())["forecast_status"], "expired")
        self.sender.assert_not_awaited()

    async def test_invalid_configuration_ignored_and_complete_forecast_env_is_not_test_env(self):
        for field, values in {
            "forecast_request_id": ("short", "private\nvalue"),
            "forecast_expires_at": ("nan", True, -1),
            "forecast_date": ("20261103", "2026-11-31", "2026-1-03"),
            "forecast_chance": (0, 100, True, 23.5, "23.0", "+23", " 23"),
        }.items():
            for value in values:
                with self.subTest(field=field, value=value):
                    service = self.restart(**{field: value})
                    self.assertIsNone(service.forecast_request)
                    self.assertNotIn("forecast_status", await service.tick())
        with patch.dict("os.environ", {"WEB_PUSH_FORECAST_REQUEST_ID": self.request_id,
                                      "WEB_PUSH_FORECAST_EXPIRES_AT": str(self.expires_at),
                                      "WEB_PUSH_FORECAST_DATE": self.forecast_date,
                                      "WEB_PUSH_FORECAST_CHANCE": "23"}):
            service = self.make_service()
        self.assertIsNone(service.test_request)
        self.assertEqual((await service.tick())["forecast_status"], "waiting")
        self.assertNotIn("test_receipts", self.data[STORE_KEY])
        self.sender.assert_not_awaited()

    async def test_same_request_content_cannot_change_after_waiting(self):
        self.assertEqual((await self.service.tick())["forecast_status"], "waiting")
        self.register()
        self.assertEqual((await self.restart(forecast_chance=99).tick())["forecast_status"], "uncertain")
        self.assertEqual(self.receipt()["chance"], 23)
        self.assertEqual((await self.restart().tick())["forecast_status"], "uncertain")
        self.sender.assert_not_awaited()

    async def test_only_known_provider_2xx_is_sent_and_uncertain_is_never_retried(self):
        self.register()
        cases = ((None, "uncertain", None), (403, "uncertain", 403), (500, "uncertain", 500),
                 (RuntimeError("PRIVATE PROVIDER BODY"), "uncertain", None),
                 (TimeoutError(), "uncertain", None), (204, "sent", 204))
        for index, (response, outcome, status) in enumerate(cases):
            with self.subTest(response=type(response).__name__):
                self.request_id = f"outcome-{index}"
                self.sender.reset_mock(side_effect=True)
                self.sender.side_effect = response if isinstance(response, Exception) else None
                self.sender.return_value = response
                with patch("web_push.logger") as log:
                    self.assertEqual((await self.restart().tick())["forecast_status"], outcome)
                    self.assertEqual((await self.restart().tick())["forecast_status"], outcome)
                    output = str(log.mock_calls)
                    for secret in (PRIVATE, subscription()["endpoint"], "PRIVATE PROVIDER BODY", "La Vaca"):
                        self.assertNotIn(secret, output)
                self.assertEqual(self.receipt()["http_status"], status)
                self.sender.assert_awaited_once()

    async def test_cancelled_delivery_is_reserved_and_restart_marks_uncertain(self):
        self.register()
        self.sender.side_effect = asyncio.CancelledError
        with self.assertRaises(asyncio.CancelledError):
            await self.service.tick()
        self.assertEqual(self.receipt()["status"], "sending")
        self.assertEqual((await self.restart().tick())["forecast_status"], "uncertain")
        self.sender.assert_awaited_once()

    async def test_gone_provider_expires_device_but_preserves_concurrent_renewal(self):
        identity = self.register()

        async def renew(sub, payload):
            replacement = subscription(keys={"p256dh": PUBLIC, "auth": b64(bytes(range(1, 17)))})
            self.service.subscribe(11, replacement)
            return 410

        self.sender.side_effect = renew
        self.assertEqual((await self.service.tick())["forecast_status"], "expired")
        self.assertIn(identity, self.data[STORE_KEY]["devices"]["11"])
        self.assertEqual(self.receipt()["http_status"], 410)
        self.assertEqual((await self.restart().tick())["forecast_status"], "expired")
        self.sender.assert_awaited_once()

    async def test_storage_failure_cannot_send_unreserved_or_repeat_after_success(self):
        self.register()
        with patch.object(self.service, "save", side_effect=OSError("private path")):
            self.assertEqual((await self.service.tick())["status"], "storage_unavailable")
        self.sender.assert_not_awaited()
        original_save, writes = self.service.save, 0

        def fail_after_reserving(data):
            nonlocal writes
            writes += 1
            if writes == 2:
                raise OSError("private path")
            original_save(data)

        with patch.object(self.service, "save", side_effect=fail_after_reserving):
            self.assertEqual((await self.service.tick())["status"], "storage_unavailable")
        self.assertEqual((await self.restart().tick())["forecast_status"], "uncertain")
        self.sender.assert_awaited_once()

    async def test_actor_guard_and_missing_vapid_cannot_send(self):
        self.register()
        for actors in ({"sandra": None, "owner": 22}, {"sandra": 11, "owner": 11}):
            with patch.dict(self.actors, actors):
                self.assertEqual((await self.restart().tick())["forecast_status"], "unavailable")
        service = self.restart(private_key="")
        with patch("web_push.logger") as log:
            self.assertEqual((await service.tick())["status"], "unavailable")
            self.assertEqual((await service.tick())["forecast_status"], "unavailable")
            self.assertEqual(log.log.call_count, 1)
            self.assertIn("configuration", str(log.log.call_args))
            self.assertIn(self.request_id, str(log.log.call_args))
        self.sender.assert_not_awaited()
        self.assertNotIn("forecast_receipts", self.data[STORE_KEY])

    def test_sky_thresholds_match_ui_and_spanish_dates_are_locale_independent(self):
        for chance, sky in ((1, "Bruma en el establo"), (29, "Bruma en el establo"),
                            (30, "Cascabeles lejanos"), (49, "Cascabeles lejanos"),
                            (50, "Huellas en la nieve"), (69, "Huellas en la nieve"),
                            (70, "Magia muy cerca"), (99, "Magia muy cerca")):
            self.assertIn(sky, _forecast_payload("2026-11-03", chance)["notification"]["body"])
        self.assertTrue(_forecast_payload("2027-01-01", 23)["notification"]["body"].startswith("Viernes 1 de enero:"))

    def test_provider_topic_and_ttl_are_bounded_at_madrid_midnight(self):
        now = datetime.fromisoformat("2026-11-02T23:59:00+01:00").timestamp()
        payload = _forecast_payload("2026-11-03", 23)
        with patch("web_push.time.time", return_value=now), patch("web_push._PushTransport") as transport, \
                patch("pywebpush.webpush", return_value=SimpleNamespace(status_code=201)) as send:
            self.assertEqual(_post_webpush(subscription(), payload, PRIVATE, "https://oficinacastori.es"), 201)
            self.assertEqual(send.call_args.kwargs["ttl"], 60)
            self.assertEqual(send.call_args.kwargs["headers"]["Topic"], "castori-vaca-forecast-2026-11-03")
            transport.return_value.close.assert_called_once()
        with patch("web_push.time.time", return_value=now + 60), patch("pywebpush.webpush") as send:
            with self.assertRaises(WebPushError):
                _post_webpush(subscription(), payload, PRIVATE, "https://oficinacastori.es")
            send.assert_not_called()


class WebPushArrivalRequestTests(unittest.IsolatedAsyncioTestCase):
    make_service = WebPushServiceTests.make_service
    save = WebPushServiceTests.save
    register = WebPushServiceTests.register
    put = WebPushServiceTests.put
    device = WebPushServiceTests.device

    async def asyncSetUp(self):
        await WebPushServiceTests.asyncSetUp(self)
        self.request_id = "arrival-request-one"
        self.expires_at = self.now + 1800
        self.service = self.restart()

    def restart(self, **options):
        return self.make_service(**{"arrival_request_id": self.request_id,
                                    "arrival_expires_at": self.expires_at, **options})

    def receipt(self):
        return self.data[STORE_KEY]["arrival_receipts"][self.request_id]

    async def test_radar_anomaly_requires_an_explicit_order_and_keeps_the_old_receipt(self):
        self.now = datetime.fromisoformat('2026-12-23T21:15:00+01:00').timestamp()
        identity = self.register()
        self.register("desktop", endpoint="https://fcm.googleapis.com/fcm/send/desktop")
        previous = {"status": "sent", "http_status": 201}
        self.data[STORE_KEY]["arrival_receipts"] = {self.request_id: previous}
        before = copy.deepcopy(self.data)
        self.assertEqual((await self.restart().tick())["arrival_status"], "sent")
        self.sender.assert_not_awaited()
        with patch.dict("os.environ", {"WEB_PUSH_ARRIVAL_REQUEST_ID": "anomalia-radar-20261223",
                                      "WEB_PUSH_ARRIVAL_EXPIRES_AT": str(self.now + 3600)}):
            self.assertEqual((await self.make_service().tick())["arrival_status"], "sent")
            self.assertEqual((await self.make_service().tick())["arrival_status"], "sent")
        self.sender.assert_awaited_once()
        sub, payload = self.sender.await_args.args
        self.assertEqual(sub["endpoint"], subscription()["endpoint"])
        self.assertEqual(payload, {"web_push": 8030, "mutable": False, "notification": {
            "title": "🚨 Anomalía en el radar de pezuñas",
            "body": "Patita, la Vaca cae en picado y los Patitos Anunciadores han tomado los mandos. ¡Abre el radar! 🐮",
            "navigate": "https://oficinacastori.es/castori/#radar", "silent": False,
            "tag": "castori-radar-anomalia"}, "kind": "vaca-arrival", "variant": "radar-anomaly"})
        self.assertEqual(self.receipt(), previous)
        self.assertEqual(self.data[STORE_KEY]["arrival_receipts"][RADAR_ORDER]["device_id"], identity)
        for key in ("web_bridge", unread.STORE_KEY):
            self.assertEqual(self.data[key], before[key])

    async def test_radar_anomaly_never_broadcasts_and_expires_at_madrid_midnight(self):
        self.request_id = RADAR_ORDER
        end = datetime.fromisoformat('2026-12-25T00:00:00+01:00').timestamp()
        self.now, self.expires_at = end - 120, end + 3600
        self.assertEqual((await self.restart().tick())["arrival_status"], "waiting")
        self.assertEqual(self.receipt()["expires_at"], end)
        self.register("one")
        self.register("two")
        self.assertEqual((await self.restart().tick())["arrival_status"], "ambiguous")
        self.service.unsubscribe(11, subscription("two")["endpoint"])
        self.now = end
        self.assertEqual((await self.restart().tick())["arrival_status"], "expired")
        self.sender.assert_not_awaited()

    def test_radar_transport_uses_a_separate_topic_with_a_bounded_lifetime(self):
        now = datetime.fromisoformat('2026-12-23T21:15:00+01:00').timestamp()
        with patch("web_push.time.time", return_value=now), patch("web_push._PushTransport"), \
                patch("pywebpush.webpush", return_value=SimpleNamespace(status_code=201)) as send:
            _post_webpush(subscription(), _arrival_payload(RADAR_ORDER), PRIVATE, "https://oficinacastori.es",
                          expires_at=now + 1800)
            self.assertEqual(send.call_args.kwargs["headers"]["Topic"], RADAR_TAG)
            self.assertEqual(send.call_args.kwargs["ttl"], 1800)

    async def test_exact_notice_reserved_before_await_sent_once_and_independent_of_message_history(self):
        identity = self.register()
        self.register("chrome", endpoint="https://fcm.googleapis.com/fcm/send/chrome")
        self.put(1)
        self.data[STORE_KEY]["test_receipts"] = {"older-test": {"status": "sent"}}
        self.data[STORE_KEY]["forecast_receipts"] = {"older-forecast": {"status": "expired"}}
        before = copy.deepcopy(self.data)

        async def reserved(sub, payload):
            self.assertEqual(self.receipt()["status"], "sending")
            self.assertEqual(self.receipt()["device_id"], identity)
            self.assertEqual(self.device(identity)["last_reserved_seq"], 0)
            self.assertEqual(sub["endpoint"], subscription()["endpoint"])
            self.assertEqual(payload, {"web_push": 8030, "mutable": False, "notification": {
                "title": "🐮 Tienes un mensaje de la Vaca",
                "body": "Patita, hay algo MUUUY importante que tienes que ver. Entra en Casa Tosico y abre el mensaje de la Vaca. ✨",
                "navigate": "https://oficinacastori.es/castori/#inicio", "silent": False,
                "tag": "castori-vaca-arrival-2026-11"}, "kind": "vaca-arrival"})
            self.data["concurrent_writer"] = True
            return 201

        self.sender.side_effect = reserved
        self.assertEqual((await self.service.tick())["arrival_status"], "sent")
        self.assertEqual((await self.restart().tick())["arrival_status"], "sent")
        self.sender.assert_awaited_once()
        self.assertEqual(self.receipt()["http_status"], 201)
        self.assertTrue(self.data["concurrent_writer"])
        for key in ("web_bridge", unread.STORE_KEY):
            self.assertEqual(self.data[key], before[key])
        for key in ("pending", "test_receipts", "forecast_receipts"):
            self.assertEqual(self.data[STORE_KEY][key], before[STORE_KEY][key])

    async def test_no_valid_sandra_apple_waits_and_multiple_apple_devices_are_ambiguous(self):
        self.register("chrome", endpoint="https://fcm.googleapis.com/fcm/send/chrome")
        self.register("expired", expirationTime=(self.now + 1) * 1000)
        self.data[STORE_KEY]["devices"]["22"] = {"owner": {"subscription": subscription("owner")}}
        self.now += 1
        with patch("web_push.logger") as log:
            self.assertEqual((await self.service.tick())["arrival_status"], "waiting")
            self.assertEqual((await self.service.tick())["arrival_status"], "waiting")
            self.assertEqual(log.log.call_count, 1)
        self.assertEqual(self.receipt()["apple_devices"], 0)
        self.register("first")
        self.register("second")
        self.assertEqual((await self.service.tick())["arrival_status"], "ambiguous")
        self.assertEqual((await self.restart().tick())["arrival_status"], "ambiguous")
        self.assertEqual(self.receipt()["apple_devices"], 2)
        self.sender.assert_not_awaited()
        self.service.unsubscribe(11, subscription("second")["endpoint"])
        self.assertEqual((await self.service.tick())["arrival_status"], "sent")
        self.assertEqual(self.sender.call_args.args[0]["endpoint"], subscription("first")["endpoint"])

    async def test_expiry_is_capped_to_24_hours_and_same_request_cannot_extend_or_rearm_it(self):
        original = self.now
        self.expires_at = original + 7 * 86400
        self.assertEqual((await self.restart().tick())["arrival_status"], "waiting")
        self.assertEqual(self.receipt()["expires_at"], original + 86400)
        self.now += 3600
        self.assertEqual((await self.restart().tick())["arrival_status"], "waiting")
        self.assertEqual(self.receipt()["expires_at"], original + 86400)
        self.now = original + 86400
        self.register()
        self.assertEqual((await self.restart().tick())["arrival_status"], "expired")
        self.expires_at = self.now + 86400
        self.assertEqual((await self.restart().tick())["arrival_status"], "expired")
        self.sender.assert_not_awaited()

    async def test_invalid_or_absent_order_does_nothing_and_arrival_environment_is_independent(self):
        self.register()
        self.assertIsNone(self.make_service().arrival_request)
        for options in ({"arrival_request_id": "short"}, {"arrival_request_id": "private\nvalue"},
                        {"arrival_expires_at": "nan"}, {"arrival_expires_at": True}, {"arrival_expires_at": -1}):
            service = self.restart(**options)
            self.assertIsNone(service.arrival_request)
            self.assertNotIn("arrival_status", await service.tick())
        self.sender.assert_not_awaited()
        self.assertNotIn("arrival_receipts", self.data[STORE_KEY])
        with patch.dict("os.environ", {"WEB_PUSH_ARRIVAL_REQUEST_ID": self.request_id,
                                      "WEB_PUSH_ARRIVAL_EXPIRES_AT": str(self.expires_at)}):
            service = self.make_service()
        self.assertIsNone(service.test_request)
        self.assertIsNone(service.forecast_request)
        self.assertEqual((await service.tick())["arrival_status"], "sent")
        self.assertNotIn("test_receipts", self.data[STORE_KEY])
        self.assertNotIn("forecast_receipts", self.data[STORE_KEY])

    async def test_unavailable_identity_or_configuration_logs_once_and_cannot_send(self):
        self.register()
        for actors in ({"sandra": None, "owner": 22}, {"sandra": 11, "owner": 11}):
            with patch.dict(self.actors, actors), patch("web_push.logger") as log:
                service = self.restart()
                self.assertEqual((await service.tick())["arrival_status"], "unavailable")
                self.assertEqual((await service.tick())["arrival_status"], "unavailable")
                self.assertEqual(log.log.call_count, 1)
                self.assertIn("identity", str(log.log.call_args))
        service = self.restart(private_key="")
        with patch("web_push.logger") as log:
            self.assertEqual((await service.tick())["arrival_status"], "unavailable")
            self.assertEqual((await service.tick())["arrival_status"], "unavailable")
            self.assertEqual(log.log.call_count, 1)
            self.assertIn("configuration", str(log.log.call_args))
        self.sender.assert_not_awaited()
        self.assertNotIn("arrival_receipts", self.data[STORE_KEY])

    async def test_unknown_http_errors_and_timeouts_are_terminal_uncertain_without_secret_logs(self):
        self.register()
        for index, response in enumerate((None, 403, 500, RuntimeError("PRIVATE PROVIDER BODY"))):
            self.request_id = f"arrival-outcome-{index}"
            self.sender.reset_mock(side_effect=True)
            self.sender.side_effect = response if isinstance(response, Exception) else None
            self.sender.return_value = response
            with patch("web_push.logger") as log:
                self.assertEqual((await self.restart().tick())["arrival_status"], "uncertain")
                self.assertEqual((await self.restart().tick())["arrival_status"], "uncertain")
                output = str(log.mock_calls)
                for secret in (PRIVATE, subscription()["endpoint"], "PRIVATE PROVIDER BODY", "MUUUY", "Patita"):
                    self.assertNotIn(secret, output)
            self.sender.assert_awaited_once()
            self.assertEqual(self.receipt()["http_status"], response if type(response) is int else None)
        self.request_id = "arrival-timeout"
        self.sender.reset_mock(side_effect=True)

        async def stalled(*args):
            await asyncio.Future()

        self.sender.side_effect = stalled
        with patch("web_push.SEND_TIMEOUT_SECONDS", .001):
            self.assertEqual((await self.restart().tick())["arrival_status"], "uncertain")
        self.assertEqual((await self.restart().tick())["arrival_status"], "uncertain")
        self.sender.assert_awaited_once()

    async def test_cancelled_attempt_remains_reserved_and_restart_never_retries(self):
        self.register()
        self.sender.side_effect = asyncio.CancelledError
        with self.assertRaises(asyncio.CancelledError):
            await self.service.tick()
        self.assertEqual(self.receipt()["status"], "sending")
        self.assertEqual((await self.restart().tick())["arrival_status"], "uncertain")
        self.assertEqual(self.receipt()["reason"], "interrupted")
        self.sender.assert_awaited_once()

    async def test_provider_404_prunes_but_410_cannot_remove_a_concurrent_subscription_renewal(self):
        identity = self.register()
        self.sender.return_value = 404
        self.assertEqual((await self.service.tick())["arrival_status"], "expired")
        self.assertEqual(self.receipt()["http_status"], 404)
        self.assertNotIn(identity, self.data[STORE_KEY]["devices"]["11"])
        self.assertEqual((await self.restart().tick())["arrival_status"], "expired")
        self.sender.assert_awaited_once()
        self.request_id = "arrival-renewal"
        identity = self.register()

        async def renewal(*args):
            self.service.subscribe(11, subscription(keys={"p256dh": PUBLIC, "auth": b64(bytes(range(1, 17)))}))
            return 410

        self.sender.side_effect = renewal
        self.assertEqual((await self.restart().tick())["arrival_status"], "expired")
        self.assertIn(identity, self.data[STORE_KEY]["devices"]["11"])
        self.assertEqual(self.receipt()["http_status"], 410)

    async def test_storage_failure_cannot_send_unreserved_or_retry_after_success(self):
        self.register()
        with patch.object(self.service, "save", side_effect=OSError("private path")):
            self.assertEqual((await self.service.tick())["status"], "storage_unavailable")
        self.sender.assert_not_awaited()
        original_save, writes = self.service.save, 0

        def fail_after_reserving(data):
            nonlocal writes
            writes += 1
            if writes == 2:
                raise OSError("private path")
            original_save(data)

        with patch.object(self.service, "save", side_effect=fail_after_reserving):
            self.assertEqual((await self.service.tick())["status"], "storage_unavailable")
        self.assertEqual((await self.restart().tick())["arrival_status"], "uncertain")
        self.sender.assert_awaited_once()

    def test_transport_uses_fixed_arrival_topic_and_ttl_with_declarative_payload(self):
        payload = _arrival_payload()
        with patch("web_push.time.time", return_value=self.now), patch("web_push._PushTransport") as transport, \
                patch("pywebpush.webpush", return_value=SimpleNamespace(status_code=201)) as send:
            self.assertEqual(_post_webpush(subscription(), payload, PRIVATE, "https://oficinacastori.es",
                                           expires_at=self.now + 1800), 201)
            self.assertEqual(send.call_args.kwargs["headers"]["Topic"], ARRIVAL_TAG)
            self.assertEqual(send.call_args.kwargs["ttl"], 1800)
            self.assertEqual(json.loads(send.call_args.kwargs["data"]), payload)
            transport.return_value.close.assert_called_once()

    def test_arrival_transport_recomputes_remaining_ttl_and_never_posts_an_expired_order(self):
        payload = _arrival_payload()
        with patch("web_push.time.time", return_value=self.now + 10.5), patch("web_push._PushTransport"), \
                patch("pywebpush.webpush", return_value=SimpleNamespace(status_code=201)) as send:
            _post_webpush(subscription(), payload, PRIVATE, "https://oficinacastori.es", expires_at=self.now + 1800)
            self.assertEqual(send.call_args.kwargs["ttl"], 1789)
            _post_webpush(subscription(), payload, PRIVATE, "https://oficinacastori.es", expires_at=self.now + 86400)
            self.assertEqual(send.call_args.kwargs["ttl"], 3600)
            send.reset_mock()
            for expiry in (None, self.now, self.now + 10.9):
                with self.subTest(expiry=expiry), self.assertRaises(WebPushError):
                    _post_webpush(subscription(), payload, PRIVATE, "https://oficinacastori.es", expires_at=expiry)
            send.assert_not_called()

    async def test_arrival_order_passes_expiry_to_transport_outside_the_encrypted_payload(self):
        self.register()
        self.service.send = None
        with patch("web_push._post_webpush", return_value=201) as post:
            self.assertEqual((await self.service.tick())["arrival_status"], "sent")
        self.assertEqual(post.call_args.kwargs["expires_at"], self.expires_at)
        self.assertEqual(post.call_args.args[1], _arrival_payload())


if __name__ == "__main__":
    unittest.main()
