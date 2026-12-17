# RC47.08 — Open release blockers

- Docker image/runtime has not been executed in this environment. Use `deploy\docker-acceptance-local.cmd` on a machine with Docker Desktop/Compose v2.
- Hosted GitHub Actions has not been triggered or reviewed for this candidate. The repository workflows are configured but configuration is not execution evidence.
- Public staging requires an existing dedicated HTTPS origin. The release workflow accepts `staging_origin`; no origin or deployment credentials were provided.
- Offline day/night/hall fixture renders passed 3/3 and live browser gameplay passed at 5/15 players, but final premium artwork / camera composition still needs human sign-off.
- Source commit provenance remains unverified (lock candidate originally recorded an all-zero source commit); dependency integrity hashes and byte consistency do not authenticate origin.
- Independent security review and formal production sign-off remain open. Production status: NO-GO.

# RC46.96 — Live React controls and build directory (implementation only)
- React external-store subscription owns inspect label/visibility, emote visibility, skill label/visibility and expanded state. Stable preferences host and native event bindings retained; fallback applies the same patches. Session takeover uses centralized cleanup. Controller still owns transport and game state; this is not whole-app React migration.
- Added cached decorative pavement and fountain accents, no collision changes. Added explicit output-directory creation to React build script. No lockfile, dependency install, build, regression, runtime, visual acceptance or deployment executed.
- Historical F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; acceptance 0/6; production NO-GO. Source changes only. Remaining: broader state ownership, reproducible build, visual sign-off and runtime acceptance.

# RC46.95 — Character textiles, mobile accessibility and session cleanup (implementation only)
- Regenerated the 8-outfit × 4-direction × 4-frame character atlas with cosmetic textile details, stitching and directional fasteners. Same 768×576 atlas contract and anchor; no secret-role mapping.
- Centralized repeated session UI cleanup in public/app.js, including timer/connection, stale toast and action panel state. No game engine changes.
- Added keyboard focus, touch target and narrow-screen settings improvements. No React ownership expansion or production infrastructure changes in this batch.
- Testing, compilation, browser preview and deployment deferred per user request. Artwork generation is implementation, not visual acceptance.
- Historical F01 99%, F02 local 100%, F03 98%, overall 99%; priority acceptance 0/6; NO-GO. No defensible overall completion increase; remaining gates unchanged.

# RC46.94 — Preferences state and phase feedback (implementation only)
- Continue RC46.93. React now owns quality selection, volume slider/output, and audio enabled/busy state through controlled inputs and callbacks; native fallback retains shared callbacks. Canvas quality and audio engine remain controller/services. Existing 12/12 rendering inventory unchanged; new state-ownership slice: 0/3 to 3/3 preference controls (source only, not whole-app).
- Add phase vignette on authoritative transitions, elimination and victory; clear pending effect on match change and session exit; reduced-motion CSS suppresses animation. No role disclosure or gameplay changes.
- Future browser acceptance requires React preferences marker. No tests, compilation, bundle build, artwork preview, deployment or runtime verification executed per development-first instruction. No new premium asset or infrastructure work.
- Historical estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; formal priority gates 0/6, production NO-GO. Remaining: broader React state ownership, artwork, reproducible dependency build, full regression and endurance, Docker, hosted CI, staging and sign-off.

# RC46.93 — UI rendering, session cleanup and world detail (implementation only)
- Continue RC46.92. Add React rendering for hero title, home feature badges and lobby heading. Expand the previous nine-surface inventory by three static surfaces: baseline 9/12, current 12/12. Equal-weight source-presence metric only; not whole-app migration. Existing controller continues to own transport, interactive state and shell control labels.
- Route timer, connection, ready and toast text through the HUD adapter. Roster now has synchronous rendering and explicit release/reset on session loss or exit; old function-style adapter remains supported. No server or game rule changes.
- Add cached transparent day/night paving inlays and fountain highlights over actual PNG assets or procedural fallback. Add narrow-screen layout CSS; collision geometry unchanged. No preview rendered.
- Extend future browser acceptance checks to three new shell surfaces, clock and connection. No tests, builds, compilation, runtime debugging or deployment executed, per development-first instruction.
- Historical F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; formal gates 0/6; NO-GO. Outstanding: React state ownership, locked dependency/build, artwork finalization and visual review, regression/endurance, Docker runtime, hosted CI and staging. No new production configuration in this batch.

## RC46.87 — verified local candidate

