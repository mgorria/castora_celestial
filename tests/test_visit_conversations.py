"""Seasonal continuity in actual conversations, separate from private visit plans."""

import unittest
from unittest.mock import AsyncMock, patch

import character_voice
import salchicher_service as doctor
import story_service
import vaca_service


class VisitConversationTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.arrived = self.enterContext(patch.object(character_voice, "visit_arrived", return_value=True))
        self.enterContext(patch.object(doctor, "visit_arrived", self.arrived))

    async def test_cow_no_longer_denies_the_visit_or_anticipates_it_from_old_clues(self):
        generated = AsyncMock(return_value={"reply": "¡Muuu, ya pasé por casa!",
                                           "operations": [], "show_list": False})
        history = [{"role": "assistant", "content": "Cada vez más cerquita..."},
                   {"role": "user", "content": "¿Ya has venido?"}]
        with patch.object(vaca_service, "_generate", generated):
            await vaca_service.generate_vaca_reply(history, [], {"visit_active": True, "arrival_near": True})
            prompt = generated.call_args.args[0]
            self.assertIn("ya vino a Casa Tosico", prompt)
            self.assertIn("sacaba al perro", prompt)
            self.assertIn("en primera persona", prompt)
            self.assertNotIn(vaca_service.ANTICIPATION_INSTRUCTIONS, prompt)
            self.assertIn(vaca_service.WISH_INSTRUCTIONS, prompt)
            self.arrived.return_value = False
            await vaca_service.generate_vaca_reply(history, [])
            prompt = generated.call_args.args[0]
            self.assertNotIn("sacaba al perro", prompt)
            self.assertIn(vaca_service.ANTICIPATION_INSTRUCTIONS, prompt)

    async def test_only_conversations_receive_the_household_memory(self):
        reply = {"reply": "Llegó temprano.", "personal_assessment": "Oído queda.",
                 "question": "¿Y esas pezuñas?", "should_reply": True, "reason": "Charla"}
        with patch.object(story_service, "_generate_json", AsyncMock(return_value=reply)) as generate:
            await story_service.generate_soft_mimosuga_reply(
                incoming_messages=["¿Ha pasado la Vaca?"], recent_history=[], today_history=[],
                previous_day_history=[], previous_date="", is_first_message_today=False)
            await story_service.generate_court_reply(
                case_id=2, accusation="Una huella", messages=[], new_allegations=["Era la Vaca"],
                new_allegations_sender="patita")
            await story_service.generate_court_interrogation(
                case_id=2, accusation="Una huella", accused="patita", defense_style="calma")
            for call in generate.call_args_list:
                self.assertIn(character_voice.visit_memory(), call.args[0])
        self.assertNotIn("sacaba al perro", character_voice.character_instructions())
        self.assertNotIn("sacaba al perro", vaca_service.PRIVATE_INSTRUCTIONS)

    async def test_doctor_only_answers_direct_mentions_and_preserves_care_priority(self):
        history = [{"role": "user", "content": "Doctor, ¿ya ha venido la Vaca Mágica?"}]
        first, _ = await doctor.generate_care_reply(history, [])
        self.assertIn("pasó por Casa Tosico", first)
        history += [{"role": "assistant", "content": first}, {"role": "user", "content": "¿La Mugidora ya vino?"}]
        second, _ = await doctor.generate_care_reply(history, [])
        self.assertNotEqual(first, second)
        self.assertIsNone(doctor._social_intent("La Vaca Mágica ya vino, me duele la cabeza"))
        for text, expected in (("La Vaca Mágica vino y no puedo respirar", doctor.EMERGENCY_TEXT),
                               ("Vino la Mugidora, ¿puedo tomar ibuprofeno?", doctor.PROFESSIONAL_TEXT)):
            self.assertEqual(await doctor.generate_care_reply([{"role": "user", "content": text}], []),
                             (expected, []))
        self.arrived.return_value = False
        self.assertIsNone(doctor._social_intent("¿Ha venido la Vaca Mágica?"))
