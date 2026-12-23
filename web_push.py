"""Durable, generic Web Push for Sandra's authenticated office devices.

All DATA_FILE transactions are synchronous on the application's single event
loop. Call enqueue within the same save as unread.record and the inbox event.
Delivery reserves a sequence before awaiting: outcomes left uncertain are not
replayed. This intentionally provides at-most-once attempts, not guaranteed
delivery. Endpoint capabilities and encryption keys never enter log messages.
An optional, expiring WEB_PUSH_TEST_REQUEST_ID order follows the same durable
reservation rule, independently of message queues and read cursors.
WEB_PUSH_FORECAST_REQUEST_ID separately authorizes one tomorrow forecast for
Sandra's single valid Apple subscription, expiring no later than Madrid midnight.
WEB_PUSH_ARRIVAL_REQUEST_ID separately authorizes the fixed arrival-message
notice, with its own expiring receipt and the same single-Apple-device rule.
The exact radar anomaly order uses a separate receipt in this queue. Only the
operator can arm it after publication. A normal deployment cannot send it.
"""

import asyncio
import base64
import copy
import hashlib
import importlib.util
import json
import logging
import math
import os
import re
import time
from datetime import date, datetime, time as day_time, timedelta
from urllib.parse import urlsplit
from zoneinfo import ZoneInfo

import unread_notifications as unread