- Baseline RC46.86 retained. Added React 19 roster component, legacy roster adapter and optional esbuild bundle command. npm registry DNS EAI_AGAIN; no installed dependencies, lockfile or compiled React bundle. React browser parity not verified. Existing fallback is tested. Local React 16.0.0 was not used.
- Updated hall SVG generator and generated asset with window, heraldic and table detail; collision geometry unchanged. Chromium offline day/night/hall previews rendered successfully. Final visual acceptance remains pending.
- Endurance verifier now rejects >32 MiB retained post-GC heap growth or >384 MiB peak sampled RSS. These are provisional candidate engineering budgets, not leak certification.
- Full direct regression 432/432, 0 failed/cancelled/skipped/TODO, 32.600 s; focused 9/9 (subset); preflight 32/32; TypeScript and syntax checks passed. Offline Canvas renders 3/3. SQLite two-match attempt interrupted by execution limit after match 1/2, 31.197 s, 38 SSE packets across five players, +0.38 MiB post-GC heap drift; no final report. No 125-match endurance claim.
- Docker executable unavailable; no hosted CI run or authorized staging origin; live browser React/gameplay, physical devices, independent security review, visual sign-off remain pending. Production NO-GO. Six priority acceptances 0/6; formal phases 0/3. Historical planning estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; no justified completion increase. Fresh local verification coverage 3/6 using historical six-category rubric (regression, preflight, types passed; local HTTPS and mobile fixture not rerun; two-match incomplete). Offline art previews are separate from mobile layout fixture.
- Evidence: reports/rc46.87/ and previews/rc46.87/. Next: install pinned React dependencies in network-enabled environment, generate and commit lockfile, build and test actual bundle, migrate remaining UI, finish visual acceptance and hosted release workflow.

## RC46.67 — Frontend action context and session lifecycle
Reject obsolete rendered skill actions before dispatch; ignore aborted stream responses and reset private chat on session takeover. Production NO-GO; external gates and React/artwork remain open.

## RC46.65 — Action panel accessibility
Synchronize action panel expanded state; focus close control on manual opening, restore trigger focus on closure, and support Escape. Production NO-GO; historical estimate 99%; formal acceptance 0/3. External gates, artwork and React migration remain open.
Fresh RC46.65 evidence: accessibility source checks 9/9; preflight 32/32; full regression interrupted after 195 passes and no reported failures, without final summary. Live accessibility behavior not verified. Logs: reports/rc46.65/.

## RC46.64 — Keyboard shortcut accessibility
Preserve browser shortcuts, IME composition and previously handled keyboard events; require active movement eligibility for keyboard inspection. Production NO-GO; historical estimate 99%; formal acceptance 0/3.
Fresh RC46.64 evidence: full direct regression 389/389, no failures, cancellations or skips (31.895 s); focused 12/12 (subset), preflight 32/32, TypeScript 5.8.3 and syntax passed. Logs: reports/rc46.64/. No artwork or React migration, live browser, Docker, external staging, physical mobile, long soak or independent security acceptance completed. RC46.63 multi-match remains partial.

# RC46.61 — Single-day soak reliability

Single-day movement soak now rejects unsupported durations above 240 seconds, detects premature SSE termination, validates heap sample ordering, and emits success reports only after checks. This is not a 60–120 minute multi-match or external soak. Production NO-GO; historical estimate 99%, formal acceptance 0/3.

# RC46.60 — Staging identity and HTTPS gate

Adds a read-only staging acceptance command. Public staging, actual device tests, hosted CI and Docker remain unverified. Production NO-GO.

# RC46.59 — Container replacement acceptance

Adds a mandatory authenticated session persistence check after container replacement in both hosted Docker workflows. Docker runtime and hosted CI remain unverified locally. Production NO-GO.

# RC46.58 current status

Browser acceptance now emits structured outcome JSON and server diagnostics on success or failure. Actual Chromium runs for 5 and 15 players both failed at navigation with ERR_BLOCKED_BY_ADMINISTRATOR; no gameplay browser acceptance claimed. Focused CI/release regression 17/17; syntax and TypeScript passed. Fresh RC46.58 direct full regression 378/378, zero failures, skipped or cancelled, 32.632 seconds; release preflight 32/32. Production NO-GO; 99% historical estimate, formal 0/3. Evidence: reports/rc46.58/.

# RC46.57 current status

RC46.57 current checkpoint: reduced-motion preference now suppresses decorative Canvas effects while preserving movement, resolution and frame budget. Two new tests. Full direct regression: 377/377, 0 failed/cancelled/skipped, 32.795 seconds; focused 17/17; preflight 32/32; offline Chromium layout 4/4; strict TypeScript and syntax passed. Evidence: reports/rc46.57/. Offline screenshots: previews/rc46.57/. No new premium artwork, React migration, live browser multiplayer, Docker, physical device or public staging acceptance. Historical 99% planning estimate retained, formal 0/3, production NO-GO.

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

# RC46.46 — IP identity hardening

Canonical IPv6 and IPv4-mapped addresses for rate limiting and trusted proxy configuration. Invalid or multiple forwarded addresses fall back to the peer. Three added regression cases. Current checks: security regression 15/15, focused regression 34/34, preflight 32/32, syntax and TypeScript build passed. Full regression not rerun. Production NO-GO; external acceptance and React/visual gates remain open. Previous full regression is historical. See reports/rc46.46/.

