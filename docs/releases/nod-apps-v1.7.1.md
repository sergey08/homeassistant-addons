# **Nod applications 1.7.1 — WhatsApp and Telegram channels through Ingress!**<br>**¡Canales de WhatsApp y Telegram por Ingress!**

### English

**Nod 1.7.1 — WhatsApp and Telegram channels through Ingress.** Channel fix on upstream Nod 0.11.1. The Connect WhatsApp dialog polled a pairing route the Home Assistant Ingress proxy did not allow, so it failed with HTTP 404 and the QR code never loaded. The proxy now passes the WhatsApp pairing status, restart and cancel routes, plus the pair-your-phone routes for Telegram and WhatsApp, keeping the existing administrator, account and write-marker guards. Bodyless channel actions such as Reconnect and Disconnect, framed chunked by Ingress, no longer fail with HTTP 403 either. No account is linked automatically.

Back up all installed Nod apps together, update Browser and Workspace first, then Server in place. To roll back, restore the matching pre-upgrade backup of all installed Nod apps. Existing app IDs and data directories are preserved on amd64 and aarch64. The optional Home Assistant integration, installable from the Marketplace, is unchanged.

### Español

**Nod 1.7.1 — Canales de WhatsApp y Telegram por Ingress.** Corrección de canales sobre Nod upstream 0.11.1. El diálogo Connect WhatsApp consultaba una ruta de emparejamiento que el proxy Ingress de Home Assistant no dejaba pasar, así que fallaba con HTTP 404 y el código QR nunca cargaba. El proxy deja pasar ahora las rutas de estado, reinicio y cancelación del emparejamiento de WhatsApp, además de las de emparejar el teléfono para Telegram y WhatsApp, manteniendo los controles de administrador, cuenta y marcador de escritura. Las acciones de canal sin cuerpo, como Reconnect y Disconnect, que Ingress envía en modo chunked, tampoco fallan ya con HTTP 403. No se vincula ninguna cuenta automáticamente.

Haz una copia conjunta de todas las aplicaciones de Nod instaladas, actualiza primero Browser y Workspace y después Server sin desinstalarlo. Para volver atrás, restaura la copia previa de todas las aplicaciones de Nod que uses. Se conservan los identificadores y directorios de datos en amd64 y aarch64. La integración opcional de Home Assistant, instalable desde Marketplace, sigue igual.
