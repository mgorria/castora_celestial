"""Synthetic profiles only; no real recipient data, delivery, or model requests."""

import ast
import json
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock, patch

import private_context
import salchicher_service
import story_service
import vaca_service


def profile(facts="Ha terminado un curso de cerámica."):
    return {"as_of": "2020-05-01", "facts": facts,
            "greetings": {"salchicher": "¡Enhorabuena por ese curso de cerámica!",
                          "vaca": "¡Muuu, enhorabuena por ese curso!"}}


class PrivateContextTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.path = Path(temporary.name) / "private-context.json"
        environment = patch.dict(os.environ, {"PRIVATE_CONTEXT_FILE": str(self.path)})
        environment.start()
        self.addCleanup(environment.stop)
        os.environ.pop("PRIVATE_CONTEXT_JSON", None)
        self.document = {"version": 1, "profiles": {"101": profile()}}
        self.write(self.document)

    def write(self, document):
        self.path.write_text(json.dumps(document, ensure_ascii=False), encoding="utf-8")

    def test_exact_recipient_and_character_only(self):
        self.document["profiles"]["202"] = profile("Ha visitado una exposición de acuarelas.")
        self.document["profiles"]["202"]["greetings"] = {}
        self.write(self.document)
        first = private_context.context_for(101, "vaca")
        second = private_context.context_for(202, "vaca")
        self.assertIn("2020-05-01", first)
        self.assertIn("cerámica", first)
        self.assertIn("Muuu", first)
        self.assertNotIn("acuarelas", first)
        self.assertNotIn("cerámica", second)
        self.assertNotIn("approved_greeting", json.loads(second.splitlines()[-1]))
        self.assertNotIn("Muuu", private_context.context_for(101, "mimosuga"))
        self.assertEqual(private_context.greeting_for(101, "corte"), "")
        self.assertEqual(private_context.greeting_for(101, "salchicher"), profile()["greetings"]["salchicher"])
        for invalid in (303, -101, 0, "101", True, None, []):
            with self.subTest(chat_id=invalid):
                self.assertEqual(private_context.context_for(invalid), "")
                self.assertEqual(private_context.greeting_for(invalid, "vaca"), "")
        for invalid in ("unknown", [], False):
            self.assertEqual(private_context.context_for(101, invalid), "")
            self.assertEqual(private_context.greeting_for(101, invalid), "")

    def test_missing_corrupt_oversized_and_invalid_profiles_fail_closed(self):
        for document in (None, {}, {"version": True, "profiles": {}},
                         {"version": 2, "profiles": {"101": profile()}},
                         {"version": 1, "profiles": []}):
            self.write(document)
            self.assertEqual(private_context.context_for(101), "")
        invalid_fields = (
            {"as_of": "2099-01-01"}, {"as_of": "2020-02-31"}, {"as_of": "2020-5-1"},
            {"facts": ""}, {"facts": ["not text"]}, {"facts": "x" * 3001},
            {"facts": "control\x00character"}, {"greetings": []},
            {"greetings": {"unknown": "hello"}}, {"greetings": {"vaca": "x" * 501}},
        )
        for fields in invalid_fields:
            invalid = profile()
            invalid.update(fields)
            self.write({"version": 1, "profiles": {"101": invalid}})
            with self.subTest(fields=fields):
                self.assertEqual(private_context.context_for(101), "")
                self.assertEqual(private_context.greeting_for(101, "vaca"), "")
        for raw in (b"{broken json", b"\xff", b" " * (private_context.MAX_FILE_BYTES + 1)):
            self.path.write_bytes(raw)
            self.assertEqual(private_context.context_for(101), "")
        self.path.unlink()
        self.assertEqual(private_context.context_for(101), "")
        self.assertFalse(self.path.exists())

    def test_reloads_revocation_and_excludes_other_fields_without_mutation(self):
        self.document["profiles"]["101"]["internal_notes"] = "UNRELATED_METADATA"
        self.write(self.document)
        original = self.path.read_bytes()
        self.assertNotIn("UNRELATED_METADATA", private_context.context_for(101))
        self.assertEqual(self.path.read_bytes(), original)
        self.write({"version": 1, "profiles": {}})
        self.assertEqual(private_context.context_for(101), "")
        self.assertEqual(private_context.greeting_for(101, "vaca"), "")

    def test_path_uses_private_file_override_or_data_file_sibling(self):
        self.assertEqual(private_context.context_path(), self.path)
        with patch.dict(os.environ, {"PRIVATE_CONTEXT_FILE": "", "DATA_FILE": str(self.path.with_name("data.json"))}):
            self.assertEqual(private_context.context_path(), self.path)

    def test_environment_is_authoritative_including_invalid_or_revoked_value(self):
        configured = {"version": 1, "profiles": {"202": profile("Ha visitado una exposición de acuarelas.")}}
        with patch.dict(os.environ, {"PRIVATE_CONTEXT_JSON": json.dumps(configured)}):
            self.assertIn("acuarelas", private_context.context_for(202))
            self.assertEqual(private_context.context_for(101), "")
        for invalid in ("", "not json", "null", "{}", "€" * 22000,
                        json.dumps({"version": 1, "profiles": {}})):
            with patch.dict(os.environ, {"PRIVATE_CONTEXT_JSON": invalid}):
                self.assertEqual(private_context.context_for(101), "")
                self.assertEqual(private_context.greeting_for(101, "vaca"), "")
        self.assertIn("cerámica", private_context.context_for(101))