# RC46.45 — Strict frontend release gate

Release acceptance now requires pinned TypeScript 5.8.3 compilation and committed browser module parity before regression. Local compilation and SHA-256 parity of all public JavaScript files passed; CI contract tests 12/12 passed. No gameplay or artwork change. Hosted execution and full regression for this candidate remain unverified. Prior 360/360 evidence is RC46.43 only. Production NO-GO; formal acceptance 0/3. Evidence: reports/rc46.45/.

# RC46.42 — Local HTTPS acceptance portability

- Added `WEREWOLF_HTTPS_TEST_DIR` to select an existing private non-ephemeral workspace when the checkout is under /tmp. The production storage safety guard remains unchanged. Temporary test data is removed on exit.
- Actual Nginx TLS with verified local certificate: smoke 18/18, HTTP acceptance 10/10, authenticated 5-player gameplay 5/5 and 15-player gameplay 5/5 (38/38 total).
- JavaScript syntax and strict TypeScript build passed; final release preflight 32/32; focused Node regression 40/40; Python syntax passed. Browser attempt blocked by environment policy (ERR_BLOCKED_BY_ADMINISTRATOR). No browser acceptance claimed.
- Previous RC46.41 regression evidence 360/360 is historical, not a fresh full-suite result for this candidate.
- Remaining: React migration/final visual acceptance, hosted CI and Docker, live browser and physical devices, public HTTPS staging, external soak, independent security review, formal sign-off.
- Phase planning estimates unchanged pending formal acceptance: F01 99%, F02 100% for previous local automated regression scope, F03 98%; formal acceptance 0/3. Not production v1.0.0.
- Evidence: `reports/rc46.42/`.

## Historical baseline

# RC45.97 — Dual-backend active-load regression

Added repeatable five-second active-load smoke tests for JSON and SQLite: three rooms, ten players per room, 30 SSE streams, movement, room isolation, role privacy and heap sampling. Both backends passed with 840/840 movement coordinate changes. JSON P95 25.97 ms; SQLite P95 22.55 ms. This is short-run local regression evidence only, not a 60–120 minute soak or external load acceptance. Syntax check, preflight 26/26 and HTTP smoke 14/14 passed. Consolidated full regression timed out before summary after 168 passing subtests; tail subset 62/62 passed separately. Browser navigation remains blocked by runner policy; Docker runtime unavailable. Engineering estimate 92%; F01 45%, F02 43%, F03 20%; formal phase acceptance 0/3.

# RC45.4 — Responsive UI and accessibility

Not production v1.0.0. CSS and HTML refinements: two-column mobile control dock, constrained chat input, narrow panels, long-text wrapping, landscape layout, accessible labels/status. Offline Chromium fixture checks passed at 1280×800, 390×844, 320×568 and 844×390. Fixture injects static HUD and background; it does not execute the game client, prove multiplayer behavior or validate physical devices. No artwork or framework migration. Node 22.16.0: regression 68/68 (31.266 s), SQLite smoke 12/12, preflight 18/18. Historical estimates F01 45%, F02 42%, F03 20%; 0/3 accepted. Existing external acceptance gates remain open.

Evidence: tests/ui-rc45.4.txt, tests/check-rc45.4.txt, tests/preflight-rc45.4.txt, tests/latest-run.txt, tests/smoke-rc45.4.txt; previews/ui-rc454; deploy/render-ui.py.

## Historical documentation

# RC45.3 — Scheduled state persistence

Node 22.16.0: syntax check passed; preflight 18/18; targeted regression 1/1; full regression 68/68 (31.322 s); SQLite smoke 12/12. Scheduled phase advancement, host transfer and room expiry are committed before publication, restoring the in-memory snapshot on storage failure. Read-only state/inspect requests can still return the old state; other requests return 503 when a due scheduled update fails. Targeted fault injection covers JSON night-to-day only, including rejection of mutation during failure and exactly one persisted transition after recovery. Host transfer/expiry fault cases, SQLite timer-specific faults, SSE observation during failure, prolonged outage and new performance benchmarks remain untested. Movement remains asynchronously persisted. Synchronous saves and full snapshot clones may affect latency. No framework/artwork changes or external acceptance. Historical estimates F01 45%, F02 42%, F03 20%; 0/3 phases accepted. Not production v1.0.0.

Evidence: tests/check-rc45.3.txt, tests/preflight-rc45.3.txt, tests/targeted-rc45.3.txt, tests/latest-run.txt, tests/smoke-rc45.3.txt.

## Historical documentation

# RC45.2 — SQLite fault and persistent multiplayer acceptance

