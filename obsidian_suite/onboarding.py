#!/usr/bin/env python3
"""Administrator-only Home Assistant Ingress setup and credential management."""
import html
import json
import os
import secrets
from urllib.parse import parse_qs, urlsplit
from settings_import import SettingsImportError
from couchdb_check import check_couchdb, CouchCheckError
from tunnel_key import TunnelKeyError
from credential_management import saved_tunnel, saved_bearer, renew_tunnel, renew_settings
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from vault_selection import select_storage
from diagnostics import collect_diagnostics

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

def render_page(status, message="", revealed=None, *, lang="en", view="credentials", diagnostics=None, couchdb=None):
    """Render a bilingual page; diagnostics never receives credential values."""
    lang = "es" if lang == "es" else "en"
    view = "diagnostics" if view == "diagnostics" else "credentials"
    def t(en, es):
        return es if lang == "es" else en
    def e(value):
        return html.escape(str(value), quote=True)
    csrf = "<input type='hidden' name='csrf' value='" + CSRF_TOKEN + "'>"
    hidden = csrf + "<input type='hidden' name='lang' value='" + lang + "'><input type='hidden' name='view' value='" + view + "'>"
    def form(action, fields, label):
        return ("<form method='post' action='./'>" + hidden
                + "<input type='hidden' name='action' value='" + action + "'>"
                + fields + "<button type='submit'>" + e(label) + "</button></form>")
    def saved(flag):
        return ("<span class='status " + ("ok" if flag else "muted") + "'>"
                + (t("Saved", "Guardado") if flag else t("Not configured", "Sin configurar")) + "</span>")
    def section(title, content):
        return "<section><h2>" + e(title) + "</h2>" + content + "</section>"
    def link(page, language, title, active=False):
        return "<a" + (" aria-current='page'" if active else "") + " href='./?view=" + page + "&amp;lang=" + language + "'>" + e(title) + "</a>"
    nav = ("<nav aria-label='" + t("Sections", "Apartados") + "'>"
           + link("credentials", lang, t("Credentials", "Credenciales"), view == "credentials")
           + link("diagnostics", lang, t("Diagnostics", "Diagnóstico"), view == "diagnostics")
           + "<span class='spacer'></span>" + link(view, "en", "EN", lang == "en")
           + link(view, "es", "ES", lang == "es") + "</nav>")
    body = ""
    if message:
        # Operational helpers return safe English strings, never submitted values.
        body += "<p class='notice' role='status'>" + e(message) + "</p>"
    if view == "credentials":
        body += "<p>" + t("Change storage, tunnel ID, service switches and remote Bearer token in the native Configuration tab. Restart the app to apply those changes.",
                           "Cambia el almacenamiento, ID del túnel, activación de servicios y token Bearer remoto en la pestaña Configuración de Home Assistant. Reinicia la aplicación para aplicar los cambios.") + "</p>"
        tunnel = "<p>" + saved(status["tunnel_key"]) + "</p>"
        if status["tunnel_key"]:
            tunnel += form("reveal_tunnel", "", t("View saved tunnel key", "Consultar clave guardada"))
        if status["tunnel_enabled"]:
            tunnel += "<p>" + t("Disable the tunnel in Configuration and restart the app before renewing its key.", "Desactiva el túnel en Configuración y reinicia antes de renovar su clave.") + "</p>"
        else:
            confirm = ("<label class='confirm'><input type='checkbox' name='replace' value='yes' required> " + t("Confirm replacement of saved tunnel key", "Confirmar sustitución de la clave guardada") + "</label>") if status["tunnel_key"] else ""
            fields = confirm + "<label for='tunnel_key'>" + t("Runtime API key", "Clave de ejecución") + "</label><input id='tunnel_key' type='password' name='tunnel_key' required autocomplete='new-password'>"
            tunnel += form("save_tunnel_key", fields, t("Save private key", "Guardar clave"))
        body += section(t("OpenAI tunnel", "Túnel de OpenAI"), tunnel)
        remote = "<p>" + saved(status["bearer_saved"]) + "</p>"
        if status["bearer_saved"]:
            remote += form("reveal_bearer", "", t("View saved Bearer token", "Consultar token Bearer"))
        remote += "<p>" + t("Set or renew the token in native Configuration. Ingress never rewrites Supervisor options.", "Configura o renueva el token en Configuración nativa. Ingress no modifica las opciones de Supervisor.") + "</p>"
        body += section(t("Remote MCP", "MCP remoto"), remote)
        if status["storage_mode"] == "livesync":
            sync = "<p>" + saved(status["sync_settings"]) + "</p>"
            if status["sync_enabled"]:
                sync += "<p>" + t("Disable LiveSync and restart before replacing settings.", "Desactiva LiveSync y reinicia antes de sustituir sus ajustes.") + "</p>"
            else:
                confirm = ("<label class='confirm'><input type='checkbox' name='replace' value='yes' required> " + t("Confirm replacement of existing CouchDB credentials", "Confirmar sustitución de credenciales de CouchDB") + "</label><p>" + t("Only username and password changes for the same database and replication settings are accepted.", "Solo se admiten cambios de usuario y contraseña de la misma base y ajustes de replicación.") + "</p>") if status["sync_settings"] else ""
                fields = confirm + "<label for='settings'>LiveSync CLI JSON</label><textarea id='settings' name='settings' rows='6' required autocomplete='off' spellcheck='false'></textarea>"
                sync += form("save_settings", fields, t("Save LiveSync settings", "Guardar ajustes LiveSync"))
            body += section("LiveSync / CouchDB", sync)
        if revealed is not None:
            label, value = revealed
            body += section(label, "<p>" + t("Select and copy the value in a trusted HTTPS session. Hide it immediately; do not share screenshots.", "Selecciona y copia el valor en una sesión HTTPS de confianza. Ocúltalo después; no compartas capturas.") + "</p><textarea readonly rows='3' autocomplete='off' spellcheck='false'>" + e(value) + "</textarea>" + link("credentials", lang, t("Hide credential", "Ocultar credencial")))
    else:
        d = diagnostics if diagnostics is not None else collect_diagnostics(status)
        labels = {"ready": t("Accessible", "Accesible"), "running": t("Process running", "Proceso iniciado"),
                  "disabled": t("Disabled at startup", "Desactivado al iniciar"),
                  "unavailable": t("Unavailable", "No disponible"), "not_checked": t("Not checked", "Sin comprobar"),
                  "not_configured": t("Not configured", "Sin configurar"), "verified": t("Metadata accessible", "Metadatos accesibles"),
                  "failed": t("Check failed", "Comprobación fallida")}
        items = [(t("Active Markdown vault", "Bóveda Markdown activa"), d["vault"]),
                 (t("Private MCP listener", "Servidor MCP privado"), d["mcp"]),
                 ("CouchDB", couchdb or d["couchdb"]),
                 ("LiveSync", d["livesync"]), (t("OpenAI tunnel", "Túnel OpenAI"), d["tunnel"]),
                 (t("Remote MCP listener", "Servidor MCP remoto"), d["remote"])]
        rows = "".join("<tr><th scope='row'>" + e(label) + "</th><td><span class='status " + ("ok" if code in ("ready", "running", "verified") else "warn" if code in ("unavailable", "failed") else "muted") + "'>" + e(labels[code]) + "</span></td></tr>" for label, code in items)
        details = "<p><code>" + e(d["active_vault"] or t("Unavailable", "No disponible")) + "</code></p>"
        if d["pending_vault"]:
            details += "<p class='notice'>" + t("Configured vault differs from the active vault. Restart to apply changes.", "La bóveda configurada difiere de la activa. Reinicia para aplicar los cambios.") + "</p>"
        if status["sync_settings"]:
            details += form("check_couchdb", "", t("Check CouchDB", "Comprobar CouchDB"))
        details += "<p>" + t("TCP reachability, process state and CouchDB metadata do not prove replication, tunnel authentication or end-to-end remote access. Test with a real MCP client and a disposable note.", "La escucha TCP, el estado del proceso y los metadatos de CouchDB no demuestran replicación, autenticación del túnel ni acceso remoto extremo a extremo. Prueba con un cliente MCP real y una nota desechable.") + "</p>"
        body += section(t("Service status", "Estado de los servicios"), "<table><tbody>" + rows + "</tbody></table>" + details + link("diagnostics", lang, t("Refresh diagnostics", "Actualizar diagnóstico")))
    # Always show selected path separately, without treating it as the active mount.
    body += "<p class='foot'>" + t("Configured vault:", "Bóveda configurada:") + " <code>" + e(status["vault_location"]) + "</code></p>"
    return ("<!doctype html><html lang='" + lang + "'><meta charset='utf-8'>"
            "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            "<title>Obsidian MCP</title><style>"
            ":root{color-scheme:light dark}body{font:16px system-ui;max-width:760px;margin:1.5rem auto;padding:0 1rem;color:CanvasText;background:Canvas}"
            "h1{font-size:1.55rem;margin:0 0 .4rem}h2{font-size:1.1rem;margin:0 0 .6rem}p{line-height:1.5}nav{display:flex;gap:.45rem;align-items:center;flex-wrap:wrap;margin:1rem 0}"
            "nav a,button{padding:.55rem .8rem;border:1px solid #8888;border-radius:8px;color:inherit;background:Canvas;text-decoration:none;font:inherit;cursor:pointer}"
            "nav a[aria-current=page]{border-color:#8b5cf6;font-weight:650}.spacer{flex:1}section{border:1px solid #8885;border-radius:12px;padding:1rem;margin:1rem 0}"
            "label{display:block;margin:.65rem 0 .25rem}textarea,input[type=password]{box-sizing:border-box;width:100%;padding:.65rem;border:1px solid #888;border-radius:6px;font:inherit;background:Canvas;color:CanvasText}"
            "button{margin:.5rem 0}.status{font-size:.9rem;font-weight:600}.ok{color:#16803c}.warn{color:#b45309}.muted{opacity:.75}"
            "table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:.75rem .4rem;border-bottom:1px solid #8884}.notice{border-inline-start:3px solid #8b5cf6;padding:.6rem}.foot{font-size:.9rem;overflow-wrap:anywhere}code{overflow-wrap:anywhere}"
            "@media(prefers-color-scheme:dark){.ok{color:#86efac}.warn{color:#fbbf24}}</style>"
            "<h1>Obsidian MCP</h1><p>" + t("Home Assistant administration", "Administración de Home Assistant") + "</p>" + nav + body
            + "<p><a href='https://github.com/sergey08/homeassistant-addons/blob/main/obsidian_suite/DOCS.md' target='_blank' rel='noopener noreferrer'>" + t("Documentation", "Documentación") + "</a></p></html>")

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
        query = parse_qs(urlsplit(self.path).query)
        lang = query.get("lang", ["en"])[0]
        if "lang" not in query and self.headers.get("Accept-Language", "").lower().startswith("es"):
            lang = "es"
        view = query.get("view", ["credentials"])[0]
        content = render_page(collect_status(), lang=lang, view=view).encode("utf-8")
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
        lang = data.get("lang", ["en"])[0]
        view = data.get("view", ["credentials"])[0]
        couchdb = None
        action = data.get("action", ["save_settings"])
        replacement = data.get("replace") == ["yes"]
        try:
            if action == ["reveal_tunnel"]:
                view = "credentials"
                revealed = ("Clave de ejecución guardada" if lang == "es" else "Saved tunnel runtime key", saved_tunnel(base))
            elif action == ["reveal_bearer"]:
                view = "credentials"
                revealed = ("Token Bearer guardado" if lang == "es" else "Saved remote Bearer token", saved_bearer(DATA))
            elif action == ["save_tunnel_key"]:
                if status["tunnel_enabled"]:
                    message = "Disable the tunnel and restart before renewing the key."
                else:
                    message = renew_tunnel(base, data.get("tunnel_key", [""])[0], replace=replacement)
            elif action == ["check_couchdb"]:
                view = "diagnostics"
                message = check_couchdb(base / "settings/livesync-operativo.json")
                couchdb = "verified"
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
            if action == ["check_couchdb"]:
                couchdb = "failed"
        except (OSError, ValueError, UnicodeError):
            message = "Credential unavailable or unsafe credential path."
        if action == ["check_couchdb"] and couchdb is None:
            couchdb = "failed"
        if lang == "es" and message:
            if action == ["check_couchdb"]:
                message = ("CouchDB accesible; replicación no verificada." if couchdb == "verified"
                           else "No se pudo verificar CouchDB. Comprueba los ajustes, permisos, red y certificado TLS. Para más detalles, ejecuta el diagnóstico en inglés.")
            else:
                translations = {
                    "Disable the tunnel and restart before renewing the key.": "Desactiva el túnel y reinicia antes de renovar la clave.",
                    "Disable LiveSync and restart before replacing its settings.": "Desactiva LiveSync y reinicia antes de sustituir sus ajustes.",
                    "Credential unavailable or unsafe credential path.": "Credencial no disponible o ruta no segura.",
                    "Tunnel runtime key stored privately. Add a verified official client executable and Tunnel ID before enabling the tunnel.": "Clave guardada de forma privada. Verifica el cliente oficial y el ID antes de activar el túnel.",
                    "Settings file stored securely. Verify compatibility and CouchDB before enabling LiveSync.": "Ajustes guardados de forma segura. Verifica compatibilidad y CouchDB antes de activar LiveSync.",
                    "Confirm replacement of the existing LiveSync settings": "Confirma la sustitución de los ajustes LiveSync existentes.",
                    "Changing database, encryption or replication settings requires a separate migration": "Cambiar la base, cifrado o parámetros de replicación requiere una migración independiente.",
                    "Invalid tunnel key size or format": "Tamaño o formato de clave no válido.",
                    "Runtime key already exists or credential path is unsafe": "La clave ya existe o la ruta no es segura.",
                    "Invalid JSON settings": "JSON de ajustes no válido.",
                }
                message = translations.get(message, "No se pudo completar la operación. Revisa los datos o consulta los detalles en inglés.")
        content = render_page(collect_status(), message, revealed, lang=lang, view=view, couchdb=couchdb).encode("utf-8")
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
