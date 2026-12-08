"""Read-only local service diagnostics. Never return credentials or note contents."""
import os
import socket
from pathlib import Path


def listening(port):
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=1):
            return True
    except OSError:
        return False


def process_state(name):
    value = os.environ.get("OBSIDIAN_PID_" + name.upper())
    if not value:
        return "disabled"
    try:
        pid = int(value)
        if pid <= 1:
            return "unavailable"
        # A child process may be a zombie until Supervisor reaps it.
        status = Path(f"/proc/{pid}/stat").read_text()
        state = status.rsplit(")", 1)[1].split()[0]
        if state in ("Z", "X"):
            return "unavailable"
        os.kill(pid, 0)
        return "running"
    except (OSError, ValueError, IndexError):
        return "unavailable"


def collect_diagnostics(status, active_vault=Path("/vault")):
    """Distinguish live local checks from settings and external verification."""
    try:
        vault = active_vault.resolve(strict=True)
        vault_ready = vault.is_dir() and os.access(vault, os.R_OK | os.X_OK)
        active = str(vault)
    except (OSError, RuntimeError):
        vault_ready = False
        active = ""
    remote = process_state("remote_mcp")
    return {
        "vault": "ready" if vault_ready else "unavailable",
        "active_vault": active,
        "pending_vault": bool(active and active != status["vault_location"]),
        "mcp": "ready" if listening(8765) else "unavailable",
        "livesync": process_state("livesync"),
        "tunnel": process_state("tunnel"),
        "remote": ("ready" if listening(8766) else "unavailable") if remote == "running" else remote,
        "couchdb": "not_checked" if status["sync_settings"] else "not_configured",
    }