Not production v1.0.0. Test-only stabilization: no runtime logic or artwork changes. Node 22.16.0: syntax passed; preflight 18/18; targeted 7/7; full regression 67/67 (30.959 s); temporary SQLite smoke 12/12. SQLite BEGIN IMMEDIATE from a second connection prevents writes; failed join/leave return 500, preserve the host session and restore persisted snapshot after lock release. Health recovers and subsequent join succeeds. Persistent load scenario: 6 rooms, 30 SSE clients, 90 state reads; targeted P95 26 ms (SQLite), 32 ms (memory), not a comparative benchmark or internet SLA. No sustained load, timer rollback, real-device, hosting, Docker, framework migration or premium artwork acceptance. Historical estimates F01 45%, F02 42%, F03 20%; 0/3 accepted. Remaining gates unchanged except SQLite lock failure and limited persistent load now tested.

Evidence: tests/check-rc45.2.txt, tests/preflight-rc45.2.txt, tests/targeted-rc45.2.txt, tests/latest-run.txt, tests/smoke-rc45.2.txt.

## Historical documentation

# RC45.1 — persistence rollback stabilization

Not production v1.0.0. Node 22.16.0: syntax passed, preflight 18/18, targeted 4/4, full regression 65/65 (30.907 s), temporary SQLite smoke 12/12. Durable API actions restore cloned in-memory rooms and sessions when synchronous snapshot save throws, then retry the restored state. Regression simulates JSON write failure for join and leave and verifies recovered disk state. Movement, timer mutations, crash consistency and ambiguous commit failures are outside this guarantee. Full state cloning adds overhead; no new persistence-enabled load benchmark performed. SQLite smoke only, not SQLite fault injection. Artwork, native architecture and remaining external acceptance gates unchanged. Historical F01 45%, F02 42%, F03 20%; 0/3 accepted.

Evidence: tests/check-rc45.1.txt, tests/preflight-rc45.1.txt, tests/targeted-rc45.1.txt, tests/latest-run.txt, tests/smoke-rc45.1.txt.

## Historical documentation

# RC45 — current status

See RELEASE_ACCEPTANCE.md for current verified results and unresolved gates. Older entries below are historical. RC45 is not production v1.0.0.

# RC36 — Release preflight validation

- Added `npm run preflight` (`deploy/preflight.mjs`): 18 read-only checks of package/startup metadata, landing version, static relative imports, PNG headers/dimensions, required deployment files and Docker COPY coverage. Two new regression tests cover valid package and deliberately damaged fixture.
- Node 22.16.0: syntax passed; targeted 2/2, preflight 18/18, regression 61/61 (30991.485406 ms), temporary SQLite smoke 12/12. See tests/check-rc36.txt, tests/targeted-rc36.txt, tests/preflight-rc36.txt, tests/latest-run.txt and tests/smoke-rc36.txt.
- Static checks only: not a complete JavaScript dependency parser, PNG decoder or Docker build. Run preflight in full source checkout, not runtime container. No artwork, framework migration, npm connectivity retest, live browser/device or hosting acceptance in RC36. Native architecture remains interim.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC35 — Isolated browser acceptance harness

- `deploy/browser-acceptance.py` now explicitly binds the test server to loopback, selects JSON in-memory mode (STATE_FILE empty), uses an ephemeral port, captures startup output with a 10-second startup deadline, and terminates the test process with bounded cleanup. It does not use production storage. Startup log parsing expects `Werewolf listening <port>`.
- Python and JavaScript syntax checks passed; targeted Node tests 5/5, full regression 59/59 (30.858 s), live SQLite smoke 12/12 using a temporary database; Node 22.16.0. Browser attempt failed at first navigation with ERR_BLOCKED_BY_ADMINISTRATOR; no five-player UI acceptance claimed. Logs in tests/browser-rc35.txt, tests/latest-run.txt, tests/smoke-rc35.txt.
- Run locally with Python Playwright and Chromium installed: `python deploy/browser-acceptance.py --output previews/browser-rc35`. Set CHROMIUM to executable path as needed. No framework migration, artwork changes, device tests or hosting acceptance. Native architecture remains interim; prior framework target unchanged.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC34 — Offline SQLite backup and recovery

- Added `deploy/export-state.mjs` and `npm run backup:sqlite -- SOURCE.sqlite DEST.json`. Stop server first, create destination parent directory, and use a new destination. Read-only database connection checks SQLite integrity and snapshot structure; export uses exclusive creation, POSIX 0600 for new files, and fsync. Existing backups are not overwritten. Restore into a NEW SQLite file with `npm run migrate:sqlite -- DEST.json RESTORED.sqlite`, verify, then configure STATE_FILE to the restored path while server is stopped. Keep backup private: it contains session tokens and secret roles.
- Round-trip export and migration preserved complete fixture snapshot. Missing source and empty snapshot rejected. Syntax passed; targeted 2/2, regression 59/59, zero failures (31.178 s), live local SQLite smoke 12/12, Node 22.16.0.
- Offline only; no live backup, encryption, retention automation, crash-atomic backup publication or real disaster recovery drill. Existing file permissions/Windows ACLs not changed or tested. Dockerfile updated, not built. No graphics changes, npm connectivity retest, framework migration, live browser/device or hosting acceptance.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC33 — SQLite empty-store protection and private files

