# RC47.09 — Current release status

- Full regression 441/441 across six isolated shards; focused deployment/production contracts 53/53.
- Syntax, preflight 32/32, production preflight, TypeScript 5.8.3, lock 31 packages, frozen byte consistency 60/60, five workflow YAML parses, and native SQLite production runtime 38/38 passed.
- Prior Windows browser acceptance 5/15 and SQLite endurance 125/125 over 63m37s remain accepted evidence from RC47.07-HF1.
- Docker runtime, fresh npm install/React rebuild, hosted CI, dedicated HTTPS staging, visual sign-off, and independent security review remain pending. Production NO-GO.
- F01 100%; F02 75%; F03 0%; priority release gates 2/6 (33.3%).

---

## RC46.87 — verified local candidate

- Baseline RC46.86 retained. Added React 19 roster component, legacy roster adapter and optional esbuild bundle command. npm registry DNS EAI_AGAIN; no installed dependencies, lockfile or compiled React bundle. React browser parity not verified. Existing fallback is tested. Local React 16.0.0 was not used.
- Updated hall SVG generator and generated asset with window, heraldic and table detail; collision geometry unchanged. Chromium offline day/night/hall previews rendered successfully. Final visual acceptance remains pending.
- Endurance verifier now rejects >32 MiB retained post-GC heap growth or >384 MiB peak sampled RSS. These are provisional candidate engineering budgets, not leak certification.
- Full direct regression 432/432, 0 failed/cancelled/skipped/TODO, 32.600 s; focused 9/9 (subset); preflight 32/32; TypeScript and syntax checks passed. Offline Canvas renders 3/3. SQLite two-match attempt interrupted by execution limit after match 1/2, 31.197 s, 38 SSE packets across five players, +0.38 MiB post-GC heap drift; no final report. No 125-match endurance claim.
- Docker executable unavailable; no hosted CI run or authorized staging origin; live browser React/gameplay, physical devices, independent security review, visual sign-off remain pending. Production NO-GO. Six priority acceptances 0/6; formal phases 0/3. Historical planning estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; no justified completion increase. Fresh local verification coverage 3/6 using historical six-category rubric (regression, preflight, types passed; local HTTPS and mobile fixture not rerun; two-match incomplete). Offline art previews are separate from mobile layout fixture.
- Evidence: reports/rc46.87/ and previews/rc46.87/. Next: install pinned React dependencies in network-enabled environment, generate and commit lockfile, build and test actual bundle, migrate remaining UI, finish visual acceptance and hosted release workflow.

# Werewolf Village — RC46.30 — MASTER_ROADMAP

Current candidate: `1.0.0-rc.46.30`.

## Changes
- Correct Playwright wait_for_function call to pass the required keyword-only arg parameter in both capacity scenarios.
- Use a fresh version-specific, randomly suffixed evidence directory on each regression run; avoid overwriting prior logs.
- On POSIX systems, terminate the isolated test process group on shard timeout rather than just its wrapper process. Windows retains direct-child termination. Timeout cleanup has not been separately fault-injection tested.
- No new game mechanics or full React migration in this batch.

## RC46.30 evidence
- Full regression: 331/331 across six isolated shards, zero failures/cancellations/skips; elapsed 97.451 seconds. Evidence: `reports/1.0.0-rc.46.30-QrazIn/latest-regression-summary.json`.
- Focused CI/gameplay tests: 11/11. Strict TypeScript compilation (16 modules), syntax checks and preflight 30/30 passed.
- Fresh local Nginx TLS verification: smoke 15/15, HTTP acceptance 8/8, gameplay 5/5 for five players and 5/5 for fifteen players.
- Browser navigation attempt blocked by ERR_BLOCKED_BY_ADMINISTRATOR. Browser runner correction is not end-to-end verified.

## Phase estimates (unchanged)
- F01 Game Development: 99%; full React migration and final visual acceptance remain open.
- F02 Stabilization: 100% for previously scoped local automated regression only; external acceptance remains open.
- F03 Production: 93%; actual Docker runtime, hosted CI, public staging and physical-device acceptance are outstanding.
- Equal-weight engineering estimate 97.3%; formal acceptance 0/3. These are historical planning estimates, not measured production readiness. RC46.30 is not production v1.0.0.
- Other outstanding gates: sustained 60–120 minute external load, independent security review, deployment and sign-off. Single-process architecture only.
