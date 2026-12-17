<!-- Current release candidate: RC47.15 (1.0.0-rc.47.15) -->
# Werewolf Village — RC47.15 checkpoint

- Release: `1.0.0-rc.47.15`.
- Feature scope: frozen; no gameplay, React, or artwork redevelopment.
- Added Oracle Always Free ARM64 bootstrap for Docker Engine/Compose, Caddy HTTPS, DuckDNS dynamic DNS, UFW, and root-only configuration.
- Added immutable SHA-addressed deployment archives, remote archive path validation, Docker build/deploy, `/ready` wait, and rollback to the previous image.
- Integrated optional manual deployment into the existing consolidated release-candidate workflow. Deployment is gated by acceptance, endurance, and evidence success; the subsequent staging job checks the public origin and authenticated 5/15-player gameplay.
- Caddy explicitly forwards the actual client IP through `X-Real-IP`; the app trusts only host loopback, preserving its existing per-client rate limiting.
- Added daily online SQLite backup, integrity verification, root-only retention of seven days.
- Added private GitHub repository bootstrap script; no remote repository has been created yet.
- RC47.15 focused tests: 47/47; preflight 32/32; frozen build 61/61; lock 31 packages. Full regression remains incomplete in this environment; see `reports/rc47.15/summary.md`.

External gates remain open: OCI account/VM provisioning, VCN ingress rules, DuckDNS hostname/token, GitHub repository and environment secrets, first hosted workflow, public HTTPS staging, and human/security sign-off.

Production remains **NO-GO**.
