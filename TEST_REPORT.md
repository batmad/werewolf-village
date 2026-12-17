# RC47.06 — Consolidated regression / test contract reconciliation

- RC47.05 frozen integrity 60/60, syntax check exit 0, preflight 32/32. Initial direct regression with 12-second timeout: 427/438 passed, 6 failed assertions and 5 cancelled file timeouts. Corrected outdated assertions in five test files (ornament draw order, atlas selection, React aria state, session cleanup helper, unified hosted build and Docker public directory copy). No application logic or artwork changed. Focused rerun 19/19 passed. Full direct rerun on RC47.05 with corrected tests and 45-second timeout: 438/438 passed, zero failures/cancellations/skips, 32.606 seconds. Logs preserved in reports/rc47.06. Version metadata then updated to RC47.06, bundle unchanged.
- Browser acceptance attempted with Chromium and required React: navigation blocked by administrator at loopback URL; no browser acceptance. Docker unavailable; no hosted CI, public staging, endurance or visual acceptance executed. Formal six gates 0/6; production NO-GO. Historical percentages F01 99%, F02 local 100%, F03 98%, overall 99% are not acceptance metrics. Dependency provenance remains unverified.
- Next: run required React browser acceptance and visual review on user PC or authorized hosted runner, then multi-match endurance and Docker acceptance, hosted CI and dedicated public staging. No feature expansion.

# RC47.04 — Locked dependency integration / feature freeze candidate

- User supplied RC47.03 package-lock.json; SHA-256 matched CMD output 6210cf6ce5230a2c13eb196e39d0e0e1b75806b49012ab390fe3e746daf33846. User reported npm ci added 6 packages, all four direct dependencies installed, esbuild executable 0.27.2 and lock verifier passed on Windows. Source commit was all zeros; provenance remains unverified.
- Integrated real lockfile; changed only root release identity to RC47.04, retaining every dependency entry. Local RC47.04 lock verifier passed (31 packages). Added npm run build to verify lock, compile TypeScript and bundle React; hosted browser workflows use this build command. Docker retains explicit equivalent sequence. No new gameplay or artwork changes.
- Fixed RC47.00 three-item implementation inventory now 3/3 (100%), previously 2/3. Historical whole-project estimates F01 99%, F02 local 100%, F03 98%, overall 99% remain unchanged; not measured acceptance. Formal gates 0/6, production NO-GO.
- Application tests, compilation, React bundle execution, Docker and deployment not performed in this batch. Next: in extracted project run npm ci --no-audit --no-fund then npm run build; collect output. Review React runtime parity, artwork, endurance, Docker, hosted CI and staging before stable release. No new feature expansion.

# RC47.03 — Docker typed build and lock artifact import (implementation only)

- Docker frontend stage now compiles TypeScript using locked dependencies before React bundling, and copies generated browser modules into runtime. Existing static assets retained. Added deferred CI contract test.
- Added `npm run lock:import -- <artifact-directory>` to verify SHA-256 checksums for the exact package.json and candidate lockfile, validate lock metadata and record the source commit before import. Refuses existing lockfile overwrite. Checksums are consistency checks, not independent authentication; operator must verify GitHub artifact provenance and source commit. Run dependency-lock workflow on RC47.03, not older manifests.
- Registry probe failed again (curl 6 DNS). No actual lockfile, no hosted execution. Fixed remaining-task inventory 2/3; F01 99%, F02 local 100%, F03 98%, overall historical 99%; formal gates 0/6, NO-GO. No application tests, syntax checks, compilation, build, visual acceptance or deployment performed per user instruction. No new gameplay or art work. Stop cosmetic version bumps; next step requires registry-enabled environment.

# RC47.01 — Feature freeze closure (implementation only)

- Closed two named UI ownership items from RC47.00: SaveConfig React component subscribes to shared config validity, and the React chat composer reads/writes shared chat visibility. Legacy fallback retained. Both TypeScript and distributed chat source updated manually; compilation deferred. Lobby adapter clears validity on destruction. Browser acceptance now requires saveHost React marker.
- Docker and hosted browser workflows now require package-lock.json and use npm ci. This deliberately fails closed until the real lockfile is generated and committed using the existing dependency-lock workflow. No synthetic lockfile, registry retry, hosted run or deployment in this batch.
- Fixed remaining-task inventory from previous checkpoint: save state and chat visibility implemented; actual lockfile outstanding (0/3 to 2/3 source closure, 66.67%). Artwork sign-off and full React runtime parity remain outstanding; no new art changes. Historical F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; formal acceptance 0/6, production NO-GO.
- No application tests, compilation, bundling, runtime debugging or visual acceptance executed per development-first instruction. Next: obtain real lockfile in network-enabled environment; review source freeze and run consolidated acceptance when authorized. Do not inflate historical estimates.

# RC46.99 — Session boundary and required React mode (implementation only)

