# SeRgEY · Home Assistant Projects

[English](#english) · [Español](#español)

## English

Ask ChatGPT about your Obsidian notes, check a Snapmaker print from the sofa, build an electric vehicle dashboard or see how your basketball team did this weekend. These community projects bring those tools into Home Assistant.

### Apps you can install from this repository

[![Add this repository to Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fsergey08%2Fhomeassistant-addons)

On Home Assistant OS, open **Settings → Apps → App Store → ⋮ → Repositories** and add `https://github.com/sergey08/homeassistant-addons`, or use the button above. Then choose the app you want.

| App | What it does |
| --- | --- |
| [Obsidian MCP for Home Assistant](./obsidian_suite/) | Search your notes, look up a checklist or add an entry to your journal from ChatGPT. The app brings together a Markdown MCP server, an optional OpenAI Secure MCP Tunnel and optional synchronization with Obsidian Self-hosted LiveSync. [Setup guide](./obsidian_suite/DOCS.md) |
| [Obsidian MCP (Beta)](./obsidian_suite_beta/) | Try optional authenticated remote MCP with Grok or other compatible clients. The beta appears as a separate app with its own storage. |
| [Obsidian Client](./obsidian_client/) · Developer preview | Browse and work with Markdown notes from a Home Assistant panel. This independent app also explores read-only access to notes synced through CouchDB and LiveSync. [Development history](./obsidian_client/CHANGELOG.md) |
| [Moonraker MCP](./moonraker_mcp/) | Ask whether your Klipper printer is online and check recent nozzle and bed temperatures. It connects directly to Moonraker and uses read-only tools by default. The 0.2.0 candidate integrates optional Safe Print controls, staged G-code upload and persistent operation tracking. |
| [Moonraker MCP Safe Print BETA](./moonraker_mcp_safeprint_beta/) | Legacy test installation retained for migration and rollback only; do not share an active tunnel with the main app. |

Existing branch-based installations have separate Supervisor identities and storage. Back up app data and configuration before migrating; do not uninstall the old app until the replacement is verified. Legacy branches are retained for compatibility; do not assume automatic migration. [Catalog maintenance policy](./CATALOG-MAINTENANCE.md).

### Nod in Home Assistant

Open [Nod, the original project by n8n](https://nod.n8n.io/), from the Home Assistant sidebar through Ingress. Chat, connect model providers and MCP tools, schedule tasks and download files generated in conversations.

Install Nod Server and any optional apps manually from the [Nod app catalog](https://github.com/sergey08/homeassistant-addons). The [Nod integration](https://github.com/sergey08/nod-ha-integration#requirements-and-setup) adopts an installed Nod Server and shows the installed versions and configures optional workers from **Nod → Configure**.

- **Nod Server** runs the chat interface and stores conversations and settings.
- **Nod Browser** handles browsing and screenshots in an isolated worker.
- **Nod Workspace** runs code and creates downloadable documents in an isolated worker.

Nod for Home Assistant runs on Home Assistant OS on `amd64` and `aarch64` (64-bit ARM, including compatible Raspberry Pi and Banana Pi installations). Enable **Start on boot** on each app you use and manage app updates in **Settings → Apps**. [Stable release 1.5.0](https://github.com/sergey08/homeassistant-addons/releases/tag/nod-apps-v1.5.0)

**Nod 1.5.0 — Multiple bots and a responsive, reliable Home Assistant experience.** Based on original Nod 0.10.15, it brings separate agents/bots with their own chats and tasks, secure Browser and Workspace integration, downloadable PDF/DOCX/XLSX documents, artifact previews, uploaded bot avatars, and mobile Ingress fixes. The Home Assistant Ingress interface avoids the new Clay 3D WebGL shader startup stall and uses a lightweight fallback while preserving uploaded avatar images. No Chrome flags or GPU driver changes are needed. All three applications have native AMD64 and ARM64 images and retain their existing app slugs and data directories. Update installed Server, Browser and Workspace in place; do not uninstall or recreate them. The optional Nod integration is managed separately.

### Integrations and dashboard cards

Each project repository has its own installation guide and lists the available Marketplace or HACS options.

| Project | What it does |
| --- | --- |
| [Obsidian MCP Integration](https://github.com/sergey08/obsidian-mcp-integration) | Gives Home Assistant Core users another way to connect a Markdown vault to ChatGPT or another compatible MCP client. It supports local files and Self-hosted LiveSync. |
| [VE Builder Card](https://github.com/sergey08/ve-builder-card) | Build an EV dashboard with a visual editor. Combine your car's location, charge level, range, charging controls, tyre pressures and costs using entities from your own integrations. |
| [Snapmaker U1 Card](https://github.com/sergey08/snapmaker-u1-card) | Check a print, open the camera, see what's loaded in the four toolheads and track energy use. It can show filament data from Spoolman when available. |
| [FBM Card](https://github.com/sergey08/Fbm-card) | Follow teams and competitions from the Madrid Basketball Federation. Browse upcoming games, results, standings, rosters and available player stats. It is an independent community project. |
| [XPeng 3D Card](https://github.com/sergey08/xpeng-3d-card) · Developer preview | Rotate and recolour a 3D SUV on your dashboard and link its doors, bonnet and boot to Home Assistant entities. The built-in model is a generic SUV prototype. |
| [HA Card Template](https://github.com/sergey08/ha-card-template) | Start building your own Lovelace card with a visual editor, translations, tests and HACS validation already set up. |

### Related projects

[Ollama HA](https://github.com/peyanski/ollama-ha) runs language models locally in Home Assistant. [PVPC Energy](https://github.com/yinyang17/pvpc_energy) imports electricity usage and cost data into the Energy dashboard. Both links lead to the original projects.

Open an [issue](https://github.com/sergey08/homeassistant-addons/issues) for an app in this repository, or use the issue tracker in the relevant project. Remove credentials and private data from logs and screenshots. [Repository license](./LICENSE)

## Español

Consulta tus notas de Obsidian con ChatGPT, comprueba desde el sofá cómo va una impresión de la Snapmaker, monta un panel para tu coche eléctrico o mira cómo le ha ido a tu equipo de baloncesto este fin de semana. Estos proyectos de la comunidad llevan esas tareas a Home Assistant.

### Aplicaciones que puedes instalar desde este repositorio

[![Añadir este repositorio a Home Assistant](https://my.home-assistant.io/badges/supervisor_add_addon_repository.svg)](https://my.home-assistant.io/redirect/supervisor_add_addon_repository/?repository_url=https%3A%2F%2Fgithub.com%2Fsergey08%2Fhomeassistant-addons)

En Home Assistant OS, ve a **Configuración → Aplicaciones → Tienda de aplicaciones → ⋮ → Repositorios** y añade `https://github.com/sergey08/homeassistant-addons`, o usa el botón de arriba. Después, elige la aplicación que quieras instalar.

| Aplicación | Qué hace |
| --- | --- |
| [Obsidian MCP para Home Assistant](./obsidian_suite/) | Busca tus notas, recupera una lista de tareas o añade una entrada al diario desde ChatGPT. Reúne un servidor MCP para Markdown, un túnel seguro opcional de OpenAI y sincronización opcional con Obsidian Self-hosted LiveSync. [Guía de configuración](./obsidian_suite/DOCS.md) |
| [Obsidian MCP (Beta)](./obsidian_suite_beta/) | Prueba el acceso remoto MCP autenticado con Grok u otros clientes compatibles. La beta aparece como aplicación independiente y tiene su propio almacenamiento. |
| [Obsidian Client](./obsidian_client/) · Vista previa de desarrollo | Consulta y trabaja con notas Markdown desde un panel de Home Assistant. Esta aplicación independiente también explora el acceso en solo lectura a notas sincronizadas con CouchDB y LiveSync. [Historial de desarrollo](./obsidian_client/CHANGELOG.md) |
| [Moonraker MCP](./moonraker_mcp/) | Pregunta si tu impresora Klipper está conectada o consulta las últimas temperaturas del extrusor y la cama. Se conecta directamente a Moonraker y usa herramientas de solo lectura de forma predeterminada. La candidata 0.2.0 integra controles Safe Print opcionales, subida de G-code por etapas y registro persistente de operaciones. |
| [Moonraker MCP Safe Print BETA](./moonraker_mcp_safeprint_beta/) | Instalación de pruebas anterior, conservada para migración y reversión. No compartir un túnel activo con la aplicación principal. |

Las instalaciones desde ramas antiguas tienen identidades y almacenamiento independientes en Supervisor. Haz copia de los datos y la configuración antes de migrar; no desinstales la aplicación antigua hasta verificar la nueva. Se conservan las ramas antiguas por compatibilidad; la migración no es automática. [Política de mantenimiento](./CATALOG-MAINTENANCE.md).

### Nod en Home Assistant

Abre [Nod, el proyecto original de n8n](https://nod.n8n.io/), desde el menú lateral de Home Assistant mediante Ingress. Puedes conversar, conectar proveedores de modelos y herramientas MCP, programar tareas y descargar archivos generados en las conversaciones.

Instala Nod Server y las aplicaciones opcionales manualmente desde el [catálogo de aplicaciones de Nod](https://github.com/sergey08/homeassistant-addons). La [integración Nod](https://github.com/sergey08/nod-ha-integration#requisitos-e-instalación) adopta un Nod Server previamente instalado y muestra las versiones instaladas y configura los componentes opcionales desde **Nod → Configurar**.

- **Nod Server** ejecuta la interfaz de chat y guarda las conversaciones y la configuración.
- **Nod Browser** navega y hace capturas en un proceso aislado.
- **Nod Workspace** ejecuta código y crea documentos descargables en un proceso aislado.

Nod para Home Assistant funciona en Home Assistant OS sobre `amd64` y `aarch64` (ARM de 64 bits, incluidas instalaciones compatibles de Raspberry Pi y Banana Pi). Activa **Iniciar en el arranque** en cada aplicación que uses y actualízalas desde **Configuración → Aplicaciones**. [Versión estable 1.5.0](https://github.com/sergey08/homeassistant-addons/releases/tag/nod-apps-v1.5.0)

**Nod 1.5.0 — Varios agentes y una experiencia Home Assistant fluida y fiable.** Basado en Nod original 0.10.15, incorpora bots/agentes independientes con sus chats y tareas, integración segura con Browser y Workspace, generación descargable de PDF/DOCX/XLSX, vistas previas de artefactos, avatares de imágenes subidas y correcciones para Ingress móvil. En Home Assistant Ingress evita el bloqueo de inicio provocado por el shader 3D WebGL de Clay y utiliza la alternativa ligera sin perder las imágenes personalizadas. No es necesario cambiar Chrome ni el controlador gráfico. Las tres aplicaciones tienen imágenes nativas AMD64/ARM64 y conservan sus identificadores y datos. Actualiza Server, Browser y Workspace sobre la instalación existente; no los desinstales ni los vuelvas a crear. La integración Nod opcional se actualiza por separado.

### Integraciones y tarjetas para el panel

Cada proyecto tiene su propia guía de instalación y explica las opciones disponibles en Marketplace o HACS.

| Proyecto | Qué hace |
| --- | --- |
| [Integración Obsidian MCP](https://github.com/sergey08/obsidian-mcp-integration) | Permite conectar una bóveda Markdown a ChatGPT u otro cliente MCP compatible desde Home Assistant Core. Admite archivos locales y Self-hosted LiveSync. |
| [VE Builder Card](https://github.com/sergey08/ve-builder-card) | Monta un panel para tu coche eléctrico con un editor visual. Combina ubicación, batería, autonomía, controles de carga, presión de neumáticos y costes usando las entidades de tus integraciones. |
| [Snapmaker U1 Card](https://github.com/sergey08/snapmaker-u1-card) | Sigue una impresión, abre la cámara, comprueba qué hay cargado en los cuatro cabezales y consulta el consumo eléctrico. Puede mostrar datos de filamento de Spoolman si está disponible. |
| [FBM Card](https://github.com/sergey08/Fbm-card) | Sigue equipos y competiciones de la Federación de Baloncesto de Madrid. Consulta próximos partidos, resultados, clasificaciones, plantillas y estadísticas disponibles de jugadores. Es un proyecto comunitario independiente. |
| [XPeng 3D Card](https://github.com/sergey08/xpeng-3d-card) · Vista previa de desarrollo | Gira un SUV en 3D, cambia el color de la carrocería y vincula las puertas, el capó y el maletero a entidades de Home Assistant. El modelo incluido es un prototipo de SUV genérico. |
| [HA Card Template](https://github.com/sergey08/ha-card-template) | Crea tu propia tarjeta Lovelace a partir de una plantilla que ya incorpora editor visual, idiomas, pruebas y validación para HACS. |

### Proyectos relacionados

[Ollama HA](https://github.com/peyanski/ollama-ha) ejecuta modelos de lenguaje localmente en Home Assistant. [PVPC Energy](https://github.com/yinyang17/pvpc_energy) importa datos de consumo y coste eléctrico al panel de Energía. Los enlaces llevan a los proyectos originales.

Abre una [incidencia](https://github.com/sergey08/homeassistant-addons/issues) para las aplicaciones de este repositorio, o usa el apartado de incidencias del proyecto correspondiente. Borra las credenciales y los datos privados de los registros y las capturas antes de compartirlos. [Licencia del repositorio](./LICENSE)
