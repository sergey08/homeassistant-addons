# Obsidian MCP Suite — User Guide

## Overview

Obsidian MCP Suite runs three services inside **one Home Assistant app**:

1. **MCP server** — seven Markdown tools: list, search, read, write, append, rename and recoverable delete.
2. **OpenAI Secure MCP Tunnel** — makes the local MCP server accessible to your authorized ChatGPT plugin without publishing port 8765.
3. **LiveSync CLI** — synchronizes Markdown notes with the existing CouchDB/Obsidian LiveSync configuration.

The app builds for **AMD64 (`amd64`) and ARM64 (`aarch64`)** on Home Assistant installations with Supervisor and app installation enabled. It supports existing `obsidian_bridge` vaults and the fresh-install modes below.

From version **0.2.7** the same MCP server can also be exposed securely to **Grok** (and other remote MCP clients) using optional Bearer-token authentication.

## Fresh installation: choose the storage mode first

The default configuration starts with **LiveSync selected but disabled**, and the **ChatGPT tunnel disabled**. This is intentional: a new installation should not require credentials before its first start.

**Local Markdown mode (no CouchDB needed):**

1. Create an existing Markdown directory under Home Assistant's `/share`, e.g. `/share/notes`.
2. In **Configuration**, set `storage_mode: local`, `vault_path: /share/notes`, `enable_livesync: false`, and initially `enable_tunnel: false`.
3. Start the add-on. The MCP HTTP service runs internally; it is not exposed publicly. The private tunnel can be configured and enabled separately after its credentials and binary are provisioned.
4. Verify access and test only disposable notes first. Enabling the tunnel allows authorized ChatGPT users to edit files inside this folder.

**LiveSync mode (your Obsidian vault via CouchDB):**

1. Start with `storage_mode: livesync`, **`vault_path` empty**, `enable_livesync: false`, `enable_tunnel: false`.
2. Start the add-on. On fresh installs the local vault is prepared under `/data/vault`; existing upgraded installations can reuse their legacy `/app_configs/obsidian_bridge/vault`.
3. Provision a **separate** CouchDB database and compatible Self-hosted LiveSync CLI settings. Use the add-on's Ingress page to import a trusted pre-exported `livesync-operativo.json` (never paste private settings into GitHub).
4. Only after validating the connection and backups, enable `enable_livesync` in **Configuration** and restart. Watch the logs for successful replication.
5. Configure the OpenAI tunnel separately, with its own authorized tunnel ID, runtime key and client executable, then enable `enable_tunnel`.

