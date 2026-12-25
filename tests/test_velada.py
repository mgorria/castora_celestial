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

    def test_anunciadores_are_dated_edits_not_new_slots_or_repeating_content(self):
        data = v.catalogue()
        days = [date(2026, 12, n) for n in (18, 19)]
        self.assertEqual(set(data['anunciadores']), {d.isoformat() for d in days})
        for index, day in enumerate(days, 9):
            with self.subTest(day=day):
                self.assertEqual(v.slot(day), index)
                base = data['issues'][index]
                edited = data['anunciadores'][day.isoformat()]
                self.assertEqual(set(edited), set(base) if day.day == 19 else {'column', 'lines', 'choices'})
                self.assertEqual(len(edited['choices']), 2)
                self.assertNotEqual(base['lines'], edited['lines'])
                self.assertNotEqual(base['column'], edited['column'])
                for offset, issue, reply in ((0, base | edited, 1), (74, base, 2), (144, base, 1)):
                    when = datetime(2026, 12, day.day, tzinfo=v.MADRID) + timedelta(days=offset)
                    paper = v.delivery('paper', {}, when)
                    talk = v.delivery('talk', {}, when)
                    self.assertEqual((paper['index'], talk['index']), (index, index))
                    self.assertEqual(paper['item']['column'], issue['column'])
                    self.assertEqual(paper['item']['headline'], issue['headline'])
                    self.assertNotIn('lines', paper['item'])
                    self.assertNotIn('choices', paper['item'])
                    self.assertEqual(talk['item'], {'title': issue['title'], 'place': issue['place'],
                                                    'lines': issue['lines']})
                    self.assertEqual(talk['reply'], reply)
                    self.assertEqual(talk['answer'], issue['choices'][reply - 1])
                    self.assertTrue(v.can_save(f'talk-{index}-{reply}', when))
                    self.assertFalse(v.can_save(f'talk-{index}-{3 - reply}', when))
                    self.assertEqual(v.delivery('talk', {}, when + timedelta(hours=23, minutes=59)), talk)
                self.assertNotEqual(base['lines'], edited['lines'])

    def test_visit_is_the_daily_headline_and_conversation_then_regular_issues_resume(self):
        now = datetime(2026, 12, 19, 8, 21, tzinfo=v.MADRID)
        paper = v.delivery('paper', {}, now)['item']
        talk = v.delivery('talk', {}, now)['item']
        self.assertIn('La Vaca Mágica ya ha venido a Casa Tosico', paper['headline'])
        self.assertIn('pasear al perro', paper['lead'])
        self.assertIn('Vuelve la calma', paper['brief'][1])
        self.assertIn('cumplida su misión', paper['column'][1])
        self.assertIn(['v', '¡He venido a Casa Tosico!'], talk['lines'])
        self.assertTrue(any('sacando al perro' in text for _, text in talk['lines']))
        self.assertEqual(v.delivery('night', {}, now)['book'], v.catalogue()['books'][6])
        self.assertEqual(v.delivery('night', {}, now.replace(hour=21))['book'], v.catalogue()['books'][7])
        tomorrow = now + timedelta(days=1)
        regular = v.catalogue()['issues'][11]
        self.assertEqual(v.delivery('paper', {}, tomorrow)['item']['column'], regular['column'])
        self.assertEqual(v.delivery('talk', {}, tomorrow)['item']['lines'], regular['lines'])

    def test_anunciadores_replay_uses_the_madrid_date_of_each_bookmark(self):
        for index, n in enumerate((18, 19), 9):
            with self.subTest(index=index):
                # This stitch is dated the previous day in UTC.
                original = datetime(2026, 12, n, 0, 5, tzinfo=v.MADRID).astimezone(timezone.utc)
                later = original + timedelta(days=74)
                paper_key = f'paper-202612{n}'
                talk_key = f'talk-{index}'
                saved = {k: original.isoformat() for k in (paper_key, talk_key, talk_key + '-1')}
                saved[talk_key + '-2'] = later.isoformat()
                old_talk = v.delivery('talk', {}, original)
                new_talk = v.delivery('talk', {}, later)
                titles = v.saved_titles(saved)
                self.assertEqual(titles[paper_key], v.delivery('paper', {}, original)['item']['headline'])
                self.assertEqual(titles[talk_key], old_talk['item']['title'])
                self.assertEqual(titles[talk_key + '-1'], old_talk['item']['title'])
                self.assertEqual(titles[talk_key + '-2'], new_talk['item']['title'])
                self.assertEqual(v.delivery(paper_key, saved, later), v.delivery('paper', {}, original))
                self.assertEqual(v.delivery(talk_key, saved, later)['item'], old_talk['item'])
                self.assertIsNone(v.delivery(talk_key, saved, later)['answer'])
                for ending, expected in ((1, old_talk), (2, new_talk)):
                    replay = v.delivery(f'{talk_key}-{ending}', saved, later)
                    self.assertEqual(replay, dict(expected, choice=ending))
                self.assertNotEqual(old_talk['item'], new_talk['item'])
                other_day = '2026-12-19' if n != 19 else '2026-12-20'
                for stamp in (None, True, 'invalid', other_day + 'T12:00:00+01:00'):
                    replay = v.delivery(talk_key, {talk_key: stamp}, later)
                    self.assertEqual(replay['item'], new_talk['item'])

    def test_return_has_13_dated_columns_and_openings_in_the_original_daily_slots(self):
        first = datetime(2026, 12, 25, tzinfo=v.MADRID)
        columns, openings = set(), set()
        original = json.dumps(v.catalogue())
        for offset in range(-1, 14):
            now = (first + timedelta(days=offset)).astimezone(timezone.utc)
            day, edition, book, reply = v.schedule(now)
            with self.subTest(day=day):
                base = v.catalogue()['issues'][edition]
                paper = v.delivery('paper', {}, now)
                talk = v.delivery('talk', {}, now)
                self.assertEqual(paper['index'], edition)
                self.assertEqual(talk['index'], edition)
                for field in ('headline', 'lead', 'section', 'portrait', 'brief', 'caption'):
                    self.assertEqual(paper['item'][field], base[field])
                self.assertEqual(talk['item']['title'], base['title'])
                self.assertEqual(talk['reply'], reply)
                self.assertEqual(talk['answer'][:2], base['choices'][reply - 1][:2])
                self.assertEqual(v.delivery('night', {}, now)['book'], v.catalogue()['books'][book])
                column, lines = paper['item']['column'], talk['item']['lines']
                if offset in (-1, 13):
                    self.assertEqual(column, base['column'])
                    self.assertEqual(lines, base['lines'])
                    continue
                self.assertNotEqual(column, base['column'])
                self.assertEqual(len(lines), len(base['lines']) + 2)
                self.assertEqual(lines[-1], base['lines'][-1])
                for voice, text in lines[:2]:
                    self.assertIn(voice, 'cmvsd')
                    self.assertTrue(text.strip())
                columns.add(column[0])
                openings.add(lines[0][1])
                later = now + timedelta(hours=23, minutes=59)
                self.assertEqual(v.delivery('paper', {}, later), paper)
                self.assertEqual(v.delivery('talk', {}, later), talk)
        self.assertEqual(len(columns), 13)
        self.assertEqual(len(openings), 13)
        self.assertEqual(json.dumps(v.catalogue()), original)

    def test_early_handover_stops_new_clippings_but_preserves_stitched_ones(self):
        before = datetime(2026, 12, 30, 23, 5, tzinfo=timezone.utc)  # 31st in Madrid
        handover = before + timedelta(hours=3)
        delivered = handover.isoformat()
        later = handover + timedelta(days=40)
        for kind, key in [('paper', 'paper-20261231'), ('talk', 'talk-72-1'), ('talk', 'talk-72')]:
            with self.subTest(key=key):
                self.assertIsNone(v.delivery(key, {}, later, delivered_at=delivered))
                saved = v.delivery(kind, {}, before)
                if key == 'talk-72-1':
                    saved['choice'] = 1
                elif key == 'talk-72':
                    saved.update(reply=0, answer=None)
                stitched = {key: before.isoformat()}
                self.assertEqual(v.delivery(key, stitched, later, delivered_at=delivered), saved)
                regular = v.delivery(kind, {}, handover, delivered_at=delivered)
                self.assertNotEqual(saved['item'], regular['item'])
                self.assertEqual(v.delivery(kind, stitched, handover, delivered_at=delivered), regular)
                self.assertEqual(v.delivery(key, {key: delivered}, later, delivered_at=delivered)['item'],
                                 regular['item'])
        for days in range(7):
            now = handover + timedelta(days=days)
            base = v.catalogue()['issues'][v.schedule(now)[1]]
            self.assertEqual(v.delivery('paper', {}, now, delivered_at=delivered)['item']['column'], base['column'])
            self.assertEqual(v.delivery('talk', {}, now, delivered_at=delivered)['item']['lines'], base['lines'])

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
