# Changelog / Historial de cambios

## 1.5.0-beta.7 — Chrome freezes fixed in HA Ingress / Corregidos los bloqueos de Chrome en Ingress

### Español

- **Corregido un bloqueo grave del navegador al iniciar Nod en Home Assistant Ingress.** Las pruebas reales de Chromium reprodujeron una tarea de **12.638 ms** del nuevo motor WebGL2 Clay, mientras que sin él la tarea más larga fue de 171 ms.
- La interfaz servida por Home Assistant Ingress utiliza ahora el avatar alternativo ligero sin WebGL. Se conservan los avatares de imágenes PNG/JPG/WebP subidas por el usuario y el almacenamiento del agente. El Nod original fuera de Ingress no cambia.
- Se añadió una prueba de regresión en navegador móvil autenticado que exige que se muestre la interfaz y que no se creen canvas Clay ni haya tareas largas superiores a 1.500 ms.
- **Pendiente de confirmación en móvil y PC reales.** No liberar estable hasta comprobar que desaparecen las congelaciones. Workspace beta.4 y Browser beta.1 sin cambios.

### English

- **Fix a severe browser main-thread stall on Home Assistant Ingress startup.** Chromium reproduced a **12,638 ms** long task from the new Clay WebGL2 renderer; with WebGL2 unavailable, the maximum was 171 ms.
- HA Ingress now uses Nod's lightweight non-WebGL avatar fallback. Uploaded PNG/JPG/WebP bot avatars and account storage remain intact. Original Nod outside Ingress is unaffected.
- Add an authenticated mobile browser regression requiring the app shell to load without Clay canvases or long tasks above 1,500 ms.
- **Real PC/mobile verification is still required.** Do not release stable until freezes are confirmed gone. Workspace beta.4 and Browser beta.1 are unchanged.

## 1.5.0-beta.6 — Avatar image display in Home Assistant Ingress / Visualización del avatar en Ingress

### Español

