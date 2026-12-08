"""Read-only diagnostics and bilingual credential UI regression checks."""
import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from diagnostics import collect_diagnostics, process_state
from onboarding import collect_status, render_page


class DiagnosticsTests(unittest.TestCase):
    def test_running_process_and_disabled(self):
        with patch.dict(os.environ, {"OBSIDIAN_PID_TEST": str(os.getpid())}):
            self.assertEqual(process_state("test"), "running")
        with patch.dict(os.environ, {"OBSIDIAN_PID_TEST": "invalid"}):
            self.assertEqual(process_state("test"), "unavailable")
        with patch.dict(os.environ, {}, clear=True):
            self.assertEqual(process_state("test"), "disabled")

    def test_active_vault_and_local_listener_distinct_from_configuration(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            actual = root / "active"
            actual.mkdir()
            status = collect_status(root, root / "unused")
            with patch("diagnostics.listening", side_effect=lambda p: p == 8765), \
                 patch("diagnostics.process_state", side_effect=lambda name: "running" if name == "livesync" else "disabled"):
                result = collect_diagnostics(status, actual)
            self.assertEqual(result["vault"], "ready")
            self.assertTrue(result["pending_vault"])
            self.assertEqual(result["mcp"], "ready")
            self.assertEqual(result["livesync"], "running")
            self.assertEqual(result["remote"], "disabled")
            self.assertEqual(result["couchdb"], "not_configured")
            self.assertEqual(result["active_vault"], str(actual))
            page = render_page(status, lang="es", view="diagnostics", diagnostics=result)
            self.assertIn("Diagnóstico", page)
            self.assertIn("Proceso iniciado", page)
            self.assertIn("La bóveda configurada difiere", page)
            self.assertIn("no demuestran replicación", page)
            self.assertNotIn("reveal_tunnel", page)
            self.assertNotIn("reveal_bearer", page)

    def test_diagnostics_never_renders_revealed_secret(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            status = collect_status(root, root / "unused")
            result = {"vault": "unavailable", "mcp": "ready", "livesync": "disabled",
                      "tunnel": "disabled", "remote": "disabled", "active_vault": "",
                      "pending_vault": False, "couchdb": "not_checked"}
            page = render_page(status, revealed=("Key", "fictional-secret"),
                               view="diagnostics", diagnostics=result, couchdb="verified")
            self.assertNotIn("fictional-secret", page)
            self.assertIn("Metadata accessible", page)
            self.assertIn("do not prove replication", page)
