"""Persistent at-most-once reservation for physical print operations.

A committed reservation is never automatically removed, even after a crash.
An uncertain result must be reconciled by reading printer state.
"""
import json
import os
import sqlite3
import uuid
from contextlib import closing

class OperationError(ValueError):
    pass

def validate_operation_id(value):
    if not isinstance(value, str) or len(value) != 36:
        raise OperationError("A canonical UUID4 operation_id is required")
    try:
        parsed = uuid.UUID(value)
    except ValueError as exc:
        raise OperationError("Invalid operation_id") from exc
    if parsed.version != 4 or str(parsed) != value:
        raise OperationError("A canonical UUID4 operation_id is required")
    return value

class OperationJournal:
    def __init__(self, path):
        self.path = path

    def _connect(self):
        conn = sqlite3.connect(self.path, timeout=5, isolation_level=None)
        try:
            conn.execute("PRAGMA synchronous=FULL")
            conn.execute("CREATE TABLE IF NOT EXISTS operations (id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL, result TEXT)")
            return conn
        except BaseException:
            conn.close()
            raise

    def reserve(self, operation_id, fingerprint):
        validate_operation_id(operation_id)
        with closing(self._connect()) as conn:
            conn.execute("BEGIN IMMEDIATE")
            row = conn.execute("SELECT fingerprint, result FROM operations WHERE id=?", (operation_id,)).fetchone()
            if row:
                conn.commit()
                if row[0] != fingerprint:
                    raise OperationError("Operation identifier already used for different arguments")
                return False, json.loads(row[1]) if row[1] is not None else None
            if conn.execute("SELECT COUNT(*) FROM operations").fetchone()[0] >= 100000:
                raise OperationError("Operation journal capacity reached; physical commands blocked")
            conn.execute("INSERT INTO operations VALUES (?, ?, NULL)", (operation_id, fingerprint))
            conn.commit()
            return True, None

    def finish(self, operation_id, result):
        with closing(self._connect()) as conn:
            conn.execute("UPDATE operations SET result=? WHERE id=? AND result IS NULL",
                         (json.dumps(result, ensure_ascii=False), operation_id))

    def lookup(self, operation_id):
        """Read an existing reservation without creating or changing any row."""
        validate_operation_id(operation_id)
        # Read-only connection: even a missing database is not created.
        from pathlib import Path
        uri = Path(self.path).resolve().as_uri() + "?mode=ro"
        if not Path(self.path).exists():
            return {"status": "not_found"}
        with closing(sqlite3.connect(uri, uri=True, timeout=5)) as conn:
            row = conn.execute("SELECT result FROM operations WHERE id=?", (operation_id,)).fetchone()
        if row is None:
            return {"status": "not_found"}
        if row[0] is None:
            return {"status": "pending_or_unknown"}
        return {"status": "recorded", "original_result": json.loads(row[0])}