- Added shared `public/game-session.js` snapshot/screen store; controller publishes authoritative server snapshots and clears them on session loss/exit. React session screen subscribes only to screen selection. Native transport and Canvas remain outside React. Legacy screen fallback remains available for non-required local mode.
- React bundle externalizes the shared session module, keeping a single browser module instance. Existing external adapter mapping retained. Required React mode (`WEREWOLF_REQUIRE_REACT=true`) checks bundle presence/nonempty at server startup, injects a requirement marker in served HTML, and blocks entry on shell-load failure. Partial shell mount also blocks fallback. Docker enables the flag; browser acceptance enables it when `--require-react` is passed and checks session renderer marker. No runtime verification.
- Explicit leave now shares centralized cleanup and clears client snapshot before reload. Added mobile safe-area spacing; no artwork changes.
- Lockfile generation attempted via `npm install --package-lock-only --offline --ignore-scripts --no-audit --no-fund`: failed ENOTCACHED for esbuild; no lockfile created. No tests, compilation, bundling, visual review, endurance, Docker or hosted deployment executed per development-first instruction.
- Batch source scope: shared session boundary, required React startup/acceptance contract, mobile safe-area CSS implemented (3/4); reproducible dependency lockfile blocked (1/4). This is a scoped implementation count, not a measured whole-project completion. Historical F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; formal priority acceptance 0/6, production NO-GO.
- Proposed feature-freeze boundary: preserve server authority, transport and Canvas as framework-neutral services; no new gameplay features. Remaining implementation: reproducible lockfile, inspect remaining imperative UI and artwork against agreed scope. Runtime acceptance, independent review and deployment remain separate mandatory gates.

# RC46.98 — Entry and lobby readiness state (implementation only)
- Controlled React entry fields and busy state; invitation URL hydrates the store; password cleared after successful entry. Existing native handlers and fallback retained.
- React lobby ready/start state and rendering; centralized session screen transitions and reset of lobby button state. Transport, authoritative game state and Canvas controller remain external.
- Added cached shutter and roof ornament artwork and compact landscape CSS. Browser acceptance selector extended to lobby buttons. No collision changes.
- Fixed implementation inventory for this batch: entry state, lobby button state, session screen consolidation, artwork, responsive CSS, acceptance configuration (6/6 source changes). Not a whole-project completion measure. Historical F01 99%, F02 local 100%, F03 98%, overall 99%; formal gates 0/6, NO-GO.
- No tests, compilation, builds, visual verification or deployment performed as requested. Lockfile, full React architecture and external acceptance remain pending.

# RC46.97 — Controlled chat and lobby state (implementation only)
- Chat composer draft and sending state now use a React external store; chat controller supports an optional composer port with read/write/busy/expanded operations. Existing native fallback, asynchronous generation guard and preservation of edited drafts remain. Chat toggle expanded state is routed through React. TypeScript source and shipped JavaScript updated manually; compilation deferred.
- Lobby draft now subscribes via useSyncExternalStore with immutable snapshots and cleanup; presets and validation preserved. Save disabled state remains controller-managed. Server, game engine, transport and Canvas unchanged.
- Fixed stale CURRENT_MANIFEST metadata inherited from RC46.94. Package and HTML version set to RC46.97. No artwork, lockfile, production infrastructure or deployment changes.
- No testing, compilation, dependency installation or runtime validation performed per development-first instruction. Historical F01 99%, F02 local 100%, F03 98%, overall 99%; no new formal acceptance (0/6), NO-GO. No defensible overall percentage increase. Remaining: broader state ownership, reproducible build, visual finalization and all runtime acceptance.

## RC46.90 — HUD text migration candidate

HUD text adapter, React rendering and session cleanup; see reports/rc46.90/summary.md. Production NO-GO.

## RC46.89 — Chat rendering migration candidate

Chat adapter and private-session cleanup. Focused 32/32; preflight 32/32; full regression partial (153 reported passes, no final summary). React build blocked; production NO-GO. See reports/rc46.89/summary.md.

## RC46.88 — React build integration candidate

Docker builder and hosted browser gate require React bundle; 434/434 local regression, 18/18 focused, 32/32 preflight. Actual React build blocked by missing dependencies; browser navigation blocked by environment; Docker and hosted acceptance unverified. Production NO-GO. See reports/rc46.88/summary.md.

## RC46.87 — verified local candidate