logger = logging.getLogger("control-castora.web_push")
STORE_KEY = "web_push"
MAX_DEVICES = 16
MAX_TEST_RECEIPTS = 8
MAX_EVENT_AGE = 24 * 60 * 60
MAX_DEBOUNCE_SECONDS = 10
SEND_TIMEOUT_SECONDS = 15
NETWORK_TIMEOUT = (4, 8)
PUSH_TTL = 60 * 60
TITLE = "Oficina Castori"
BODY = "Hay mensajes nuevos en Oficina Castori"
TAG = "castori-new-messages"
TEST_TAG = "castori-test"
TEST_BODY = "Esta es una notificación de prueba de Oficina Castori."
ARRIVAL_TAG = "castori-vaca-arrival-2026-11"
RADAR_ORDER = "anomalia-radar-20261223"
RADAR_TAG = "castori-radar-anomalia"
_EXACT_HOSTS = frozenset(("fcm.googleapis.com", "updates.push.services.mozilla.com"))
_DOMAIN_LABEL = re.compile(r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\Z")
_TEST_REQUEST_ID = re.compile(r"[A-Za-z0-9_-]{8,64}\Z")
_MADRID = ZoneInfo("Europe/Madrid")
_RADAR_START = datetime(2026, 12, 23, tzinfo=_MADRID).timestamp()
_RADAR_END = datetime(2026, 12, 25, tzinfo=_MADRID).timestamp()
_FORECAST_URL = "https://oficinacastori.es/castori/#inicio"


class WebPushError(RuntimeError):
    def __init__(self, code, status=400):
        self.code, self.status = code, status
        super().__init__(code)


def _positive(value):
    return type(value) is int and value > 0


def _number(value):
    try:
        return type(value) in (int, float) and math.isfinite(value)
    except OverflowError:
        return False


def _test_request(request_id, expires_at):
    if not isinstance(request_id, str) or not _TEST_REQUEST_ID.fullmatch(request_id):
        return None
    try:
        if type(expires_at) not in (str, int, float):
            return None
        expiry = float(expires_at)
    except (ValueError, OverflowError):
        return None
    return (request_id, expiry) if _number(expiry) and expiry > 0 else None


def _test_receipts(state):
    if not isinstance(state.get("test_receipts"), dict):
        state["test_receipts"] = {}
    return state["test_receipts"]


def _forecast_request(request_id, expires_at, forecast_date, chance):
    order = _test_request(request_id, expires_at)
    if order is None or not isinstance(forecast_date, str):
        return None
    try:
        parsed = date.fromisoformat(forecast_date)
        if parsed.isoformat() != forecast_date:
            return None
    except ValueError:
        return None
    if type(chance) is str and re.fullmatch(r"[1-9][0-9]?", chance):
        chance = int(chance)
    if type(chance) is not int or not 1 <= chance <= 99:
        return None
    return (*order, forecast_date, chance)


def _forecast_receipts(state):
    if not isinstance(state.get("forecast_receipts"), dict):
        state["forecast_receipts"] = {}
    return state["forecast_receipts"]


def _forecast_payload(forecast_date, chance):
    target = date.fromisoformat(forecast_date)
    weekdays = ("Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo")
    months = ("enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto",
              "septiembre", "octubre", "noviembre", "diciembre")
    sky = ("Bruma en el establo" if chance < 30 else "Cascabeles lejanos" if chance < 50
           else "Huellas en la nieve" if chance < 70 else "Magia muy cerca")
    body = (f"{weekdays[target.weekday()]} {target.day} de {months[target.month - 1]}: "
            f"{chance} % de probabilidad de visita. {sky}. La Vaca aún guarda sus sorpresas.")
    return {"web_push": 8030, "mutable": False, "notification": {
        "title": "Parte vacunológico de mañana", "body": body, "navigate": _FORECAST_URL,
        "silent": False, "tag": "castori-vaca-forecast-" + forecast_date},
        "kind": "vaca-forecast", "date": forecast_date, "chance": chance}


def _log_forecast(request_id, receipt):
    # Only bounded operator metadata; never subscription URLs, keys or payloads.
    logger.log(logging.WARNING if receipt["status"] == "uncertain" else logging.INFO,
               "Web Push forecast request=%s status=%s date=%s chance=%s apple_devices=%s http_status=%s reason=%s",
               request_id, receipt["status"], receipt.get("date"), receipt.get("chance"),
               receipt.get("apple_devices", 0), receipt.get("http_status"), receipt.get("reason"))


def _arrival_receipts(state):
    if not isinstance(state.get("arrival_receipts"), dict):
        state["arrival_receipts"] = {}
    return state["arrival_receipts"]


def _arrival_payload(request_id=None):
    if request_id == RADAR_ORDER:
        # Older non-declarative workers already know this kind. They open
        # the home alert without treating it as an unread conversation.
        return {"web_push": 8030, "mutable": False, "notification": {
            "title": "🚨 Anomalía en el radar de pezuñas",
            "body": "Patita, la Vaca cae en picado y los Patitos Anunciadores han tomado los mandos. ¡Abre el radar! 🐮",
            "navigate": "https://oficinacastori.es/castori/#radar", "silent": False, "tag": RADAR_TAG},
            "kind": "vaca-arrival", "variant": "radar-anomaly"}
    return {"web_push": 8030, "mutable": False, "notification": {
        "title": "🐮 Tienes un mensaje de la Vaca",
        "body": "Patita, hay algo MUUUY importante que tienes que ver. Entra en Casa Tosico y abre el mensaje de la Vaca. ✨",
        "navigate": "https://oficinacastori.es/castori/#inicio", "silent": False, "tag": ARRIVAL_TAG},
        "kind": "vaca-arrival"}


def _log_arrival(request_id, receipt):
    logger.log(logging.WARNING if receipt["status"] == "uncertain" else logging.INFO,
               "Web Push arrival request=%s status=%s apple_devices=%s http_status=%s reason=%s",
               request_id, receipt["status"], receipt.get("apple_devices", 0),
               receipt.get("http_status"), receipt.get("reason"))


def _prune_test_receipts(receipts, keep):
    others = sorted((key for key in receipts if key != keep),
                    key=lambda key: (receipts[key].get("created_at", 0)
                                     if isinstance(receipts[key], dict) and _number(receipts[key].get("created_at")) else 0,
                                     str(key)))
    for key in others[:max(0, len(receipts) - MAX_TEST_RECEIPTS)]:
        del receipts[key]


def _decode_key(value, size=None):
    if not isinstance(value, str) or not 1 <= len(value) <= 2048:
        raise ValueError("Invalid key")
    if not re.fullmatch(r"[A-Za-z0-9_-]+={0,2}", value):
        raise ValueError("Invalid key")
    raw = base64.b64decode(value + "=" * (-len(value) % 4), altchars=b"-_", validate=True)
    if size is not None and len(raw) != size:
        raise ValueError("Invalid key")
    return raw


def _encode_key(raw):
    return base64.urlsafe_b64encode(raw).decode("ascii").rstrip("=")


def validate_endpoint(endpoint):
    """Accept only known browser push providers, never arbitrary destinations."""
    if (not isinstance(endpoint, str) or not 1 <= len(endpoint) <= 2048
            or not endpoint.isascii() or any(ord(char) <= 32 or ord(char) == 127 for char in endpoint)
            or "\\" in endpoint):
        raise WebPushError("invalid_subscription")
    try:
        address = urlsplit(endpoint)
        host = address.hostname or ""
        valid_host = host in _EXACT_HOSTS or host == "push.apple.com" or host.endswith(".push.apple.com")
        if (address.scheme != "https" or not valid_host or address.username is not None
                or address.password is not None or address.port is not None or address.fragment
                or address.netloc.lower() != host or not address.path.startswith("/")
                or not all(_DOMAIN_LABEL.fullmatch(label) for label in host.split("."))):
            raise ValueError("Invalid endpoint")
    except ValueError:
        raise WebPushError("invalid_subscription") from None
    return endpoint


def validate_subscription(subscription, now):
    if not isinstance(subscription, dict) or subscription.get("userVisibleOnly") is not True:
        raise WebPushError("invalid_subscription")
    if subscription.get("contentEncoding", "aes128gcm") != "aes128gcm":
        raise WebPushError("invalid_subscription")
    endpoint = validate_endpoint(subscription.get("endpoint"))
    keys = subscription.get("keys")
    try:
        if not isinstance(keys, dict):
            raise ValueError("Invalid keys")
        point, auth = _decode_key(keys.get("p256dh"), 65), _decode_key(keys.get("auth"), 16)
        if point[0] != 4:
            raise ValueError("Invalid point")
        from cryptography.hazmat.primitives.asymmetric import ec
        ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), point)
    except (ValueError, TypeError):
        raise WebPushError("invalid_subscription") from None
    expiration = subscription.get("expirationTime")
    if expiration is not None and (not _number(expiration) or expiration <= now * 1000):
        raise WebPushError("invalid_subscription")
    return {"endpoint": endpoint, "keys": {"p256dh": _encode_key(point), "auth": _encode_key(auth)},
            "expirationTime": expiration, "userVisibleOnly": True, "contentEncoding": "aes128gcm"}


