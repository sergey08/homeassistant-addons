import concurrent.futures
import tempfile
import unittest
import uuid
from pathlib import Path

from print_operation_journal import OperationJournal, OperationError, validate_operation_id


class JournalTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.path = str(Path(self.temp.name) / "operations.sqlite3")
        self.journal = OperationJournal(self.path)
        self.operation_id = str(uuid.uuid4())

    def test_reserved_operation_survives_restart(self):
        self.assertEqual(self.journal.reserve(self.operation_id, "resume"), (True, None))
        reopened = OperationJournal(self.path)
        self.assertEqual(reopened.reserve(self.operation_id, "resume"), (False, None))

    def test_completed_result_survives_restart(self):
        self.journal.reserve(self.operation_id, "resume")
        result = {"accepted": False, "observed_state": "printing"}
        self.journal.finish(self.operation_id, result)
        self.assertEqual(OperationJournal(self.path).reserve(self.operation_id, "resume"),
                         (False, result))

    def test_conflicting_operation_id(self):
        self.journal.reserve(self.operation_id, "resume")
        with self.assertRaises(OperationError):
            self.journal.reserve(self.operation_id, "cancel")

    def test_concurrent_reservations(self):
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
            outcomes = list(pool.map(lambda _: OperationJournal(self.path).reserve(
                self.operation_id, "resume"), range(24)))
        self.assertEqual(sum(fresh for fresh, _ in outcomes), 1)

    def test_invalid_operation_ids(self):
        for value in (None, "", "0", str(uuid.uuid1()), self.operation_id.upper()):
            with self.subTest(value=value), self.assertRaises(OperationError):
                validate_operation_id(value)

    def test_result_cannot_be_overwritten(self):
        self.journal.reserve(self.operation_id, "resume")
        self.journal.finish(self.operation_id, {"accepted": False})
        self.journal.finish(self.operation_id, {"accepted": True})
        self.assertEqual(self.journal.reserve(self.operation_id, "resume"),
                         (False, {"accepted": False}))

if __name__ == "__main__":
    unittest.main()