- Startup refuses both a missing SQLite destination and an existing SQLite store with no snapshot when a sibling legacy `sessions.json` exists. Existing snapshot data and legacy file are not overwritten. No automatic migration; arbitrary legacy filenames are not detected. A valid but stale/empty migrated snapshot is not compared to legacy data.
- New SQLite database files are created with POSIX mode 0600, with private WAL and SHM permissions verified under a permissive umask. Existing permissions are not automatically changed; Windows ACLs were not tested.
- Syntax passed; targeted tests 6/6; full regression 57/57 (31.123 s), local SQLite smoke 12/12 on Node 22.16.0. No graphics changes, npm retest, framework migration, live browser/device, Docker or hosting acceptance.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC32 — SQLite deployment defaults and upgrade protection

- Docker and systemd templates now select SQLite with private persistent data directories. Native `npm start` remains JSON by default. SQLite requires Node >=22.13; tested 22.16.0. Docker includes the offline migration utility; systemd adds UMask=0077 and TimeoutStopSec=10.
- Startup refuses to create a missing SQLite destination when a sibling `sessions.json` exists. This guard only detects the conventional legacy filename and does not detect an already existing empty SQLite file or arbitrary legacy paths. Back up and verify migration before switching. No automatic migration.
- Syntax passed; targeted tests 4/4; regression 55/55, 0 failures (31.159 s); local SQLite smoke 12/12. Docker/systemd templates checked statically, not deployed. No new graphics, npm connectivity retest, framework migration, live browser, device or hosting acceptance.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC31 — Character costume differentiation

- Updated `deploy/create-character-atlas.py` and packaged `public/assets/characters.png`: mantle silhouettes, shoulder guards, long side locks, rear costume details and accessories. Original programmatic artwork; not premium artist acceptance. Atlas remains 768 × 576, 128 frames, eight cosmetic skins, four directions; no gameplay, collision or role changes.
- Syntax check passed; targeted asset/renderer tests 3/3; full regression 53/53 passed, 0 failed (30.716 s); local smoke 12/12 passed; offline Chromium day/night/hall fixture renders succeeded. Node.js 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining. No npm retest, framework migration, real browser multiplayer, physical device, Docker or hosting acceptance. Premium art still incomplete.

# RC30 — Village material and plaza palette redesign

- Added `deploy/redesign-village.py`, deterministic material palette zoning applied to RC29 day/night PNGs. Differentiates central plaza, avenues, borders and warm wall colors; retains collision, world geometry, character atlas, hall and gameplay. This is a palette polish, not an independently accepted premium artwork replacement.
- Reproduce from a separate RC29 asset directory: `python deploy/redesign-village.py /path/to/rc29/public/assets public/assets`. Do not use already modified RC30 assets as input.
- Syntax check passed; offline Chromium day/night/hall fixture rendering passed; targeted tests 6/6; full regression 53/53 passed (30.900 s); local smoke 12/12 passed on Node.js 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining. No framework migration, npm connectivity retest, live browser multiplayer, physical device, Docker build or hosting acceptance.

# RC29 — Village Hall artwork redesign

- Replaced hall SVG with original deterministic layered artwork: masonry, timber floor, leaded windows, banners, hearth, rug, furniture, props and warm localized lighting. Source generator: `python deploy/create-hall-art.py`. Existing world size, furniture collision footprints, server logic and gameplay unchanged. The art is programmatically authored, not a professional artist acceptance result.
- Offline Chromium hall, day and night fixture rendering succeeded. Updated hall preview in `previews/hall-gameplay.png`. Targeted asset and interior tests 6/6; syntax passed; full regression 53/53 passed (30.707 s); local smoke 12/12 passed on Node 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates, 0/3 accepted and 3 remaining. No framework migration or npm connectivity retest; no live browser multiplayer, physical device, Docker or hosting acceptance. Outdoor and character artwork unchanged.

# RC28 — Village ground detail polish

- Added deterministic grass color variation, tufts and small flowers to day PNG; transferred corresponding pixel differences to night PNG while retaining existing lighting. No collision, role, movement, building geometry or network changes.
- Offline Chromium day/night/hall fixture rendering passed. Syntax check passed; regression 53/53 passed (30.610 s), smoke 12/12 passed on Node.js 22.16.0.
- Registry npm retest returned EAI_AGAIN. Native Node.js retained; framework migration not completed. No live browser multiplayer, device, Docker or hosting acceptance. Artwork remains procedural; premium art target not met.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC27 — Graceful server shutdown

- SIGINT/SIGTERM stop timers and new requests, close SSE streams, drain HTTP connections for up to five seconds, then persist pending state and close storage. Repeated signals are ignored during shutdown.
- New integration test verifies live SSE closure, clean exit and JSON session persistence. Full regression 53/53 passed, 0 failed, 30.685 seconds on Node 22.16.0; syntax check and local smoke 12/12 passed.
- Forced connection timeout and in-flight POST draining not separately tested; no guarantee against abrupt power loss. No new artwork or framework migration. npm connectivity, live browser, physical devices, Docker build and hosting not retested.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining.

