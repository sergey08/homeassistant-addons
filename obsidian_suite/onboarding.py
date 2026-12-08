#!/usr/bin/env python3
"""Administrator-only Home Assistant Ingress setup and credential management."""
import html
import json
import os
import secrets
from urllib.parse import parse_qs
from settings_import import SettingsImportError
from couchdb_check import check_couchdb, CouchCheckError
from tunnel_key import TunnelKeyError
from credential_management import saved_tunnel, saved_bearer, renew_tunnel, renew_settings
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from vault_selection import select_storage

DATA = Path("/data")
LEGACY = Path("/app_configs/obsidian_bridge")
CSRF_TOKEN = secrets.token_urlsafe(32)
MAX_REQUEST = 450000
INGRESS_PEER = "172.30.32.2"

def collect_status(data=DATA, legacy=LEGACY):
    base = legacy if (legacy / "vault").is_dir() else data
    try:
        options = json.loads((data / "options.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        options = {}
    def exists(path):
        return path.is_file() and path.stat().st_size > 0
    tunnel = bool(options.get("enable_tunnel", False))
    try:
        mode, vault, sync = select_storage(options, base / "vault")
        vault_ready = vault.is_dir()
        vault_error = ""
        vault_location = str(vault.resolve(strict=False))
    except (ValueError, OSError) as exc:
        mode = "invalid"
        vault_ready = False
        vault_error = str(exc)
        vault_location = "not available"
        sync = False
    running_sync = os.environ.get("OBSIDIAN_RUNNING_LIVESYNC")
    running_tunnel = os.environ.get("OBSIDIAN_RUNNING_TUNNEL")
    return {
        "vault": vault_ready,
        "vault_location": vault_location,
        "vault_origin": ("legacy app config" if base == legacy else "add-on private data"),
        "storage_mode": mode,
        "vault_error": vault_error,
        "trash": (base / "mcp-trash").is_dir(),
        "sync_enabled": sync or running_sync == "1",
        "sync_settings": exists(base / "settings/livesync-operativo.json"),
        "tunnel_enabled": tunnel or running_tunnel == "1",
        "tunnel_id": bool(str(options.get("tunnel_id", "")).strip()),
        "tunnel_binary": (base / "tunnel/bin/tunnel-client").is_file() and os.access(base / "tunnel/bin/tunnel-client", os.X_OK),
        "tunnel_key": exists(base / "tunnel/api-key"),
        "bearer_saved": bool(options.get("remote_mcp_api_key")),
        "remote_enabled": bool(options.get("enable_remote_mcp", False)),
    }

def render_page(status, message="", revealed=None):
    items = [
        ("Markdown vault (" + status["storage_mode"] + ")", status["vault"],
         status["vault_error"] or "Check vault_path in Configuration if using local mode"),
        ("Recoverable trash", status["trash"], "Created on first startup"),
        ("LiveSync settings", status["sync_settings"], "Import settings from your Obsidian client"),
        ("LiveSync enabled", status["sync_enabled"], "Enable only after configuring synchronization"),
        ("Tunnel client executable", status["tunnel_binary"], "File present; official provenance and connectivity must be verified separately"),
        ("Tunnel runtime key", status["tunnel_key"], "Private key file present; does not prove validity"),
        ("Tunnel ID set", status["tunnel_id"], "Copy the tunnel ID into Configuration"),
        ("Tunnel enabled", status["tunnel_enabled"], "Enable after provisioning credentials"),
        ("Remote Bearer token", status["bearer_saved"], "Manage in the native Configuration tab"),
    ]
    rows = "".join(
        "<tr><td>"+html.escape(label)+"</td><td>"+("Ready" if ready else "Not configured")+
        "</td><td>"+html.escape(hint)+"</td></tr>"
        for label, ready, hint in items
    )
    vault_details = ("<p>Active Markdown vault: <code>" +
                     html.escape(status["vault_location"]) + "</code> "
                     "(" + html.escape(status["vault_origin"]) + ")</p>")
    message_html = ("<p role='status'>" + html.escape(message) + "</p>") if message else ""
    setup_form = ""
    csrf = "<input type='hidden' name='csrf' value='" + CSRF_TOKEN + "'>"
    def form(action, fields, label):
        return ("<form method='post' action='./'>" + csrf
                + "<input type='hidden' name='action' value='" + action + "'>"
                + fields + "<button type='submit'>" + label + "</button></form>")
    if status["storage_mode"] == "livesync":
        setup_form += "<h2>LiveSync credentials</h2>"
        if status["sync_settings"]:
            setup_form += form("check_couchdb", "", "Check CouchDB")
        if status["sync_enabled"]:
            setup_form += "<p>Disable LiveSync in Configuration and restart the app before replacing its settings.</p>"
        else:
            confirm = ("<label><input type='checkbox' name='replace' value='yes' required> Confirm replacement of existing CouchDB credentials</label><p>Only username and password changes for the same database and replication settings are accepted.</p>"
                       if status["sync_settings"] else "")
            setup_form += form("save_settings", confirm + "<label for='settings'>LiveSync CLI JSON</label><textarea id='settings' name='settings' rows='8' required autocomplete='off' spellcheck='false' style='display:block;width:100%'></textarea>", "Save LiveSync settings")
    setup_form += "<h2>Access credentials</h2>"
    if status["tunnel_key"]:
        setup_form += form("reveal_tunnel", "", "View saved tunnel key")
    if status["tunnel_enabled"]:
        setup_form += "<p>Disable the tunnel in Configuration and restart the app before renewing its key.</p>"
    else:
        confirm = ("<label><input type='checkbox' name='replace' value='yes' required> Confirm replacement of saved tunnel key</label>"
                   if status["tunnel_key"] else "")
        setup_form += form("save_tunnel_key", confirm + "<label for='tunnel_key'>Runtime API key</label><input id='tunnel_key' type='password' name='tunnel_key' required autocomplete='new-password' style='display:block;width:100%'>", "Save private key")
    if status["bearer_saved"]:
        setup_form += form("reveal_bearer", "", "View saved Bearer token")
    setup_form += "<p>Set or renew the Bearer token in the native Configuration tab and restart the app. Ingress never rewrites Supervisor options.</p>"
    if revealed is not None:
        label, value = revealed
        setup_form += ("<h3>" + html.escape(label) + "</h3>"
                       "<p>Visible only after your explicit request. Select and copy the value; reload to hide it.</p>"
                       "<textarea readonly rows='3' autocomplete='off' spellcheck='false' style='display:block;width:100%'>"
                       + html.escape(value) + "</textarea><p><a href='./'>Hide credential</a></p>")
    return ("<!doctype html><html lang='en'><meta charset='utf-8'>"
        "<meta name='viewport' content='width=device-width,initial-scale=1'>"
        "<title>Obsidian MCP setup</title>"
        "<style>body{font:16px system-ui;max-width:960px;margin:2em auto;padding:0 1em;"
        "background:#171925;color:#f7f8fc}a{color:#6dd8ff}table{width:100%;border-collapse:collapse}"
        "td,th{padding:12px;border-bottom:1px solid #444;text-align:left}"
        "h1{color:#bda3ff}.hint{color:#bac0d3}</style>"
        "<h1>Obsidian MCP for Home Assistant</h1>"
        "<p>Setup checklist: file presence is not proof of secure installation or working connectivity. Saved access credentials are shown only on explicit request. Note contents are never displayed.</p>"
        "<table><thead><tr><th>Requirement</th><th>Status</th><th>Next step</th></tr></thead>"
        "<tbody>"+rows+"</tbody></table>"+vault_details+message_html+setup_form
        +"<p class='hint'>CouchDB connection and end-to-end synchronization have not been verified by this checklist.</p>"
        "<p><a href='https://github.com/sergey08/homeassistant-addons/blob/main/obsidian_suite/DOCS.md'"
        " target='_blank' rel='noopener noreferrer'>Setup documentation</a></p></html>")

class Handler(BaseHTTPRequestHandler):
    def _allowed(self):
        if self.client_address[0] != INGRESS_PEER:
            self.send_error(403)
            return False
        return True

    def do_GET(self):
        if not self._allowed():
            return
        if self.path.split("?", 1)[0] not in ("/", "/index.html"):
            self.send_error(404)
            return
        content = render_page(collect_status()).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'self'")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)
    def do_POST(self):
        if not self._allowed():
            return
        if self.path.split("?", 1)[0] not in ("/", "/index.html"):
            self.send_error(404)
            return
        # CSRF-protected Ingress-only action; no request contents in logs/errors.
        length = self.headers.get("Content-Length", "")
        if not length.isdecimal() or not 0 < int(length) <= MAX_REQUEST:
            self.send_error(413)
            return
        if self.headers.get("Content-Type", "").split(";", 1)[0] != "application/x-www-form-urlencoded":
            self.send_error(415)
            return
        try:
            data = parse_qs(self.rfile.read(int(length)).decode("utf-8"), strict_parsing=True)
        except (ValueError, UnicodeDecodeError):
            self.send_error(400)
            return
        if data.get("csrf") != [CSRF_TOKEN]:
            self.send_error(403)
            return
        status = collect_status()
        base = LEGACY if (LEGACY / "vault").is_dir() else DATA
        revealed = None
        message = ""
        action = data.get("action", ["save_settings"])
        replacement = data.get("replace") == ["yes"]
        try:
            if action == ["reveal_tunnel"]:
                revealed = ("Saved tunnel runtime key", saved_tunnel(base))
            elif action == ["reveal_bearer"]:
                revealed = ("Saved remote Bearer token", saved_bearer(DATA))
            elif action == ["save_tunnel_key"]:
                if status["tunnel_enabled"]:
                    message = "Disable the tunnel and restart before renewing the key."
                else:
                    message = renew_tunnel(base, data.get("tunnel_key", [""])[0], replace=replacement)
            elif action == ["check_couchdb"]:
                message = check_couchdb(base / "settings/livesync-operativo.json")
            elif action == ["save_settings"]:
                if status["sync_enabled"] or status["storage_mode"] != "livesync":
                    message = "Disable LiveSync and restart before replacing its settings."
                else:
                    message = renew_settings(base, data.get("settings", [""])[0].encode("utf-8"), replace=replacement)
            else:
                self.send_error(400)
                return
        except (TunnelKeyError, SettingsImportError, CouchCheckError) as exc:
            message = str(exc)
        except (OSError, ValueError, UnicodeError):
            message = "Credential unavailable or unsafe credential path."
        content = render_page(collect_status(), message, revealed).encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        self.wfile.write(content)
    def log_message(self, format, *args):
        pass

if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8099), Handler).serve_forever()
