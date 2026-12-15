"""Calendar, editorial completeness and replay checks for the daily readings."""
from datetime import date, datetime, timedelta, timezone
import json
import unittest

import velada as v


class VeladaTests(unittest.TestCase):
    def test_calendar_has_74_distinct_readings_then_alternate_reply(self):
        days = [v.START + timedelta(days=n) for n in range(74)]
        self.assertEqual(days[-1], date(2027, 2, 26))
        for night in (False, True):
            self.assertEqual({v.slot(d, night=night) for d in days}, set(range(74)))
            for d, special in [(date(2026, 12, 24), 70), (date(2026, 12, 25), 71),
                               (date(2026, 12, 31), 72), (date(2027, 1, 6), 73)]:
                self.assertEqual(v.slot(d, night=night), special)
                self.assertEqual(v.slot(d.replace(year=d.year + 1), night=night), special)
        self.assertEqual(v.schedule(datetime(2027, 2, 27, 21, tzinfo=v.MADRID))[1:], (0, 3, 2))
        self.assertEqual(v.slot(date(2026, 12, 14)), 6)

    def test_clock_uses_madrid_civil_day_even_on_clock_changes(self):
        for day in (date(2026, 12, 15), date(2027, 1, 6), date(2027, 3, 28), date(2027, 10, 31)):
            prior = day - timedelta(days=1)
            for hour, minute in ((0, 0), (19, 59), (20, 0), (23, 59)):
                local = datetime(day.year, day.month, day.day, hour, minute, tzinfo=v.MADRID)
                d, i, b, _ = v.schedule(local.astimezone(timezone.utc))
                self.assertEqual((d, i), (day, v.slot(day)))
                self.assertEqual(b, v.slot(day if hour >= 20 else prior, night=True))

    def test_each_of_74_days_has_a_single_release_per_kind_and_only_one_reply(self):
        for n in range(74):
            midnight = datetime(2026, 12, 15, tzinfo=v.MADRID) + timedelta(days=n)
            expected = {}
            for kind in ("paper", "talk", "night"):
                start = midnight + timedelta(hours=20 if kind == "night" else 0)
                first = v.delivery(kind, {}, start)
                expected[kind] = first
                for offset in (0, 1, 3599, 14400, 43200, 72000, 86399):
                    when = (start + timedelta(seconds=offset)).astimezone(timezone.utc)
                    self.assertEqual(v.delivery(kind, {}, when), first)
                after = v.delivery(kind, {}, start + timedelta(days=1))
                self.assertNotEqual(first["index"], after["index"])
            talk = expected["talk"]
            self.assertEqual(talk["index"], expected["paper"]["index"])
            self.assertNotIn("choices", talk["item"])
            self.assertEqual(len(talk["answer"]), 3)
            now = midnight + timedelta(hours=21)
            allowed = (f"night-{expected['night']['index']}", f"talk-{talk['index']}",
                       f"talk-{talk['index']}-{talk['reply']}")
            for i in range(74):
                for key in (f"night-{i}", f"talk-{i}", f"talk-{i}-1", f"talk-{i}-2"):
                    self.assertIsNone(v.delivery(key, {}, now))
                    self.assertEqual(v.can_save(key, now), key in allowed)
            for offset in (-1, 1):
                key = "paper-" + (midnight + timedelta(days=offset)).strftime("%Y%m%d")
                self.assertFalse(v.can_save(key, now))
                self.assertIsNone(v.delivery(key, {}, now))

    def test_complete_distinct_material_and_known_voices(self):
        data = v.catalogue()
        self.assertNotRegex(json.dumps(data), r'[<>]')
        for group, fields in [('issues', ['headline', 'lead', 'title', 'lines']),
                              ('books', ['title', 'letter', 'paragraphs'])]:
            self.assertEqual(len(data[group]), 74)
            for field in fields:
                self.assertEqual(len({json.dumps(x[field]) for x in data[group]}), 74, field)
        voices = set('cmvsd')
        for issue in data['issues']:
            self.assertIn(issue['portrait'], voices)
            for field in ('place', 'section', 'headline', 'lead', 'caption', 'title'):
                self.assertTrue(issue[field].strip())
            self.assertEqual(len(issue['brief']), 3)
            self.assertEqual(len(issue['column']), 2)
            self.assertGreaterEqual(len(issue['lines']), 5)
            for speaker, text in issue['lines']:
                self.assertIn(speaker, voices)
                self.assertTrue(text.strip())
            self.assertEqual(len(issue['choices']), 2)
            for prompt, speaker, reply in issue['choices']:
                self.assertIn(speaker, voices)
                self.assertTrue(prompt.strip() and reply.strip())
        for book in data['books']:
            self.assertTrue(book['title'].strip() and book['letter'].strip())
            self.assertGreaterEqual(len(book['paragraphs']), 9)
            self.assertGreaterEqual(len(' '.join(book['paragraphs']).split()), 200, book['title'])

    def test_existing_bookmarks_keep_original_text_and_selected_ending(self):
        now = datetime(2027, 1, 15, 21, tzinfo=v.MADRID)
        stored = dict.fromkeys(['paper-20261215', 'night-0', 'talk-0-2', 'talk-0', 'clock'])
        self.assertEqual(v.delivery('paper-20261215', stored, now)['item']['headline'],
                         'Catorce metros de papel y ni un solo recorte')
        self.assertEqual(v.saved_titles(stored)['night-0'], 'El tren de las ventanas encendidas')
        self.assertEqual(v.delivery('talk-0-2', stored, now)['answer'][0], 'Te cubro. Corre.')
        self.assertIsNone(v.delivery('talk-0', stored, now)['answer'])
        for key in ['talk-00-2', 'night-74', 'talk-99', 'paper-20271327', 'paper-20270116']:
            self.assertIsNone(v.delivery(key, {key: True}, now))
            self.assertFalse(v.can_save(key, now))
