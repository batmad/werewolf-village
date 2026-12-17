## RC47.09 — fresh regression and native production-runtime evidence

Full regression passed 441/441 across six deterministic shards; focused deployment/production contracts passed 53/53. Native Node.js production mode with SQLite passed 38/38 smoke, HTTP/security, and 5/15-player gameplay checks. This does not substitute for Docker acceptance. Docker CLI/engine was unavailable in the packaging environment; run `deploy\docker-acceptance-local.cmd` on Windows with Docker Desktop running. Hosted CI and public staging remain unexecuted; no Git remote or dedicated staging origin was available. See `reports/rc47.09/summary.md` and `reports/rc47.09/verification.json`.

## RC47.08 — local Docker runtime acceptance (Windows)

Run `deploy\docker-acceptance-local.cmd` from the `project` directory on a machine with Docker Desktop running, Docker Compose v2, Node.js >=22.13 and the project dependencies available. Keep host port 3000 free. The script creates a unique Compose project/volume, verifies the dependency lock and frozen application hashes, builds the hardened production image, checks readiness/HTTP/security, exercises authenticated 5- and 15-player gameplay, then recreates the container and verifies session persistence. It stores `ps` and container logs under `artifacts\docker-local\<project-name>`.

On success, only the script's uniquely named Compose project and volume are removed. On failure, the isolated stack is deliberately retained for inspection; use the printed `COMPOSE_PROJECT_NAME` cleanup command after reviewing the saved logs. Never point this acceptance script at production data.

## RC47.08 — hosted CI and dedicated staging

The GitHub Actions workflows are configured, but a checked-in workflow is not proof that a hosted run passed. Push the release branch to the configured GitHub repository and inspect the CI/acceptance run and uploaded artifacts. For the consolidated release-candidate workflow, use `workflow_dispatch`; supply an existing dedicated HTTPS staging origin only after deploying the same release there. The staging gate is read-only for health/release identity and then creates test rooms for authenticated 5- and 15-player gameplay. Do not use a production origin.

## RC46.87 — verified local candidate

- Baseline RC46.86 retained. Added React 19 roster component, legacy roster adapter and optional esbuild bundle command. npm registry DNS EAI_AGAIN; no installed dependencies, lockfile or compiled React bundle. React browser parity not verified. Existing fallback is tested. Local React 16.0.0 was not used.
- Updated hall SVG generator and generated asset with window, heraldic and table detail; collision geometry unchanged. Chromium offline day/night/hall previews rendered successfully. Final visual acceptance remains pending.
- Endurance verifier now rejects >32 MiB retained post-GC heap growth or >384 MiB peak sampled RSS. These are provisional candidate engineering budgets, not leak certification.
- Full direct regression 432/432, 0 failed/cancelled/skipped/TODO, 32.600 s; focused 9/9 (subset); preflight 32/32; TypeScript and syntax checks passed. Offline Canvas renders 3/3. SQLite two-match attempt interrupted by execution limit after match 1/2, 31.197 s, 38 SSE packets across five players, +0.38 MiB post-GC heap drift; no final report. No 125-match endurance claim.
- Docker executable unavailable; no hosted CI run or authorized staging origin; live browser React/gameplay, physical devices, independent security review, visual sign-off remain pending. Production NO-GO. Six priority acceptances 0/6; formal phases 0/3. Historical planning estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; no justified completion increase. Fresh local verification coverage 3/6 using historical six-category rubric (regression, preflight, types passed; local HTTPS and mobile fixture not rerun; two-match incomplete). Offline art previews are separate from mobile layout fixture.
- Evidence: reports/rc46.87/ and previews/rc46.87/. Next: install pinned React dependencies in network-enabled environment, generate and commit lockfile, build and test actual bundle, migrate remaining UI, finish visual acceptance and hosted release workflow.

## RC46.86 — consolidated hosted acceptance

Manual release-candidate workflow runs existing Docker/browser/regression acceptance and endurance in parallel, then optionally checks an existing dedicated HTTPS staging deployment of the same version. Staging creates test rooms; use dedicated staging only. No hosted execution, Docker runtime, or public deployment claimed. React and artwork remain open. Local evidence in reports/rc46.86.

