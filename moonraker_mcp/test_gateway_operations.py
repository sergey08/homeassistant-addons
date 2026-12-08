"""End-to-end local HTTP gateway tests with simulated printer writes."""
import json
import tempfile
import threading
import unittest
import urllib.request
import urllib.error
import uuid
from pathlib import Path
from unittest.mock import patch
from http.server import ThreadingHTTPServer

import gateway
from print_operation_journal import OperationJournal


class GatewayOperationTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.path = str(Path(temp.name) / "operations.sqlite3")
        self.operation_id = str(uuid.uuid4())
        journal = patch.object(gateway, "PRINT_JOURNAL", OperationJournal(self.path))
        journal.start()
        self.addCleanup(journal.stop)
        env = patch.dict("os.environ", {"MOONRAKER_URL": "http://127.0.0.1:7125"})
        env.start()
        self.addCleanup(env.stop)
        class TestHandler(gateway.Handler):
            token = "offline-test-token"
            allowed = frozenset(gateway.LOCAL_PRINT_WRITE_TOOLS) | {gateway.OPERATION_STATUS_TOOL}
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), TestHandler)
        self.addCleanup(self.server.server_close)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.addCleanup(self.server.shutdown)

    def call(self, rpc_id, action="resume", operation_id=None, extra=None):
        args = {"confirmation": "CONFIRM_" + action.upper(),
                "operation_id": operation_id or self.operation_id}
        args.update(extra or {})
        if action == "operation_status":
            args.pop("confirmation")
        request = urllib.request.Request(
            "http://127.0.0.1:%d/mcp" % self.server.server_port,
            data=json.dumps({"jsonrpc": "2.0", "id": rpc_id, "method": "tools/call",
                             "params": {"name": "moonraker_safe_print_" + action,
                                        "arguments": args}}).encode(),
            headers={"Authorization": "Bearer offline-test-token",
                     "Content-Type": "application/json", "Accept": "application/json"})
        with urllib.request.urlopen(request, timeout=5) as response:
            payload = json.load(response)
        self.assertEqual(payload["id"], rpc_id)
        return payload["result"]

    def test_replay_different_rpc_id_and_reopened_journal(self):
        with patch.object(gateway, "execute_print_action",
                          return_value={"accepted": True, "action": "resume"}) as execute:
            first = json.loads(self.call(1)["content"][0]["text"])
            self.assertFalse(first["replayed"])
            with patch.object(gateway, "PRINT_JOURNAL", OperationJournal(self.path)):
                second = json.loads(self.call(2)["content"][0]["text"])
            self.assertTrue(second["replayed"])
            self.assertTrue(second["accepted"])
            execute.assert_called_once()

    def test_conflicting_action_is_blocked(self):
        with patch.object(gateway, "execute_print_action",
                          return_value={"accepted": True}) as execute:
            self.call(1)
            self.assertTrue(self.call(2, action="pause")["isError"])
            execute.assert_called_once()

    def test_unknown_reservation_never_executes(self):
        import hashlib
        args = {"confirmation": "CONFIRM_RESUME", "operation_id": self.operation_id}
        fingerprint = hashlib.sha256(json.dumps(
            ["moonraker_safe_print_resume", args], sort_keys=True,
            separators=(",", ":")).encode()).hexdigest()
        gateway.PRINT_JOURNAL.reserve(self.operation_id, fingerprint)
        with patch.object(gateway, "execute_print_action") as execute:
            result = json.loads(self.call(1)["content"][0]["text"])
            self.assertEqual(result["outcome"], "pending_or_unknown")
            execute.assert_not_called()

    def test_unknown_result_is_cached(self):
        with patch.object(gateway, "execute_print_action",
                          side_effect=gateway.PrintControlError("outcome unknown")) as execute:
            first = json.loads(self.call(1)["content"][0]["text"])
            second = json.loads(self.call(2)["content"][0]["text"])
            self.assertEqual(first["outcome"], "unconfirmed")
            self.assertEqual(second["outcome"], "unconfirmed")
            self.assertTrue(second["replayed"])
            execute.assert_called_once()

    def test_status_preserves_original_and_never_executes(self):
        with patch.object(gateway, "execute_print_action",
                          side_effect=gateway.PrintControlError("outcome unknown")) as execute:
            self.call(1)
            with patch.object(gateway, "PRINT_JOURNAL", OperationJournal(self.path)), \
                 patch.object(gateway, "print_snapshot", return_value={"state": "printing"}):
                result = json.loads(self.call(2, action="operation_status")["content"][0]["text"])
                self.assertEqual(result["status"], "recorded")
                self.assertEqual(result["original_result"]["outcome"], "unconfirmed")
                self.assertFalse(result["original_result"]["accepted"])
                self.assertEqual(result["current_observation"]["state"], "printing")
                self.assertFalse(result["current_observation"]["causality_confirmed"])
                self.assertEqual(gateway.PRINT_JOURNAL.lookup(self.operation_id)["original_result"],
                                 result["original_result"])
            execute.assert_called_once()

    def test_missing_status_does_not_create_journal_or_contact_printer(self):
        with patch.object(gateway, "execute_print_action") as execute, \
             patch.object(gateway, "print_snapshot") as snapshot:
            result = json.loads(self.call(1, action="operation_status")["content"][0]["text"])
            self.assertEqual(result["status"], "not_found")
            self.assertFalse(Path(self.path).exists())
            execute.assert_not_called()
            snapshot.assert_not_called()

    def test_pending_status_does_not_execute(self):
        gateway.PRINT_JOURNAL.reserve(self.operation_id, "test")
        with patch.object(gateway, "execute_print_action") as execute, \
             patch.object(gateway, "print_snapshot", side_effect=TimeoutError):
            result = json.loads(self.call(1, action="operation_status")["content"][0]["text"])
            self.assertEqual(result["status"], "pending_or_unknown")
            self.assertEqual(result["current_observation"]["state"], "unavailable")
            execute.assert_not_called()

if __name__ == "__main__":
    unittest.main()