**Important:** Switching modes does not copy or migrate notes. Never share a tunnel ID across concurrently running add-ons, or use multiple LiveSync writers against the same vault. A fresh-start container check is not the same as a full bidirectional synchronization test; that validation remains tracked in [issue #8](https://github.com/sergey08/homeassistant-addons/issues/8).

## Recommended Home Assistant Obsidian server

For the required CouchDB sync backend, we recommend **[Obsidian Sync Server SSL](https://github.com/alexbelgium/hassio-addons/tree/master/obsidian_syncserver_ssl)** from [alexbelgium's Home Assistant add-on repository](https://github.com/alexbelgium/hassio-addons).

[![Add alexbelgium repository to Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Falexbelgium%2Fhassio-addons)

1. Add alexbelgium's repository using the button above.
2. Install **Obsidian Sync Server SSL** in Home Assistant (a separate add-on).
3. Configure CouchDB administrator credentials, a trusted TLS certificate and key from Home Assistant's `/ssl` directory, and an Obsidian database. Refer to [the add-on's official instructions](https://github.com/alexbelgium/hassio-addons/blob/master/obsidian_syncserver_ssl/README.md).
4. Install and configure the [Self-hosted LiveSync community plugin](https://github.com/vrtmrz/obsidian-livesync) in Obsidian desktop/mobile, pointing it at the server's CouchDB endpoint. The SSL variant provides HTTPS on port 6984 when appropriately configured and reachable.
5. Verify note synchronization among Obsidian clients, then provision this MCP add-on's **local vault and LiveSync CLI settings**. These files are not created automatically by the server add-on.

This is a recommendation for an independently maintained third-party add-on, **not an embedded dependency or partnership**. Our add-on remains compatible with other correctly configured CouchDB/Self-hosted LiveSync backends. Keep your Obsidian data backed up, and do not enable competing sync systems on the same vault without understanding the risks.

## Getting an OpenAI tunnel

The tunnel ID and the runtime API key are **two different things**.

1. Open [OpenAI Platform — Tunnels](https://platform.openai.com/settings/organization/tunnels) and sign in to the organization associated with your ChatGPT workspace.
2. Ensure your Platform role has **Tunnels Read + Manage** to create or manage a tunnel, and **Tunnels Read + Use** to run one. Ask your organization administrator if those permissions are unavailable.
3. Create an MCP tunnel in Platform, or select an existing one you are authorized to use. Associate the tunnel with the intended ChatGPT workspace and Platform organization as appropriate.
4. Copy its **tunnel ID** (format: `tunnel_...`). Enter **only this ID** in the app's **Tunnel ID** configuration field.
5. Create or obtain a **runtime API key** authorized for the tunnel. Do not confuse it with a tunnel ID or an organization admin API key. Keep it out of GitHub, configuration screenshots and chat logs.
6. Download the appropriate `tunnel-client` executable using the Platform instructions or the [latest official GitHub release](https://github.com/openai/tunnel-client/releases/latest). Review the [official quickstart](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) and verify the downloaded executable matches the host architecture.

For this app's **existing installation layout**, the following files must be privately provisioned under the Home Assistant Supervisor app-config storage, not inside the public repository:

| File inside the app | Purpose |
| --- | --- |
| `/app_configs/obsidian_bridge/tunnel/bin/tunnel-client` | Executable OpenAI tunnel client (must have execute permission) |
| `/app_configs/obsidian_bridge/tunnel/api-key` | Runtime API key, stored as the exact secret content |
| `/app_configs/obsidian_bridge/vault` | Markdown vault directory |
| `/app_configs/obsidian_bridge/mcp-trash` | Recoverable MCP trash directory |
| `/app_configs/obsidian_bridge/settings/livesync-operativo.json` | Existing LiveSync settings |

The app reads the API key from a file: it never needs the key pasted into its UI. The `tunnel-client` executable is **not bundled** in this public repository. Do not publish it together with private configuration.

7. In **Home Assistant > Settings > Apps > Obsidian MCP Suite > Configuration**, enable **ChatGPT tunnel** and fill in **Tunnel ID**. Save.
8. Start the suite and inspect **Logs**. Look for `MCP TCP endpoint is ready` and `mcp session initialized`. Your Home Assistant host needs outbound HTTPS access to OpenAI on port 443; no inbound MCP forwarding is required.
9. In **ChatGPT > Plugins > Add custom MCP server**, choose **Tunnel** as the connection type. Select the tunnel or paste the same `tunnel_id`, review permissions and complete creation. If the tunnel is missing, verify the workspace association and permissions.
10. Make a safe test: list or read an innocuous Markdown note. Only consider setup finished when the call succeeds.

See the [official Secure MCP Tunnel documentation](https://developers.openai.com/api/docs/guides/secure-mcp-tunnels) for updated UI, permissions, security and troubleshooting.

## Connect from Grok (and other remote MCP clients) — new in 0.2.7

Grok supports custom remote MCP servers. The add-on can expose the same tools with optional Bearer-token protection while keeping the OpenAI tunnel fully functional.

### 1. Enable remote MCP authentication

In **Home Assistant → Settings → Apps → Obsidian MCP for Home Assistant → Configuration**:

| Option | Recommended value |
| --- | --- |
| **Enable remote MCP** (`enable_remote_mcp`) | `true` |
| **Remote MCP API key** (`remote_mcp_api_key`) | A long random secret (treat it like a password) |

Save and **restart** the add-on. Check the logs for the line:

```text
MCP running with remote authentication enabled (local clients exempt)
```

Local connections (`127.0.0.1`) are still accepted without the key, so the existing ChatGPT / OpenAI tunnel continues to work unchanged.

### 2. Expose the MCP endpoint securely

Grok (and most remote clients) only accept **public HTTPS** URLs. The add-on itself does not publish port 8765. You must put a reverse proxy or tunnel in front of it:

- Cloudflare Tunnel
- Tailscale Funnel / Serve
- ngrok / similar
- Your existing reverse proxy (Caddy, Nginx Proxy Manager, Traefik…) with TLS

Point the public URL at the internal MCP path, usually:

```text
http://<home-assistant-ip-or-hostname>:8765/mcp
```

(or the path your reverse proxy maps to the add-on network).

**Important security notes:**

- Always use HTTPS on the public side.
- Prefer short-lived or rotatable API keys.
- Do not commit the API key to any repository.
- The unauthenticated local endpoint must never be reachable from the public internet.

### 3. Add the connector in Grok

1. Open [grok.com/connectors](https://grok.com/connectors).
2. Click **New Connector** → **Custom**.
3. Paste the public HTTPS URL of your MCP endpoint (for example `https://mcp.yourdomain.com/mcp`).
4. When prompted for authentication, supply the same value you configured in `remote_mcp_api_key` as a Bearer token.
5. Save. Grok will discover the tools (`list_notes`, `search_notes`, `read_note`, etc.).

You can now ask Grok to list, search or edit notes in your Obsidian vault. The same tools remain available to ChatGPT through the OpenAI tunnel.

### Other MCP clients

Any client that speaks **Streamable HTTP** (or SSE) and can send a Bearer token works the same way: Claude Desktop / Claude Code, Cursor, Continue, custom agents, etc.

### Meta Muse via Tailscale — planned app 0.2.7

The maintainer reports working Meta Muse access with the **integration v0.3.2** over Tailscale and Bearer authentication. The app equivalent is under development. Enable authenticated remote MCP, configure a unique random token of at least 32 characters and route a trusted HTTPS reverse proxy privately to the app's optional port 8766. Configure the Streamable HTTP URL `https://<your-private-proxy-host>/mcp` (or the path configured in your proxy) and the `Authorization: Bearer <token>` header in the client. The process making MCP requests must be able to reach that private URL. Keep port 8765 private; no public forwarding or Funnel is needed for a tailnet-only connection. Restrict access to authorized tailnet devices/users, verify with a disposable note and never publish real tokens or private URLs. This is not yet a validated app-specific setup.

### Meta Muse mediante Tailscale — futura aplicación 0.2.7

El mantenedor confirma que Muse accede a la **integración v0.3.2** mediante Tailscale y Bearer. El equivalente para la aplicación está en desarrollo. Activa MCP remoto autenticado, configura un token aleatorio exclusivo de al menos 32 caracteres y dirige un proxy inverso HTTPS de confianza, de forma privada, al puerto opcional 8766 de la aplicación. Configura la URL Streamable HTTP `https://<tu-proxy-privado>/mcp` (o la ruta definida en tu proxy) y la cabecera `Authorization: Bearer <token>` en el cliente. El proceso que realiza las peticiones MCP debe poder acceder a esa URL privada. Mantén el puerto 8765 privado; no hace falta publicar puertos ni usar Funnel para una conexión interna a la tailnet. Restringe el acceso a dispositivos y usuarios autorizados, verifica con una nota de prueba y no publiques tokens ni URLs privadas. Pendiente de validar específicamente con la aplicación.

### Credential management (upcoming 0.2.7)

The Web UI is restricted to administrators through Supervisor Ingress; direct requests from other IP addresses are refused. Saved tunnel and Bearer values are not included in the initial page, diagnostics or logs. Use the explicit view button, select/copy the value and hide it immediately. Only do this using trusted HTTPS and do not share screenshots. To replace a tunnel key or LiveSync settings, disable the service in Configuration, restart the app, and use the explicit replacement checkbox. LiveSync renewal permits only CouchDB username/password changes to the same existing configuration; the new credentials must pass a read-only metadata check before the private file is replaced atomically. Re-enable the service and restart, then verify actual connectivity. Bearer changes remain in the native Configuration tab; restart to apply them. There is no automatic migration or credential reset.

### Gestión de credenciales (futura 0.2.7)

La interfaz web se limita a administradores mediante Ingress de Supervisor; se rechazan conexiones directas desde otras IP. Las claves del túnel y Bearer guardadas no se incluyen en la página inicial, el diagnóstico ni los registros. Utiliza el botón explícito de consulta, selecciona y copia el valor y vuelve a ocultarlo. Usa HTTPS de confianza y no compartas capturas. Para sustituir una clave del túnel o ajustes LiveSync, desactiva el servicio en Configuración, reinicia y marca la confirmación de sustitución. La renovación de LiveSync admite exclusivamente cambios de usuario y contraseña de CouchDB para la misma configuración; debe superar la comprobación de metadatos de solo lectura antes de sustituir atómicamente el archivo privado. Reactiva el servicio, reinicia y verifica la conexión real. El Bearer se modifica en Configuración nativa; reinicia para aplicarlo. No hay migración ni reinicio automático de credenciales.

### Unified diagnostics (upcoming 0.2.7)

In the administrator-only Web UI select **Diagnostics**. The report checks the actual mounted vault, TCP listeners and supervised process IDs. A pending storage change is shown separately. Select **Check CouchDB** to perform a read-only metadata request. No secret values are included. A running process or accessible TCP port is not a verified external connection; test ChatGPT or another MCP client and a disposable replicated note separately. Use the EN/ES selector to switch language; detailed exceptional errors may require the English view.

### Diagnóstico unificado (futura 0.2.7)

En la interfaz web de administrador selecciona **Diagnóstico**. Se comprueba la bóveda realmente montada, los servidores TCP y los identificadores de procesos supervisados. Los cambios de almacenamiento pendientes se indican por separado. Pulsa **Comprobar CouchDB** para consultar metadatos en solo lectura. No se incluyen secretos. Un proceso iniciado o un puerto accesible no demuestran una conexión externa; prueba por separado ChatGPT u otro cliente MCP y una nota desechable replicada. Usa EN/ES para cambiar el idioma; algunos errores excepcionales detallados requieren la vista inglesa.

## Configuration explained

| Field | Default | Description |
| --- | --- | --- |
| **Tunnel ID** (`tunnel_id`) | Empty | Your OpenAI Platform tunnel identifier. Required when tunnel is enabled; **not the runtime API key**. |
| **Enable tunnel** (`enable_tunnel`) | `false` | Start the private ChatGPT tunnel connection. Requires executable, API key file and tunnel ID. |
| **Enable LiveSync** (`enable_livesync`) | `false` | Run continuous synchronization using the existing CouchDB/LiveSync settings. Do not run a second LiveSync writer. |
| **LiveSync interval** (`livesync_interval`) | `60` | Seconds between polling cycles, allowed 30–3600. |
| **Enable remote MCP** (`enable_remote_mcp`) | `false` | Require Bearer-token authentication for non-local MCP clients (Grok, etc.). Local OpenAI tunnel remains unaffected. |
| **Remote MCP API key** (`remote_mcp_api_key`) | Empty | Secret used as `Authorization: Bearer <key>` when remote MCP is enabled. |

Settings changes may require restarting the app. For an established installation, enable **Start on boot** only after all services have been tested.

## How to use the Information and Logs tabs

The **Information** tab describes the add-on and its version, includes the logo and links to this project. The **Documentation** tab contains this guide, including tunnel provisioning, configuration and recovery. The **Logs** tab shows the startup of all three services.

Expected log signals:
- `MCP TCP endpoint is ready`
- `mcp session initialized`
- `LiveSync is configured and ready`
- `Initial replication complete`
- `MCP running with remote authentication enabled (local clients exempt)` (when remote MCP is on)

A missing MCP OAuth discovery endpoint may log a 404 warning even when the tunnel works; verify by actually invoking a tool.

## Migration from three separate add-ons

**Never start the unified suite alongside the legacy LiveSync bridge or a second tunnel sharing the same tunnel ID.** Both can cause duplicate sync/writes or tunnel contention.

1. Back up the Obsidian vault, LiveSync settings and tunnel configuration. Keep private secrets out of the repository.
2. Install the suite while the three legacy apps are still installed.
3. Configure the existing tunnel ID. Verify all files above are present.
4. Stop the old **Tunnel**, **LiveSync** and **MCP** apps, then start the unified suite.
5. Confirm the MCP tools work from ChatGPT and that a temporary Markdown note is visible in a second Obsidian client.
6. Delete the test note through MCP (the suite keeps a recoverable copy).
7. After verifying recovery backups, uninstall the stopped legacy apps. **Do not remove the shared `obsidian_bridge` app-config directory or CouchDB add-on.**

## Recovery and diagnostics

If the suite fails after migration:

1. Stop **Obsidian MCP Suite** first.
2. If the former separate apps are still installed, start **MCP**, then **LiveSync**, then **Tunnel**.
3. Test ChatGPT tool access and sync from another Obsidian client.

Common issues:
- **Missing tunnel-client:** download and provision the executable in the private location shown above; give it execute permission.
- **Missing API key:** store a valid runtime key in `tunnel/api-key` privately.
- **Tunnel does not show up in ChatGPT:** check OpenAI workspace/organization association and Tunnels Read + Use permission.
- **Missing vault or settings:** restore from backup and ensure the five required paths exist.
- **Sync conflicts:** stop all duplicate LiveSync clients and inspect CouchDB/LiveSync logs.
- **Remote MCP 401 Unauthorized:** verify the Bearer token matches `remote_mcp_api_key` and that the public URL reaches the add-on.

**Security:** do not expose the unauthenticated MCP HTTP endpoint publicly; never publish vault notes, API keys or LiveSync secrets. Only use a tunnel with workspaces and people you trust to access or modify the notes.