- Baseline RC46.86 retained. Added React 19 roster component, legacy roster adapter and optional esbuild bundle command. npm registry DNS EAI_AGAIN; no installed dependencies, lockfile or compiled React bundle. React browser parity not verified. Existing fallback is tested. Local React 16.0.0 was not used.
- Updated hall SVG generator and generated asset with window, heraldic and table detail; collision geometry unchanged. Chromium offline day/night/hall previews rendered successfully. Final visual acceptance remains pending.
- Endurance verifier now rejects >32 MiB retained post-GC heap growth or >384 MiB peak sampled RSS. These are provisional candidate engineering budgets, not leak certification.
- Full direct regression 432/432, 0 failed/cancelled/skipped/TODO, 32.600 s; focused 9/9 (subset); preflight 32/32; TypeScript and syntax checks passed. Offline Canvas renders 3/3. SQLite two-match attempt interrupted by execution limit after match 1/2, 31.197 s, 38 SSE packets across five players, +0.38 MiB post-GC heap drift; no final report. No 125-match endurance claim.
- Docker executable unavailable; no hosted CI run or authorized staging origin; live browser React/gameplay, physical devices, independent security review, visual sign-off remain pending. Production NO-GO. Six priority acceptances 0/6; formal phases 0/3. Historical planning estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; no justified completion increase. Fresh local verification coverage 3/6 using historical six-category rubric (regression, preflight, types passed; local HTTPS and mobile fixture not rerun; two-match incomplete). Offline art previews are separate from mobile layout fixture.
- Evidence: reports/rc46.87/ and previews/rc46.87/. Next: install pinned React dependencies in network-enabled environment, generate and commit lockfile, build and test actual bundle, migrate remaining UI, finish visual acceptance and hosted release workflow.

## RC46.87 — roster migration seam, hall artwork and endurance memory gate

Candidate; local verification in reports/rc46.87; production NO-GO.

## RC46.86 — consolidated hosted acceptance

Manual release-candidate workflow runs existing Docker/browser/regression acceptance and endurance in parallel, then optionally checks an existing dedicated HTTPS staging deployment of the same version. Staging creates test rooms; use dedicated staging only. No hosted execution, Docker runtime, or public deployment claimed. React and artwork remain open. Local evidence in reports/rc46.86. RC46.86 local: full regression 430/430 passed (31.857 s), focused 22/22, preflight 32/32, TypeScript passed. Workflow contract tested locally, not executed by GitHub. Docker unavailable; React dependency absent from local cache; artwork unchanged. No public staging URL or deployment. Six target acceptance remains 0/6. Historical estimate 99% unchanged.

## RC46.85 — SSE handshake deadline

Bound SSE response-header wait to 10 seconds; retain session cancellation after headers. Local verification in reports/rc46.85. External acceptance remains pending.

RC46.84: direct full regression 426/426 passed in 32.389 s, zero failed/cancelled/skipped/TODO; focused 21/21; preflight 32/32; strict TypeScript passed. Prior RC46.84 two-match attempt partial (1/2), before parser patch. React, artwork, external deployment and endurance remain unverified. Historical estimate 99%, formal acceptance 0/3, production NO-GO.

## RC46.84 — SSE parser resource limits

Bound data fields per event to 4096 independently of character count; add two tests. Candidate, production NO-GO.

## RC46.84 — consolidated local verification

Candidate, production NO-GO.

RC46.83 verification: direct full regression 424/424 passed in 33.024 s, zero failures/cancellations/skips/TODO; focused SSE/reconnect 15/15, preflight 32/32, strict TypeScript passed. New idle watchdog uses 35 s default against server 10 s heartbeat. No new external or two-match acceptance; React migration and artwork remain open. Historical estimate 99%, formal acceptance 0/3; production NO-GO.

## RC46.83 — SSE idle watchdog

Detect silent streams after 35 seconds, renew deadline on received bytes, release reader and reconnect. Candidate; production NO-GO.

## RC46.82

Regression evidence rejects zero tests, duplicate summaries, TODOs, and incomplete runs. Direct full regression 422/422 passed in 32.230 s, focused 19/19, preflight 32/32, TypeScript passed. Initial run 420/422 exposed two outdated test fixtures; corrected and rerun. Default six-shard full execution not verified; no new multiplayer, React, artwork or external acceptance. Historical estimate 99%, formal acceptance 0/3, production NO-GO.

## RC46.81

RC46.81: SSE reader cancellation no longer blocks reconnection when upstream cleanup never resolves. Two new tests. Focused 10/10, strict TypeScript and preflight 32/32 passed. Full regression interrupted after 149 reported passes, zero reported failures; not a full pass. Historical estimate 99%, formal acceptance 0/3, production NO-GO. No React migration, artwork or external acceptance completed.

## RC46.80

RC46.80: consolidated validation of RC46.79 functional code with updated release metadata; no new gameplay, frontend architecture or artwork changes. Full regression 417/417, 0 failed/cancelled/skipped, 31.878s; TypeScript and preflight 32/32 passed; local HTTPS acceptance including 5/15-player gameplay and offline mobile fixture 3/3 passed. SQLite two-match run interrupted after one match (30.824s, 33 SSE frames, +0.38 MiB heap drift); no final report. Current-build validation 5/6 (83.33%); historical estimate 99%, formal phase acceptance 0/3, production NO-GO. React, premium artwork and external gates remain open. Evidence: reports/rc46.80/.

## RC46.79

