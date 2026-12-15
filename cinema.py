"""Scheduled, web-only premieres for the shared house. The server owns the clock."""

import re
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

MADRID = ZoneInfo("Europe/Madrid")
KINDS = frozenset({"cumple", "nochebuena", "reyes", "nieve", "apertura", "visita", "fiesta"})
ID = re.compile(r"[A-Za-z0-9_-]{12,80}")


class CinemaError(ValueError):
    def __init__(self, code="invalid_scene", status=400):
        self.code, self.status = code, status
        super().__init__(code)


def release_time(local, now):
    """Local Madrid wall time, to the minute. Empty indicates immediate release."""
    if local == "":
        return now
    try:
        if not re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}", local):
            raise ValueError()
        wall = datetime.fromisoformat(local)
        first = wall.replace(tzinfo=MADRID)
        # Both repeated and nonexistent minutes are unsafe for a surprise.
        if first.utcoffset() != first.replace(fold=1).utcoffset():
            raise ValueError()
        utc = first.astimezone(timezone.utc)
        if utc <= now:
            raise ValueError()
    except (ValueError, OverflowError):
        raise CinemaError("invalid_scene_time") from None
    return utc


def change(scenes, body, now):
    if (not isinstance(body, dict) or not all(isinstance(value, str) for value in body.values())
            or not ID.fullmatch(body.get("id", ""))):
        raise CinemaError()
    key = body["id"]
    if body.get("action") == "remove" and set(body) == {"action", "id"}:
        scenes.pop(key, None)
        return
    if (set(body) != {"action", "id", "kind", "at", "note"} or body["action"] != "schedule"
            or body["kind"] not in KINDS or len(body["note"]) > 300
            or re.search(r"[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff]", body["note"])):
        raise CinemaError()
    content = {"kind": body["kind"], "at": body["at"], "note": body["note"].strip()}
    if key in scenes:
        if not all(scenes[key].get(k) == v for k, v in content.items()):
            raise CinemaError("scene_conflict", 409)
        return
    if len(scenes) >= 250:
        raise CinemaError("cinema_full", 409)
    scenes[key] = {**content, "release": release_time(content["at"], now).isoformat()}


def snapshot(scenes, now, *, admin=False, scene_id=None):
    """Public listings have no future titles, counts, timing or dedications."""
    items = []
    for key, scene in scenes.items():
        if scene_id is not None and key != scene_id:
            continue
        ready = datetime.fromisoformat(scene["release"]) <= now
        if not ready and not admin:
            continue
        entry = {"id": key, "kind": scene["kind"], "release": scene["release"]}
        if admin or scene_id is not None:
            entry["note"] = scene["note"]
        if admin:
            entry["ready"] = ready
        items.append(entry)
    if scene_id is not None and not items:
        raise CinemaError("scene_missing", 404)
    items.sort(key=lambda item: datetime.fromisoformat(item["release"]), reverse=True)
    return {"scenes": items, "server_now": now.isoformat()}
