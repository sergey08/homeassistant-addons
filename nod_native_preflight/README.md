# Nod Server

## English

Runs the Nod web interface and keeps conversations, settings and credentials in app storage. Open it through Home Assistant Ingress. Requires Home Assistant OS on `amd64`. Start the app and select **Open Web UI**. Ingress is always enabled. Activate optional components from **Devices & services → Nod → Configure**. See the [Nod setup guide](https://github.com/sergey08/nod-ha-integration#requirements-and-setup) to add the integration and optional workers. In each app, enable **Start on boot** under **Settings → Apps → Information**.

Nod 1.3.0 updates upstream to [0.10.9](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9), adds the Artifacts library with PDF export and supports browser handoff for sign-in popups through Ingress. Workspace now has a dedicated process user to prevent Browser and Server threads from exhausting its attachment budget. Back up the installed Nod apps before updating in place. Restoring an older Workspace requires the pre-update backup.

[Original Nod project by n8n](https://nod.n8n.io/) · [Technical history](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)

## Español

Ejecuta la interfaz web de Nod y guarda las conversaciones, la configuración y las credenciales en el almacenamiento de la aplicación. Se abre mediante Ingress de Home Assistant. Requiere Home Assistant OS en `amd64`. Inicia la aplicación y pulsa **Abrir interfaz web**. Ingress siempre está activo. Activa los componentes opcionales desde **Dispositivos y servicios → Nod → Configurar**. Consulta la [guía de Nod](https://github.com/sergey08/nod-ha-integration#requisitos-e-instalación) para añadir la integración y los componentes opcionales. En cada una, activa **Iniciar en el arranque** en **Configuración → Aplicaciones → Información**.

Nod 1.3.0 actualiza Nod original a [0.10.9](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9), incorpora la biblioteca de artefactos con exportación a PDF y permite tomar el control de ventanas de inicio de sesión desde Ingress. Workspace usa un usuario propio para que los hilos de Browser y Server no agoten su límite al preparar adjuntos. Haz copia de las aplicaciones Nod antes de actualizar. Para volver a una versión anterior de Workspace, restaura la copia previa.

[Proyecto original Nod de n8n](https://nod.n8n.io/) · [Historial técnico](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)
