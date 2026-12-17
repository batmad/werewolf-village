# RC47.11 — Hosted Docker acceptance wiring fix

## Change
- Fixed a concrete reusable-workflow defect: `.github/workflows/acceptance.yml` Docker job now supplies `TRUSTED_PROXY_IPS=127.0.0.1`, required by `compose.yaml`. Without it, the reusable release acceptance Docker job would fail during Compose interpolation before image build.
- Added `docker compose config --quiet` before startup.
- Docker acceptance now uses `docker compose up --build -d --wait --wait-timeout 120` before HTTP/security/gameplay checks.
- Added Compose image listing and container inspection to always-uploaded Docker diagnostics.
- Updated the CI container job to wait for healthy Compose services.
- Bumped release identity to `1.0.0-rc.47.11`; dependency versions and React bundle are unchanged. Updated lock root identity, frozen manifest hashes, and visible page version.

## Verification performed in packaging environment
- Focused CI and Compose contract tests: **23/23 passed**.
- Dependency lock verifier: **passed**, 31 packages; SHA-256 recorded in `lock-verify.log`.
- Frozen artifact verifier: **passed**, 60/60; release identity `1.0.0-rc.47.11`.
- JavaScript syntax check: **passed** (`npm run check`).
- Release preflight: **32/32 passed**.
- Production environment preflight: **passed** with explicit SQLite/production environment.
- YAML parsing: **passed** for acceptance, CI, and release-candidate workflows.
- Focused CI/Compose tests: **23/23 passed**, zero failed/skipped/cancelled.
- Docker image/runtime: **not executed** (Docker engine unavailable here).
- Hosted GitHub Actions: **not executed** (requires authorized repository and workflow run).
- Public HTTPS staging: **not executed** (no dedicated origin/deployment credentials supplied).

## Gate status
- Docker runtime: OPEN pending Windows/hosted Docker evidence.
- Hosted CI/CD: OPEN.
- Public staging: OPEN.
- Human visual sign-off: OPEN.
- Independent security review: OPEN.
- Production: **NO-GO**.

No gameplay logic, React source, artwork, or compiled React bundle was changed.
