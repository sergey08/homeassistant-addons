# Nod 1.5.0 dependency security review (13 December 2026)

## Scope
Home Assistant OS add-on containers on Linux `amd64` and Linux `aarch64`. No Windows builds, Windows command interpreter or `.bat/.cmd` execution paths are distributed. Original Nod upstream is pinned to commit `e4e871457210910bbc1ef744b09c4a2ec7c05f13` and dependency versions to its lockfile.

## Scoped critical advisory
- `GHSA-ghv9-86vm-4v8m` / `CVE-2026-137199`, `cross-spawn` below 7.1.0; upstream production path `@earendil-works/pi-coding-agent > cross-spawn`.
- **Affected behavior:** Windows `cmd.exe` argument escaping when spawning `.bat`/`.cmd` files. This is not a Linux execution path. The Home Assistant application images run Linux only and have no Windows `cmd.exe`.
- **Risk treatment:** Accept this **single Windows-only advisory for the Linux-only deployment**, without declaring the dependency fixed. The release CI verifies all manifests are Linux-only `amd64/aarch64`, checks that the only production `critical` finding in upstream `pnpm audit` is this exact advisory/module, and **fails closed for any new critical issue**. Container Trivy scans are still required to detect platform-relevant OS/library critical findings.
- **Follow-up:** Update the upstream Nod dependency/lockfile to `cross-spawn >=7.1.0` on a subsequent upstream upgrade; review if Windows deployments are ever introduced. Do not copy this exception to a Windows build.

## Other findings
- Initial upstream production audit on 13 December 2026 reported **40 advisories: 12 moderate, 27 high, 1 critical**, before the scoped Linux-only exception. High vulnerabilities require periodic follow-up; this note does not claim they are resolved.
- All six final images must still pass Trivy CRITICAL gating, generate CycloneDX SBOM files and verify GHCR digests. If any scan cannot run, block stable publication and record it rather than implying success.
