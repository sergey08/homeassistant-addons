# Changelog / Historial de cambios

## 1.7.0-beta.3

### English

**Nod 1.7.0 beta 3 — Avatar image actually served in Home Assistant.** Same upstream Nod 0.11.1 as beta 1. Beta 2 pointed the main avatar at the authenticated Ingress mount, but the Ingress proxy allowlist did not include the character PNG, so it still returned 404 and showed as a broken image. The proxy now serves the character, logo and favicon PNGs, with an automated check that the avatar asset returns a real PNG through Ingress. Update Browser and Workspace first, then Server in place; data and pairings are preserved.

### Español

**Nod 1.7.0 beta 3 — La imagen del avatar se sirve de verdad en Home Assistant.** Mismo Nod upstream 0.11.1 que la beta 1. La beta 2 apuntó el avatar principal al montaje autenticado de Ingress, pero la lista blanca del proxy de Ingress no incluía el PNG del personaje, así que seguía devolviendo 404 y salía como imagen rota. El proxy sirve ahora los PNG del personaje, el logo y el favicon, con una comprobación automática de que el avatar devuelve un PNG real por Ingress. Actualiza primero Browser y Workspace y después Server sin desinstalarlo; se conservan datos y emparejamientos.

## 1.7.0-beta.2

### English

**Nod 1.7.0 beta 2 — Avatar fix in Home Assistant.** Same upstream Nod 0.11.1 as beta 1. The main Nod avatar no longer shows as a broken image inside Home Assistant Ingress: its fallback character image now loads through the authenticated Ingress mount instead of the site root. Update Browser and Workspace first, then Server in place; data and pairings are preserved.

### Español

**Nod 1.7.0 beta 2 — Corrección del avatar en Home Assistant.** Mismo Nod upstream 0.11.1 que la beta 1. El avatar principal de Nod ya no sale como imagen rota dentro de Ingress de Home Assistant: su imagen de personaje de reserva carga ahora por el montaje autenticado de Ingress en lugar de la raíz del sitio. Actualiza primero Browser y Workspace y después Server sin desinstalarlo; se conservan datos y emparejamientos.

## 1.7.0-beta.1

### English

**Nod 1.7.0 beta — Settings as a dialog and longer tasks.** Beta candidate with upstream Nod 0.11.1 (grouped jump from 0.10.16). Settings now open as a dialog with Usage and Vault inside, running tasks are visible with a badge, single-choice answers take one click, and long tasks use an inactivity timeout with a four-hour ceiling instead of the old 30-minute cap. Back up all installed Nod apps together, update Browser and Workspace first, then Server in place. To roll back, restore the matching pre-upgrade backup of all installed Nod apps.

- Multiple Nods take centre stage, with folded-paper avatars and bot removal from each bot's Settings tab.
- Scheduled follow-ups can be created without an exact deadline, and scheduled runs stay quieter.
- Browser and Workspace fixes: bounded waits, page evaluation, workspace path resolution and clearer artifact errors.
- Existing app IDs and data directories are preserved on amd64 and aarch64. The optional Home Assistant integration is unchanged.

### Español

**Nod 1.7.0 beta — Ajustes como diálogo y tareas más largas.** Candidata beta con Nod upstream 0.11.1 (salto agrupado desde 0.10.16). Los ajustes se abren ahora como diálogo con Uso y Vault dentro, las tareas en curso se ven con distintivo, las respuestas de opción única van en un clic y las tareas largas usan un límite por inactividad con techo de cuatro horas en lugar del antiguo tope de 30 minutos. Haz una copia conjunta de todas las aplicaciones de Nod instaladas, actualiza primero Browser y Workspace y después Server sin desinstalarlo. Para volver atrás, restaura la copia previa de todas las aplicaciones de Nod que uses.

- Los múltiples Nod pasan a primer plano, con avatares de papel plegado y eliminación de un bot desde su pestaña de ajustes.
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