RC46.79: SSE acceptance now requires an active, terminal and subsequent lobby reset frame from every distinct player. Empty and duplicate player sets are rejected. Focused tests 2/2; TypeScript and preflight 32/32 passed. Concurrent full regression interrupted after 149 passes; two-match run interrupted after first match. No production acceptance or completion increase. Historical RC46.78 full regression 416/416; current build not fully validated. React migration and external gates remain open.

RC46.78: full regression 416/416, zero failures/cancellations/skips, 32.746 s; preflight 32/32; TypeScript passed; local HTTPS HTTP 10/10, gameplay 5/5 each for 5 and 15 players; offline mobile fixture 3/3. New per-player terminal/reset SSE gate passed for first match (31.222 s; 28 match frames, +0.37 MiB post-GC heap drift); second match interrupted by execution limit, no final report. Earlier same-version partial evidence predates patch. Validation 5/6 (83.33%); historical estimate 99%; formal acceptance 0/3; production NO-GO. React migration, artwork, long endurance, Docker, hosted CI, staging, live browser and physical devices, independent review remain open. No gameplay or artwork changes. Evidence: reports/rc46.78/.

RC46.78 — per-player terminal/reset SSE verification; current candidate, production NO-GO.

RC46.78 — consolidated local acceptance; see reports/rc46.78.

## RC46.77 — Bounded API transport and consolidated validation

RC46.77 verified: full regression 415/415, 32.897 seconds, zero failures/cancellations/skips; focused API 15/15, preflight 32/32, strict TypeScript, local TLS HTTP/gameplay acceptance and offline mobile layout 3/3 passed. Two-match SQLite interrupted after first completed match; no final report. Current-build validation 5/6 (83.33%), historical estimate 99%, formal phase acceptance 0/3; production NO-GO. React migration, artwork, Docker, hosted CI, staging, physical mobile, long soak and independent review remain open. Client cancellation does not reverse committed server actions or guarantee underlying uncooperative transport cleanup. Evidence: reports/rc46.77/. API transport and body decoding now reject on cancellation even when the underlying promise does not cooperate. Server actions already sent are not rolled back.

## RC46.76 — Consolidated release validation

Candidate; production NO-GO pending acceptance.

RC46.76 verification: full regression 413/413, zero failures/cancellations/skips, 33.808 seconds; focused 23/23 (subset); release preflight 32/32; strict TypeScript passed. Actual local Nginx TLS with certificate verification: smoke 18/18, HTTP acceptance 10/10, gameplay 5/5 for five players and 5/5 for fifteen players. Offline Chromium mobile layout 3/3. Multi-match SQLite run interrupted after first of two matches; partial evidence includes 38 SSE packets and +0.38 MiB post-GC heap drift. No completed long soak. Endurance evidence now binds release version and validates unique match identifiers and per-player packet counts; API client rejects aborted responses before body decoding.

Current-build validation dashboard (new, equally weighted six categories): full regression, preflight, TypeScript, local HTTPS acceptance (including 5/15 player API tests), offline mobile layout, two-match SQLite acceptance. RC46.75 documented fresh passes in first three categories (3/6 = 50%); RC46.76 passed first five (5/6 = 83.33%). This measures current-build verification coverage only, not development completion or production certification. Historical engineering estimate remains 99%; formal acceptance 0/3. React migration, premium artwork, hosted CI, Docker, public staging, physical mobile, live browser gameplay, long soak and independent security review remain open. Production NO-GO. Evidence: reports/rc46.76/.

## RC46.75 — Portable API cancellation and endurance observation integrity

Production NO-GO; React, artwork and external acceptance remain open.

RC46.75 replaces AbortSignal.any/timeout with a scoped controller, cleans up timers and listeners, and verifies at least 60 minutes between first and last memory samples in endurance evidence. Three new regression tests. Node 22.16.0: full regression 410/410, zero failures/cancellations/skips, 33.097 seconds; focused 21/21 (subset), preflight 32/32, TypeScript compilation passed. No physical browser or hosted endurance run performed. Evidence: reports/rc46.75/. Historical estimate 99%; formal acceptance 0/3.

RC46.74 verified: 407/407 direct full regression, zero failures/cancellations/skips, 32.790 s; focused 26/26 (subset), preflight 32/32, strict TypeScript 5.8.3, modified JavaScript syntax and workflow YAML parsing passed. Session cancellation aborts client requests, not committed server mutations. Manual endurance workflow targets 125 SQLite matches and checks at least 60 minutes, SSE and memory sample evidence; not executed on hosted CI. Memory diagnostics do not certify absence of leaks. React migration, artwork and external acceptance remain open. Production NO-GO. Evidence: reports/rc46.74/.

## RC46.74 — Session cancellation and endurance gate

Current candidate; production NO-GO. Historical reports below remain attributed to their original builds.

RC46.73 verification: focused session/API/chat tests 20/20, preflight 32/32, TypeScript 5.8.3 and app syntax passed. Full direct regression interrupted after 136 reported passes, no failures reported, no final summary. SessionScope fences UI responses, not server-side actions already dispatched. React migration, final artwork and external gates remain open. Historical estimate 99%, formal acceptance 0/3, production NO-GO. Evidence: reports/rc46.73/.

