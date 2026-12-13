# **Nod for Home Assistant 1.5.0 — Multiple Bots, Fast Startup! / Varios agentes y arranque rápido**

## English

**Multiple bots, reliable documents and a responsive Home Assistant Ingress interface.** Nod 1.5.0 brings original Nod 0.10.15 to Home Assistant OS with separate bot/agent conversations and tasks, secure multi-worker execution and native AMD64/ARM64 support.

### Highlights

- **Multiple agents:** Create distinct bots for home automation, research or other jobs, each with its own chat, scheduled work and files. Memory remains shared at account scope according to Nod's upstream model.
- **Workspace and Browser:** The private Workspace worker can create files and run supervised operations for agent tasks; Browser remains isolated for navigation, screenshots and sign-in handoffs. Existing app identities, data and security boundaries remain unchanged.
- **Documents:** Generate, preview and download PDF, DOCX and XLSX files. The Artifacts library supports versions, previews and exports through authenticated Home Assistant Ingress, including mobile PDF previews.
- **Avatar images:** Uploaded PNG/JPEG/WebP agent images now render correctly through the Ingress mount and remain associated with their bots.
- **Responsive startup:** Avoid the new Clay avatar WebGL2 shader compilation on Home Assistant Ingress only. The native lightweight avatar fallback remains; uploaded photo avatars are unaffected. Chromium CI reproduced a main-thread stall of 12,638 ms before the fix and 121 ms after it. The maintainer verified normal operation on desktop Chrome and mobile after the fix; these numbers are CI measurements, not measurements on the maintainer's device.
- **Security and compatibility:** Keep Home Assistant's authenticated Ingress, owner/account boundaries, isolated workers, model-provider and MCP connections. No changes to Chrome settings or GPU drivers are needed.

### Compatibility and updating

- Nod Server, Nod Browser and Nod Workspace **1.5.0** for Home Assistant OS `amd64` and `aarch64` (ARM64).
- Based on original Nod **0.10.15**. The optional Nod Home Assistant integration is versioned independently.
- **Update the existing apps in place. Do not uninstall them**; existing slugs and persistent data directories remain unchanged. After the update, confirm Server, Browser and Workspace report 1.5.0 and are started.
- Users manage their own Home Assistant backups and installations. For a rollback after upstream database migration, use a consistent backup rather than running an older server against migrated data.

## Español

**Varios agentes, generación fiable de documentos e interfaz Home Assistant Ingress fluida.** Nod 1.5.0 incorpora Nod original 0.10.15 a Home Assistant OS con conversaciones y tareas por agente, ejecución segura mediante aplicaciones independientes y compatibilidad nativa AMD64/ARM64.

### Novedades principales

- **Varios agentes:** Crea bots independientes para domótica, investigación y otras tareas, cada uno con sus chats, programaciones y archivos. La memoria se comparte según el modelo de cuenta original de Nod.
- **Workspace y Browser:** Workspace privado ejecuta operaciones supervisadas y genera archivos para las tareas de los agentes; Browser conserva navegación aislada, capturas e inicio de sesión. Se mantienen los identificadores, datos y límites de seguridad.
- **Documentos:** Generación, vista previa y descarga de PDF, DOCX y XLSX. La biblioteca de artefactos admite versiones, vistas previas y exportaciones a través de Ingress autenticado, incluida la vista previa de PDF en móvil.
- **Avatares:** Las imágenes PNG/JPEG/WebP subidas a los bots ahora se muestran correctamente mediante la ruta Ingress y se conservan asociadas al agente.
- **Arranque fluido:** En Home Assistant Ingress se evita la compilación del shader WebGL2 de los nuevos avatares 3D Clay, utilizando la alternativa ligera sin afectar a imágenes personalizadas. La prueba de Chromium reprodujo un bloqueo de 12.638 ms antes y 121 ms después; el responsable validó el funcionamiento en Chrome de PC y móvil. Esas cifras corresponden a CI, no a una medición directa de sus dispositivos.
- **Seguridad:** Se conservan autenticación Ingress, límites por cuenta/propietario, aislamiento de Browser/Workspace y conexiones a modelos y MCP. No hay que cambiar la configuración de Chrome ni los controladores de GPU.

### Compatibilidad y actualización

- Nod Server, Nod Browser y Nod Workspace **1.5.0** para Home Assistant OS `amd64` y `aarch64` (ARM64).
- Basado en Nod original **0.10.15**. La integración Nod opcional mantiene su propia numeración.
- **Actualiza las aplicaciones existentes sin desinstalarlas.** Se mantienen identificadores y datos persistentes. Tras actualizar, comprueba que las tres muestran 1.5.0 y están iniciadas.
- El usuario gestiona las copias de seguridad y las instalaciones de Home Assistant. Para volver atrás tras una migración de base de datos, utiliza una copia coherente; no ejecutes una versión antigua sobre datos ya migrados.
