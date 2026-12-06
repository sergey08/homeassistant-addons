# Nod Server

## English

Runs the Nod web interface and keeps conversations, settings and credentials in app storage. Open it through Home Assistant Ingress. Requires Home Assistant OS on `amd64`. Start the app and select **Open Web UI**. Ingress is always enabled. Activate optional components from **Devices & services → Nod → Configure**. See the [Nod setup guide](https://github.com/sergey08/nod-ha-integration#requirements-and-setup) to add the integration and optional workers. In each app, enable **Start on boot** under **Settings → Apps → Information**.

Nod Server 1.2.1 fixes voice and attachment uploads, the stop button, diagnostic report preview and Ingress session recovery. A standalone transcribed recording can continue after a confirmed Workspace copy failure. Browser and Workspace remain at 1.2.0, upstream Nod at [0.10.8](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.8), and integration 1.1.0 remains compatible. Back up installed Nod apps before upgrading Server in place; do not uninstall. Known limitation: an intermittent Workspace process-resource error (exit 127) can still prevent ordinary attachments from being staged; retry the request when resources are available. The root cause is not confirmed. Custom MCP connections continue to use **Apps → Connect MCP** and the private credential dialog. Never share credentials in screenshots or issue reports.

[Original Nod project by n8n](https://nod.n8n.io/) · [Technical history](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)

## Español

Ejecuta la interfaz web de Nod y guarda las conversaciones, la configuración y las credenciales en el almacenamiento de la aplicación. Se abre mediante Ingress de Home Assistant. Requiere Home Assistant OS en `amd64`. Inicia la aplicación y pulsa **Abrir interfaz web**. Ingress siempre está activo. Activa los componentes opcionales desde **Dispositivos y servicios → Nod → Configurar**. Consulta la [guía de Nod](https://github.com/sergey08/nod-ha-integration#requisitos-e-instalación) para añadir la integración y los componentes opcionales. En cada una, activa **Iniciar en el arranque** en **Configuración → Aplicaciones → Información**.

Nod Server 1.2.1 corrige el envío de voz y adjuntos, el botón de detener, la vista previa de diagnóstico y la recuperación de sesión de Ingress. Una grabación individual ya transcrita puede continuar tras un fallo confirmado de copia a Workspace. Browser y Workspace permanecen en 1.2.0, Nod original en [0.10.8](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.8) y la integración 1.1.0 sigue siendo compatible. Haz copia de seguridad de las aplicaciones Nod antes de actualizar Server sin desinstalar. Limitación conocida: un error intermitente de Workspace (process-resource, código 127) aún puede impedir preparar adjuntos ordinarios; reintenta cuando haya recursos disponibles. La causa de fondo no está confirmada. Las conexiones MCP personalizadas siguen utilizando **Apps → Connect MCP** y el diálogo privado de credenciales. No compartas credenciales en capturas ni incidencias.

[Proyecto original Nod de n8n](https://nod.n8n.io/) · [Historial técnico](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)
