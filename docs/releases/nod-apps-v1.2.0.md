# Nod applications 1.2.0

## English

Version 1.2.0 updates all three Nod apps to upstream [0.10.8](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.8), with fixes for interactive answer cards, phone delivery offers and channel logos under Ingress. The existing Nod integration 1.1.0 remains compatible. Back up your installed Nod apps before upgrading in place; do not uninstall. Update Browser and Workspace if installed, then Server. Custom MCP connections continue to use **Apps → Connect MCP** and the private credential dialog. Never share credentials in screenshots or issue reports.

- Preserve private worker pairing, loopback database, Home Assistant Ingress and existing storage.
- Automated regression tests cover MCP, schedule management, answer and phone-offer routes, SVG loading, isolated workers, migration from the previous stable release and backup restoration.
- Real beta tests confirmed Obsidian read access, interactive answer submission, browser capture, PDF download and reminder delivery. Phone logos displayed correctly; full Telegram/WhatsApp account linking and OAuth were not separately verified.

## Español

La versión 1.2.0 actualiza las tres aplicaciones Nod a la versión original [0.10.8](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.8), con correcciones de tarjetas de respuesta, ofertas de envío al móvil y logotipos de canales mediante Ingress. La integración Nod 1.1.0 sigue siendo compatible. Haz una copia de seguridad de las aplicaciones Nod instaladas antes de actualizar sin desinstalar. Actualiza Browser y Workspace si están instalados, y después Server. Las conexiones MCP personalizadas siguen utilizando **Apps → Connect MCP** y el diálogo privado de credenciales. No compartas credenciales en capturas ni incidencias.

- Conserva emparejamiento privado, base de datos en loopback, Ingress y almacenamiento existente.
- Las pruebas automatizadas cubren MCP, gestión de recordatorios, rutas de tarjetas y oferta al móvil, carga SVG, aislamiento, migración desde estable anterior y restauración.
- Las pruebas reales de las betas confirmaron lectura de Obsidian, envío de respuestas interactivas, captura web, descarga de PDF y entrega de recordatorios. Los logotipos se muestran correctamente; no se ha verificado por separado la vinculación completa de Telegram/WhatsApp ni OAuth.