# RC26 — Responsive UI redesign

- Updated landing page, medieval HUD, responsive control dock, joystick spacing, voting controls and focus styling. No game logic or architecture change.
- Added deploy/render-ui.py and four offline Chromium HTML/CSS fixture screenshots (desktop 1280x800, mobile 390x844). Background is a static cropped village asset, not a live camera; no browser multiplayer acceptance. Horizontal overflow assertion passed for both HUD viewports.
- Syntax check passed; full regression 52/52 passed, 0 failed, 30.974 seconds; local smoke 12/12 passed. Node 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 phases accepted. Premium artwork and framework migration remain open. npm connectivity not retested; physical devices, live browser, Docker build and hosting not verified.

# RC25 — Modular private snapshot and dedicated privacy tests

- Extracted personalized view generation to `snapshot.js`, shared by HTTP and SSE through the existing server call sites. Injectable time permits deterministic unit tests; no game rules or visibility policy changed. Dockerfile copies the module.
- Added three unit tests: living/ghost and cross-zone coordinate/emote privacy; per-viewer private info, action selection, wolf team and channel visibility; role disclosure after match end. Full regression 52/52 passed, 0 failed, 30.682 seconds on Node 22.16.0. Syntax check and local smoke 12/12 passed.
- F01 45%, F02 42%, F03 20% (carried estimates, not acceptance scores), 0/3 accepted, 3 remaining. No new artwork or framework migration. Registry DNS retested and returned EAI_AGAIN. No live browser, physical device, Docker build or hosting acceptance. Dedicated ghost privacy test is unit-level, not a new HTTP integration scenario.

# RC24 — Zone privacy and deployment checks

- Server snapshots omit x, y and emote for players outside the viewer’s zone, and for eliminated players when viewed by living players. Zone, roster and role-action eligibility remain available; not full location secrecy. Client discards interpolation cache for players without coordinates.
- Extended existing hall HTTP integration test with bidirectional coordinate redaction, roster retention, and re-entry/exit visibility assertions. Full regression 49/49 passed, 0 failed, 30.654 seconds; syntax validation passed. Local smoke now includes hall SVG and interior JS: 12/12 passed.
- F01 45%, F02 42%, F03 20% (carried estimates, not acceptance scores); 0/3 phases accepted, 3 remain. No new art, framework migration, live browser, physical device, Docker build or hosting acceptance. npm registry not retested. Ghost coordinate redaction implemented but not independently tested in a dedicated scenario.

# RC23 — Shared hall exploration

- Replaced the visual-only modal with a server-authoritative hall zone, independent enter/exit, interior movement and furniture collision. On voting, elimination or match end, visitors return outside. Existing game rules and chat scope unchanged.
- Render only characters in the local zone; zone and position are still public in existing room snapshots (not a secrecy feature). Old saves without zone default to village. Added direct HTTP integration test using seeded day state, two hall visitors and a distant third player. Offline Chromium fixture render succeeded; see previews/hall-gameplay.png.
- Syntax and 10/10 local deployment smoke checks passed. Initial regression had one obsolete asset-count expectation; corrected and retested. Live browser multiplayer, physical devices, Docker build, premium art and framework migration remain unverified; npm connectivity not retested.
- F01 40%, F02 42%, F03 20% carried estimates; 0/3 phases accepted, 3 remain. Interior exploration implemented, not full production acceptance.

# RC21 — Browser acceptance preparation