class PrivateContextServiceTests(unittest.IsolatedAsyncioTestCase):
    async def test_vaca_context_is_explicit_not_global_or_part_of_public_allowlist(self):
        marker = "PRIVATE_SYNTHETIC_ACHIEVEMENT"
        history = [{"role": "user", "content": "Hola", "personal_context": marker}]
        wishes = [{"id": "w1", "name": "Un libro", "personal_context": marker}]
        self.assertNotIn(marker, str(vaca_service.build_public_payload(history, wishes, {"personal_context": marker})))
        result = {"reply": "¡Muuu, qué alegría verte!", "operations": [], "show_list": False}
        with patch.object(vaca_service, "_generate", AsyncMock(return_value=result)) as generate:
            await vaca_service.generate_vaca_reply(history, wishes, private_context=marker)
            self.assertEqual(generate.call_args.args[1]["personal_context"], marker)
            await vaca_service.generate_vaca_reply(history, wishes)
            self.assertNotIn(marker, str(generate.call_args))

    async def test_mimosuga_context_only_reaches_explicit_private_reply(self):
        marker = "PRIVATE_SYNTHETIC_ACHIEVEMENT"
        arguments = dict(incoming_messages=["Hola"], recent_history=[], today_history=[],
                         previous_day_history=[], previous_date="", is_first_message_today=True)
        result = {"should_reply": True, "reply": "Qué alegría verte, nietecita.", "reason": "Saludo"}
        with patch.object(story_service, "_generate_json", AsyncMock(return_value=result)) as generate:
            await story_service.generate_soft_mimosuga_reply(**arguments, private_context=marker)
            self.assertIn(marker, generate.call_args.args[0])
            await story_service.generate_soft_mimosuga_reply(**arguments)
            self.assertNotIn(marker, generate.call_args.args[0])

    async def test_salchicher_approved_greeting_requires_plain_greeting_and_is_not_repeated(self):
        approved = profile()["greetings"]["salchicher"]
        history = [{"role": "user", "content": "¡Hola, doctor!"}]
        with patch.object(salchicher_service, "AsyncOpenAI") as provider:
            self.assertEqual(await salchicher_service.generate_care_reply(history, [], private_greeting=approved), (approved, []))
            history += [{"role": "assistant", "content": approved}, {"role": "user", "content": "Hola"}]
            reply, _ = await salchicher_service.generate_care_reply(history, [], private_greeting=approved)
            self.assertNotIn(approved, reply)
            for message, expected in (("Hola, no puedo respirar", salchicher_service.EMERGENCY_TEXT),
                                      ("Hola, ¿puedo tomar ibuprofeno?", salchicher_service.PROFESSIONAL_TEXT)):
                self.assertEqual(await salchicher_service.generate_care_reply(
                    [{"role": "user", "content": message}], [], private_greeting=approved), (expected, []))
            for message in ("Gracias", "Hasta luego", "Buenas noches"):
                reply, _ = await salchicher_service.generate_care_reply(
                    [{"role": "user", "content": message}], [], private_greeting=approved)
                self.assertNotIn(approved, reply)
            provider.assert_not_called()

    async def test_salchicher_private_greeting_never_enters_symptom_model_input(self):
        approved = profile()["greetings"]["salchicher"]
        client = SimpleNamespace(responses=SimpleNamespace(create=AsyncMock(
            return_value=SimpleNamespace(output_text=json.dumps({"action": "comfort"})))))
        manager = MagicMock()
        manager.__aenter__ = AsyncMock(return_value=client)
        manager.__aexit__ = AsyncMock(return_value=False)
        with patch.dict(os.environ, {"OPENAI_API_KEY": "synthetic"}), \
                patch.object(salchicher_service, "AsyncOpenAI", return_value=manager):
            reply, _ = await salchicher_service.generate_care_reply(
                [{"role": "user", "content": "Hola, me duele la cabecita"}], [], private_greeting=approved)
        self.assertNotIn(approved, reply)
        self.assertNotIn(approved, str(client.responses.create.call_args))
        client.responses.create.assert_awaited_once()


