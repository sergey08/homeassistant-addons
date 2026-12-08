# Nod Workspace

## English

Nod 1.3.0 updates upstream to [0.10.9](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9), adds the Artifacts library with PDF export and supports browser handoff for sign-in popups through Ingress. Workspace now has a dedicated process user to prevent Browser and Server threads from exhausting its attachment budget. Back up the installed Nod apps before updating in place. Restoring an older Workspace requires the pre-update backup.

Runs code and generates downloadable files in an isolated worker connected to Nod Server. Requires Home Assistant OS on `amd64`. Install this optional app in Home Assistant. Open **Settings → Devices & services → Nod → Configure** and activate it; the Nod integration detects the app and configures its private connection. See the [Nod setup guide](https://github.com/sergey08/nod-ha-integration#optional-browser-and-workspace). In each app, enable **Start on boot** under **Settings → Apps → Information**.

[Original Nod project by n8n](https://nod.n8n.io/) · [Technical history](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_workspace_preflight/README.md)

## Español

Nod 1.3.0 actualiza Nod original a [0.10.9](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9), incorpora la biblioteca de artefactos con exportación a PDF y permite tomar el control de ventanas de inicio de sesión desde Ingress. Workspace usa un usuario propio para que los hilos de Browser y Server no agoten su límite al preparar adjuntos. Haz copia de las aplicaciones Nod antes de actualizar. Para volver a una versión anterior de Workspace, restaura la copia previa.

Ejecuta código y genera archivos descargables en un proceso aislado conectado a Nod Server. Requiere Home Assistant OS en `amd64`. Instala esta aplicación opcional en Home Assistant. Abre **Configuración → Dispositivos y servicios → Nod → Configurar** y actívala; la integración Nod detecta la aplicación y configura su conexión privada. Consulta la [guía de Nod](https://github.com/sergey08/nod-ha-integration#browser-y-workspace-opcionales). En cada una, activa **Iniciar en el arranque** en **Configuración → Aplicaciones → Información**.

[Proyecto original Nod de n8n](https://nod.n8n.io/) · [Historial técnico](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_workspace_preflight/README.md)
