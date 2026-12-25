# Changelog / Historial de cambios

## 1.8.0-beta.2

### English

**Nod 1.8.0-beta.2 — Computer use and Spending history through Ingress.** The Computer use settings tab also loads personal Chrome status, a route the Home Assistant Ingress proxy did not allow, so it showed HTTP 404 under the desktop-app hint; the proxy now passes that read-only status, which reports the feature as unavailable on the headless server. Spending history in Usage did not open because its view check did not account for the Ingress mount; it now opens, and its CSV export downloads through Ingress. Upstream stays at Nod 0.11.4; existing data and channel pairings are preserved.

### Español

**Nod 1.8.0-beta.2 — Computer use y Spending history por Ingress.** La pestaña Computer use de Ajustes también carga el estado de Chrome personal, una ruta que el proxy Ingress de Home Assistant no dejaba pasar, así que mostraba HTTP 404 bajo el aviso de la aplicación de escritorio; el proxy deja pasar ahora ese estado de solo lectura, que indica que la función no está disponible en el servidor sin escritorio. Spending history en Uso no se abría porque su comprobación de vista no tenía en cuenta el montaje Ingress; ahora se abre y su exportación CSV se descarga por Ingress. Upstream sigue en Nod 0.11.4; se conservan datos y emparejamientos de canales.

## 1.8.0-beta.1

### English

**Nod 1.8.0-beta.1 — upstream Nod 0.11.4.** Grouped update from upstream 0.11.1: delegate work to other Nods from the main chat with inline replies, editable memory in Settings, simpler Usage and Vault filtering, daily checks for new provider models, OAuth token revocation when disconnecting apps, and WhatsApp security and stability fixes. Back up all installed Nod apps together, update Browser and Workspace first, then Server in place. Existing data, channel pairings and app IDs are preserved.

### Español

**Nod 1.8.0-beta.1 — Nod upstream 0.11.4.** Actualización agrupada desde upstream 0.11.1: delegación a otros Nod desde el chat principal con respuestas en el hilo, memoria editable en Ajustes, Uso simplificado y filtros en Vault, comprobación diaria de modelos nuevos de proveedores, revocación de tokens OAuth al desconectar aplicaciones y correcciones de seguridad y estabilidad de WhatsApp. Haz una copia conjunta de todas las aplicaciones de Nod instaladas, actualiza primero Browser y Workspace y después Server sin desinstalarlo. Se conservan datos, emparejamientos de canales e identificadores de aplicación.

## 1.7.1

### English

**Nod 1.7.1 — WhatsApp linking through Ingress.** The Connect WhatsApp dialog polled a pairing route the Home Assistant Ingress proxy did not allow, so it failed with HTTP 404 and the QR code never loaded. The proxy now passes the WhatsApp pairing status, restart and cancel routes, plus the pair-your-phone routes for Telegram and WhatsApp, keeping the existing administrator, account and write-marker guards. Bodyless channel actions such as Reconnect and Disconnect, framed chunked by Ingress, no longer fail with HTTP 403 either. Upstream stays at Nod 0.11.1; no account is linked automatically.

### Español

**Nod 1.7.1 — Vinculación de WhatsApp por Ingress.** El diálogo Connect WhatsApp consultaba una ruta de emparejamiento que el proxy Ingress de Home Assistant no dejaba pasar, así que fallaba con HTTP 404 y el código QR nunca cargaba. El proxy deja pasar ahora las rutas de estado, reinicio y cancelación del emparejamiento de WhatsApp, además de las de emparejar el teléfono para Telegram y WhatsApp, manteniendo los controles de administrador, cuenta y marcador de escritura. Las acciones de canal sin cuerpo, como Reconnect y Disconnect, que Ingress envía en modo chunked, tampoco fallan ya con HTTP 403. Upstream sigue en Nod 0.11.1; no se vincula ninguna cuenta automáticamente.

## 1.7.0

### English

**Nod 1.7.0 — Settings as a dialog and longer tasks.** Upstream Nod 0.11.1 (grouped jump from 0.10.16). Settings now open as a dialog with Usage and Vault inside, running tasks are visible with a badge, single-choice answers take one click, and long tasks use an inactivity timeout with a four-hour ceiling instead of the old 30-minute cap. Back up all installed Nod apps together, update Browser and Workspace first, then Server in place. To roll back, restore the matching pre-upgrade backup of all installed Nod apps.

