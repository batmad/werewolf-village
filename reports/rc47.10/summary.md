# RC47.10 — Docker acceptance diagnostics and fresh regression

## Implemented

- Hardened `deploy/docker-acceptance-local.cmd` to create evidence before prerequisite checks, record Node/npm and Docker/Compose diagnostics, verify Node >=22.13, detect unavailable Docker engine and occupied port 3000, and preserve resolved Compose configuration.
- Captures Docker version/info, Compose version, port diagnostics, Compose state/logs, images, and container inspection. Failed isolated stacks remain available for debugging; successful runs remove only their own Compose project and volume.
- Added two focused contract tests. No gameplay, React source, artwork, or React bundle changes.

## Fresh verification

- Full regression: **443/443 passed**, six isolated shards: 92, 76, 61, 78, 37, 99; zero failed/cancelled/skipped/TODO. The orchestrator command hit the environment command timeout after shard 1; each shard was subsequently run independently to completion.
- Focused Docker/Compose/CI tests: **27/27 passed**.
- Release preflight: **32/32 passed**.
- Production environment preflight: passed with explicit production SQLite settings.
- JavaScript syntax check: passed.
- Dependency lock: 31 packages verified.
- Frozen artifact consistency: 60/60 files matched. The bundle was retained, not rebuilt.

## Still blocked / not claimed

- Docker runtime: **not run**; Docker CLI/engine is absent in this packaging environment. Execute the Windows runner with Docker Desktop.
- Hosted GitHub Actions: pending authorized repository and run evidence.
- Dedicated public HTTPS staging: pending dedicated origin and deployment access.
- Visual sign-off and independent security review: pending.
- Production release: **NO-GO**.

## Progress

- F01: 100% of frozen implementation inventory.
- F02: 75%.
- F03: 0%.
- Priority release acceptance: 2/6 (33.3%).

See `regression-summary.json` and the six shard logs for evidence.