RC46.74: run the Endurance acceptance workflow manually on GitHub Actions. It retains partial and final evidence. Local equivalent: node deploy/multi-match-soak.mjs --backend=sqlite --matches=125 --report=artifacts/endurance/final.json (create output directory first), then node deploy/verify-endurance.mjs artifacts/endurance/final.json. This gate has not yet been executed for 60 minutes.

# RC46.61 — Single-day soak reliability

Single-day movement soak now rejects unsupported durations above 240 seconds, detects premature SSE termination, validates heap sample ordering, and emits success reports only after checks. This is not a 60–120 minute multi-match or external soak. Production NO-GO; historical estimate 99%, formal acceptance 0/3.

# RC46.37 — deployment notes
Latest RC46.37 change: Dockerfile and Compose healthchecks now probe `/ready` for storage readiness; `/live` remains the separate process liveness endpoint. Focused container hardening tests 5/5 passed. Docker engine is unavailable locally; actual image build/runtime remains unverified. RC46.34 acceptance baseline: regression 337/337, release preflight 32/32, production runtime 1/1, active-load 2/2, Nginx TLS 15/15, HTTP 8/8 and authenticated gameplay 5/5 at 5 and 15 players.

Latest local acceptance: systemd unit verification passed; Nginx TLS smoke 15/15; production HTTP acceptance 8/8; authenticated gameplay 5/5 at 5 and 15 players. Docker/Compose and public staging remain unverified.

Local TLS and SQLite acceptance passed with strengthened SSE snapshot checks. Public staging and Docker runtime remain unverified.

# Werewolf Village RC46.21 — locally tested release candidate

## Current changes and evidence (2026-12-10)
- Continue from the RC46.20 working tree, not the older RC46.19 ZIP.
- Migrate motion, visual effects and player-label modules to strict TypeScript: 12 modules total. The generated browser JavaScript is byte-identical on repeated compilation with TypeScript 5.8.3. React migration remains incomplete.
- Browser acceptance runner now defaults to the Playwright-managed Chromium, rather than an incidental system Chromium. This CI change has not been exercised on a hosted runner; no browser acceptance pass is claimed.
- Regression: 224 completed cases before the original invocation timed out, plus 32 role/room and 63 remaining cases. Four overlapping names are counted once. All 315 unique passing case names exactly match the RC46.19 regression baseline. No failure was observed in the completed records; the original invocation did not complete.
- Focused suite: 18/18 (included in regression coverage); syntax pass; release preflight 30/30.
- Actual local production SQLite + Nginx TLS run: certificate verification, HTTP smoke 15/15, production HTTP acceptance 8/8, five-client gameplay acceptance 5/5.
- Recovered RC46.20 soak report: 60.033 seconds, 30 clients, 9,930 movement requests and coordinate changes, movement P95 26.36 ms, isolation and role privacy passed. Historical baseline evidence, not a fresh RC46.21 soak. Corrected trailing literal newline in its JSON report without changing metrics.

## Progress and limitations
Planning estimates only (not measured completion): F01 98% (97% +1 point), F02 100% retained for the scoped local automated tests, F03 91% (90% +1 point). Equal-weight mean 96.3%. Formal acceptance remains 0/3. Requested +10 points per phase not achieved; F01/F02 have less than 10 points available and production gates remain. Docker runtime, hosted CI, actual browser and Android/iOS, public HTTPS staging, prolonged external soak, independent security and final visual acceptance are not verified. React migration remains open. Single-process architecture only; do not advertise this candidate as production v1.0.0.

## Local quick start
Requires Node.js >=22.13. Extract the ZIP and run `npm start`, then open `http://localhost:3000`. For checks run `npm run check`, `npm test` and `npm run preflight`. The checked-in JavaScript is ready to run; TypeScript 5.8.3 is needed only to regenerate it (`npm run build:types`). See DEPLOYMENT.md for production configuration, backup and recovery. Do not expose a development server directly to the internet.

---

## Archived notes (historical, superseded by current evidence above)

