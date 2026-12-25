"""One daily newspaper, its conversation, and a bedtime story for Casa Tosico."""
from datetime import date, datetime, timedelta
from functools import lru_cache
import json
from pathlib import Path
import re
from zoneinfo import ZoneInfo

import vaca_visit
from velada_regreso import CHRONICLES, with_chronicle


MADRID = ZoneInfo("Europe/Madrid")
START = date(2026, 12, 15)
EPOCH = date(1970, 1, 1)
# The first seven conversations and first three stories have permanent ids
# in readers' quilts. The reading order is independent of those ids.
PAPERS = (0, *range(7, 70), *range(1, 7))
NIGHTS = (*range(3, 70), 0, 1, 2)
SPECIAL = {(12, 24): 70, (12, 25): 71, (12, 31): 72, (1, 6): 73}
KEY = re.compile(r"paper-[0-9]{8}|talk-(?:0|[1-9][0-9]?)(?:-[12])?|night-(?:0|[1-9][0-9]?)")


@lru_cache(maxsize=1)
def catalogue():
    return json.loads(Path(__file__).with_name("velada_catalogo.json").read_text(encoding="utf-8"))


def slot(day, *, night=False):
    """Use civil days. Holiday issues insert an extra day without skipping a regular one."""
    elapsed = (day - START).days
    if elapsed < 0:
        return (day - EPOCH).days % 3 if night else elapsed % 7
    special = SPECIAL.get((day.month, day.day))
    if special is not None:
        return special
    order = NIGHTS if night else PAPERS
    return order[_regular_day(day) % len(order)]


def _regular_day(day):
    extra = sum(START <= date(year, month, number) < day
                for year in range(START.year, day.year + 1) for month, number in SPECIAL)
    return (day - START).days - extra


def schedule(now: datetime):
    local = now.astimezone(MADRID)
    day = local.date()
    bedtime = day if local.hour >= 20 else day - timedelta(days=1)
    # The second ending is reserved for a later reading of the same episode.
    if (day.month, day.day) in SPECIAL:
        cycle = day.year - START.year - (day.month == 1)
    else:
        cycle = _regular_day(day) // len(PAPERS)
    reply = 1 + cycle % 2
    return day, slot(day), slot(bedtime, night=True), reply


def can_save(key, now):
    day, edition, book, reply = schedule(now)
    return key in {f"paper-{day:%Y%m%d}", f"talk-{edition}", f"talk-{edition}-{reply}", f"night-{book}"}


def _issue(edition, day):
    """Apply this date's front page and conversation without changing future rotations."""
    data = catalogue()
    base = data["issues"][edition]
    return base | data.get("anunciadores", {}).get(day.isoformat(), {}) if day else base


def saved_titles(patches):
    titles = {}
    for key in patches:
        if not KEY.fullmatch(key):
            continue
        kind, number, *_ = key.split("-")
        if kind == "paper":
            try:
                day = datetime.strptime(number, "%Y%m%d").date()
            except ValueError:
                continue
            titles[key] = _issue(slot(day), day)["headline"]
            continue
        index = int(number)
        if kind == "talk" and index < len(catalogue()["issues"]):
            day = _saved_talk_day(_saved_at(patches[key]), index)
            titles[key] = _issue(index, day)["title"]
        elif kind == "night" and index < len(catalogue()["books"]):
            titles[key] = catalogue()["books"][index]["title"]
    return titles


def _saved_at(stamp):
    if not isinstance(stamp, str):
        return None
    try:
        saved = datetime.fromisoformat(stamp)
        return saved.astimezone(MADRID) if saved.tzinfo else saved.replace(tzinfo=MADRID)
    except (ValueError, OverflowError):
        return None


def _saved_talk_day(saved, edition, today=date.max):
    """Talk keys repeat. Only a matching stitch date identifies a dated version."""
    if not saved:
        return None
    day = saved.date()
    return day if day <= today and slot(day) == edition else None


def delivery(key, patches, now, *, delivered_at=None):
    day, edition, book, reply = schedule(now)
    read_at = now.astimezone(MADRID)
    replay = key not in {"paper", "talk", "night"}
    choice = 0
    if replay:
        if key not in patches or not KEY.fullmatch(key):
            return None
        read_at = _saved_at(patches[key])
        kind, number, *ending = key.split("-")
        if kind == "paper":
            try:
                old_day = datetime.strptime(number, "%Y%m%d").date()
            except ValueError:
                return None
            if old_day > day:
                return None
            day = old_day
            edition = slot(old_day)
        elif kind == "talk":
            edition = int(number)
            choice = int(ending[0]) if ending else 0
            day = _saved_talk_day(read_at, edition, day)
        else:
            book = int(number)
    else:
        kind = key
    data = catalogue()
    if book >= len(data["books"]) or edition >= len(data["issues"]):
        return None
    if kind == "night":
        return {"kind": kind, "index": book, "book": data["books"][book]}
    issue = _issue(edition, day)
    # A clipping stitched before the handover keeps its original column, even
    # if the handover and the next reading happened on the same Madrid date.
    if day in CHRONICLES and read_at and read_at.date() == day:
        trip = vaca_visit.return_trip(read_at, delivered_at=delivered_at)
        if trip and trip["phase"] != "delivered":
            issue = with_chronicle(issue, day)
    if kind == "paper":
        return {"kind": kind, "index": edition, "day": day.isoformat(),
                "item": {field: issue[field] for field in
                         ("section", "headline", "lead", "portrait", "caption", "brief", "column")}}
    variant = choice if replay else reply
    return {"kind": kind, "index": edition, "choice": choice, "reply": variant,
            "item": {field: issue[field] for field in ("title", "place", "lines")},
            "answer": issue["choices"][variant - 1] if variant else None}
