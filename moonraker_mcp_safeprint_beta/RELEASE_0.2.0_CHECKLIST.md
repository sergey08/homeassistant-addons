# Moonraker MCP 0.2.0 — release preparation / Preparación de publicación

## English

Candidate baseline: Safe Print 0.1.5-beta.13, main commit 4e8d300bead2c63f4ce5af61e63ad048229e3c28. This is a preparation checklist, not a release announcement.

- [x] Offline tests and actual AMD64 add-on image build, SQLite/gateway and launcher checks: Actions 48169654944.
- [x] Supervised physical START/PAUSE/RESUME/CANCEL on beta.12. RESUME HTTP acknowledgement timed out; independent snapshot observed printing. Same UUID replay returned the immutable original result and no second POST was observed in logs.
- [x] Beta.13 upgrade and read-only recovery of all four historical UUIDs; unknown UUID returns not_found. Current observation does not establish causality.
- [ ] Review current dependency vulnerability report and upstream license/source notices for the exact candidate. Keep source-only local Supervisor builds; do not publish binary images without separate redistribution review.
- [ ] Validate actual AMD64 and ARM64 images for the final stable candidate. Distinguish build checks from physical ARM64 testing.
- [ ] Preserve the canonical stable slug moonraker_mcp and legacy catalog identities. Do not copy beta data automatically, delete existing journals, or start two apps with the same tunnel. Document migration and rollback before publishing.
- [ ] Test upgrade from 0.1.4 with writes disabled and independently verify clean installation, credentials and recovery. No real credentials in artifacts.
- [ ] Confirm security limitations: same UUID deduplication only, different IDs not deduplicated; no automatic retry after uncertain results; journal capacity fails closed; permissions disabled by default.
- [ ] Update main README and stable app guide in English followed by Spanish, with release version, permissions, installation and limitations.
- [ ] Final CI and explicit user approval before publication. Keep the existing stable and beta installations untouched until the migration plan is validated.
- [ ] After publication verify catalog, synchronize authorized legacy directories, preserve storage and needed rollback references, and clean obsolete beta releases/branches/issues only when verified safe.

## Español

Base candidata: Safe Print 0.1.5-beta.13, commit 4e8d300bead2c63f4ce5af61e63ad048229e3c28 de main. Esta lista es de preparación; no anuncia una publicación.

- [x] Pruebas offline, construcción real AMD64, SQLite/gateway y arranque: Actions 48169654944.
- [x] START/PAUSE/RESUME/CANCEL supervisados en beta.12. RESUME agotó la espera HTTP; una consulta independiente observó printing. Reutilizar el UUID recuperó el resultado original y no se observó otro POST en logs.
- [x] Actualización beta.13 y recuperación de cuatro UUID históricos; UUID desconocido devuelve not_found. El estado actual no demuestra causalidad.
- [ ] Revisar vulnerabilidades y avisos/licencias de dependencias de la candidata exacta. Mantener distribución de código para compilación local; no publicar binarios sin revisión separada de redistribución.
- [ ] Validar imágenes AMD64 y ARM64 de candidata estable; distinguir compilación de prueba física ARM64.
- [ ] Conservar slug estable moonraker_mcp e identidades de catálogos antiguos. No copiar datos beta automáticamente, eliminar journals ni arrancar dos apps con el mismo túnel. Documentar migración y reversión.
- [ ] Probar actualización desde 0.1.4 con escritura desactivada, instalación limpia, credenciales y recuperación. Sin secretos reales en artefactos.
- [ ] Confirmar límites: deduplicación del mismo UUID, no de UUID distintos; sin reintentos automáticos; capacidad de journal falla cerrado; escritura desactivada por defecto.
- [ ] Actualizar README de main y guía estable completos en inglés y después español.
- [ ] CI final y aprobación expresa antes de publicar. Mantener instalaciones intactas hasta validar migración.
- [ ] Tras publicación verificar catálogo, sincronizar directorios antiguos autorizados, conservar datos/reversión y limpiar betas/ramas/issues obsoletos solo tras comprobar seguridad.
