# RC47.02 — Locked toolchain closure (implementation only)

- Pin TypeScript 5.8.3 in devDependencies; hosted compilation now uses npm ci and npm run build:types instead of an independent npm exec download. Add lock verifier enforcing release identity, exact direct versions and registry integrity metadata. Integrate verifier into Docker, browser CI and lock generation workflow; adapt existing CI contract tests without executing them.
- Registry DNS probe failed (curl exit 6). Actual package-lock.json remains missing; no synthetic lockfile or hosted execution. Verifier checks metadata, not authenticity or runtime correctness; npm ci must still succeed. No application testing, compilation, bundling or deployment executed.
- Fixed RC47.00 remaining-task inventory stays 2/3 (66.67%); lockfile outstanding. Historical F01 99%, F02 local 100%, F03 98%, overall 99%; formal acceptance 0/6. Do not add features to avoid this external blocker. Next: run dependency-lock workflow on RC47.02 source, retrieve and review artifact, commit matching lockfile, then consolidated testing when authorized. No further source changes required solely to retry registry access.

Changed implementation files:
- project/package.json
- project/deploy/verify-lock.mjs
- project/.github/workflows/ci.yml
- project/.github/workflows/acceptance.yml
- project/Dockerfile
- project/.github/workflows/dependency-lock.yml
- project/tests/ci-pipeline.test.js
- project/public/index.html