def _device_id(endpoint):
    return hashlib.sha256(endpoint.encode("ascii")).hexdigest()[:16]


def _generation(subscription):
    return hashlib.sha256(json.dumps(subscription, sort_keys=True).encode("ascii")).hexdigest()[:24]


def _state(data):
    current = data.get(STORE_KEY)
    if not isinstance(current, dict) or current.get("version") != 1:
        current = data[STORE_KEY] = {"version": 1, "devices": {}, "pending": {}, "last_enqueued": {}}
    for key in ("devices", "pending", "last_enqueued"):
        if not isinstance(current.get(key), dict):
            current[key] = {}
    return current


def _baseline(data, chat_id):
    values = [data.get("web_bridge", {}).get("sequence", 0)]
    for animal in unread.ANIMALS:
        scopes = data.get(unread.STORE_KEY, {}).get("scopes", {}).get(f"{chat_id}:{animal}", {})
        values.extend(item.get("latest_id", 0) for item in scopes.values() if isinstance(item, dict))
    return max((value for value in values if _positive(value)), default=0)


def _unread_count(data, chat_id, items):
    # The ledger's summary also handles retained consultations and trimmed feeds.
    summary = getattr(unread, "summary", None)
    if summary is not None:
        count = summary(data, chat_id).get("total_messages", 0)
        if type(count) is int and count >= 0:
            return count
    return len(items)


def _payload(data, chat_id, items, eligible):
    animal = max(eligible, key=lambda item: item["event_id"])["animal"]
    fragment = "carta/vaca" if animal == "vaca" else f"chat/{animal}"
    return {"title": TITLE, "body": BODY, "tag": TAG,
            "unread_count": _unread_count(data, chat_id, items),
            "url": "/castori/#" + fragment}


def _recent_item(data, chat_id, item, now):
    scope = f"{chat_id}:{item['animal']}"
    sub = item.get("consultation_id") or unread.DEFAULT_SCOPE
    entry = data.get(unread.STORE_KEY, {}).get("scopes", {}).get(scope, {}).get(sub, {})
    stamp = entry.get("latest_at") if entry.get("latest_id") == item["event_id"] else None
    if stamp is None:
        stamp = next((event.get("timestamp") for event in data.get("web_bridge", {}).get("inboxes", {}).get(scope, [])
                      if event.get("id") == item["event_id"] and event.get("role") == "assistant"), None)
    return _number(stamp) and now - MAX_EVENT_AGE < stamp <= now + 60


class _PushTransport:
    """The encryption library's HTTP adapter: no redirects or environment proxy."""
    def __init__(self, endpoint, session=None):
        self.endpoint = validate_endpoint(endpoint)
        if session is None:
            import requests
            session = requests.Session()
        self.session = session
        self.session.trust_env = False

    def post(self, url, **kwargs):
        if url != self.endpoint:
            raise WebPushError("invalid_subscription")
        validate_endpoint(url)
        kwargs["allow_redirects"] = False
        kwargs["timeout"] = NETWORK_TIMEOUT
        kwargs["verify"] = True
        return self.session.post(url, **kwargs)

    def close(self):
        self.session.close()


def _post_webpush(subscription, payload, private_key, subject, *, expires_at=None):
    from py_vapid import Vapid
    from pywebpush import webpush

    # Parse the key explicitly; never let a configured string be treated as a
    # filesystem path by the library. No key is generated at runtime.
    ttl = PUSH_TTL
    topic = TEST_TAG if payload.get("kind") == "test" else TAG
    if payload.get("kind") == "vaca-forecast":
        target = date.fromisoformat(payload["date"])
        deadline = datetime.combine(target, day_time.min, _MADRID).timestamp()
        ttl = min(PUSH_TTL, int(deadline - time.time()))
        if ttl < 1:
            raise WebPushError("forecast_expired")
        topic = "castori-vaca-forecast-" + target.isoformat()
    elif payload.get("kind") == "vaca-arrival":
        topic = RADAR_TAG if payload.get("variant") == "radar-anomaly" else ARRIVAL_TAG
        if not _number(expires_at):
            raise WebPushError("arrival_expired")
        ttl = min(PUSH_TTL, int(expires_at - time.time()))
        if ttl < 1:
            raise WebPushError("arrival_expired")
    vapid = Vapid.from_string(private_key)
    transport = _PushTransport(subscription["endpoint"])
    try:
        response = webpush(
            subscription_info={"endpoint": subscription["endpoint"], "keys": subscription["keys"]},
            data=json.dumps(payload, ensure_ascii=False, separators=(",", ":")),
            vapid_private_key=vapid, vapid_claims={"sub": subject},
            content_encoding="aes128gcm", timeout=NETWORK_TIMEOUT, ttl=ttl,
            headers={"Urgency": "normal", "Topic": topic}, requests_session=transport, verbose=False,
        )
        return getattr(response, "status_code", None)
    finally:
        transport.close()