# Werewolf Village — Deployment Guide (RC46.17)

## Supported topology

Use one Node.js process (Node >=22.13) behind an HTTPS reverse proxy. The Node process serves the frontend, HTTP API and Server-Sent Events (SSE) from one origin. This build does not use Socket.IO/WebSocket transport. Do not run multiple application replicas: room state and rate-limit maps are process-local.

Recommended production environment:

```env
NODE_ENV=production
HOST=127.0.0.1
PORT=3000
STATE_BACKEND=sqlite
STATE_FILE=/var/lib/werewolf/sessions.sqlite
TRUSTED_PROXY_IPS=127.0.0.1
```

`TRUSTED_PROXY_IPS` must contain the exact TCP peer IP(s) of the reverse proxy, not client IPs or broad networks. For a non-container deployment, bind `HOST` to loopback. The supplied Docker image sets `NODE_ENV=production`, `CONTAINERIZED=true` and binds `0.0.0.0` inside the container; Compose publishes that port only on host loopback (`127.0.0.1:3000`). Compose requires `TRUSTED_PROXY_IPS` to be supplied explicitly; it must contain the exact TCP peer IP(s) of the reverse proxy as observed by the application container. Do not expose the container port directly to untrusted networks. The proxy must overwrite `X-Real-IP` using the address it observed. Never expose the Node port to untrusted networks when proxy trust is enabled.

## Nginx

Include `deploy/nginx-location.conf` inside an HTTPS virtual host with a valid certificate. It disables proxy buffering for SSE and overwrites `X-Real-IP` with `$remote_addr`. Validate the complete Nginx configuration with `nginx -t` before reload. TLS certificate provisioning, firewall policy, DNS and public-host validation are operator responsibilities and have not been verified by this source package.

## Production configuration check

When `NODE_ENV=production`, the server automatically runs the same production configuration validation before opening storage; invalid settings cause startup to fail. This check is mandatory and does not depend on `ENFORCE_PRODUCTION_PREFLIGHT`. You can also run the validation manually before deployment:

```sh
npm run preflight:production
```

This validates environment configuration only. It does not prove that the SQLite volume is writable, that Nginx is the actual peer, or that HTTPS and public routing work. Run `npm run check`, `npm test`, `npm run preflight`, and `npm run smoke -- https://YOUR-STAGING-HOST` as separate release checks.

## Storage and operations

Keep `STATE_FILE` on a persistent private volume outside `public/`. Restrict access to the service account. Back up the database while the server is stopped using the documented offline export procedure; protect backups because they contain session tokens and secret roles. Test restore before public launch. Use one process only. `/health` is a backward-compatible alias for `/ready`; use `/live` for process liveness. Neither endpoint proves backup durability.

## Docker and systemd

The systemd unit runs the production preflight with `ExecStartPre` before the server starts, binds Node to loopback, assumes Nginx is on the same host (`TRUSTED_PROXY_IPS=127.0.0.1`), uses `/var/lib/werewolf` as its private persistent state directory, and applies systemd sandbox restrictions. Install it only after creating the `werewolf` service account and placing the application at `/opt/werewolf`; ensure Node is available in `/usr/local/bin`, `/usr/bin` or `/bin`. If Nginx is not a same-host process, replace `TRUSTED_PROXY_IPS` with the exact peer address observed by Node. Validate the unit with `systemd-analyze verify deploy/werewolf.service` on the target host before enabling it.

`Dockerfile`, `compose.yaml` and `deploy/werewolf.service` are deployment templates. The Compose template mounts the named `game-data` volume at `/app/data`, matching the SQLite `STATE_FILE`; do not replace it with an ephemeral container filesystem. The image includes `deploy/load-guard.js`, a shared dependency of the soak harness. Release preflight rejects a Docker image definition that omits this module. The image and Compose template have not been built or deployed in the current environment. Review volume ownership, Node version, firewall and proxy settings on the target host. Do not infer production readiness from static preflight alone.

## Release gates still open

Live browser multiplayer acceptance, physical Android/iOS acceptance, actual Docker build, HTTPS staging/hosting, sustained load, independent security review and final gameplay/visual acceptance must pass before v1.0.0. This is a private release candidate (RC46.17), not a production release.

