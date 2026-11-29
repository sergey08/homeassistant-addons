# SeRgEY — Home Assistant Apps / Aplicaciones para Home Assistant

**EN:** Open-source Home Assistant apps, distributed through one repository.  
**ES:** Aplicaciones de código abierto para Home Assistant, distribuidas desde un único repositorio.

[![Add this repository to Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fsergey08%2Fhomeassistant-addons)

## English

### One-click repository setup

Click the **Add Repository** badge above. Choose your Home Assistant instance and confirm adding this repository.

If needed, open **Settings → Apps → App Store → ⋮ → Repositories** and paste:

```text
https://github.com/sergey08/homeassistant-addons
```

### Available apps

**Obsidian MCP for Home Assistant — 0.2.6 (stable)**

- Local Markdown or Self-hosted LiveSync + optional OpenAI Secure MCP Tunnel for ChatGPT.

[App source](./obsidian_suite/) · [Documentation](./obsidian_suite/DOCS.md)

**Obsidian MCP for Home Assistant (Beta) — 0.2.7-beta.1 (optional)**

- Appears **next to** the stable add-on in Home Assistant Applications.
- Same features as 0.2.6 plus optional authenticated remote MCP for **Grok**.
- Separate data path (`/app_configs/obsidian_bridge_beta`). Does not auto-replace the stable install.

[App source](./obsidian_suite_beta/) · Branch: `feature/remote-mcp-auth-grok`

**Obsidian Client — 0.1.0-dev2 (experimental)** and **Moonraker MCP — v0.1.0** — see folders in this repository.

### Nod for Home Assistant

Nod Server, Nod Browser and Nod Workspace `1.0.0` are the first stable Home Assistant app releases, based on [Nod 0.10.3 by n8n](https://nod.n8n.io/). They are available for Home Assistant OS on `amd64`.

Install the [Nod integration](https://github.com/sergey08/nod-ha-integration) through Marketplace or HACS. On a new setup, its configuration wizard adds the [Nod app catalog](https://github.com/sergey08/homeassistant-addons/tree/feat/nod-home-assistant) to Supervisor and installs and pairs Server, Browser and Workspace. Open the Server web UI through Home Assistant Ingress. Enable **Start on boot** for all three apps. For existing installations, use **Update Nod** in the integration to upgrade from Server `0.1.0-dev.35` and Browser and Workspace `0.1.0-dev.7`. Use the existing catalog to retain your data.

### Contributing and security

Use **Issues** and **Pull requests**. Do not publish secrets or private vault contents.

## Español

**Obsidian MCP for Home Assistant — 0.2.6 (estable)** y **Obsidian MCP for Home Assistant (Beta) — 0.2.7-beta.1 (opcional)** aparecen como **dos aplicaciones distintas** en Home Assistant.

La beta añade MCP remoto autenticado para Grok y no sustituye la estable.

### Nod para Home Assistant

Nod Server, Nod Browser y Nod Workspace `1.0.0` son las primeras versiones estables de las aplicaciones para Home Assistant. Están basadas en [Nod 0.10.3 de n8n](https://nod.n8n.io/) y disponibles para Home Assistant OS en `amd64`.

Instala la [integración Nod](https://github.com/sergey08/nod-ha-integration) desde Marketplace o HACS. En una instalación nueva, su asistente añade el [catálogo de aplicaciones de Nod](https://github.com/sergey08/homeassistant-addons/tree/feat/nod-home-assistant) a Supervisor e instala y empareja Server, Browser y Workspace. Abre la interfaz del servidor mediante Ingress de Home Assistant. Activa **Iniciar en el arranque** en las tres aplicaciones. Para actualizar desde Server `0.1.0-dev.35` y Browser y Workspace `0.1.0-dev.7`, usa **Actualizar Nod** en la integración. Conserva el catálogo existente para mantener tus datos.

---

## License / Licencia

[MIT](./LICENSE).
