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
