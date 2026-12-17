# RC47.08 — Windows browser and endurance acceptance evidence

## Input and provenance

- Tested package: `1.0.0-rc.47.07` with browser harness hotfix `RC47.07-HF1`.
- Evidence source: user-provided Windows CMD transcript, retained verbatim as `windows-local-acceptance.log`.
- Frozen application integrity: 60/60 files matched; dependency lock verifier reported 31 packages and SHA-256 `a22efe110fd984b7dce2608e1c8b655ce4dfbd3159794769eb6aaf41da866a78`.
- Playwright 1.66.0 and Chromium 160 installed successfully on Windows.

## Browser acceptance

- Five-player browser contexts: PASS. Covered create, join, ready, start, exact role distribution, mobile overflow, protected victim, day chat, voting, victory, rematch, and no uncaught JavaScript errors.
- Fifteen-player browser contexts: PASS. Covered create, join, ready, start, exact nine-role distribution, mobile overflow, and no uncaught JavaScript errors.
- Transport mode: direct HTTP/SSE.

## Multi-match endurance

- Status: PASS.
- Backend: SQLite.
- Completed/requested: 125/125 unique matches.
- Players: 5 persistent players.
- Server/session continuity: same server and same sessions throughout.
- Elapsed: 3,817,444 ms (63 min 37.444 s), exceeding the 60-minute minimum.
- SSE totals by player: 756, 785, 820, 821, 824 (4,006 total).
- Heap samples: 126; observation span exceeds 60 minutes.
- Post-GC heap drift: +1.20 MiB; post-GC heap range: 1.21 MiB; slope: 0.019 MiB/min.
- Peak sampled RSS: approximately 62.31 MiB.
- The structured report passed the project's `deploy/verify-endurance.mjs` verifier after import into this package.

## RC47.08 local verification

- `npm run check`: PASS.
- `npm run preflight`: PASS.
- Targeted Docker/workflow/staging contract tests: 31/31 passed (includes the three new Docker runner contract tests).
- `npm run check`: PASS; `npm run preflight`: PASS (32/32); all five GitHub Actions workflow YAML files parsed successfully.
- Full `npm test` in the packaging environment did not complete within the 180-second execution window; shard 1 reported 60/60, then the run timed out during a later shard. This is not a full-suite pass for RC47.08. RC47.06's 438/438 full regression remains historical evidence for the previous test baseline.
- `npm ci` timed out in the packaging environment, so no fresh React build was performed here; the already built and user-tested React bundle was preserved unchanged.
- Docker Engine is unavailable in the packaging environment; no local image build/runtime claim is made.
- Hosted CI/CD was not triggered from this environment.
- No public staging origin was supplied; no public deployment or staging acceptance is claimed.
- Premium artwork has prior offline fixture renders 3/3, but final human visual sign-off remains pending.

## Release gate status

Two of six priority acceptance gates are now passed: live React browser gameplay (5/15 players) and 125-match SQLite endurance. Four remain open: final visual/artwork sign-off, Docker runtime, hosted CI execution, and public HTTPS staging. Production remains **NO-GO** pending those gates and independent security review/formal sign-off.

## Phase progress (evidence-based scope)

- F01 Game Development: 100% of the frozen implementation inventory (3/3) is closed; no feature expansion planned. This is not a claim that all product acceptance is complete.
- F02 Stabilization: 2/4 release acceptance items passed for this checkpoint (live browser 5/15 and 125-match endurance); full regression was not freshly completed in the packaging environment and final visual sign-off remains open (50%).
- F03 Production: 0/4 gates passed (Docker runtime, hosted CI execution, public HTTPS staging, independent security/formal sign-off) (0%).
- Overall priority release acceptance: 2/6 gates passed (33.3%). Previous 99% phase figures are historical planning estimates and are retired as current completion metrics.
