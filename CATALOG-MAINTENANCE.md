# Catalog maintenance / Mantenimiento del catálogo

## English

`main` is the canonical installation catalog. Keep development PRs independent. Legacy catalogs retain their original Supervisor identity and must not be deleted or force-pushed.

| Legacy branch | Allowed application directories |
| --- | --- |
| `feat/moonraker-safeprint-beta-catalog` | `moonraker_mcp_safeprint_beta/` |
| `feat/nod-home-assistant` | `nod_native_preflight/`, `nod_browser_preflight/`, `nod_workspace_preflight/` |

For each approved release: validate CI, real installation and upgrade, changelog, version and published image (where applicable). Record the approved main commit SHA. Compare the legacy branch against that exact commit, including file deletions, modes and binary files. If the legacy branch has independent changes, stop and review them. Open a dedicated PR against the legacy branch containing only the allowed application directories from the approved commit; never merge main wholesale. Verify exact Git tree equality for those directories before merging and again afterward. Check the old catalog offers the expected version and preserve its slug and storage identity. Do not copy unapproved development changes or publish a different image under an existing version. Document the release and rollback plan. Do not automatically start stable and beta apps sharing a tunnel.

## Español

`main` es el catálogo oficial. Mantener los PR de desarrollo independientes. Los catálogos antiguos conservan su identidad en Supervisor: no eliminar ramas ni forzar su historial.

En cada publicación aprobada: validar CI, instalación y actualización reales, changelog, versión e imagen publicada cuando corresponda. Registrar el SHA aprobado de main. Comparar la rama antigua con ese commit exacto, incluidas eliminaciones, permisos y archivos binarios. Si hay cambios independientes, detenerse y revisarlos. Abrir un PR específico contra la rama antigua que contenga exclusivamente los directorios permitidos de la tabla anterior; nunca fusionar main entero. Verificar igualdad exacta de árboles Git antes y después de fusionar. Comprobar la versión ofrecida en el catálogo antiguo y conservar slug e identidad de almacenamiento. No copiar cambios experimentales sin aprobar ni sustituir imágenes bajo una versión existente. Documentar la publicación y reversión. No arrancar simultáneamente estable y beta si comparten túnel.