- Multiple Nods take centre stage, with folded-paper avatars and bot removal from each bot's Settings tab. The main avatar loads correctly through Home Assistant Ingress.
- Scheduled follow-ups can be created without an exact deadline, and scheduled runs stay quieter.
- Browser and Workspace fixes: bounded waits, page evaluation, workspace path resolution and clearer artifact errors.
- Existing app IDs and data directories are preserved on amd64 and aarch64. The optional Home Assistant integration is unchanged.

### Español

**Nod 1.7.0 — Ajustes como diálogo y tareas más largas.** Nod upstream 0.11.1 (salto agrupado desde 0.10.16). Los ajustes se abren ahora como diálogo con Uso y Vault dentro, las tareas en curso se ven con distintivo, las respuestas de opción única van en un clic y las tareas largas usan un límite por inactividad con techo de cuatro horas en lugar del antiguo tope de 30 minutos. Haz una copia conjunta de todas las aplicaciones de Nod instaladas, actualiza primero Browser y Workspace y después Server sin desinstalarlo. Para volver atrás, restaura la copia previa de todas las aplicaciones de Nod que uses.

- Los múltiples Nod pasan a primer plano, con avatares de papel plegado y eliminación de un bot desde su pestaña de ajustes. El avatar principal carga correctamente por Ingress de Home Assistant.
- Los seguimientos programados pueden crearse sin fecha exacta y las ejecuciones programadas son más silenciosas.
- Correcciones de Browser y Workspace: esperas acotadas, evaluación de página, resolución de rutas del workspace y errores de artefactos más claros.
- Se conservan los identificadores y directorios de datos en amd64 y aarch64. La integración opcional de Home Assistant sigue igual.

## 1.6.0

### English

**Nod 1.6.0 — Faster replies and clearer scheduled tasks.** Nod 0.10.16 trims long conversations and reuses cached prompts. Questions from scheduled agents stay visible in the sidebar. Back up your apps, update installed Browser and Workspace first, then Server in place. The first startup may take longer while PostgreSQL rebuilds affected indexes.

- Scheduled agents can read across more flexible dates and folders. Notifications reflect pending questions.
- Corrects memory handling on Claude plans and prevents two WhatsApp bots from replying to each other indefinitely. Update both bots.
- Server checks for a change in the database sort order version and rebuilds indexes before recording the new version.
- Existing app IDs and data directories are preserved on amd64 and aarch64. The optional Home Assistant integration is unchanged. To roll back, restore the matching pre-upgrade backup of all installed Nod apps.

### Español

**Nod 1.6.0 — Respuestas más rápidas y tareas programadas más fáciles de seguir.** Nod 0.10.16 reduce el contexto de los chats largos y reutiliza instrucciones en caché. Las preguntas de los agentes programados permanecen visibles en la barra lateral. Haz una copia de seguridad y actualiza primero Browser y Workspace si los tienes instalados. Después actualiza Server sin desinstalarlo. El primer arranque puede tardar más mientras PostgreSQL reconstruye los índices afectados.

- Los agentes programados admiten más flexibilidad al leer por fechas y carpetas. Las notificaciones reflejan las preguntas pendientes.
- Se corrige el uso de memoria con los planes de Claude y se evitan las respuestas en bucle entre dos bots de WhatsApp. Hay que actualizar ambos.
- Si cambia la versión de las reglas de ordenación de la base de datos, Server reconstruye los índices antes de registrar la nueva versión.
- Se conservan los identificadores y directorios de datos en amd64 y aarch64. La integración opcional de Home Assistant sigue igual. Para volver atrás, restaura la copia previa de todas las aplicaciones de Nod que uses.

## 1.5.0

### English

**Multiple bots, faster startup and document previews**

- Create bots with separate chats, scheduled tasks and files.
- Generate, preview and download PDF, DOCX and XLSX. PDF previews also work on mobile.
- Fix startup freezes in Home Assistant Ingress on desktop Chrome and mobile. Uploaded bot avatars display correctly.
- Update to Nod 0.10.15 and refresh runtime security dependencies for AMD64 and ARM64.

### Español

**Varios agentes, arranque más rápido y vista previa de documentos**

- Crea agentes con chats, tareas programadas y archivos propios.
- Genera, previsualiza y descarga documentos PDF, DOCX y XLSX. La vista previa de PDF también funciona en el móvil.
- Se corrigen los bloqueos al abrir Nod desde Home Assistant en Chrome de escritorio y en el móvil. Los avatares personalizados se muestran correctamente.
- Actualización a Nod 0.10.15 y revisión de seguridad de las dependencias para AMD64 y ARM64.

## 1.4.0

### English

