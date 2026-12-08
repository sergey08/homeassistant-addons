"""Explicit, local administrator credential operations for Ingress."""
import json
import os
import stat
import tempfile
from pathlib import Path
from threading import RLock

from couchdb_check import check_couchdb
from private_files import write_private_file
from settings_import import SettingsImportError, validate_settings_json, import_settings_json
from tunnel_key import TunnelKeyError, validate_runtime_key, store_runtime_key

LOCK = RLock()
AUTH_FIELDS = {"couchDB_USER", "couchDB_PASSWORD"}


def read_private(target, limit):
    """Bounded, regular-file-only read; never follow credential symlinks."""
    target = Path(target)
    if target.parent.is_symlink() or target.parent.parent.is_symlink():
        raise ValueError("Unsafe credential path")
    fd = os.open(target, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    with os.fdopen(fd, "rb") as stream:
        info = os.fstat(stream.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_size > limit:
            raise ValueError("Invalid credential file")
        raw = stream.read(limit + 1)
        if len(raw) > limit:
            raise ValueError("Invalid credential file")
        return raw


def saved_tunnel(base):
    return validate_runtime_key(read_private(Path(base) / "tunnel/api-key", 8192)).decode("utf-8")


def saved_bearer(data):
    options = json.loads(read_private(Path(data) / "options.json", 262144))
    value = options.get("remote_mcp_api_key", "")
    if not isinstance(value, str) or not value:
        raise ValueError("No saved Bearer token")
    return value


def renew_tunnel(base, raw, *, replace=False):
    with LOCK:
        return store_runtime_key(raw, base, replace=replace)


def renew_settings(base, raw, *, replace=False):
    """For existing settings, allow only CouchDB credential changes after validation."""
    with LOCK:
        base = Path(base)
        new = validate_settings_json(raw)
        target = base / "settings/livesync-operativo.json"
        if target.exists() or target.is_symlink():
            if not replace:
                raise SettingsImportError("Confirm replacement of the existing LiveSync settings")
            previous = validate_settings_json(read_private(target, 131072))
            if {k:v for k,v in previous.items() if k not in AUTH_FIELDS} != {k:v for k,v in new.items() if k not in AUTH_FIELDS}:
                raise SettingsImportError("Changing database, encryption or replication settings requires a separate migration")
            with tempfile.TemporaryDirectory(prefix=".credentials-", dir=base) as tmp:
                staged = Path(tmp) / "settings.json"
                write_private_file(staged, raw)
                check_couchdb(staged)
            return import_settings_json(raw, base, replace=True)
        if replace:
            raise SettingsImportError("No existing settings to replace")
        return import_settings_json(raw, base)
