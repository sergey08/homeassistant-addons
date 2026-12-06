# Nod Server 1.1.1

## English

- Fix HTTP 405 when creating a custom MCP connection and HTTP 404 when navigating to its credential dialog through Home Assistant Ingress.
- Preserve administrator, request-marker and account-scoping checks; no new public port or weakened authentication.
- Validated through direct API and Chromium regression tests using a synthetic Bearer MCP, and real Obsidian MCP read access in Home Assistant. Full OAuth and MCP write operations were not separately tested.
- Existing data and credentials remain in app storage. Upgrade in place after making a backup; do not uninstall.

Nod Server 1.1.1 fixes custom MCP connections through Ingress (HTTP 405 and 404). In **Apps → Connect MCP**, enter the MCP URL, select **Access token** when required, then enter the account name and token in the private dialog. Browser, Workspace and the Nod integration remain compatible at 1.1.0; only Server needs updating. Never share credentials in screenshots or issue reports.

Nod upstream remains 0.10.3. Direct migration from 1.0.0 is tested with synthetic data and simulated Supervisor.

## Español

- Corrige HTTP 405 al crear una conexión MCP personalizada y HTTP 404 al navegar al diálogo de credenciales mediante Ingress de Home Assistant.
- Conserva las comprobaciones de administrador, marcador y cuenta; sin nuevos puertos públicos ni reducción de autenticación.
- Validado mediante pruebas API y Chromium con un MCP Bearer sintético, y lectura real de Obsidian MCP en Home Assistant. OAuth completo y escritura MCP no se han probado por separado.
- Se conservan datos y credenciales en el almacenamiento. Actualiza sin desinstalar y tras realizar una copia de seguridad.

Nod Server 1.1.1 corrige las conexiones MCP personalizadas mediante Ingress (HTTP 405 y 404). En **Apps → Connect MCP**, introduce la URL MCP, selecciona **Access token** cuando corresponda y después introduce el nombre de cuenta y el token en el diálogo privado. Browser, Workspace y la integración Nod siguen siendo compatibles en 1.1.0; solo es necesario actualizar Server. No compartas credenciales en capturas ni incidencias.

Nod original permanece en 0.10.3. La migración directa desde 1.0.0 se prueba con datos sintéticos y Supervisor simulado.
