"""Credential renewal and explicit disclosure regression tests."""
import json
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from credential_management import saved_tunnel, saved_bearer, renew_tunnel, renew_settings
from couchdb_check import CouchCheckError
from onboarding import collect_status, render_page, Handler
from settings_import import SettingsImportError
from tunnel_key import TunnelKeyError

TOKEN = "fictional-bearer-123456789012345678901234"
KEY = "fictional-tunnel-key"
NEW = "fictional-tunnel-new"


class CredentialsTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name)
        self.settings = {"couchDB_URI": "https://example.invalid", "couchDB_DBNAME": "test",
                         "couchDB_USER": "test", "couchDB_PASSWORD": "fake-old", "encrypt": True}

    def test_tunnel_import_replace_and_private_permissions(self):
        renew_tunnel(self.base, KEY)
        with self.assertRaises(TunnelKeyError):
            renew_tunnel(self.base, NEW)
        self.assertEqual(saved_tunnel(self.base), KEY)
        renew_tunnel(self.base, NEW, replace=True)
        self.assertEqual(saved_tunnel(self.base), NEW)
        self.assertEqual((self.base / "tunnel/api-key").stat().st_mode & 0o777, 0o600)
        with self.assertRaises(TunnelKeyError):
            renew_tunnel(self.base, "invalid", replace=True)
        self.assertEqual(saved_tunnel(self.base), NEW)

    def test_settings_validate_and_preserve_on_error(self):
        renew_settings(self.base, json.dumps(self.settings).encode())
        path = self.base / "settings/livesync-operativo.json"
        old = path.read_bytes()
        new = {**self.settings, "couchDB_PASSWORD": "fake-new"}
        with self.assertRaises(SettingsImportError):
            renew_settings(self.base, json.dumps(new).encode())
        with self.assertRaises(SettingsImportError):
            renew_settings(self.base, json.dumps({**new, "encrypt": False}).encode(), replace=True)
        with patch("credential_management.check_couchdb", side_effect=CouchCheckError("test")):
            with self.assertRaises(CouchCheckError):
                renew_settings(self.base, json.dumps(new).encode(), replace=True)
        self.assertEqual(path.read_bytes(), old)
        with patch("credential_management.check_couchdb") as check:
            renew_settings(self.base, json.dumps(new).encode(), replace=True)
            check.assert_called_once()
        self.assertEqual(json.loads(path.read_bytes()), new)

    def test_default_html_does_not_disclose_secrets(self):
        renew_tunnel(self.base, KEY)
        (self.base / "options.json").write_text(json.dumps({"remote_mcp_api_key": TOKEN}))
        status = collect_status(self.base, self.base / "unused")
        page = render_page(status)
        self.assertNotIn(KEY, page)
        self.assertNotIn(TOKEN, page)
        self.assertIn("View saved tunnel key", page)
        self.assertIn("View saved Bearer token", page)
        explicit = render_page(status, revealed=("Saved Bearer", saved_bearer(self.base)))
        self.assertIn(TOKEN, explicit)
        self.assertNotIn(KEY, explicit)
        self.assertNotIn("<script>", render_page(status, revealed=("Key", "<script>")))

    def test_no_symlink_reads(self):
        folder = self.base / "tunnel"
        folder.mkdir()
        (self.base / "outside").write_text(KEY)
        (folder / "api-key").symlink_to(self.base / "outside")
        with self.assertRaises(OSError):
            saved_tunnel(self.base)

    def test_running_services_cannot_be_hidden_by_unapplied_options(self):
        (self.base / "options.json").write_text(json.dumps({
            "enable_livesync": False, "enable_tunnel": False
        }))
        with patch.dict("os.environ", {"OBSIDIAN_RUNNING_LIVESYNC": "1", "OBSIDIAN_RUNNING_TUNNEL": "1"}):
            status = collect_status(self.base, self.base / "unused")
        self.assertTrue(status["sync_enabled"])
        self.assertTrue(status["tunnel_enabled"])
        page = render_page(status)
        self.assertNotIn("name='tunnel_key'", page)
        self.assertNotIn("name='settings'", page)

    def test_ingress_peer_not_forwarded_headers(self):
        handler = object.__new__(Handler)
        handler.send_error = lambda code: None
        handler.client_address = ("127.0.0.1", 1)
        self.assertFalse(handler._allowed())
        handler.client_address = ("172.30.32.2", 1)
        self.assertTrue(handler._allowed())