- Corrected stale landing version label (RC19 -> RC21); package version RC21.
- Added `deploy/browser-acceptance.py` for five isolated Chromium contexts (desktop and mobile emulation), room creation/join/ready/start, role assignment and uncaught JS errors. It requires Python Playwright and installed Chromium; run `python deploy/browser-acceptance.py` (CHROMIUM env can override binary).
- Direct browser navigation blocked by environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR`); exploratory relay also blocked and was removed from shipped script. No live browser test or screenshot succeeded. Python syntax compilation passed.
- `npm run check` passed. `npm test`: 44/44 passed, 0 failures, 30.661 s. No new gameplay, art, framework migration or physical device/hosting verification. Registry DNS lookup still returned no address.
- F01 40%, F02 42%, F03 20% (carried estimates); 0/3 accepted, 3 remaining. Not production ready.

# RC19 — authoritative movement

- Extracted movement.js; strict finite numeric direction validation, bounded elapsed time, normalized diagonal movement and collision substeps.
- Included movement.js in Dockerfile and syntax checks. Docker build not tested.
- 42/42 automated tests passed (30.837 s); 10/10 local smoke checks passed.
- No visual assets changed. Framework migration and physical-device/hosting acceptance remain open.

---

# RC12 / F01 graphics increment 3

- Updated chibi head silhouette, hair, face and cosmetic accessories; eight outfits, four directions and four animation frames per direction retained.
- Added decorative dormer windows and hall clock. No changes to collision, gameplay or networking.
- npm run check passed; npm test passed 30/30, 0 failures, 30.971 seconds. Landing-page version label updated separately.
- Chromium offline fixture rendering succeeded for day and night; see previews/day.png and previews/night.png. Not live browser multiplayer acceptance.
- F01 remains partial: procedural graphics, no premium asset pack or interiors. F02–F05 remain open. No npm connectivity retest or framework migration this increment. Physical device and hosting testing pending.
- Private staging only. Start with npm start.

---

# F01 graphics increment 2 — v1.0.0-rc.11

- Added cached roof tile details, shutter trim, flower boxes, public hall banners, clustered wildflowers and character costume/hair accents.
- Preserved world coordinates, collision, network protocol, and 128-frame atlas. Decorations are noninteractive.
- Actual offline Chromium rendering with fixture players, day and night; not live multiplayer or full UI acceptance.
- Syntax checks passed; full regression 30/30 passed (30.695 s), before version-only metadata update.
- F01 remains incomplete: procedural art still does not meet premium target, and building interiors are absent. No framework migration or npm connectivity retest in this increment. F02–F05 remain open.
- Private staging only; run npm start. Physical devices and hosting not validated.

---

# F01 graphics increment — v1.0.0-rc.10

- Irregular rounded cobblestones with highlights and mortar; denser grass textures; foliage details; wood grain, door planks and window highlights; fountain reflections; four decorative planters; revised night tint.
- Refined character shading and outfit detail, preserving the 128-frame atlas and existing role privacy.
- No gameplay, networking, or collision changes. New planters are decorative.
- Actual Chromium Canvas rendering with five fixture players in day/night phases, using injected local source rather than a live HTTP navigation. Screenshots show renderer only, not complete UI or live multiplayer.
- `npm run check` passed; `npm test` passed 30/30 (30.617 s), before version-only metadata updates.
- Chromium navigation to localhost was blocked (`ERR_BLOCKED_BY_ADMINISTRATOR`). No physical mobile/hosting acceptance.
- F01 remains partial: art is still procedural; no separate premium art pack or interiors. F02–F05 remain open. No framework migration attempted this turn.

---

# Known limitations
- Approved React/TypeScript/Vite/Phaser/Express/Socket.IO stack not installed or migrated; current native Node/Canvas/SSE build intentionally preserved.
- Local atomic JSON snapshots now restore rooms; SQLite and Prisma not implemented. Single-process only; active-match restart and crash durability not fully tested.
- Procedural assets are temporary, not equivalent to concept-art quality; directional sprites and camera now implemented, but no professional artwork; synthesized phase audio added, not browser-tested; visual acceptance pending.
- Mobile joystick and layout implemented but not validated in physical devices or browser automation.
- Expanded role combinations, balance, and edge cases require systematic tests. Hunter uses preselected target, Witch uses blind protection, Jester ends game immediately.
- Rate limit is per IP, potentially shared behind a proxy; tune after realistic load testing. No comprehensive anti-cheat audit or DDoS mitigation.
- 15-player capacity is configured, not benchmarked; SSE updates transmit complete per-player view, not delta state.
- Adventure mode, voice chat, persistent statistics and production deployment remain open.
- v0.6.0: nine direct engine tests cover selected role resolution scenarios, not every role interaction or network request. Expected phase/round checks are optional for legacy API clients; UI behavior is unverified on real browsers.

- v0.7.0: npm registry ping still fails EAI_AGAIN. Chromium local-file preview timed out without screenshot. Minimap uses fixed canvas pixel dimensions and is hidden on narrow viewports; actual layout acceptance pending. All art remains procedural.

## v0.8.0
Active night recovery after graceful shutdown passed; prolonged downtime and crash recovery remain untested. IP limits share quota behind reverse proxy; duplicate tabs sharing token can reconnect repeatedly. 300 streams is admission cap, not verified capacity. Local 30-client smoke load does not establish production capacity. Registry DNS EAI_AGAIN persists.

## v0.9.0-beta.1
Resume UI is syntax-checked only; physical devices and real browsers remain unverified. Authenticated quotas are per session, anonymous quotas remain per IP; shared-proxy create/join limits still need tuning. Not a production release.

## RC.1
Match ID validation is optional for legacy clients; not a complete replay defense. Deployment templates not executed here; npm DNS failure persists. No visual improvements or browser acceptance in this release.

## RC2
Supersedes earlier optional-context limitation: act/pair/potion/hunt now require all three context fields. Replays within the same match/phase/round are not prevented. Legacy external clients must be updated; use the bundled frontend and backend together. No new visual or framework work; remaining production gates unchanged.


## RC3 — 2026-12-03
- Fixed Hunter daytime action panel, failed leave session retention, duplicate entry requests and match-change interpolation reset.
- Syntax check passed; existing 20 automated tests passed (30.79 s). UI fixes not separately browser-tested.
- npm registry still EAI_AGAIN; no framework migration or premium asset improvement. Staging only, not production acceptance.

RC4: landing illustration improved, but in-world graphics remain procedural. npm DNS failure and browser/device/hosting acceptance remain open. No production certification.

## RC5 — 2026-12-04
Added masonry, doorsteps, window trim and edge vegetation; static night lighting cached at initialization (six gradients total across 120 tested frames). Visible minimap scales with device pixel ratio. Syntax checks passed. Full regression run: 23/23 passed (30.671 s); separate updated minimap suite: 3/3 passed, including one new test added after full run. See tests/latest-run.txt and tests/minimap-rc5-run.txt. npm ping still EAI_AGAIN. No browser/device FPS or visual acceptance, framework migration, or production certification. Native Node.js/Canvas/SSE remains staging-only.


## RC6 — 2026-12-04
Added persistent local graphics quality settings: Low (0.75 DPR cap, 30 FPS scheduling target, no decorative particles or animated fountain highlights), Medium (1 DPR cap, 60 FPS scheduling target), High (1.5 DPR cap, 60 FPS scheduling target). Character interpolation uses elapsed time. Keyboard movement excludes focused form controls. Medium is default. These settings do not alter server gameplay. Syntax checks passed; full regression 26/26 passed in 30.608 s (Node v22.16.0). Actual browser FPS and device UI are not measured. npm ping still EAI_AGAIN; framework migration and premium world assets remain incomplete. Staging only.


## RC7 — 2026-12-04
RC7 interactions are informational only: no building interiors, object state changes, quests or rewards. Browser layout, actual mobile performance, premium graphics, framework migration and hosting acceptance remain unverified.


## RC8 — 2026-12-04
Added five fixed text emotes (daytime, living players only), server-side allowlist, 3 s cooldown, 2.5 s expiry, public room snapshots and client overhead rendering. Full match test now checks remote visibility, cooldown and ghost/night denial. Syntax checks and 30/30 automated tests passed (30.575 s, Node v22.16.0). Browser/device acceptance not run; npm registry DNS lookup still returned no address. No premium graphics or framework migration. Native Node.js/Canvas/SSE staging only.


## RC9 — 2026-12-04
Duplicate SSE connections now send an explicit replacement event before closing; the browser stops auto-reconnecting and offers manual resume. Existing token blocks new room creation/join until session exit. Added read-only deployment smoke probe (`npm run smoke -- https://your-domain.example`) covering health, static assets, CSP and unauthorized SSE. Local smoke: 7/7; full regression: 30/30 passed in 30.827 s, Node v22.16.0; syntax checks passed. Browser handling is not independently browser-tested. DNS lookup for npm registry failed again. No framework migration, interior system, premium assets or device/hosting acceptance. Staging only.

