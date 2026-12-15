# Changelog / Historial de cambios

## 1.6.0-beta.1

### English

**Workspace aligned with Nod 0.10.16**

Coordinated update for isolated agent tasks, file generation and attachments on AMD64 and ARM64.

### Español

**Workspace compatible con Nod 0.10.16**

Actualización coordinada para tareas aisladas de agentes, generación de archivos y adjuntos en AMD64 y ARM64.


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
