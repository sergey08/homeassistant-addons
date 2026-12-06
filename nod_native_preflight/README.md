# Nod Server

## English

Runs the Nod web interface and keeps conversations, settings and credentials in app storage. Open it through Home Assistant Ingress. Requires Home Assistant OS on `amd64`. Start the app and select **Open Web UI**. Ingress is always enabled. Activate optional components from **Devices & services → Nod → Configure**. See the [Nod setup guide](https://github.com/sergey08/nod-ha-integration#requirements-and-setup) to add the integration and optional workers. In each app, enable **Start on boot** under **Settings → Apps → Information**.

Version 1.2.0 updates all three Nod apps to upstream [0.10.8](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.8), with fixes for interactive answer cards, phone delivery offers and channel logos under Ingress. The existing Nod integration 1.1.0 remains compatible. Back up your installed Nod apps before upgrading in place; do not uninstall. Update Browser and Workspace if installed, then Server. Custom MCP connections continue to use **Apps → Connect MCP** and the private credential dialog. Never share credentials in screenshots or issue reports.

[Original Nod project by n8n](https://nod.n8n.io/) · [Technical history](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)

## Español

Ejecuta la interfaz web de Nod y guarda las conversaciones, la configuración y las credenciales en el almacenamiento de la aplicación. Se abre mediante Ingress de Home Assistant. Requiere Home Assistant OS en `amd64`. Inicia la aplicación y pulsa **Abrir interfaz web**. Ingress siempre está activo. Activa los componentes opcionales desde **Dispositivos y servicios → Nod → Configurar**. Consulta la [guía de Nod](https://github.com/sergey08/nod-ha-integration#requisitos-e-instalación) para añadir la integración y los componentes opcionales. En cada una, activa **Iniciar en el arranque** en **Configuración → Aplicaciones → Información**.

La versión 1.2.0 actualiza las tres aplicaciones Nod a la versión original [0.10.8](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.8), con correcciones de tarjetas de respuesta, ofertas de envío al móvil y logotipos de canales mediante Ingress. La integración Nod 1.1.0 sigue siendo compatible. Haz una copia de seguridad de las aplicaciones Nod instaladas antes de actualizar sin desinstalar. Actualiza Browser y Workspace si están instalados, y después Server. Las conexiones MCP personalizadas siguen utilizando **Apps → Connect MCP** y el diálogo privado de credenciales. No compartas credenciales en capturas ni incidencias.

[Proyecto original Nod de n8n](https://nod.n8n.io/) · [Historial técnico](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)