## RC46.73 — Session-scoped frontend responses

Fence stale API success and error responses after session transitions; clear private chat on manual exit. Production NO-GO; external gates remain open.

## RC46.72 — API response deadline integrity

Preserve timeout errors during response body decoding and reject late decoded results. Production NO-GO; external gates remain open.

Verified RC46.72: full regression 398/398, 0 failed, cancelled or skipped, 32.983 s; focused API 9/9 (subset), preflight 32/32, strict TypeScript 5.8.3. Evidence in reports/rc46.72/. No React migration, artwork changes, or external deployment validation. Historical estimate 99%; formal acceptance 0/3; production NO-GO.


RC46.71 verification: preflight 32/32, focused tests 24/24, TypeScript and syntax passed. Full regression interrupted after 134 reported passes; no final summary. Multi-match rerun before version bump interrupted after match 1. Recovered RC46.70 working-directory evidence confirms 2/2 matches on SQLite in 61.124 seconds with 58 SSE packets and +0.45 MiB post-GC heap drift; historical evidence, not RC46.71 acceptance or a long soak. No gameplay or framework changes. External gates remain open.

## RC46.71 — Evidence recovery and release verification

RC46.70 final two-match SQLite evidence recovered from the prior working directory; see reports/rc46.70/recovered-final/. RC46.71 is a release metadata and evidence consolidation build; gameplay unchanged. Production remains NO-GO.

## RC46.70 — Verified results
RC46.70 verification: focused 30/30, preflight 32/32, strict TypeScript and runner syntax passed. Initial full regression was interrupted after 283 passes and one version-metadata failure, subsequently corrected and retested; full post-patch suite not completed. SQLite multi-match after patch: 1/2 completed, five SSE packets counts of six each, partial checkpoint persisted; execution interrupted before second match/final report. No long soak or external acceptance. Historical planning estimate 99%, formal acceptance 0/3, production NO-GO. React and final artwork remain open. Evidence: reports/rc46.70/.

## RC46.70 — Consolidated verification and atomic final soak evidence
Production NO-GO; final acceptance pending. Final soak reports require complete match counts and are published atomically without overwriting existing evidence.

## RC46.69 — Durable multi-match evidence
RC46.69 verification: 19/19 focused tests, 32/32 preflight, TypeScript build and runner syntax passed. The new checkpoint writer was tested in isolation; patched multi-match end-to-end and full regression were not rerun. Prior RC46.68 393/393 is historical.

Added immutable per-match partial JSON checkpoints. Baseline RC46.68 rerun: match 1/2 passed; execution timed out before final report. Full RC46.69 soak and external acceptance remain open.

## RC46.68 — Plaza artwork refinement
Decorative day/night paving inlays, unchanged collision and gameplay. Offline Canvas previews generated; premium artwork acceptance remains open. Historical estimate 99%; formal acceptance 0/3; production NO-GO.
RC46.68 fresh evidence: 393/393 full regression, zero failures/cancellations/skips (32.979 s); asset tests 3/3 (subset); preflight 32/32; syntax and TypeScript passed. Offline Canvas day/night/hall screenshots in previews/rc46.68; no live browser acceptance. Reproduce paving from unmodified RC46.67 assets with deploy/polish-plaza.py. All external gates and React migration remain open.


## RC46.67 — Frontend action context and session lifecycle
Reject obsolete rendered skill actions before dispatch; ignore aborted stream responses and reset private chat on session takeover. Production NO-GO; external gates and React/artwork remain open.
Fresh evidence: full regression 393/393, 0 failed/cancelled/skipped (32.560 s); focused 24/24, preflight 32/32, TypeScript and app syntax passed. See reports/rc46.67/. Historical estimate 99%; formal acceptance 0/3.

## RC46.66 — Strict staging health validation
Require HTTP 200, JSON content type and exact status for /live and /ready; reject misleading text, degraded status and malformed JSON. Production NO-GO; external gates, React migration and final artwork remain open.
Fresh RC46.66 evidence: focused staging regression 6/6 (subset of full suite), release preflight 32/32 after metadata update, TypeScript 5.8.3 and staging runner syntax passed; full direct regression 392/392, zero failed/cancelled/skipped, 32.238 seconds. Staging tests use fixtures; no public deployment or Docker execution. Historical planning estimate 99%, formal phase acceptance 0/3, production NO-GO.

## RC46.65 — Action panel accessibility
Synchronize action panel expanded state; focus close control on manual opening, restore trigger focus on closure, and support Escape. Production NO-GO; historical estimate 99%; formal acceptance 0/3. External gates, artwork and React migration remain open.
Fresh RC46.65 evidence: accessibility source checks 9/9; preflight 32/32; full regression interrupted after 195 passes and no reported failures, without final summary. Live accessibility behavior not verified. Logs: reports/rc46.65/.

