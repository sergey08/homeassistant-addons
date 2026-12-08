# Changelog / Historial de cambios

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