class MimosugaPrivateContextTests(unittest.IsolatedAsyncioTestCase):
    def runtime(self, chat_id, context):
        """Compile just the handler, with no module-level credentials or network."""
        source = Path(__file__).resolve().parents[1] / "main.py"
        function = next(node for node in ast.parse(source.read_text(encoding="utf-8")).body
                        if isinstance(node, ast.AsyncFunctionDef) and node.name == "process_auto_reply_buffer")
        namespace = {
            "auto_reply_buffers": {"buffer": {"chat_id": chat_id, "messages": ["Hola"]}},
            "auto_reply_tasks": {}, "centralita_app": SimpleNamespace(bot=SimpleNamespace(send_message=AsyncMock())),
            "auto_reply_enabled": lambda animal: True, "openai_available": lambda: True,
            "database": SimpleNamespace(db_available=lambda: True, get_latest_delivered_story=AsyncMock(return_value=None),
                                        create_auto_reply_draft=AsyncMock()),
            "get_mimosuga_day_context": lambda: {"today_entries": [], "previous_day_entries": [], "previous_date": ""},
            "get_history": lambda *args: [], "context_for": MagicMock(side_effect=context),
            "generate_soft_mimosuga_reply": AsyncMock(return_value={"should_reply": False, "reason": "Pausa de prueba"}),
            "owner_chat_id": lambda: 999, "logger": MagicMock(),
        }
        exec(compile(ast.Module(body=[function], type_ignores=[]), str(source), "exec"), namespace)
        return namespace

    async def test_handler_binds_context_to_buffer_recipient_after_story_lookup(self):
        for chat_id in (101, 202):
            current = [""]
            namespace = self.runtime(chat_id, lambda recipient, animal: current[0] if recipient == 101 else "")

            async def story_lookup(**kwargs):
                current[0] = "SYNTHETIC_ACHIEVEMENT"

            namespace["database"].get_latest_delivered_story.side_effect = story_lookup
            await namespace["process_auto_reply_buffer"]("buffer")
            generated = namespace["generate_soft_mimosuga_reply"].call_args.kwargs
            self.assertEqual(generated["private_context"], current[0] if chat_id == 101 else "")
            namespace["context_for"].assert_called_with(chat_id, "mimosuga")
            namespace["database"].get_latest_delivered_story.assert_awaited_once_with(
                narrator="Mimosuga", telegram_user_id=chat_id)

    async def test_handler_discards_context_revoked_while_generating(self):
        current = ["SYNTHETIC_ACHIEVEMENT"]
        namespace = self.runtime(101, lambda *args: current[0])

        async def generate(**kwargs):
            current[0] = ""
            return {"should_reply": True, "reply": "OBSOLETE_PRIVATE_REPLY"}

        namespace["generate_soft_mimosuga_reply"].side_effect = generate
        await namespace["process_auto_reply_buffer"]("buffer")
        namespace["database"].create_auto_reply_draft.assert_not_awaited()
        namespace["centralita_app"].bot.send_message.assert_not_awaited()