## RC46.64 — Keyboard shortcut accessibility
Preserve browser shortcuts, IME composition and previously handled keyboard events; require active movement eligibility for keyboard inspection. Production NO-GO; historical estimate 99%; formal acceptance 0/3.
Fresh RC46.64 evidence: full direct regression 389/389, no failures, cancellations or skips (31.895 s); focused 12/12 (subset), preflight 32/32, TypeScript 5.8.3 and syntax passed. Logs: reports/rc46.64/. No artwork or React migration, live browser, Docker, external staging, physical mobile, long soak or independent security acceptance completed. RC46.63 multi-match remains partial.

## RC46.63 — Current verification
- Multi-match runner now opens five authenticated SSE streams on the same server; validates personalized identity and role visibility (roles disclosed only at end), detects stream termination, and checks packet delivery per match.
- Collects forced-GC heap and RSS samples before and after matches; reports descriptive heap trend, not leak certification.
- Focused existing parser/metrics tests: 17/17. Preflight: 32/32. Runner syntax passed.
- SQLite integration: first of two matches passed; execution timed out before final report. Full regression, long soak and external acceptance not verified. No production sign-off.
- Initial integration assertion incorrectly rejected end-of-game role disclosure; corrected and rerun. No gameplay/server changes.

# RC46.61 — Single-day soak reliability

Single-day movement soak now rejects unsupported durations above 240 seconds, detects premature SSE termination, validates heap sample ordering, and emits success reports only after checks. This is not a 60–120 minute multi-match or external soak. Production NO-GO; historical estimate 99%, formal acceptance 0/3.

# RC46.60 — Staging identity and HTTPS gate

RC46.60 verification: staging fixtures 5/5, preflight 32/32, syntax and TypeScript passed. Direct full regression interrupted after 130 reported passes and no reported failures; no final suite summary. Actual public HTTPS staging, physical mobile devices, hosted CI, Docker, external soak, independent review and final sign-off remain pending. Historical estimate 99%, formal phase acceptance 0/3.


Adds a read-only staging acceptance command. Public staging, actual device tests, hosted CI and Docker remain unverified. Production NO-GO.

# RC46.59 — Container replacement acceptance

Adds a mandatory authenticated session persistence check after container replacement in both hosted Docker workflows. Docker runtime and hosted CI remain unverified locally. Production NO-GO.

Fresh RC46.59 evidence: full direct regression 381/381, zero failures/cancelled/skipped, 33.044 seconds; focused 23/23 (subset); preflight 32/32; syntax, TypeScript and YAML parsing passed. Recovery tests use injected fixtures; real Docker replacement and hosted CI not executed. Historical estimate 99%, formal phase acceptance 0/3. Evidence: reports/rc46.59/.


# RC46.58 current status

Browser acceptance now emits structured outcome JSON and server diagnostics on success or failure. Actual Chromium runs for 5 and 15 players both failed at navigation with ERR_BLOCKED_BY_ADMINISTRATOR; no gameplay browser acceptance claimed. Focused CI/release regression 17/17; syntax and TypeScript passed. Fresh RC46.58 direct full regression 378/378, zero failures, skipped or cancelled, 32.632 seconds; release preflight 32/32. Production NO-GO; 99% historical estimate, formal 0/3. Evidence: reports/rc46.58/.

# RC46.57 current status

RC46.57 current checkpoint: reduced-motion preference now suppresses decorative Canvas effects while preserving movement, resolution and frame budget. Two new tests. Full direct regression: 377/377, 0 failed/cancelled/skipped, 32.795 seconds; focused 17/17; preflight 32/32; offline Chromium layout 4/4; strict TypeScript and syntax passed. Evidence: reports/rc46.57/. Offline screenshots: previews/rc46.57/. No new premium artwork, React migration, live browser multiplayer, Docker, physical device or public staging acceptance. Historical 99% planning estimate retained, formal 0/3, production NO-GO.

# RC46.57 — Canvas reduced-motion accessibility

# RC46.56 — Chat session lifecycle isolation

Fresh RC46.56 evidence: focused regression 28/28 (includes chat 8/8), release preflight 32/32, strict TypeScript and syntax checks passed. Full regression output interrupted after 125 reported passes, no final summary; not a full pass. Historical planning estimate 99.00%, not a verified readiness metric. Evidence: reports/rc46.56/.

Reset chat on new session or terminal authentication failure; invalidate pending sends on reset or destroy. Production NO-GO; React migration and external acceptance remain open.

# RC46.55 — Consolidated local acceptance. Production NO-GO. Added required mobile layout fixture to hosted browser acceptance and portable Chromium selection; CI contract 14/14, mobile offline fixture 3/3, local HTTPS 38/38 (18 smoke, 10 HTTP, 5 each for 5 and 15 players), preflight 32/32, syntax and TypeScript passed. Full regression interrupted after 123 reported passes; no final summary. RC46.52 372/372 is historical. Live browser blocked by administrator policy; Docker unavailable. React migration, artwork sign-off, hosted CI, physical devices, public staging, external soak, independent security review and formal sign-off remain open. No verified 100% claim. Planning estimate remains historical 99.00%. Evidence: reports/rc46.55/.