def _http_status(value):
    if type(value) is int:
        return value
    for obj in (value, getattr(value, "response", None)):
        for field in ("status_code", "status"):
            code = getattr(obj, field, None)
            if type(code) is int:
                return code
    return None


class WebPushService:
    def __init__(self, load_data, save_data, resolve_actor, *, send=None, clock=time.time,
                 debounce_seconds=2.5, private_key=None, public_key=None, subject=None,
                 test_request_id=None, test_expires_at=None, forecast_request_id=None,
                 forecast_expires_at=None, forecast_date=None, forecast_chance=None,
                 arrival_request_id=None, arrival_expires_at=None):
        self.load, self.save, self.resolve_actor = load_data, save_data, resolve_actor
        self.clock, self.send = clock, send
        self.debounce_seconds = min(max(float(debounce_seconds), 0), MAX_DEBOUNCE_SECONDS)
        self.private_key = private_key if private_key is not None else os.getenv("WEB_PUSH_VAPID_PRIVATE_KEY", "")
        self.public_key = public_key if public_key is not None else os.getenv("WEB_PUSH_VAPID_PUBLIC_KEY", "")
        self.subject = subject if subject is not None else os.getenv("WEB_PUSH_SUBJECT", "https://oficinacastori.es")
        self.test_request = _test_request(
            test_request_id if test_request_id is not None else os.getenv("WEB_PUSH_TEST_REQUEST_ID", ""),
            test_expires_at if test_expires_at is not None else os.getenv("WEB_PUSH_TEST_EXPIRES_AT", ""))
        self.forecast_request = _forecast_request(
            forecast_request_id if forecast_request_id is not None else os.getenv("WEB_PUSH_FORECAST_REQUEST_ID", ""),
            forecast_expires_at if forecast_expires_at is not None else os.getenv("WEB_PUSH_FORECAST_EXPIRES_AT", ""),
            forecast_date if forecast_date is not None else os.getenv("WEB_PUSH_FORECAST_DATE", ""),
            forecast_chance if forecast_chance is not None else os.getenv("WEB_PUSH_FORECAST_CHANCE", ""))
        self._forecast_unavailable_logged = False
        self.arrival_request = _test_request(
            arrival_request_id if arrival_request_id is not None else os.getenv("WEB_PUSH_ARRIVAL_REQUEST_ID", ""),
            arrival_expires_at if arrival_expires_at is not None else os.getenv("WEB_PUSH_ARRIVAL_EXPIRES_AT", ""))
        self._arrival_unavailable_logged = False
        self.lock = asyncio.Lock()

    def _allowed(self, chat_id):
        try:
            sandra_id = self.resolve_actor("sandra")
            return (_positive(chat_id) and _positive(sandra_id) and chat_id == sandra_id
                    and chat_id != self.resolve_actor("owner"))
        except Exception:
            return False

    def _configured(self):
        try:
            from cryptography.hazmat.primitives import serialization
            from cryptography.hazmat.primitives.asymmetric import ec
            private, public = _decode_key(self.private_key), _decode_key(self.public_key, 65)
            subject = urlsplit(self.subject)
            if len(private) == 32:
                key = ec.derive_private_key(int.from_bytes(private, "big"), ec.SECP256R1())
            else:
                key = serialization.load_der_private_key(private, password=None)
            valid_private = (isinstance(key, ec.EllipticCurvePrivateKey) and isinstance(key.curve, ec.SECP256R1)
                             and key.public_key().public_bytes(serialization.Encoding.X962,
                                  serialization.PublicFormat.UncompressedPoint) == public)
            valid_subject = (subject.scheme == "https" and bool(subject.hostname)
                             and subject.username is None and subject.password is None
                             and subject.port is None and not subject.fragment and not subject.query)
            return (valid_private and public[0] == 4 and valid_subject
                    and (self.send is not None or importlib.util.find_spec("pywebpush") is not None))
        except Exception:
            return False

    def _read(self):
        try:
            data = copy.deepcopy(self.load())
            if not isinstance(data, dict):
                raise ValueError("Invalid storage")
            return data
        except Exception:
            raise WebPushError("push_storage_unavailable", 503) from None

    def _save(self, data):
        try:
            self.save(data)
        except Exception:
            logger.warning("Web Push storage unavailable")
            raise WebPushError("push_storage_unavailable", 503) from None

    def status(self, chat_id):
        allowed = self._allowed(chat_id)
        available = allowed and self._configured()
        identities = []
        if allowed:
            devices = self._read().get(STORE_KEY, {}).get("devices", {}).get(str(chat_id), {})
            for identity, device in devices.items() if isinstance(devices, dict) else []:
                try:
                    validate_subscription(device.get("subscription"), self.clock())
                    if isinstance(identity, str) and re.fullmatch(r"[0-9a-f]{16}", identity):
                        identities.append(identity)
                except (WebPushError, AttributeError):
                    continue
        return {"available": bool(available), "public_key": self.public_key if available else None,
                "subscribed": bool(identities), "device_count": len(identities),
                "device_ids": identities, "max_devices": MAX_DEVICES}

    def subscribe(self, chat_id, subscription):
        if not self._allowed(chat_id):
            raise WebPushError("push_not_allowed", 403)
        if not self._configured():
            raise WebPushError("push_unavailable", 503)
        now = self.clock()
        subscription = validate_subscription(subscription, now)
        identity = _device_id(subscription["endpoint"])
        data = self._read()
        devices = _state(data)["devices"].setdefault(str(chat_id), {})
        existing = devices.get(identity)
        if existing and existing.get("subscription", {}).get("endpoint") != subscription["endpoint"]:
            raise WebPushError("invalid_subscription")
        if not existing and len(devices) >= MAX_DEVICES:
            raise WebPushError("push_device_limit", 409)
        devices[identity] = {**(existing or {}), "subscription": subscription,
                             "generation": _generation(subscription),
                             "baseline": existing.get("baseline", 0) if existing else _baseline(data, chat_id),
                             "last_reserved_seq": existing.get("last_reserved_seq", 0) if existing else 0,
                             "created_at": existing.get("created_at", now) if existing else now,
                             "updated_at": now}
        self._save(data)
        return {"subscribed": True, "device_id": identity}

    def unsubscribe(self, chat_id, endpoint):
        if not self._allowed(chat_id):
            raise WebPushError("push_not_allowed", 403)
        identity = _device_id(validate_endpoint(endpoint))
        data = self._read()
        devices = _state(data)["devices"].get(str(chat_id), {})
        existing = devices.get(identity)
        removed = bool(existing and existing.get("subscription", {}).get("endpoint") == endpoint)
        if removed:
            del devices[identity]
            self._save(data)
        return {"subscribed": False, "removed": removed}

    def enqueue(self, data, animal, chat_id, event):
        """Mutate the caller's event transaction; never load or save separately."""
        now = self.clock()
        if (not self._configured() or not self._allowed(chat_id) or animal not in unread.ANIMALS or not isinstance(event, dict)
                or event.get("role") != "assistant" or event.get("animal", animal) != animal
                or not _positive(event.get("id")) or not _number(event.get("timestamp"))
                or not now - MAX_EVENT_AGE < event["timestamp"] <= now + 60):
            return False
        state = _state(data)
        key = str(chat_id)
        if not state["devices"].get(key) or event["id"] <= state["last_enqueued"].get(key, 0):
            return False
        previous = state["pending"].get(key, {})
        first_at = previous.get("first_at", now)
        state["pending"][key] = {"event_id": event["id"], "animal": animal,
                                 "event_at": event["timestamp"], "first_at": first_at,
                                 "due_at": min(now + self.debounce_seconds, first_at + MAX_DEBOUNCE_SECONDS)}
        state["last_enqueued"][key] = event["id"]
        return True

    def _drop_pending(self, chat_id, event_id):
        data = self._read()
        pending = _state(data)["pending"]
        if pending.get(str(chat_id), {}).get("event_id") == event_id:
            del pending[str(chat_id)]
            self._save(data)

    async def _deliver(self, subscription, payload, *, expires_at=None):
        if self.send is not None:
            return await self.send(copy.deepcopy(subscription), copy.deepcopy(payload))
        return await asyncio.to_thread(_post_webpush, subscription, payload, self.private_key, self.subject,
                                       expires_at=expires_at)

    async def _tick_test(self, result):
        """One explicit, expiring operator request; no messages or unread mutations."""
        if self.test_request is None:
            return
        request_id, expires_at = self.test_request
        try:
            chat_id = self.resolve_actor("sandra")
        except Exception:
            chat_id = None
        if not self._allowed(chat_id):
            result["test_status"] = "unavailable"
            return
        current = self._read()
        state = _state(current)
        receipts = _test_receipts(state)
        previous = receipts.get(request_id)
        if previous is not None and (not isinstance(previous, dict) or previous.get("status") != "waiting"):
            # A process interrupted after reserving must never attempt again.
            if isinstance(previous, dict) and previous.get("status") == "sending":
                previous["status"] = "uncertain"
                self._save(current)
                logger.warning("Web Push test outcome uncertain")
            result["test_status"] = previous.get("status", "uncertain") if isinstance(previous, dict) else "uncertain"
            return
        now = self.clock()
        if previous and _number(previous.get("expires_at")):
            expires_at = min(expires_at, previous["expires_at"])
        receipt = {**(previous or {}), "created_at": previous.get("created_at", now) if previous else now,
                   "expires_at": expires_at}
        if expires_at <= now:
            receipts[request_id] = {**receipt, "status": "expired"}
            _prune_test_receipts(receipts, request_id)
            self._save(current)
            logger.info("Web Push test expired")
            result["test_status"] = "expired"
            return
        devices = state["devices"].get(str(chat_id), {})
        candidates, removed = [], False
        for identity, device in list(devices.items()):
            try:
                candidate = validate_subscription(device.get("subscription"), now)
            except (WebPushError, AttributeError):
                del devices[identity]
                removed = True
                continue
            updated = device.get("updated_at", device.get("created_at", 0))
            candidates.append((updated if _number(updated) else 0, identity, device, candidate))
        if not candidates:
            result["test_status"] = "waiting"
            if previous is None or removed:
                receipts[request_id] = {**receipt, "status": "waiting"}
                _prune_test_receipts(receipts, request_id)
                self._save(current)
            if previous is None:
                logger.info("Web Push test waiting for a registered device")
            return
        _, identity, device, subscription = max(candidates, key=lambda item: (item[0], item[1]))
        generation = device.get("generation")
        receipts[request_id] = {**receipt, "status": "sending", "attempted_at": now, "device_id": identity}
        _prune_test_receipts(receipts, request_id)
        self._save(current)  # The durable reservation must precede the first await.
        payload = {"kind": "test", "title": TITLE, "body": TEST_BODY,
                   "tag": TEST_TAG, "url": "/castori/#conversations"}
        outcome, http_status = "uncertain", None
        try:
            response = await asyncio.wait_for(self._deliver(subscription, payload), SEND_TIMEOUT_SECONDS)
            http_status = _http_status(response)
            if http_status is not None and 200 <= http_status < 300:
                outcome = "sent"
        except asyncio.CancelledError:
            logger.warning("Web Push test outcome uncertain")
            raise
        except Exception as exc:
            http_status = _http_status(exc)
        if http_status in (404, 410):
            outcome = "expired"
        # Fresh state preserves subscriptions, messages and other writers changed during delivery.
        latest = self._read()
        latest_state = _state(latest)
        latest_receipt = _test_receipts(latest_state).get(request_id)
        if isinstance(latest_receipt, dict) and latest_receipt.get("status") == "sending":
            latest_receipt.update(status=outcome, finished_at=self.clock())
            latest_devices = latest_state["devices"].get(str(chat_id), {})
            latest_device = latest_devices.get(identity)
            if (outcome == "expired" and latest_device and latest_device.get("generation") == generation):
                del latest_devices[identity]
            self._save(latest)
        logger.log(logging.WARNING if outcome == "uncertain" else logging.INFO, "Web Push test %s", outcome)
        result["test_status"] = outcome

    def _forecast_unavailable(self, result, reason):
        if self.forecast_request is None:
            return
        result["forecast_status"] = "unavailable"
        if not self._forecast_unavailable_logged:
            request_id, _, forecast_date, chance = self.forecast_request
            _log_forecast(request_id, {"status": "unavailable", "date": forecast_date,
                                       "chance": chance, "reason": reason})
            self._forecast_unavailable_logged = True

    async def _tick_forecast(self, result):
        """One tomorrow forecast, only for Sandra's single unambiguous Apple device."""
        if self.forecast_request is None:
            return
        request_id, expires_at, forecast_date, chance = self.forecast_request
        try:
            chat_id = self.resolve_actor("sandra")
        except Exception:
            chat_id = None
        if not self._allowed(chat_id):
            self._forecast_unavailable(result, "identity")
            return
        current = self._read()
        state = _state(current)
        receipts = _forecast_receipts(state)
        previous = receipts.get(request_id)
        if previous is not None and (not isinstance(previous, dict)
                                     or previous.get("status") not in ("waiting", "ambiguous")):
            if isinstance(previous, dict) and previous.get("status") == "sending":
                previous.update(status="uncertain", finished_at=self.clock())
                self._save(current)
                _log_forecast(request_id, previous)
            result["forecast_status"] = previous.get("status", "uncertain") if isinstance(previous, dict) else "uncertain"
            return
        now = self.clock()
        tomorrow = datetime.fromtimestamp(now, _MADRID).date() + timedelta(days=1)
        deadline = datetime.combine(tomorrow, day_time.min, _MADRID).timestamp()
        expires_at = min(expires_at, now + 86400, deadline)
        if previous and _number(previous.get("expires_at")):
            expires_at = min(expires_at, previous["expires_at"])
        receipt = {**(previous or {}), "created_at": previous.get("created_at", now) if previous else now,
                   "expires_at": expires_at, "date": forecast_date, "chance": chance}

        def record(status):
            receipt["status"] = status
            result["forecast_status"] = status
            if receipt != previous:
                receipts[request_id] = receipt
                _prune_test_receipts(receipts, request_id)
                self._save(current)
            if previous is None or previous.get("status") != status:
                _log_forecast(request_id, receipt)

        # Reusing an identifier may shorten its lifetime, but cannot change its content.
        if previous and (previous.get("date") != forecast_date or previous.get("chance") != chance):
            receipt.update(date=previous.get("date"), chance=previous.get("chance"))
            record("uncertain")
            return
        if expires_at <= now or forecast_date != tomorrow.isoformat():
            record("expired")
            return
        candidates = []
        for identity, device in state["devices"].get(str(chat_id), {}).items():
            try:
                candidate = validate_subscription(device.get("subscription"), now)
            except (WebPushError, AttributeError):
                continue
            host = urlsplit(candidate["endpoint"]).hostname
            if host == "push.apple.com" or host.endswith(".push.apple.com"):
                candidates.append((identity, device, candidate))
        receipt["apple_devices"] = len(candidates)
        if len(candidates) != 1:
            record("waiting" if not candidates else "ambiguous")
            return
        identity, device, subscription = candidates[0]
        generation = device.get("generation")
        receipt.update(attempted_at=now, device_id=identity)
        record("sending")  # Durable reservation before the first await; never retry an uncertain attempt.
        outcome, http_status = "uncertain", None
        try:
            response = await asyncio.wait_for(
                self._deliver(subscription, _forecast_payload(forecast_date, chance)), SEND_TIMEOUT_SECONDS)
            http_status = _http_status(response)
            if http_status is not None and 200 <= http_status < 300:
                outcome = "sent"
        except asyncio.CancelledError:
            _log_forecast(request_id, {**receipt, "status": "uncertain"})
            raise
        except Exception as exc:
            http_status = _http_status(exc)
        if http_status in (404, 410):
            outcome = "expired"
        latest = self._read()
        latest_state = _state(latest)
        latest_receipt = _forecast_receipts(latest_state).get(request_id)
        if isinstance(latest_receipt, dict) and latest_receipt.get("status") == "sending":
            latest_receipt.update(status=outcome, finished_at=self.clock(), http_status=http_status)
            latest_devices = latest_state["devices"].get(str(chat_id), {})
            latest_device = latest_devices.get(identity)
            if outcome == "expired" and latest_device and latest_device.get("generation") == generation:
                del latest_devices[identity]
            self._save(latest)
        _log_forecast(request_id, {**receipt, "status": outcome, "http_status": http_status})
        result["forecast_status"] = outcome

    def _arrival_unavailable(self, result, reason):
        if self.arrival_request is None:
            return
        result["arrival_status"] = "unavailable"
        if not self._arrival_unavailable_logged:
            _log_arrival(self.arrival_request[0], {"status": "unavailable", "reason": reason})
            self._arrival_unavailable_logged = True

    async def _tick_arrival(self, result):
        """A fixed notice, explicitly armed and independent of test/forecast orders."""
        if self.arrival_request is None:
            return
        request_id, expires_at = self.arrival_request
        try:
            chat_id = self.resolve_actor("sandra")
        except Exception:
            chat_id = None
        if not self._allowed(chat_id):
            self._arrival_unavailable(result, "identity")
            return
        current = self._read()
        state = _state(current)
        receipts = _arrival_receipts(state)
        previous = receipts.get(request_id)
        if previous is not None and (not isinstance(previous, dict)
                                     or previous.get("status") not in ("waiting", "ambiguous")):
            if isinstance(previous, dict) and previous.get("status") == "sending":
                previous.update(status="uncertain", finished_at=self.clock(), reason="interrupted")
                self._save(current)
                _log_arrival(request_id, previous)
            result["arrival_status"] = previous.get("status", "uncertain") if isinstance(previous, dict) else "uncertain"
            return
        now = self.clock()
        expires_at = min(expires_at, now + MAX_EVENT_AGE)
        if request_id == RADAR_ORDER:
            expires_at = min(expires_at, _RADAR_END)
        if previous and _number(previous.get("expires_at")):
            expires_at = min(expires_at, previous["expires_at"])
        receipt = {**(previous or {}), "created_at": previous.get("created_at", now) if previous else now,
                   "expires_at": expires_at}

        def record(status, reason=None):
            receipt.update(status=status, reason=reason)
            result["arrival_status"] = status
            if receipt != previous:
                receipts[request_id] = receipt
                _prune_test_receipts(receipts, request_id)
                self._save(current)
            if previous is None or previous.get("status") != status:
                _log_arrival(request_id, receipt)

        if expires_at <= now or (request_id == RADAR_ORDER and now < _RADAR_START):
            record("expired", "request_expired")
            return
        candidates = []
        for identity, device in state["devices"].get(str(chat_id), {}).items():
            try:
                candidate = validate_subscription(device.get("subscription"), now)
            except (WebPushError, AttributeError):
                continue
            host = urlsplit(candidate["endpoint"]).hostname
            if host == "push.apple.com" or host.endswith(".push.apple.com"):
                candidates.append((identity, device, candidate))
        receipt["apple_devices"] = len(candidates)
        if len(candidates) != 1:
            record("waiting" if not candidates else "ambiguous",
                   "no_apple_device" if not candidates else "multiple_apple_devices")
            return
        identity, device, subscription = candidates[0]
        generation = device.get("generation")
        receipt.update(attempted_at=now, device_id=identity)
        record("sending")  # Reservation is durable before the first await.
        outcome, http_status = "uncertain", None
        try:
            response = await asyncio.wait_for(
                self._deliver(subscription, _arrival_payload(request_id), expires_at=expires_at), SEND_TIMEOUT_SECONDS)
            http_status = _http_status(response)
            if http_status is not None and 200 <= http_status < 300:
                outcome = "sent"
        except asyncio.CancelledError:
            _log_arrival(request_id, {**receipt, "status": "uncertain", "reason": "interrupted"})
            raise
        except Exception as exc:
            http_status = _http_status(exc)
        if http_status in (404, 410):
            outcome = "expired"
        reason = "subscription_expired" if outcome == "expired" else "provider_outcome" if outcome == "uncertain" else None
        latest = self._read()
        latest_state = _state(latest)
        latest_receipt = _arrival_receipts(latest_state).get(request_id)
        if isinstance(latest_receipt, dict) and latest_receipt.get("status") == "sending":
            latest_receipt.update(status=outcome, finished_at=self.clock(), http_status=http_status, reason=reason)
            latest_devices = latest_state["devices"].get(str(chat_id), {})
            latest_device = latest_devices.get(identity)
            if outcome == "expired" and latest_device and latest_device.get("generation") == generation:
                del latest_devices[identity]
            self._save(latest)
        _log_arrival(request_id, {**receipt, "status": outcome, "http_status": http_status, "reason": reason})
        result["arrival_status"] = outcome

    def _skip_disabled_backlog(self):
        data = self._read()
        if STORE_KEY not in data:
            return
        state = _state(data)
        changed = bool(state["pending"])
        state["pending"].clear()
        for key, devices in state["devices"].items():
            try:
                chat_id = int(key)
            except (ValueError, TypeError):
                continue
            baseline = _baseline(data, chat_id)
            for device in devices.values():
                if baseline > device.get("baseline", 0):
                    device["baseline"] = baseline
                    changed = True
        if changed:
            self._save(data)

    async def tick(self):
        result = {"status": "ok", "sent": 0, "expired": 0, "uncertain": 0, "skipped": 0}
        if self.lock.locked():
            return {**result, "status": "busy"}
        if not self._configured():
            self._forecast_unavailable(result, "configuration")
            self._arrival_unavailable(result, "configuration")
            try:
                self._skip_disabled_backlog()
            except WebPushError:
                return {**result, "status": "storage_unavailable"}
            return {**result, "status": "unavailable"}
        async with self.lock:
            try:
                await self._tick_test(result)
                await self._tick_forecast(result)
                await self._tick_arrival(result)
                snapshot = self._read()
                work = list(snapshot.get(STORE_KEY, {}).get("pending", {}).items())
                for key, batch in work:
                    try:
                        chat_id = int(key)
                    except (ValueError, TypeError):
                        continue
                    event_id = batch.get("event_id")
                    if not _positive(event_id):
                        continue
                    if not self._allowed(chat_id) or batch.get("event_at", 0) <= self.clock() - MAX_EVENT_AGE:
                        self._drop_pending(chat_id, event_id)
                        result["skipped"] += 1
                        continue
                    if batch.get("due_at", 0) > self.clock():
                        continue
                    device_ids = list(snapshot.get(STORE_KEY, {}).get("devices", {}).get(key, {}))[:MAX_DEVICES]
                    for device_id in device_ids:
                        # Reload before every reservation. Reads, subscriptions,
                        # account bindings or new fragments may change on await.
                        current = self._read()
                        devices = _state(current)["devices"].get(key, {})
                        device = devices.get(device_id)
                        if not device or not self._allowed(chat_id):
                            continue
                        cutoff = max(device.get("baseline", 0), device.get("last_reserved_seq", 0))
                        items = unread.pending(current, chat_id)
                        eligible = [item for item in items if cutoff < item["event_id"] <= event_id
                                    and _recent_item(current, chat_id, item, self.clock())]
                        if not eligible:
                            continue
                        try:
                            subscription = validate_subscription(device.get("subscription"), self.clock())
                        except WebPushError:
                            del devices[device_id]
                            self._save(current)
                            result["expired"] += 1
                            continue
                        generation = device.get("generation")
                        payload = _payload(current, chat_id, items, eligible)
                        device["last_reserved_seq"] = event_id
                        device["last_attempt"] = {"event_id": event_id, "status": "sending", "at": self.clock()}
                        self._save(current)
                        status, http_status = "uncertain", None
                        try:
                            response = await asyncio.wait_for(self._deliver(subscription, payload), SEND_TIMEOUT_SECONDS)
                            http_status = _http_status(response)
                            status = "sent" if http_status is None or 200 <= http_status < 300 else "uncertain"
                        except asyncio.CancelledError:
                            raise
                        except Exception as exc:
                            # Exceptions may contain endpoint tokens or provider
                            # bodies; retain only the numeric HTTP status.
                            http_status = _http_status(exc)
                        latest = self._read()
                        latest_devices = _state(latest)["devices"].get(key, {})
                        latest_device = latest_devices.get(device_id)
                        if (latest_device and latest_device.get("generation") == generation
                                and latest_device.get("last_attempt", {}).get("event_id") == event_id):
                            if http_status in (404, 410):
                                del latest_devices[device_id]
                                status = "expired"
                            else:
                                latest_device["last_attempt"]["status"] = status
                            self._save(latest)
                        result[status] += 1
                    self._drop_pending(chat_id, event_id)
            except WebPushError:
                result["status"] = "storage_unavailable"
            return result