class CourtPrivateContextTests(unittest.IsolatedAsyncioTestCase):
    def runtime(self, *, accused="patita"):
        source = Path(__file__).resolve().parents[1] / "main.py"
        handlers = {"court_defense_callback", "process_court_buffer"}
        functions = [node for node in ast.parse(source.read_text(encoding="utf-8")).body
                     if isinstance(node, ast.AsyncFunctionDef) and node.name in handlers]
        # Annotations belong to Telegram, while these tests need only plain fakes.
        for function in functions:
            for argument in function.args.args:
                argument.annotation = None
        current_context = ["SYNTHETIC_ACHIEVEMENT"]
        recipient = 101 if accused == "patita" else 999
        query = SimpleNamespace(data=f"court:10:{accused}:calma", answer=AsyncMock(),
                                from_user=SimpleNamespace(id=recipient),
                                message=SimpleNamespace(chat_id=recipient, reply_text=AsyncMock()))
        case = {"id": 10, "accusation": "Una galleta de cuento"}
        database = SimpleNamespace(db_available=lambda: True,
                                   get_active_court_case=AsyncMock(return_value=case),
                                   add_court_message=AsyncMock(), get_court_messages=AsyncMock(return_value=[]),
                                   get_recent_court_precedents=AsyncMock(return_value=[]),
                                   sentence_court_case=AsyncMock())
        court_bot = SimpleNamespace(send_message=AsyncMock(), send_chat_action=AsyncMock())
        namespace = {
            "owner_chat_id": lambda: 999, "get_partner_chat_id": lambda animal: 101,
            "openai_available": lambda: True, "COURT_DEFENSE_STYLES": {"calma": "Una defensa tranquila"},
            "database": database, "context_for": MagicMock(side_effect=lambda *args: current_context[0]),
            "generate_court_interrogation": AsyncMock(return_value={"question": "Una pregunta de cuento"}),
            "generate_court_reply": AsyncMock(return_value={"status": "continue", "reply": "Una resolución de cuento"}),
            "logger": MagicMock(), "court_buffers": {"buffer": {"case_id": 10, "chat_id": 101,
                                                                  "sender": accused, "messages": ["Una alegación"]}},
            "court_tasks": {}, "animal_apps": {"corte": SimpleNamespace(bot=court_bot)},
            "centralita_app": SimpleNamespace(bot=SimpleNamespace(send_message=AsyncMock())),
            "ChatAction": SimpleNamespace(TYPING="typing"), "append_history": MagicMock(),
        }
        exec(compile(ast.Module(body=functions, type_ignores=[]), str(source), "exec"), namespace)
        return namespace, query, current_context, court_bot

    async def test_interrogation_uses_only_the_actual_compareciente_context(self):
        for accused in ("patita", "admin"):
            namespace, query, current, _ = self.runtime(accused=accused)
            await namespace["court_defense_callback"](SimpleNamespace(callback_query=query), None)
            arguments = namespace["generate_court_interrogation"].call_args.kwargs
            self.assertEqual(arguments["private_context"], current[0] if accused == "patita" else "")
            if accused == "patita":
                namespace["context_for"].assert_called_with(101, "corte")
            else:
                namespace["context_for"].assert_not_called()
            self.assertEqual(query.message.reply_text.await_count, 2)

    async def test_interrogation_discards_a_profile_revoked_during_generation(self):
        namespace, query, current, _ = self.runtime()

        async def generate(**kwargs):
            current[0] = ""
            return {"question": "OBSOLETE_PRIVATE_QUESTION"}

        namespace["generate_court_interrogation"].side_effect = generate
        await namespace["court_defense_callback"](SimpleNamespace(callback_query=query), None)
        query.message.reply_text.assert_not_awaited()
        # Only the selected defense was stored before generation, not its answer.
        namespace["database"].add_court_message.assert_awaited_once_with(10, "patita", "[Estrategia de defensa] Una defensa tranquila")

    async def test_interrogation_rechecks_permission_after_saving_before_delivery(self):
        namespace, query, current, _ = self.runtime()

        async def store(case_id, sender, text):
            if sender == "court":
                current[0] = ""

        namespace["database"].add_court_message.side_effect = store
        await namespace["court_defense_callback"](SimpleNamespace(callback_query=query), None)
        query.message.reply_text.assert_not_awaited()

    async def test_decision_discards_context_changed_during_generation_or_typing(self):
        for stage in ("generation", "typing"):
            namespace, _, current, court_bot = self.runtime()

            async def generate(**kwargs):
                self.assertEqual(kwargs["private_context"], "SYNTHETIC_ACHIEVEMENT")
                if stage == "generation":
                    current[0] = "SYNTHETIC_CORRECTION"
                return {"status": "sentence", "reply": "OBSOLETE_PRIVATE_DECISION"}

            async def typing(*args):
                current[0] = ""

            namespace["generate_court_reply"].side_effect = generate
            court_bot.send_chat_action.side_effect = typing
            await namespace["process_court_buffer"]("buffer")
            namespace["context_for"].assert_called_with(101, "corte")
            court_bot.send_message.assert_not_awaited()
            namespace["database"].add_court_message.assert_not_awaited()
            namespace["database"].sentence_court_case.assert_not_awaited()
            namespace["centralita_app"].bot.send_message.assert_not_awaited()
            namespace["append_history"].assert_not_called()

    async def test_decision_keeps_normal_delivery_when_context_is_unchanged(self):
        namespace, _, current, court_bot = self.runtime()
        await namespace["process_court_buffer"]("buffer")
        self.assertEqual(namespace["generate_court_reply"].call_args.kwargs["private_context"], current[0])
        court_bot.send_message.assert_awaited_once_with(chat_id=101, text="Una resolución de cuento")
        namespace["database"].add_court_message.assert_awaited_once_with(10, "court", "Una resolución de cuento")
        namespace["centralita_app"].bot.send_message.assert_awaited_once()


if __name__ == "__main__":
    unittest.main()