# RC46.52 — Strict request encoding

Reject malformed UTF-8 in JSON before parsing or mutating state. Production NO-GO; planning estimate remains 99.00%, target 99.50% not verified. Fresh evidence: full Node regression 372/372 in one run (34.07 s), focused security regression 19/19 (overlaps full suite), release preflight 32/32, syntax and TypeScript build passed. Logs: reports/rc46.52/. Browser, physical devices, React migration, final artwork, Docker, hosted CI, external staging/soak and independent review remain unverified. Historical evidence below.

# RC46.51 — Mobile UI hardening

Chat composer remains outside scrollable messages; lobby controls and exit have 44px targets; narrow lobby grid and safe-area offsets adjusted. Focused regression 55/55, preflight 32/32, syntax and strict TypeScript passed. Offline Chromium DOM/CSS fixture passed at 320×568, 390×844 and 844×390; not live gameplay or physical device acceptance. Full regression not rerun. Evidence: reports/rc46.51/. Production NO-GO; planning estimate 99.00%, target 99.50% not verified. React migration, visual acceptance and external gates remain open.

# RC46.50 — Lobby lifecycle safety

Removed preset listeners on teardown; destroyed controllers cannot refresh or clear a remounted lobby. Added a regression case. Focused regression 55/55; release regression 17/17; preflight 32/32; strict TypeScript and syntax passed. Full regression and external acceptance not yet verified for this build. Planning estimate remains 99.00%; target 99.50% not demonstrated. Formal phase acceptance 0/3; production NO-GO. React migration not completed. Evidence: reports/rc46.50/.

# RC46.49 — Frontend reliability

Chat preserves a new draft typed during an in-flight send. Target 99.50% is not yet verified. Production NO-GO.
Verification: focused tests 35/35, release preflight 32/32, strict TypeScript and syntax passed. Fresh full regression stopped at execution limit after shards 1–2 passed 125/125; other shards not verified for this build. Previous 366/366 is historical. Planning estimate remains 99.00%; no basis to claim 99.50%. Formal phase acceptance 0/3.

# RC46.48 — Regression evidence retention

Release workflow uploads aggregate regression logs even on failure. Local verification details in reports/rc46.48/. Production NO-GO pending complete validation.
Local regression evidence: 366/366 passed across all six shard assignments (shard 3 executed individually after timeout; full-match retry passed in 31 seconds). Shards 4–6 ran before the CI-only workflow/test change; shards 1–2 and the updated CI contract ran afterwards. CI contract 13/13, preflight 32/32, syntax and strict TypeScript passed. Hosted CI, Docker, browser, physical devices, React/visual acceptance, public staging, external soak/security and sign-off remain unverified.

# RC46.47 — Complete regression diagnostics

Aggregate regression now continues after failed shards, records every shard, and exits nonzero if any shard fails. Focused tests 25/25; preflight 32/32; syntax and TypeScript build passed. Full regression interrupted by execution time limit after shards 1–2 passed 125/125; remaining shards unverified. Production NO-GO pending formal acceptance. Evidence: reports/rc46.47/.

# RC46.46 — IP identity hardening

Canonical IPv6 and IPv4-mapped addresses for rate limiting and trusted proxy configuration. Invalid or multiple forwarded addresses fall back to the peer. Three added regression cases. Current checks: security regression 15/15, focused regression 34/34, preflight 32/32, syntax and TypeScript build passed. Full regression not rerun. Production NO-GO; external acceptance and React/visual gates remain open. Previous full regression is historical. See reports/rc46.46/.

# RC46.45 — Strict frontend release gate

Release acceptance now requires pinned TypeScript 5.8.3 compilation and committed browser module parity before regression. Local compilation and SHA-256 parity of all public JavaScript files passed; CI contract tests 12/12 passed. No gameplay or artwork change. Hosted execution and full regression for this candidate remain unverified. Prior 360/360 evidence is RC46.43 only. Production NO-GO; formal acceptance 0/3. Evidence: reports/rc46.45/.

# RC46.44 — Hosted acceptance evidence hardening

Browser navigation remains blocked locally by ERR_BLOCKED_BY_ADMINISTRATOR. Both hosted workflows now capture per-player-count browser logs with pipefail and always upload separate evidence; release acceptance adds 15-player Docker gameplay and extends aggregate test job to 15 minutes. No runtime gameplay change. Hosted execution remains pending. Prior 360/360 evidence belongs to RC46.43. Production NO-GO pending remaining gates; planning estimates unchanged.

# RC46.43 — Full local regression verified

