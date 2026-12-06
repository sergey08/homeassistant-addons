# Nod Server

## English

Runs the Nod web interface and keeps conversations, settings and credentials in app storage. Open it through Home Assistant Ingress. Requires Home Assistant OS on `amd64`. Start the app and select **Open Web UI**. Ingress is always enabled. Activate optional components from **Devices & services → Nod → Configure**. See the [Nod setup guide](https://github.com/sergey08/nod-ha-integration#requirements-and-setup) to add the integration and optional workers. In each app, enable **Start on boot** under **Settings → Apps → Information**.

Nod Server 1.1.1 fixes custom MCP connections through Ingress (HTTP 405 and 404). In **Apps → Connect MCP**, enter the MCP URL, select **Access token** when required, then enter the account name and token in the private dialog. Browser, Workspace and the Nod integration remain compatible at 1.1.0; only Server needs updating. Never share credentials in screenshots or issue reports.

[Original Nod project by n8n](https://nod.n8n.io/) · [Technical history](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)

## Español

Ejecuta la interfaz web de Nod y guarda las conversaciones, la configuración y las credenciales en el almacenamiento de la aplicación. Se abre mediante Ingress de Home Assistant. Requiere Home Assistant OS en `amd64`. Inicia la aplicación y pulsa **Abrir interfaz web**. Ingress siempre está activo. Activa los componentes opcionales desde **Dispositivos y servicios → Nod → Configurar**. Consulta la [guía de Nod](https://github.com/sergey08/nod-ha-integration#requisitos-e-instalación) para añadir la integración y los componentes opcionales. En cada una, activa **Iniciar en el arranque** en **Configuración → Aplicaciones → Información**.

Nod Server 1.1.1 corrige las conexiones MCP personalizadas mediante Ingress (HTTP 405 y 404). En **Apps → Connect MCP**, introduce la URL MCP, selecciona **Access token** cuando corresponda y después introduce el nombre de cuenta y el token en el diálogo privado. Browser, Workspace y la integración Nod siguen siendo compatibles en 1.1.0; solo es necesario actualizar Server. No compartas credenciales en capturas ni incidencias.

[Proyecto original Nod de n8n](https://nod.n8n.io/) · [Historial técnico](https://github.com/sergey08/homeassistant-addons/blob/ad129b32521b9750bdf72529048638b204f462ba/nod_native_preflight/README.md)