RC14: premium environmental artwork, UI, interior, framework migration and device/hosting acceptance remain open.

RC15: new PNG world layers retain the original geometry, and fallback artwork remains older. Premium artwork, interior and gameplay UI still pending.

RC16: SQLite opt-in stores one JSON snapshot, no Prisma, no automatic JSON migration. SQLite runtime support requires Node 22.13+; tested with experimental warning on 22.16. npm DNS lookup failed. Premium graphics, framework migration and browser/hosting acceptance remain open.

RC17: migration must run offline; not a relational Prisma migration. Docker image not built (Docker unavailable). JSON remains default. No new graphics. npm DNS lookup returned no result; no dependency installation attempted. Browser/device and production hosting acceptance remain outstanding.

## RC18
HUD layout changes have not been validated on a real browser or phone. Previous framework and artwork blockers remain. No new npm connectivity check.

## RC20
SSE serialization still happens each tick; bandwidth and device performance not benchmarked. Framework and premium artwork remain incomplete.

RC22: hall interior is a static modal; shared interior exploration and premium artwork acceptance remain open.

## RC45.5 — Character animation and depth rendering
- Regenerated 128 cosmetic sprite frames (8 outfits × 4 directions × 4 poses); fixed the bottom pixel bound at row 66 for every frame, added directional footwear and adjusted body bob.
- Renderer depth ordering now uses interpolated Y coordinates. Invalid sprite indices fall back to default. No role, server, or framework changes.
- Actual checks: syntax passed; preflight 18/18; targeted 4/4; full regression 69/69 (31.111 seconds); offline day/night/hall previews rendered; all 128 atlas frame bounds verified.
- Live browser, physical mobile, Docker, hosting, and premium artwork acceptance remain open. No new deployment smoke test was run; RC45.4 smoke results are historical.
- Native Node.js retained. Historical phase estimates F01 45%, F02 42%, F03 20%; 0/3 closed. Not production release.