- All 360 tests across 93 files passed, no failures, cancellations or skips in final per-file results. Initial run had four failures (three ephemeral checkout storage guards and one version metadata mismatch), and one missing full-match result. All five files were rerun successfully from a non-ephemeral checkout after metadata alignment. No production security guard disabled.
- JavaScript syntax, strict TypeScript build and release preflight 32/32 passed.
- Evidence: reports/rc46.43/ (per-file TAP logs and regression.json). Previous HTTPS evidence remains historical RC46.42 evidence.
- Planning estimates remain F01 99%, F02 100% local automated scope, F03 98%; formal phase acceptance 0/3.
- Outstanding: React migration/final visual acceptance, hosted browser/CI, Docker, physical Android/iOS, public staging, external soak and independent security review/sign-off. NO-GO for production v1.0.0.

# RC46.42 — Local HTTPS acceptance portability

- Added `WEREWOLF_HTTPS_TEST_DIR` to select an existing private non-ephemeral workspace when the checkout is under /tmp. The production storage safety guard remains unchanged. Temporary test data is removed on exit.
- Actual Nginx TLS with verified local certificate: smoke 18/18, HTTP acceptance 10/10, authenticated 5-player gameplay 5/5 and 15-player gameplay 5/5 (38/38 total).
- JavaScript syntax and strict TypeScript build passed; final release preflight 32/32; focused Node regression 40/40; Python syntax passed. Browser attempt blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR). No browser acceptance claimed.
- Previous RC46.41 regression evidence 360/360 is historical, not a fresh full-suite result for this candidate.
- Remaining: React migration/final visual acceptance, hosted CI and Docker, live browser and physical devices, public HTTPS staging, external soak, independent security review, formal sign-off.
- Phase planning estimates unchanged pending formal acceptance: F01 99%, F02 100% for previous local automated regression scope, F03 98%; formal acceptance 0/3. Not production v1.0.0.
- Evidence: `reports/rc46.42/`.

## Historical baseline

# RC46.34 Test Report

## Full regression
- Six shards: 63, 44, 55, 63, 43, 69.
- Total 337/337 passed; zero failed, cancelled or skipped.
- Evidence: `reports/rc46.34-regression/latest-regression-summary.json`.

## Static and configuration checks
- Release preflight: 32/32.
- Production environment preflight: passed with NODE_ENV=production, SQLite, persistent state path, loopback bind and trusted proxy.
- JavaScript syntax checks: passed.
- TypeScript strict build: 16 modules passed.
- systemd-analyze verify: passed without diagnostics.
- GitHub Actions YAML parse: passed.

## Production runtime integration
- Actual production server started with SQLite.
- `/live`, `/ready`, `/health`: HTTP 200.
- SIGTERM shutdown: exit code 0.
- SQLite persistent database file remained after shutdown.
- Result: 1/1.

## Active-load smoke
- Result: 2/2, JSON and SQLite.
- Each backend: 3 rooms × 10 players, 30 SSE streams, 840/840 coordinate-changing movements.
- JSON P95 22.81 ms, 930 SSE packets.
- SQLite P95 23.67 ms, 920 SSE packets.
- Room isolation, role privacy and all-player snapshots passed.
- This is a short 5-second active window per backend, not a sustained external soak.

## Local HTTPS and authenticated gameplay
- Nginx TLS certificate verification passed.
- HTTPS smoke 15/15.
- Production HTTP acceptance 8/8.
- Authenticated gameplay 5-player 5/5; 15-player 5/5.

## External gates
- Local browser acceptance blocked by ERR_BLOCKED_BY_ADMINISTRATOR.
- Docker/Compose, hosted CI/browser, public staging, React migration/visual acceptance, Android/iOS, 60–120 minute external soak, independent security review and production sign-off remain unverified.
- Status: private release candidate, not production v1.0.0.

RC46.44 verification: focused regression 21/21; release preflight 32/32; syntax and TypeScript build pass; both workflow YAML files parsed. Browser blocked locally, hosted CI not run.

RC46.61 evidence: focused 10/10, preflight 32/32, TypeScript and soak runner syntax passed. Actual local active-load smoke 2/2 (JSON and SQLite, each 3 rooms x 10 players, 5-second active window); full regression interrupted after 280 reported passes and no reported failures, no final summary. External long soak, hosted CI, Docker, physical devices, React migration, visual acceptance, independent security review and sign-off remain pending. Evidence: reports/rc46.61/.

## RC46.62 — Current evidence
Added isolated repeated-match HTTP harness (`npm run soak:matches -- --matches=2 --backend=sqlite`). Same server and player sessions, five players, real 10-second phases, role privacy, voting, unique match IDs, rematch reset and stale-action rejection. First attempt failed because default Seer increased the room capacity; corrected explicitly. Corrected run reported match 1/2 passed before execution timeout; no final report, so multi-match acceptance is pending. Focused tests 10/10, preflight 32/32, strict TypeScript and runner syntax passed. Full regression not rerun. No continuous SSE or memory monitoring in this new runner; existing single-day soak remains separate. External gates, React and final artwork remain pending. Production NO-GO.
