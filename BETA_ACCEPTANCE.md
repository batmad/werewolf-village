# Werewolf Village — RC46.41 — BETA_ACCEPTANCE

Current candidate: `1.0.0-rc.46.41`.

## Changes
- Extracted chat panel behavior into typed `src/chat-panel.ts` and generated `public/chat-panel.js`.
- Controller handles accessible toggle state, safe chat rendering, channel prefixes, auto-scroll, submission, duplicate-send guard and listener cleanup.
- Blank messages are ignored; drafts remain after failed sends and clear after success.
- Five focused chat panel tests passed.
- This is incremental modularization; React migration remains outstanding.

## Verified evidence
- Regression: 360/360 test cases across 93 test files; zero failures, cancellations or skips. Shard 3's aggregate runner stalled; all files assigned to that shard passed individually.
- Chat panel tests: 5/5.
- Release preflight: 32/32.
- Strict TypeScript build and JavaScript syntax checks passed.
- Production SQLite runtime: smoke 18/18, HTTP 10/10, gameplay 5/5 at 15 players.
- Graceful SIGTERM and persistent SQLite verified.
- Active-load smoke 2/2 across JSON and SQLite, each backend 3 rooms × 10 players.
- Production environment preflight and systemd verification passed.

## Remaining acceptance
React migration/final visual acceptance, hosted CI/browser, Docker/Compose target runtime, public HTTPS staging, physical devices, sustained external soak, independent security review and formal production sign-off remain outstanding. RC46.41 is not production v1.0.0.
