# Moonraker MCP Safe Print BETA — Changelog

## 0.1.5-beta.13

- Add read-only operation status by canonical UUID4, available when a print-control profile is enabled. Return the immutable recorded result separately from the current bounded printer-state observation; never send a physical POST or infer causality.
- Unknown IDs do not create journal records or contact the printer. Existing reservations remain protected across upgrades.
- Consulta de operaciones de solo lectura por UUID, sin repetir órdenes físicas ni modificar el resultado histórico. El estado actual no demuestra causalidad.
- Beta.12 supervised test: all four controls exercised; RESUME acknowledgement timed out, later snapshot confirmed printing, replay returned the stored result and logs showed no duplicate POST. Beta.13 live validation pending.

## 0.1.5-beta.12

- Require a canonical UUID4 operation_id for each newly approved physical print action; reuse the same ID only to recover its result. Persistent SQLite reservations prevent another execution of the same ID across concurrent requests and restarts. Different IDs are not deduplicated.
- Increase the local tunnel bridge socket timeout to 45 seconds. This does not guarantee the remote transport deadline.
- Existing clients must refresh their MCP tool schemas before using physical controls.
- Registro persistente de operaciones físicas, protección frente a repetición del mismo UUID y ampliación del timeout del puente. Requiere actualizar el esquema MCP del cliente. Validación física pendiente.

## 0.1.5-beta.11

- Increase RESUME-only socket timeout to 20 seconds and nominal read-only reconciliation to 4 seconds / 6 attempts. Never replay a physical POST. Transport and hardware validation pending.
- Amplía exclusivamente la espera de reanudación y las consultas de comprobación, sin repetir órdenes físicas.

## 0.1.5-beta.10

- Record POST and readback elapsed times, exception types and bounded observed states without credentials or filenames.
- Align MCP server version metadata with the beta package.
- No changes to physical action retries or timeout budgets. Diagnostic release; RESUME acknowledgement remains unresolved.
- Diagnóstico de latencia y estados sin datos sensibles; no se repiten órdenes físicas.

## 0.1.5-beta.9

- After a lost RESUME response, observe matching filename and state with up to four read-only queries within a nominal three-second observation budget; never start a new query after the deadline.
- Limit each observation HTTP timeout to the remaining budget (maximum one second). Socket timeouts are not a strict wall-clock guarantee.
- Report observed printing or completion without claiming command acknowledgement or causality. A different filename, unchanged or unavailable state remains uncertain. Never replay the POST.
- Added regression coverage for delayed state transitions. PR #184 CI passed; physical validation of beta.9 remains pending.
- Prueba supervisada beta.8: la impresión se reanudó pese a la respuesta incierta. Beta.9 amplía la observación de solo lectura sin repetir órdenes físicas.

## 0.1.5-beta.8

- Distinguish an uncertain print-control outcome from a confirmed failure in the MCP gateway.
- On a lost RESUME response, perform one read-only state check of the same G-code job; report observed `printing` or `complete` without claiming the POST was acknowledged.
- Never repeat the physical POST automatically. An unchanged, mismatched or unavailable state remains uncertain.
- Added offline regression scenarios for matching, completed, mismatched and still-paused jobs, plus readback failure.
- Supervised beta.7 test: RESUME returned an error, but a later Moonraker snapshot confirmed the diagnostic job completed. This does not establish the underlying timeout cause.

**Validation:** offline GitHub Actions test suite passed (18 tests). Physical re-test of this beta remains pending.

## 0.1.5-beta.7 (candidate)

- Print-control POST connection timeouts and lost replies are explicitly reported as **outcome unknown**, rather than as a confirmed failed operation.
- **No automatic retries** of start, pause, resume or cancel after an uncertain response. Inspect the printer state and active filename before deciding on any new action.
- Added offline regression coverage for a timed-out resume operation, ensuring only one POST is attempted.
- Supervised Snapmaker U1 validation: G-code upload integrity (637 bytes, SHA-256 checked on both ends), START, PAUSE and CANCEL verified. RESUME returned TimeoutError, while a later snapshot showed `printing`; this is consistent with a delayed or lost confirmation, but is not proof of the underlying cause.
- Safe defaults preserved: all write controls disabled until separately opted in; human authorization required for each physical action.

**Not yet validated:** a clean end-to-end RESUME acknowledgment on the installed beta. Do not assume a failed response means the printer did not act.

## 0.1.5-beta.6

- Prior isolated beta used for supervised G-code staging/upload and initial print-control tests.
