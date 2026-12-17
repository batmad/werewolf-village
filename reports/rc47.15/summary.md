# Werewolf Village RC47.15 — Free Public Staging Deployment Layer

## Scope

This is one consolidated deployment implementation batch based on RC47.14. Gameplay, React, artwork, and the existing application architecture were not restarted.

## Implemented

1. **Oracle Always Free ARM64 bootstrap** — Ubuntu 24.04 setup for Docker Engine/Compose, Caddy, sqlite3, UFW, and the existing app's root-only runtime configuration.
2. **Free public DNS + HTTPS** — DuckDNS dynamic DNS updater runs through a root-only systemd EnvironmentFile and a five-minute timer. Caddy obtains/renews public HTTPS certificates and reverse-proxies WebSocket traffic to the existing app on `127.0.0.1:3000`.
3. **Preserved per-client rate limiting** — Caddy explicitly overwrites `X-Real-IP` with its actual remote host; the app trusts only the host-local proxy address.
4. **Immutable remote deployment** — the GitHub workflow packages the exact commit, transfers it over SSH with pinned host-key verification, and invokes a root-owned deploy script. The script rejects unsafe archive paths/links, builds the ARM64 image, keeps the existing persistent SQLite volume, waits for `/ready`, and attempts rollback if readiness fails.
5. **Least-privilege deployment account** — the SSH deployment user is not added to the Docker group. Passwordless sudo is limited to the root-owned deployment command.
6. **SQLite backup** — daily online `.backup`, integrity verification, root-only files, seven-day local retention.
7. **GitHub private repository bootstrap** — `prepare-github-repo.sh` creates a private repository and pushes the source without exposing it publicly.
8. **Gated deployment workflow** — `release-candidate.yml` now has an explicit `deploy_free_staging` manual input. Deployment is allowed only after acceptance, endurance and evidence-index jobs succeed; public HTTPS and 5/15-player gameplay acceptance run afterward.

## Local verification

- Dependency lock: PASS, 31 packages.
- Frozen build manifest: PASS, 61/61.
- `npm run check`: PASS.
- Release preflight: PASS, 32/32.
- Focused CI/staging/evidence/deployment/runtime tests: PASS, 47/47.
- GitHub workflow YAML: PASS, 5/5 parsed.
- Bash syntax: PASS for bootstrap, remote deploy, private-repository bootstrap, and backup scripts.
- DuckDNS updater Python syntax: PASS.
- RC47.15 shard 1: PASS, 73/73.

## Full regression status

The complete six-shard RC47.15 regression was **not completed** in this execution environment. Shard 1 completed 73/73. Shard 2 was interrupted by the environment execution limit after 48 reported test cases; no complete shard summary was produced, and shards 3–6 were not executed. This is not counted as a pass or a test failure. RC47.14's previous baseline remains 459/459, but it does not replace a full regression run on RC47.15.

The hosted matrix was adjusted to run at concurrency 2 with a 90-second per-test timeout to reduce resource contention on small runners. The local aggregate runner now uses matching conservative defaults.

## External acceptance still pending

- No Oracle VM has been provisioned or configured.
- No DuckDNS hostname/token has been supplied; no token is included in this package.
- No GitHub repository has been created or connected.
- No GitHub environment secrets/variables have been configured.
- Docker CLI is unavailable in this packaging environment; no ARM64 image build/runtime is claimed.
- No public staging URL has been deployed or probed.
- Human visual review and independent security review remain open.

## Release decision

**NO-GO for production.** RC47.15 provides the deployment implementation and operator instructions. A real OCI VM, GitHub repository, hosted acceptance run, public HTTPS deployment, and staging gameplay acceptance are still required.
