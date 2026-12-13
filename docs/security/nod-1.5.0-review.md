# Nod 1.5.0 dependency security review (13 December 2026)

## Scope
Home Assistant OS add-on containers on Linux `amd64` and Linux `aarch64`. No Windows builds, Windows command interpreter or `.bat/.cmd` execution paths are distributed. Original Nod upstream is pinned to commit `e4e871457210910bbc1ef744b09c4a2ec7c05f13` and dependency versions to its lockfile.

## Scoped critical advisory
- `GHSA-ghv9-86vm-4v8m` / `CVE-2026-137199`, `cross-spawn` below 7.1.0; upstream production path `@earendil-works/pi-coding-agent > cross-spawn`.
- **Affected behavior:** Windows `cmd.exe` argument escaping when spawning `.bat`/`.cmd` files. This is not a Linux execution path. The Home Assistant application images run Linux only and have no Windows `cmd.exe`.
- **Risk treatment:** Accept this **single Windows-only advisory for the Linux-only deployment**, without declaring the dependency fixed. The release CI verifies all manifests are Linux-only `amd64/aarch64`, checks that the only production `critical` finding in upstream `pnpm audit` is this exact advisory/module, and **fails closed for any new critical issue**. Container Trivy scans are still required to detect platform-relevant OS/library critical findings.
- **Candidate fix:** The Server Dockerfile overrides `cross-spawn` to 7.1.0, refreshes the lockfile during the build and asserts the installed version after pruning. The upstream checkout audited separately still has the original lockfile. The final image scan must confirm the fix in both architectures. Do not copy the upstream-audit exception to a Windows build.

## Other findings
- Initial upstream production audit on 13 December 2026 reported **40 advisories: 12 moderate, 27 high, 1 critical**, before the scoped Linux-only exception. High vulnerabilities require periodic follow-up; this note does not claim they are resolved.
- All six final images must still pass Trivy CRITICAL gating, generate CycloneDX SBOM files and verify GHCR digests. If any scan cannot run, block stable publication and record it rather than implying success.

## Debian 13 findings and verification

- Browser produced three critical findings on both architectures in [run 49167008727](https://github.com/sergey08/homeassistant-addons/actions/runs/49167008727). Debian confirms [CVE-2026-6653](https://security-tracker.debian.org/tracker/CVE-2026-6653) affects the installed Trixie libxml2 source package. The scanner title mentioning MinGW does not establish a platform exception.
- The other two findings, CVE-2026-115490 and CVE-2026-116375, refer to TLS 1.3 behavior and are attributed to `libmbedcrypto16`. Debian lists `libavformat61 → librist4 → libmbedcrypto16` as one dependency chain. Verify all consumers and the presence or absence of the Mbed TLS protocol library in each final image before considering a narrowly scoped exception. Keep the finding active until that verification is complete. [Debian Mbed TLS tracker](https://security-tracker.debian.org/tracker/source-package/mbedtls) · [libavformat61](https://packages.debian.org/trixie/libavformat61) · [librist4](https://packages.debian.org/trixie/librist4)
- The Workspace secret scanner identifies fields in the upstream `yt-dlp` Shahid extractor. Treat the finding as unresolved. Keep credential values out of the review and confirm any mitigation against the packaged extractor and media regressions.
