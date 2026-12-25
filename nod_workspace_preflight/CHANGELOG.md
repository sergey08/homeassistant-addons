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

**Private Workspace for multiple bots**

- Run supervised tasks and generate PDF, DOCX and XLSX files with separate writable directories and unprivileged identities per bot.
- Update the runtime to Debian 13 and refresh document and media dependencies for AMD64 and ARM64.
- The Shahid extractor is disabled in this release.

### Español

**Workspace privado para varios agentes**

- Ejecuta tareas supervisadas y genera PDF, DOCX y XLSX con carpetas de escritura separadas y usuarios sin privilegios por agente.
- Migración a Debian 13 y actualización de las dependencias de documentos y multimedia para AMD64 y ARM64.
- El extractor de Shahid queda desactivado en esta versión.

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

## 1.3.0-beta.2

### English

- Give Workspace its own process user and retain the existing thread limit. Move ownership of existing workspace files at first boot. Restore the pre-update Workspace backup if reverting to an older version.

### Español

- Asigna un usuario de procesos propio a Workspace y conserva el límite de hilos. Migra el propietario de los archivos existentes al arrancar. Si vuelves a una versión anterior, restaura la copia de Workspace hecha antes de actualizar.

## 1.2.0

### English

- Update upstream to 0.10.8 with coordinated Server compatibility and existing worker isolation.

### Español

- Actualiza Nod original a 0.10.8 con compatibilidad coordinada con Server y aislamiento existente.

## 1.2.0-beta.1

### English

- Update the isolated worker to Nod upstream 0.10.8; keep the existing slug, private pairing and network isolation. Use with Server 1.2.0-beta.1.

### Español

- Actualiza el componente aislado a Nod upstream 0.10.8; conserva slug, emparejamiento privado y aislamiento de red. Utilizar con Server 1.2.0-beta.1.

## 1.1.0

### English

- Configure the optional component through the Nod integration with a private pairing key; no settings are shown in the app.
- A direct upgrade from 1.0.0 may require activation again through Nod → Configure; automatic recovery has been tested in simulation, not in real Supervisor.

### Español

- Configura el componente opcional desde la integración Nod con una clave privada de emparejamiento; la aplicación no muestra opciones.
- La actualización directa desde 1.0.0 puede requerir activar de nuevo el componente en Nod → Configurar; la recuperación automática se ha probado en simulación, no en Supervisor real.

## 1.0.0

### English

- First stable release, based on Nod upstream 0.10.3. Includes the Nod for Home Assistant icon and logo.
- Update in place from `0.1.0-dev.7` using the existing Nod app catalog and the integration's **Update Nod** option.

### Español

- Primera versión estable, basada en Nod 0.10.3. Incluye el icono y el logo de Nod para Home Assistant.
- Actualización desde `0.1.0-dev.7` en el mismo catálogo de Nod, mediante la opción **Actualizar Nod** de la integración.
