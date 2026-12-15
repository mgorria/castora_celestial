import unittest
from datetime import datetime, timedelta, timezone

import cinema


class CinemaTests(unittest.TestCase):
    def setUp(self):
        self.store = {}
        self.now = datetime(2026, 12, 14, 23, 59, tzinfo=timezone.utc)
        self.scene = {"action": "schedule", "id": "abcdefghijklm", "kind": "cumple",
                      "at": "2026-12-15T01:00", "note": "La sorpresa"}

    def test_release_exactly_at_madrid_time(self):
        cinema.change(self.store, self.scene, self.now)
        private = cinema.snapshot(self.store, self.now, admin=True)["scenes"]
        self.assertEqual(private[0]["note"], self.scene["note"])
        self.assertFalse(private[0]["ready"])
        then = self.now + timedelta(minutes=1)
        self.assertEqual(cinema.snapshot(self.store, then - timedelta(microseconds=1))["scenes"], [])
        self.assertNotIn("note", cinema.snapshot(self.store, then)["scenes"][0])
        self.assertEqual(cinema.snapshot(self.store, then, scene_id=self.scene["id"])["scenes"][0]["note"],
                         self.scene["note"])
        self.assertEqual(cinema.release_time("2027-07-14T18:00", self.now).hour, 16)

    def test_reject_ambiguous_madrid_time_and_invalid_data(self):
        for value in ("2027-03-28T02:05", "2027-10-31T02:05", "2026-12-15T00:50",
                      "2026-12-15T10:60", "2027-03-31T11:00Z", "0001-01-01T00:01", []):
            with self.assertRaises(cinema.CinemaError):
                cinema.change(self.store, {**self.scene, "at": value}, self.now)
        for values in ({"note": "x"*301}, {"note": "\x00"}, {"kind": "other"}, {"actor": "sandra"},
                       {"id": None}, {"note": "\ud800"}):
            with self.assertRaises(cinema.CinemaError):
                cinema.change(self.store, {**self.scene, **values}, self.now)
        self.assertFalse(self.store)

    def test_retry_does_not_duplicate_or_reschedule(self):
        scene = {**self.scene, "at": ""}
        cinema.change(self.store, scene, self.now)
        cinema.change(self.store, scene, self.now + timedelta(days=1))
        with self.assertRaises(cinema.CinemaError):
            cinema.change(self.store, {**scene, "kind": "fiesta"}, self.now)
        self.assertEqual(len(self.store), 1)
        self.assertEqual(self.store[scene["id"]]["release"], self.now.isoformat())
        cinema.change(self.store, {"action": "remove", "id": scene["id"]}, self.now)
        self.assertFalse(self.store)
