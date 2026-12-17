## RC46.87 — verified local candidate

- Baseline RC46.86 retained. Added React 19 roster component, legacy roster adapter and optional esbuild bundle command. npm registry DNS EAI_AGAIN; no installed dependencies, lockfile or compiled React bundle. React browser parity not verified. Existing fallback is tested. Local React 16.0.0 was not used.
- Updated hall SVG generator and generated asset with window, heraldic and table detail; collision geometry unchanged. Chromium offline day/night/hall previews rendered successfully. Final visual acceptance remains pending.
- Endurance verifier now rejects >32 MiB retained post-GC heap growth or >384 MiB peak sampled RSS. These are provisional candidate engineering budgets, not leak certification.
- Full direct regression 432/432, 0 failed/cancelled/skipped/TODO, 32.600 s; focused 9/9 (subset); preflight 32/32; TypeScript and syntax checks passed. Offline Canvas renders 3/3. SQLite two-match attempt interrupted by execution limit after match 1/2, 31.197 s, 38 SSE packets across five players, +0.38 MiB post-GC heap drift; no final report. No 125-match endurance claim.
- Docker executable unavailable; no hosted CI run or authorized staging origin; live browser React/gameplay, physical devices, independent security review, visual sign-off remain pending. Production NO-GO. Six priority acceptances 0/6; formal phases 0/3. Historical planning estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; no justified completion increase. Fresh local verification coverage 3/6 using historical six-category rubric (regression, preflight, types passed; local HTTPS and mobile fixture not rerun; two-match incomplete). Offline art previews are separate from mobile layout fixture.
- Evidence: reports/rc46.87/ and previews/rc46.87/. Next: install pinned React dependencies in network-enabled environment, generate and commit lockfile, build and test actual bundle, migrate remaining UI, finish visual acceptance and hosted release workflow.

RC46.74 verified: 407/407 direct full regression, zero failures/cancellations/skips, 32.790 s; focused 26/26 (subset), preflight 32/32, strict TypeScript 5.8.3, modified JavaScript syntax and workflow YAML parsing passed. Session cancellation aborts client requests, not committed server mutations. Manual endurance workflow targets 125 SQLite matches and checks at least 60 minutes, SSE and memory sample evidence; not executed on hosted CI. Memory diagnostics do not certify absence of leaks. React migration, artwork and external acceptance remain open. Production NO-GO. Evidence: reports/rc46.74/.

## RC46.70 — Verified results
RC46.70 verification: focused 30/30, preflight 32/32, strict TypeScript and runner syntax passed. Initial full regression was interrupted after 283 passes and one version-metadata failure, subsequently corrected and retested; full post-patch suite not completed. SQLite multi-match after patch: 1/2 completed, five SSE packets counts of six each, partial checkpoint persisted; execution interrupted before second match/final report. No long soak or external acceptance. Historical planning estimate 99%, formal acceptance 0/3, production NO-GO. React and final artwork remain open. Evidence: reports/rc46.70/.

## RC46.67 — Frontend action context and session lifecycle
Reject obsolete rendered skill actions before dispatch; ignore aborted stream responses and reset private chat on session takeover. Production NO-GO; external gates and React/artwork remain open.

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

# RC46.56 — Chat session lifecycle isolation

Fresh RC46.56 evidence: focused regression 28/28 (includes chat 8/8), release preflight 32/32, strict TypeScript and syntax checks passed. Full regression output interrupted after 125 reported passes, no final summary; not a full pass. Historical planning estimate 99.00%, not a verified readiness metric. Evidence: reports/rc46.56/.

Reset chat on new session or terminal authentication failure; invalidate pending sends on reset or destroy. Production NO-GO; React migration and external acceptance remain open.

# RC46.55 — production handoff

Do not tag v1.0.0 until all acceptance gates pass.

1. Push this candidate to a private GitHub repository and run Release acceptance on the exact commit. Retain all logs.
2. Complete React migration and review actual desktop/mobile visuals against VISUAL_STANDARD.md.
3. Require successful Node, Chromium (5/15 players), Docker and local HTTPS jobs.
4. Deploy to a dedicated staging host using DEPLOYMENT.md; configure a real TLS certificate and persistent private storage. Verify backup/restore and production preflight.
5. Test physical Android and iOS, including reconnect, chat, vote and rematch.
6. Run a 60–120 minute external soak against authorized staging, complete independent security review, record defects and retest.
7. Obtain formal phase approvals and release sign-off; only then tag v1.0.0.

Local fixture is not live browser or device acceptance. Never disable administrator policies or production security to force a pass.

RC46.61 evidence: focused 10/10, preflight 32/32, TypeScript and soak runner syntax passed. Actual local active-load smoke 2/2 (JSON and SQLite, each 3 rooms x 10 players, 5-second active window); full regression interrupted after 280 reported passes and no reported failures, no final summary. External long soak, hosted CI, Docker, physical devices, React migration, visual acceptance, independent security review and sign-off remain pending. Evidence: reports/rc46.61/.

## RC46.62 — Current evidence
Added isolated repeated-match HTTP harness (`npm run soak:matches -- --matches=2 --backend=sqlite`). Same server and player sessions, five players, real 10-second phases, role privacy, voting, unique match IDs, rematch reset and stale-action rejection. First attempt failed because default Seer increased the room capacity; corrected explicitly. Corrected run reported match 1/2 passed before execution timeout; no final report, so multi-match acceptance is pending. Focused tests 10/10, preflight 32/32, strict TypeScript and runner syntax passed. Full regression not rerun. No continuous SSE or memory monitoring in this new runner; existing single-day soak remains separate. External gates, React and final artwork remain pending. Production NO-GO.
