import unittest
from datetime import timedelta
from unittest.mock import patch

import character_voice
import vaca_visit as visit


class ReturnTripTests(unittest.TestCase):
    def test_only_one_current_chapter_and_no_automatic_arrival(self):
        start = visit.RETURN_START
        self.assertIsNone(visit.return_trip(start - timedelta(microseconds=1)))
        seen = set()
        for i in range((visit.SEASON_END - start).days):
            now = start + timedelta(days=i)
            page = visit.return_trip(now)
            self.assertEqual(page, visit.return_trip(now + timedelta(hours=23, minutes=59)))
            self.assertEqual(page['day'], now.date().isoformat())
            self.assertEqual(set(page), {'day', 'phase', 'line', 'signal', 'title', 'log', 'route'})
            self.assertTrue(80 <= page['signal'] < 100)
            self.assertNotIn(page['line'], seen)
            seen.add(page['line'])
            self.assertEqual(page['phase'], ('forgot' if i == 0 else 'outbound' if i < 3
                                             else 'search' if i < 6 else 'homebound' if i < 11 else 'near'))
        self.assertIsNone(visit.return_trip(visit.SEASON_END))

    def test_early_handover_changes_memory_only_from_the_actual_instant(self):
        now = visit.RETURN_START + timedelta(days=3, hours=12)
        for receipt in ('invalid', now.date().isoformat(), (now + timedelta(seconds=1)).isoformat()):
            self.assertEqual(visit.return_trip(now, receipt)['phase'], 'search')
        done = visit.return_trip(now, now.isoformat())
        self.assertEqual(done['phase'], 'delivered')
        with patch.object(character_voice, 'visit_arrived', return_value=True), \
                patch.object(character_voice, 'current_trip', return_value=done):
            memory = character_voice.visit_memory()
            self.assertIn(done['line'], memory)
            self.assertNotIn("sigue pendiente", memory)