- Add native ARM64 (`aarch64`) images alongside AMD64, retaining the existing app identity, configuration, permissions and installation procedure.
- Keep Nod upstream 0.10.9 and existing runtime functionality.
- Native CI passed on both architectures for the beta; installation and operation on Raspberry Pi were confirmed by the user. Stable image validation is performed separately.

### Español

- Añade imágenes ARM64 (`aarch64`) nativas junto a AMD64, conservando la identidad, configuración, permisos y procedimiento de instalación.
- Mantiene Nod original 0.10.9 y las funciones existentes.
- La beta superó CI nativa en ambas arquitecturas y el usuario confirmó su instalación y funcionamiento en Raspberry Pi. Las imágenes estables se validan por separado.

## 1.3.0

### English

Nod 1.3.0 updates upstream to [0.10.9](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9), adds the Artifacts library with PDF export and supports browser handoff for sign-in popups through Ingress. Workspace now has a dedicated process user to prevent Browser and Server threads from exhausting its attachment budget. Back up the installed Nod apps before updating in place. Restoring an older Workspace requires the pre-update backup.

Server, Browser and Workspace are all at 1.3.0 for Home Assistant OS on AMD64. This is a manual update because Workspace migrates existing file ownership.

### Español

Nod 1.3.0 actualiza Nod original a [0.10.9](https://github.com/n8n-io/nod/releases/tag/nod-v0.10.9), incorpora la biblioteca de artefactos con exportación a PDF y permite tomar el control de ventanas de inicio de sesión desde Ingress. Workspace usa un usuario propio para que los hilos de Browser y Server no agoten su límite al preparar adjuntos. Haz copia de las aplicaciones Nod antes de actualizar. Para volver a una versión anterior de Workspace, restaura la copia previa.

Server, Browser y Workspace pasan a 1.3.0 para Home Assistant OS sobre AMD64. La actualización es manual porque Workspace migra la propiedad de los archivos existentes.

## 1.2.1

### English

- Fix HTTP 405 for recorded voice and chat attachment uploads, pending upload renewal and the stop response button through exact Ingress routes.
- Recover from expired/rejected Ingress sessions using bounded session-only retries and manual reconnection.
- Restore diagnostic report preview and explicit user-initiated reporting; no automatic submission.
- Improve private-safe Workspace helper diagnostics and recover standalone transcribed voice requests after confirmed copy failure without claiming a nonexistent workspace file.
- Preserve authorization, cancellation, upload limits, network isolation and ordinary attachment failure handling.

**Known limitation:** an intermittent Workspace process-resource error (exit 127) may still prevent ordinary attachment staging. A retry succeeded in real Home Assistant; the root cause remains unconfirmed. Voice, attachment and diagnostic functionality were confirmed by the user on beta.4, and automated checks cover synthetic migration, restoration and voice staging.

**Versions:** Server 1.2.1; Browser and Workspace 1.2.0; upstream Nod 0.10.8; integration 1.1.0 compatible. Back up installed Nod apps before updating Server in place. Do not uninstall; keep the prior stable image and backup for recovery.

### Español

- Corrige HTTP 405 al enviar grabaciones y adjuntos, renovar cargas pendientes y detener respuestas mediante rutas concretas de Ingress.
- Recupera sesiones Ingress caducadas o rechazadas mediante reintentos limitados de sesión y reconexión manual.
- Recupera la vista previa de diagnóstico y el envío explícito de informes; sin envío automático.
- Mejora el diagnóstico de Workspace sin revelar datos privados y recupera peticiones individuales de voz ya transcritas tras un fallo confirmado de copia, sin anunciar archivos inexistentes.
- Conserva autorización, cancelación, límites de carga, aislamiento de red y tratamiento de errores de adjuntos ordinarios.

**Limitación conocida:** un error intermitente de Workspace (process-resource, código 127) puede impedir preparar adjuntos ordinarios. Un reintento funcionó en Home Assistant real; la causa de fondo no está confirmada. El usuario confirmó voz, adjuntos y diagnóstico en beta.4; las pruebas automatizadas cubren migración, restauración y preparación de voz sintéticas.

**Versiones:** Server 1.2.1; Browser y Workspace 1.2.0; Nod original 0.10.8; integración 1.1.0 compatible. Haz copia de seguridad de las aplicaciones Nod antes de actualizar Server sin desinstalar. Conserva imagen estable anterior y copia para recuperación.

## 1.2.1-beta.4

### English

- Allow a standalone, already-transcribed voice request to continue if the confirmed Workspace file copy fails. Retain the original recording and transcript, do not claim a missing workspace path, and preserve cancellation and all access controls.
- Classify Workspace helper failures without exposing raw output or private paths. Add regression checks for PCM WAV staging, repeated writes and the narrow fallback policy.

### Español

- Permite continuar una petición de voz individual ya transcrita si falla la copia confirmada a Workspace. Conserva la grabación original y la transcripción, sin anunciar rutas inexistentes ni alterar cancelación o permisos.
- Clasifica los fallos de archivos de Workspace sin revelar salida sin filtrar ni rutas privadas. Añade pruebas de WAV PCM, escrituras repetidas y recuperación acotada.

## 1.2.1-beta.3

### English

- Restore the local diagnostic preview and exact, user-initiated bug report routes in Home Assistant Ingress. Keep the existing administrator, account, UUID and write-marker validation. No automatic report submission.
- Improve Workspace file error diagnostics without exposing paths or changing resource safeguards. Extend the combined runtime fixture to real attachment-like filenames and binary content in chat and tasks.

### Español

- Recupera la vista previa local de diagnóstico y las rutas concretas de informes iniciados por el usuario mediante Ingress. Conserva los controles de administrador, cuenta, UUID y marcador de escritura. Sin envío automático de informes.
- Mejora el diagnóstico de errores de archivo de Workspace sin exponer rutas ni cambiar las protecciones de recursos. Amplía la prueba conjunta con nombres de adjuntos y contenido binario en chat y tareas.

## 1.2.1-beta.2

### English

- Fix the stop response button through the exact upstream cancellation route; retain administrator, account and write-marker checks. Includes all 1.2.1-beta.1 fixes.

### Español

- Corrige el botón de detener una respuesta mediante la ruta exacta original de cancelación; conserva los controles de administrador, cuenta y marcador de escritura. Incluye todas las correcciones de 1.2.1-beta.1.

## 1.2.1-beta.1

### English

- Fix HTTP 405 when uploading chat attachments and renewing pending uploads; test real image and text storage and byte-for-byte retrieval. Keep upstream 90 MiB file limit, separate multipart routes and shared resource limits.
- Fix HTTP 405 when sending recorded voice messages through Ingress. Restrict multipart upload to the exact audio route and preserve upstream audio validation, administrator, account and write-marker checks.
- Recover the authenticated Home Assistant Ingress UI after an expired or rejected session with bounded session-only retries and a manual reconnect option, instead of displaying the internal server token form. Keep standalone access and all server-side authorization unchanged.

### Español

- Corrige HTTP 405 al subir adjuntos y renovar cargas pendientes; comprueba almacenamiento real de imagen y texto y recuperación exacta de bytes. Conserva el límite original de 90 MiB, rutas multipart concretas y límites compartidos de recursos.
- Corrige HTTP 405 al enviar mensajes grabados mediante Ingress. Limita la carga multipart a la ruta exacta de audio y conserva la validación original y los controles de administrador, cuenta y marcador de escritura.
- Recupera la interfaz autenticada de Ingress tras una sesión caducada o rechazada mediante reintentos limitados de consulta de sesión y una opción manual, sin mostrar el formulario de token interno. Conserva el acceso independiente y todos los controles de autorización del servidor.

## 1.2.0

### English

- Update upstream to 0.10.8; retain existing Ingress and MCP fixes, correct interactive answer cards and phone offer responses and logos.

### Español

- Actualiza Nod original a 0.10.8; mantiene las correcciones Ingress y MCP, corrige tarjetas interactivas y respuestas y logotipos de la oferta al móvil.

## 1.2.0-beta.3

### English

- Fix Telegram and WhatsApp logos in the phone delivery offer under Ingress, and HTTP 405 when answering the offer. Keep the existing administrator, account and write-marker guards. No automatic channel pairing.
- Browser and Workspace remain on 1.2.0-beta.1.

### Español

- Corrige los logotipos de Telegram y WhatsApp en la oferta de envío al móvil mediante Ingress y el HTTP 405 al responder. Mantiene los controles de administrador, cuenta y marcador de escritura. No configura canales automáticamente.
- Browser y Workspace permanecen en 1.2.0-beta.1.

## 1.2.0-beta.2

### English

- Fix HTTP 405 when selecting or dismissing interactive chat answer cards through Ingress. Restrict forwarding to exact UUID-scoped upstream routes; retain administrator, account and write-marker checks.
- Browser and Workspace 1.2.0-beta.1 remain unchanged.

### Español

- Corrige HTTP 405 al seleccionar o descartar tarjetas de respuesta del chat mediante Ingress. Limita el acceso a rutas upstream concretas con UUID; conserva los controles de administrador, cuenta y marcador de escritura.
- Browser y Workspace 1.2.0-beta.1 no cambian.

## 1.2.0-beta.1

### English

- Update the bundled Nod server to upstream 0.10.8; retain Ingress and private pairing adaptations.
- Add reusable upstream pin, migration/restore, joint runtime and scheduled-task regression checks. Real Home Assistant upgrade and reminder delivery require validation.

### Español

- Actualiza el servidor Nod a upstream 0.10.8; conserva Ingress y emparejamiento privado.
- Añade comprobaciones reutilizables de referencias upstream, migración/restauración, runtime conjunto y tareas programadas. Pendiente validar actualización real en Home Assistant y entrega de recordatorios.

## 1.1.1

### English

- Fix HTTP 405/404 when connecting custom MCP servers via Home Assistant Ingress; preserve the private credential dialog and administrator/account checks.
- Browser-level Chromium and direct API regression tests cover Bearer setup; Obsidian MCP read access validated on a real Home Assistant installation. Full OAuth and write operations were not separately validated.
- Browser and Workspace 1.1.0 remain compatible.

### Español

- Corrige HTTP 405/404 al conectar servidores MCP personalizados mediante Ingress; conserva el diálogo privado y los controles de administrador/cuenta.
- Pruebas de regresión Chromium y API directa para autenticación Bearer; lectura real de Obsidian MCP validada en Home Assistant. OAuth completo y escritura no se han validado por separado.
- Browser y Workspace 1.1.0 siguen siendo compatibles.

## 1.1.1-beta.2

### English

- Preserve the Home Assistant Ingress URL during custom MCP setup, cancellation and completion. Add browser-level regression coverage for the credential dialog.

### Español

- Conserva la URL de Ingress de Home Assistant durante la configuración, cancelación y finalización de MCP personalizado. Añade pruebas de regresión del diálogo de credenciales en navegador.

## 1.1.1-beta.1

### English

- Fix HTTP 405 when adding a custom MCP server through Home Assistant Ingress. Allow only manual creation and UUID-scoped private discovery operations; keep existing administrator, request-marker and account checks.

### Español

- Corrige HTTP 405 al añadir un servidor MCP personalizado mediante Ingress de Home Assistant. Permite únicamente la creación manual y las operaciones privadas de conexión con UUID; conserva los controles de administrador, marcador y cuenta.

## 1.1.0

### English

- Start Nod through Home Assistant Ingress without configuration fields or a separate HTTPS port.
- If an older installation has no pairing snapshot, start chat with existing data and leave optional components pending recovery. The direct 1.0.0 upgrade has been tested with synthetic data; recovery through real Supervisor has not been separately reproduced.

### Español

- Inicia Nod mediante Ingress de Home Assistant sin campos de configuración ni puerto HTTPS independiente.
- Si una instalación anterior no tiene instantánea de emparejamiento, inicia el chat con los datos existentes y deja los componentes opcionales pendientes de recuperación. La actualización directa desde 1.0.0 se ha probado con datos sintéticos; la recuperación en Supervisor real no se ha reproducido por separado.

## 1.0.1-beta.2

### English

- Remove the old standalone HTTPS relay and its settings. Access Nod through Home Assistant Ingress.
- Keep Browser and Workspace pairing settings for the Nod integration.

### Español

- Retira el antiguo acceso HTTPS independiente y sus ajustes. Abre Nod mediante Ingress de Home Assistant.
- Conserva los ajustes de emparejamiento de Browser y Workspace para la integración Nod.

## 1.0.1-beta.1

### English

- Start the chat through Ingress with default options. Optional HTTPS and worker settings remain compatible with existing installations.
- Report readiness after the server and Ingress are listening.

### Español

- Abre el chat mediante Ingress con las opciones predeterminadas. HTTPS y los ajustes de los componentes opcionales siguen siendo compatibles con las instalaciones existentes.
- Informa de que el servicio está listo cuando Server e Ingress están escuchando.

## 1.0.0

### English

- First stable release, based on Nod upstream 0.10.3. Includes the Nod for Home Assistant icon and logo.
- Update in place from `0.1.0-dev.35` using the existing Nod app catalog and the integration's **Update Nod** option.

### Español

- Primera versión estable, basada en Nod 0.10.3. Incluye el icono y el logo de Nod para Home Assistant.
- Actualización desde `0.1.0-dev.35` en el mismo catálogo de Nod, mediante la opción **Actualizar Nod** de la integración.
