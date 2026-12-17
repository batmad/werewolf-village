# RC47.09 — Verification checkpoint

## Scope

RC47.09 is a verification/evidence checkpoint based on RC47.08. No gameplay logic, server behavior, or frontend source was changed. The existing React bundle and 60-file frozen manifest were retained; release metadata was advanced to `1.0.0-rc.47.09`. This is not a fresh frontend rebuild.

## Fresh results

- Full regression: **441/441 passed**, across six deterministic shards (92, 76, 61, 78, 37, 97); 0 failed, cancelled, skipped, or TODO. Each shard completed in its own invocation; the single `npm test` orchestrator hit the 150-second container execution limit after shard 1 while shard 2 was still running. See `regression-summary.json` and `orchestrator-timeout-note.txt`.
- Focused Docker/staging/CI/production contracts: **53/53 passed**.
- JavaScript syntax checks: passed (`npm run check`).
- Release preflight: **32/32 passed**.
- Production configuration preflight: passed.
- TypeScript compilation: passed using TypeScript 5.8.3 (`npm run build:types`).
- Dependency lock: 31 packages verified.
- Frozen artifact consistency: **60/60 files matched**. This confirms byte consistency, not independent build provenance.
- GitHub Actions workflow YAML: **5/5 parsed**.
- Native production runtime with SQLite: **38/38 checks passed** (18 smoke, 10 HTTP/security, 5-player gameplay, 15-player gameplay). This is not Docker runtime acceptance.

## Prior user-machine evidence retained

The supplied Windows evidence for RC47.07-HF1 remains valid: React browser gameplay passed at 5 and 15 players; SQLite endurance completed 125/125 matches over 63m37.444s. It is prior-machine evidence, not a newly rerun test on this package.

## Blockers and limitations

- Docker CLI/engine is unavailable here; actual image build, container health, and container replacement acceptance remain pending.
- `npm ci` timed out in this environment. No fresh dependency installation or React bundle rebuild is claimed.
- Hosted GitHub CI was not triggered. This extracted package has no Git remote or authenticated repository action available.
- No dedicated HTTPS staging origin was supplied; public staging remains pending.
- Human visual sign-off and independent security review remain pending.

## Progress (evidence-based)

- F01 Game Development: **100%** of the frozen implementation inventory; no feature expansion in this checkpoint.
- F02 Stabilization: **75%** (3/4: full regression, live browser evidence, endurance evidence passed; visual sign-off remains open).
- F03 Production: **0%** (Docker runtime, hosted CI, public staging, and formal independent sign-off remain open).
- Priority release acceptance: **2/6 = 33.3%**; unchanged because the new native-runtime tests do not substitute for Docker, hosted CI, visual sign-off, or staging gates.
- Production decision: **NO-GO**.

## Next mandatory action

Run `deploy\docker-acceptance-local.cmd` on the Windows machine with Docker Desktop running, then provide the complete console output and `artifacts\docker-local\...` evidence. Do not mark Docker acceptance passed until the image build, hardened container runtime, 5/15-player gameplay, and persistent-session recovery all pass.