## Health probes

- `GET /live` is a liveness probe: HTTP 200 while the process is serving requests. It intentionally does not depend on storage health, so an orchestrator does not restart-loop a process solely because persistence is temporarily unavailable.
- `GET /ready` is a readiness probe: HTTP 200 only while persistence is healthy; otherwise HTTP 503. Route traffic only to ready instances.
- `GET /health` remains as a backward-compatible alias for `/ready`.

This application keeps room state and rate limits in one process. Do not scale to multiple replicas based on these probes; the single-process limitation still applies.


## Offline backup and restore (RC45.60; utilities included in RC45.62 container)

Stop the application before running these commands. Backup files contain authentication session tokens and private game state, so keep them on a private volume with restricted access.

Create a JSON backup from either backend:

```sh
npm run backup:state -- /var/lib/werewolf/sessions.json json /secure-backups/werewolf.json
npm run backup:state -- /var/lib/werewolf/sessions.sqlite sqlite /secure-backups/werewolf.json
```

Restore the backup into a new destination:

```sh
npm run restore:state -- /secure-backups/werewolf.json /var/lib/werewolf/restore-test.json json
npm run restore:state -- /secure-backups/werewolf.json /var/lib/werewolf/restore-test.sqlite sqlite
```

Both commands validate the snapshot. SQLite backup runs an integrity check. Restore verifies the reopened destination. Existing destination files are never overwritten. Test restore on a separate path before considering a production recovery. Do not point restore at a live database.


## RC45.62 container operations

The application image includes the offline backup/restore utilities and their shared snapshot validator. Stop the normal service before running these commands. Example using a protected backup mount:

```sh
docker compose run --rm --no-deps -v /secure-backups:/secure-backups:rw werewolf npm run backup:state -- /app/data/sessions.sqlite sqlite /secure-backups/werewolf.json
docker compose run --rm --no-deps -v /secure-backups:/secure-backups:rw werewolf npm run restore:state -- /secure-backups/werewolf.json /app/data/restore-test.sqlite sqlite
```

Keep backup files outside the application data volume in a real deployment. Never restore over a live database.


## RC46.10 container rollout and rollback checklist

The Compose profile now applies a read-only container root, a bounded `/tmp` tmpfs mounted with `noexec,nosuid`, drops all Linux capabilities, caps the process count and memory, rotates JSON logs, and allows 15 seconds for graceful shutdown. The named `/app/data` volume remains writable for SQLite. Confirm the target host has enough memory for the configured 512 MiB limit and adjust only after measuring representative load.

Before rollout, from a reviewed checkout:

```sh
docker compose config --quiet
docker compose build --pull
docker compose up -d
docker compose ps
curl --fail http://127.0.0.1:3000/live
curl --fail http://127.0.0.1:3000/ready
```

Run the commands from the deployment host, not from the application container. Then validate the HTTPS staging hostname through the reverse proxy, confirm SSE updates and reconnection from a real browser, and inspect logs for storage or permission errors. These checks are an operator runbook; this repository's static preflight does not claim they have been executed.

For rollback, stop the service, preserve the current data volume and backup artifact, deploy the previously accepted image, then verify `/live`, `/ready`, session restoration and a complete multiplayer match. Never roll back by deleting or recreating the persistent `game-data` volume. Keep one server process; the app is not horizontally replicated.

## RC46.10 SSE compatibility

The browser now parses Server-Sent Events incrementally and accepts LF, CRLF and CR line endings, including delimiters split across network chunks. This improves compatibility with intermediaries that normalize line endings. It does not replace the requirement to disable proxy buffering and test SSE on the actual HTTPS staging route.


## RC46.13 Compose production environment

Before running Compose, export the exact reverse-proxy peer address(es) for the target host. Do not copy the CI placeholder into production without verifying the actual peer address:

```sh
export TRUSTED_PROXY_IPS='127.0.0.1'
docker compose config --quiet
docker compose up --build -d
docker compose ps
curl --fail http://127.0.0.1:3000/live
curl --fail http://127.0.0.1:3000/ready
```

