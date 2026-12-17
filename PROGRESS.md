<!-- Current release candidate: RC47.15 (1.0.0-rc.47.15) -->
# Werewolf Village — RC47.15 progress

- F01 Game Development: implementation inventory frozen; no gameplay feature expansion.
- F02 Stabilization: RC47.14 baseline retained; RC47.15 deployment-focused tests 47/47, preflight 32/32, lock/frozen-build checks passed. RC47.15 full regression was not completed and is not claimed.
- F03 Production: deployment automation is implemented but has not been executed against an owner-controlled OCI VM or GitHub repository.

RC47.15 closes deployment implementation work at source level: Oracle ARM64 bootstrap, DuckDNS updater, Caddy reverse proxy/HTTPS, least-privilege SSH deploy, readiness rollback, daily SQLite backup, and gated GitHub Actions deployment. It does not claim a live staging URL or production acceptance.

Production status: **NO-GO** until hosted CI, public HTTPS staging, runtime acceptance, visual review and independent security review are evidenced.
