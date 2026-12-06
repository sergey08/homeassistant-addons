# Nod Server 1.2.1

## English

- Fix HTTP 405 for recorded voice and chat attachment uploads, pending upload renewal and the stop response button through exact Ingress routes.
- Recover from expired/rejected Ingress sessions using bounded session-only retries and manual reconnection.
- Restore diagnostic report preview and explicit user-initiated reporting; no automatic submission.
- Improve private-safe Workspace helper diagnostics and recover standalone transcribed voice requests after confirmed copy failure without claiming a nonexistent workspace file.
- Preserve authorization, cancellation, upload limits, network isolation and ordinary attachment failure handling.

**Known limitation:** an intermittent Workspace process-resource error (exit 127) may still prevent ordinary attachment staging. A retry succeeded in real Home Assistant; the root cause remains unconfirmed. Voice, attachment and diagnostic functionality were confirmed by the user on beta.4, and automated checks cover synthetic migration, restoration and voice staging.

**Versions:** Server 1.2.1; Browser and Workspace 1.2.0; upstream Nod 0.10.8; integration 1.1.0 compatible. Back up installed Nod apps before updating Server in place. Do not uninstall; keep the prior stable image and backup for recovery.

## Español

- Corrige HTTP 405 al enviar grabaciones y adjuntos, renovar cargas pendientes y detener respuestas mediante rutas concretas de Ingress.
- Recupera sesiones Ingress caducadas o rechazadas mediante reintentos limitados de sesión y reconexión manual.
- Recupera la vista previa de diagnóstico y el envío explícito de informes; sin envío automático.
- Mejora el diagnóstico de Workspace sin revelar datos privados y recupera peticiones individuales de voz ya transcritas tras un fallo confirmado de copia, sin anunciar archivos inexistentes.
- Conserva autorización, cancelación, límites de carga, aislamiento de red y tratamiento de errores de adjuntos ordinarios.

**Limitación conocida:** un error intermitente de Workspace (process-resource, código 127) puede impedir preparar adjuntos ordinarios. Un reintento funcionó en Home Assistant real; la causa de fondo no está confirmada. El usuario confirmó voz, adjuntos y diagnóstico en beta.4; las pruebas automatizadas cubren migración, restauración y preparación de voz sintéticas.

**Versiones:** Server 1.2.1; Browser y Workspace 1.2.0; Nod original 0.10.8; integración 1.1.0 compatible. Haz copia de seguridad de las aplicaciones Nod antes de actualizar Server sin desinstalar. Conserva imagen estable anterior y copia para recuperación.