The example IP is illustrative only. The GitHub Actions container job supplies a local placeholder because it tests the app directly without forwarded client-IP headers; production must use the actual reverse-proxy peer IP. Compose now sets `NODE_ENV=production`, and startup fails closed if trusted proxy peers are missing or invalid.

## RC46.17
The CI browser job and production SQLite integration test are added. Run `npm test` to completion and verify hosted CI before release. TypeScript source can be rebuilt using `npm run build:types` with TypeScript 5.8.3 installed.

## RC46.19
Both CI workflows supply a test-only trusted proxy value and run local acceptance checks. Production operators must supply actual proxy peer addresses. Hosted execution still pending.

## RC46.19 — repeatable local HTTPS and recovery

Run `npm run production:https-local` on Linux with Node 22.13+, Python 3, Nginx and OpenSSL. The isolated runner binds only loopback, creates and trusts a temporary certificate and private SQLite database, runs HTTP and multiplayer SSE acceptance, then deletes test state and keys. Run from a private writable checkout outside ephemeral directories such as /tmp. Never use its test certificate on public infrastructure. This is not public staging acceptance.

For the offline terminal-room backup recovery integration, run `node --test tests/terminal-recovery.test.js`. This starts a local production server and operates only on generated fixture data. Completed rooms may have fewer players after legitimate leave operations. Active rooms must still be full. Older already-corrupt snapshots with dangling action references are not silently rewritten.


## RC46.23 storage and network lifecycle
Production preflight checks resolved paths for symlink aliases into public directories. The SSE reader releases its lock and cancels the response on error or takeover. Local verified TLS acceptance has passed; public staging remains unverified.

## Local HTTPS acceptance from an ephemeral checkout (RC46.42)
Set `WEREWOLF_HTTPS_TEST_DIR` to an existing private writable non-ephemeral directory outside public assets before running `npm run production:https-local`. For example, use a private directory in your home directory on Linux. Do not use production data directories. The harness creates and deletes a separate temporary subdirectory. The production preflight is not bypassed.


## RC46.60 staging verification

On an authorized dedicated HTTPS staging origin, run `npm run staging:acceptance -- https://staging.example.org 1.0.0-rc.46.60`. Requires valid TLS, no redirects, expected version, readiness, security headers and HTTP method restriction. This read-only gate does not replace gameplay, physical device, or soak testing.

RC46.61: local single-day soak supports 5000–240000 ms; do not use it as external long-soak evidence.

## RC46.62 — Current evidence
Added isolated repeated-match HTTP harness (`npm run soak:matches -- --matches=2 --backend=sqlite`). Same server and player sessions, five players, real 10-second phases, role privacy, voting, unique match IDs, rematch reset and stale-action rejection. First attempt failed because default Seer increased the room capacity; corrected explicitly. Corrected run reported match 1/2 passed before execution timeout; no final report, so multi-match acceptance is pending. Focused tests 10/10, preflight 32/32, strict TypeScript and runner syntax passed. Full regression not rerun. No continuous SSE or memory monitoring in this new runner; existing single-day soak remains separate. External gates, React and final artwork remain pending. Production NO-GO.

### Multi-match evidence (RC46.69)
With `--report=/path/to/new-report.json`, each completed match publishes an immutable `new-report.json.match-001.json` (etc.) with status `partial`. Use a fresh report path for every run. Only the final report with status `passed` establishes completion; checkpoints are not resumable sessions or full soak acceptance.


## RC47.12 — Dedicated staging allowlist

Before dispatching `.github/workflows/release-candidate.yml`, configure the GitHub Environment named `staging` with a non-secret variable `STAGING_ORIGIN` containing the exact public HTTPS origin (scheme, hostname and optional port; no path). The manually supplied `staging_origin` input must match this value exactly. The probe rejects IP literals, local/reserved names, and DNS results containing private/reserved addresses; redirects are rejected. The staging checks are read-only and do not deploy the application. Deploy the candidate through an authorized deployment mechanism first, then run the acceptance workflow. Do not point this check at production or an unrelated service.