- **Corregido el avatar que aparecía roto tras subir correctamente una imagen.** El avatar estaba almacenado, pero Nod intentaba mostrarlo desde la raíz de Home Assistant en lugar de la ruta autenticada de Ingress. Ahora la imagen utiliza la misma ruta de Ingress que los demás adjuntos, sin alterar la URL canónica guardada.
- Añadida una prueba en Chromium que verifica que, después de recargar la página, el avatar se ve realmente (imagen cargada, ancho natural mayor que cero y URL con prefijo Ingress).
- **Seguimos investigando las congelaciones intermitentes de Chrome.** Esta beta no las considera solucionadas (incidencia #200). Nod Workspace permanece en beta.4 y Browser en beta.1.

### English

- **Fix a bot avatar showing as a broken image after successful upload.** The image was stored, but Nod tried to load it at Home Assistant's root instead of the authenticated Ingress mount. The avatar now uses the same mounted URL handling as attachments without changing the saved canonical avatar value.
- Added a Chromium regression test ensuring the saved avatar actually renders after a page reload (nonzero natural width and Ingress-prefixed image URL).
- **Intermittent full-Chrome freezes remain under investigation.** They are not claimed fixed by this beta (issue #200). Workspace remains beta.4 and Browser beta.1.

## 1.5.0-beta.5

### English

- **Fix custom image uploads for bot avatars in Home Assistant Ingress.** Nod's avatar picker converts a selected PNG/JPG into a local `data:image` URL before uploading it. Ingress' restrictive CSP blocked the in-browser conversion with `Failed to fetch`; this release permits only local `data:` fetches while continuing to block external connections.
- Add a browser regression test that checks the data URL conversion and the narrowly scoped CSP allowance. No changes to the authentication, attachment upload limits, Workspace isolation or Browser app.
- **Experimental:** update only Nod Server to `1.5.0-beta.5`; keep Nod Workspace `1.5.0-beta.4` and Browser `1.5.0-beta.1`. Verify avatar upload and persistence before any stable release.

### Español

- **Corregida la subida de imágenes personalizadas para los avatares de los agentes en Home Assistant Ingress.** El selector convierte PNG/JPG en una URL local `data:image` antes de subirla; la política CSP de Ingress bloqueaba esa conversión y mostraba `Failed to fetch`. Ahora permite únicamente peticiones locales `data:` sin habilitar conexiones externas.
- Se añade una prueba de regresión en Chromium para comprobar la conversión y el alcance restringido de la excepción CSP. Sin cambios en autenticación, límites de adjuntos, aislamiento de Workspace ni Nod Browser.
- **Experimental:** actualiza solamente Nod Server a `1.5.0-beta.5`; mantén Nod Workspace en `1.5.0-beta.4` y Browser en `1.5.0-beta.1`. Verifica la subida y persistencia del avatar antes de publicar la versión estable.

## 1.5.0-beta.4

### English

- **Additional bots can now use Workspace.** Fixed the Home Assistant remote adapter so each bot can generate and attach PDFs and other files under its own isolated Linux UID.
- Bot removal now safely distinguishes process recovery from the single allowed team-note cleanup command, while rejecting arbitrary paths and commands.
- Includes the PDF preview fix and the mobile static-cache improvement from the earlier beta candidates.
- **Experimental:** update Workspace to 1.5.0-beta.4 first, then Server to 1.5.0-beta.4. Keep Browser at 1.5.0-beta.1. Back up apps before upgrading; do not treat this as the stable 1.5.0 release.

### Español

- **Los agentes adicionales ya pueden utilizar Workspace.** El adaptador de Home Assistant permite que cada bot genere y adjunte PDF y otros archivos con su propio usuario Linux aislado.
- La retirada de bots distingue la recuperación de procesos de la eliminación estrictamente autorizada de su nota interna, rechazando rutas o comandos arbitrarios.
- Incluye la corrección del visor PDF y la optimización de caché móvil de las betas anteriores.
- **Experimental:** actualiza primero Workspace a 1.5.0-beta.4 y después Server a 1.5.0-beta.4. Mantén Browser en 1.5.0-beta.1. Realiza una copia de seguridad antes; todavía no es la versión estable 1.5.0.

## 1.5.0-beta.3

### English

- Reopening Nod can now reuse unchanged interface files for up to 24 hours within the same Ingress session. The private browser cache excludes HTML, session data, chats and documents.
- Update only Nod Server. Keep Browser and Workspace on 1.5.0-beta.1.

### Español

- Al volver a abrir Nod en la misma sesión de Ingress, el navegador puede reutilizar los archivos de interfaz sin cambios durante 24 horas. La caché privada excluye el HTML, los datos de sesión, los chats y los documentos.
- Actualiza solo Nod Server. Mantén Browser y Workspace en 1.5.0-beta.1.

## 1.5.0-beta.2

### English

- Fix PDF previews in Home Assistant by allowing the two PDF.js viewer modules through Ingress. A mobile viewport test now checks the rendered page.
- Update Nod Server only. Keep Browser and Workspace on 1.5.0-beta.1.

### Español

- Se corrige la vista previa de PDF en Home Assistant al permitir que Ingress cargue los dos módulos del visor PDF.js. Una nueva prueba comprueba que la página se dibuja en una pantalla de tamaño móvil.
- Actualiza solo Nod Server. Mantén Browser y Workspace en 1.5.0-beta.1.

## 1.5.0-beta.1

### English

- **Multiple bots in Nod.** Create a bot for each job, such as home automation or energy monitoring. Each has its own chat, tasks, schedules, work notes and files. Bots share memory across the account.
- Experimental update to Nod 0.10.15 for AMD64 and ARM64. Manual testing only.
- Back up all three Nod apps before upgrading. Update Browser and Workspace first, then Server. Keep the 1.4.0 backup for rollback.

### Español

- **Varios bots en Nod.** Puedes dedicar un bot a la domótica y otro al seguimiento del consumo eléctrico. Cada uno tiene su propio chat, tareas, recordatorios, notas de trabajo y archivos. Los bots de la cuenta comparten la memoria.
- Actualización experimental a Nod 0.10.15 para AMD64 y ARM64. Solo para pruebas manuales.
- Haz una copia de las tres aplicaciones de Nod antes de actualizar. Actualiza primero Browser y Workspace y después Server. Conserva la copia de 1.4.0 para poder volver atrás.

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
