"""Offline regression tests: no Moonraker connection and no physical printer actions."""
import io
import json
import unittest
from unittest.mock import patch

from moonraker_print_control import execute_print_action, PrintControlError


class Response:
    def __init__(self, payload):
        self.data = io.BytesIO(json.dumps(payload).encode())

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.data.close()

    def read(self, count):
        return self.data.read(count)


class PrintControlTests(unittest.TestCase):
    def run_action(self, action, state, confirmation, filename=None, expected_filename=None):
        requests = []

        def fake_open(req, timeout=10):
            requests.append((req.get_method(), req.full_url))
            return Response({"result": "ok"})

        with patch("moonraker_print_control._state", return_value={
            "state": state, "filename": "test.gcode"
        }):
            result = execute_print_action(
                "http://127.0.0.1:7125", "", action, confirmation,
                filename=filename, expected_filename=expected_filename,
                opener=fake_open)
        return result, requests

    def test_pause_printing(self):
        result, requests = self.run_action("pause", "printing", "CONFIRM_PAUSE")
        self.assertTrue(result["accepted"])
        self.assertEqual(len(requests), 1)
        self.assertEqual(requests[0][0], "POST")
        self.assertTrue(requests[0][1].endswith("/printer/print/pause"))

    def test_resume_paused(self):
        result, requests = self.run_action("resume", "paused", "CONFIRM_RESUME")
        self.assertTrue(result["accepted"])
        self.assertTrue(requests[0][1].endswith("/printer/print/resume"))

    def test_cancel_matching_filename(self):
        result, requests = self.run_action(
            "cancel", "printing", "CONFIRM_CANCEL", expected_filename="test.gcode")
        self.assertTrue(result["accepted"])
        self.assertTrue(requests[0][1].endswith("/printer/print/cancel"))

    def test_reject_cancel_wrong_filename(self):
        with self.assertRaises(PrintControlError):
            self.run_action(
                "cancel", "printing", "CONFIRM_CANCEL", expected_filename="other.gcode")

    def test_reject_pause_when_idle(self):
        with self.assertRaises(PrintControlError):
            self.run_action("pause", "complete", "CONFIRM_PAUSE")

    def test_reject_resume_when_printing(self):
        with self.assertRaises(PrintControlError):
            self.run_action("resume", "printing", "CONFIRM_RESUME")

    def test_reject_without_confirmation(self):
        with self.assertRaises(PrintControlError):
            self.run_action("pause", "printing", "WRONG")

    def test_reject_start_without_file(self):
        with self.assertRaises(PrintControlError):
            self.run_action("start", "standby", "CONFIRM_START")


    def test_pause_rejects_unconfirmed_moonraker_response(self):
        def fake_open(req, timeout=10):
            return Response({"result": {"unexpected": True}})
        with patch("moonraker_print_control._state", return_value={
            "state": "printing", "filename": "test.gcode"
        }):
            with self.assertRaisesRegex(PrintControlError, "did not confirm"):
                execute_print_action(
                    "http://127.0.0.1:7125", "", "pause", "CONFIRM_PAUSE",
                    opener=fake_open)

    def test_pause_network_failure_does_not_claim_success(self):
        from urllib.error import URLError
        def fake_open(req, timeout=10):
            raise URLError("offline")
        with patch("moonraker_print_control._state", return_value={
            "state": "printing", "filename": "test.gcode"
        }):
            with self.assertRaisesRegex(PrintControlError, "outcome unknown"):
                execute_print_action(
                    "http://127.0.0.1:7125", "", "pause", "CONFIRM_PAUSE",
                    opener=fake_open)

    def test_resume_timeout_is_uncertain_and_not_retried(self):
        calls = []
        def fake_open(req, timeout=10):
            calls.append(req.full_url)
            raise TimeoutError("response lost")
        with patch("moonraker_print_control.time.sleep", return_value=None), \
             patch("moonraker_print_control._state", return_value={
            "state": "paused", "filename": "test.gcode"
        }):
            with self.assertRaisesRegex(PrintControlError, "outcome unknown"):
                execute_print_action("http://127.0.0.1:7125", "", "resume",
                                     "CONFIRM_RESUME", opener=fake_open)
        self.assertEqual(len(calls), 1)


    def test_resume_delayed_transition_is_observed_without_repost(self):
        states = iter([{"state": "paused", "filename": "test.gcode"},
                       {"state": "paused", "filename": "test.gcode"},
                       {"state": "paused", "filename": "test.gcode"},
                       {"state": "printing", "filename": "test.gcode"}])
        methods = []
        def fake_open(req, timeout=10):
            methods.append(req.get_method())
            raise TimeoutError("lost reply")
        with patch("moonraker_print_control._state", side_effect=lambda *a, **kw: next(states)), \
             patch("moonraker_print_control.time.sleep", return_value=None):
            result = execute_print_action("http://127.0.0.1:7125", "", "resume",
                                          "CONFIRM_RESUME", opener=fake_open)
        self.assertEqual(methods, ["POST"])
        self.assertEqual(result["observed_state"], "printing")
        self.assertEqual(result["observation_attempts"], 3)
        self.assertFalse(result["accepted"])

    def test_resume_timeout_readback_observes_matching_job(self):
        calls = []
        states = iter([{"state": "paused", "filename": "test.gcode"},
                       {"state": "printing", "filename": "test.gcode"}])
        def fake_open(req, timeout=10):
            calls.append(req.get_method())
            raise TimeoutError("lost reply")
        with patch("moonraker_print_control._state", side_effect=lambda *a, **kw: next(states)):
            result = execute_print_action("http://127.0.0.1:7125", "", "resume",
                                          "CONFIRM_RESUME", opener=fake_open)
        self.assertEqual(calls, ["POST"])
        self.assertFalse(result["accepted"])
        self.assertEqual(result["observed_state"], "printing")
        self.assertEqual(result["outcome"], "response_lost_state_changed")

    def test_resume_timeout_matching_completed_job(self):
        states = iter([{"state": "paused", "filename": "test.gcode"},
                       {"state": "complete", "filename": "test.gcode"}])
        calls = []
        def fake_open(req, timeout=10):
            calls.append(req.get_method())
            raise TimeoutError("lost reply")
        with patch("moonraker_print_control._state", side_effect=lambda *a, **kw: next(states)):
            result = execute_print_action("http://127.0.0.1:7125", "", "resume",
                                          "CONFIRM_RESUME", opener=fake_open)
        self.assertEqual(calls, ["POST"])
        self.assertEqual(result["observed_state"], "complete")
        self.assertFalse(result["accepted"])

    def test_resume_timeout_still_paused_is_unknown(self):
        states = iter([{"state": "paused", "filename": "test.gcode"},
                       {"state": "paused", "filename": "test.gcode"}])
        def fake_open(req, timeout=10):
            raise TimeoutError("lost reply")
        with patch("moonraker_print_control.time.sleep", return_value=None), \
             patch("moonraker_print_control._state", side_effect=lambda *a, **kw: next(states, {"state": "paused", "filename": "test.gcode"})):
            with self.assertRaisesRegex(PrintControlError, "outcome unknown"):
                execute_print_action("http://127.0.0.1:7125", "", "resume",
                                     "CONFIRM_RESUME", opener=fake_open)

    def test_resume_timeout_different_job_is_not_confirmation(self):
        states = iter([{"state": "paused", "filename": "test.gcode"},
                       {"state": "printing", "filename": "other.gcode"}])
        def fake_open(req, timeout=10):
            raise TimeoutError("lost reply")
        with patch("moonraker_print_control.time.sleep", return_value=None), \
             patch("moonraker_print_control._state", side_effect=lambda *a, **kw: next(states, {"state": "paused", "filename": "test.gcode"})):
            with self.assertRaisesRegex(PrintControlError, "outcome unknown"):
                execute_print_action("http://127.0.0.1:7125", "", "resume",
                                     "CONFIRM_RESUME", opener=fake_open)

    def test_resume_timeout_readback_failure_remains_unknown(self):
        states = iter([{"state": "paused", "filename": "test.gcode"}])
        def fake_open(req, timeout=10):
            raise TimeoutError("lost reply")
        def read_state(*args, **kwargs):
            try:
                return next(states)
            except StopIteration:
                raise PrintControlError("Printer state unavailable")
        with patch("moonraker_print_control.time.sleep", return_value=None), \
             patch("moonraker_print_control._state", side_effect=read_state):
            with self.assertRaisesRegex(PrintControlError, "outcome unknown"):
                execute_print_action("http://127.0.0.1:7125", "", "resume",
                                     "CONFIRM_RESUME", opener=fake_open)

    def test_resume_longer_timeout_only_for_resume(self):
        for action, state, expected_timeout in (("resume", "paused", 20),
                                                  ("pause", "printing", 10)):
            calls = []
            def fake_open(req, timeout=10):
                calls.append((req.get_method(), timeout))
                return Response({"result": "ok"})
            with patch("moonraker_print_control._state", return_value={
                "state": state, "filename": "test.gcode"
            }):
                result = execute_print_action("http://127.0.0.1:7125", "", action,
                                              "CONFIRM_" + action.upper(), opener=fake_open)
            self.assertTrue(result["accepted"])
            self.assertEqual(calls, [("POST", expected_timeout)])

    def test_resume_observes_late_transition_on_sixth_read(self):
        paused = {"state": "paused", "filename": "test.gcode"}
        states = iter([paused] * 6 + [{"state": "printing", "filename": "test.gcode"}])
        calls = []
        def fake_open(req, timeout=10):
            calls.append((req.get_method(), timeout))
            raise TimeoutError("lost reply")
        with patch("moonraker_print_control._state", side_effect=lambda *a, **kw: next(states)), \
             patch("moonraker_print_control.time.sleep", return_value=None):
            result = execute_print_action("http://127.0.0.1:7125", "", "resume",
                                          "CONFIRM_RESUME", opener=fake_open)
        self.assertEqual(calls, [("POST", 20)])
        self.assertEqual(result["observation_attempts"], 6)
        self.assertFalse(result["accepted"])

if __name__ == "__main__":
    unittest.main()
