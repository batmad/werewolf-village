# Werewolf Village RC47.14 — Consolidated Release Hardening

## Why this is a substantive batch
This release candidate combines staging transport hardening, fail-closed release evidence validation, and a parallel hosted regression matrix. It does not add gameplay features or rebuild the React bundle.

## Implemented
1. **Staging DNS-rebinding mitigation**
   - Validate every DNS answer and reject mixed/private/reserved addresses.
   - Pin the validated public IP answers into the actual HTTPS TLS socket lookup.
   - Keep TLS certificate validation enabled and SNI bound to the allowlisted hostname.
   - Do not follow redirects; cap each response body at 64 KiB; enforce request timeout.
2. **Fail-closed evidence aggregation**
   - Record acceptance and endurance upstream job outcomes before indexing.
   - Reject non-success upstream jobs.
   - Reject an empty collection, missing artifacts, or empty required artifact folders.
   - Require preflight, six regression shard artifacts, 5-player and 15-player browser evidence, Docker diagnostics, local HTTPS evidence, and endurance evidence.
3. **Parallel hosted regression**
   - The reusable acceptance workflow now executes six independent regression shards as a GitHub Actions matrix.
   - Each shard uploads a separate required artifact; missing logs fail the job.
   - This avoids depending on the serial local `npm test` aggregator for hosted release acceptance.
4. **Browser test harness reliability**
   - The local production acceptance test strips ANSI control sequences before parsing the server's dynamic port announcement.

## Verification in the packaging environment
- `node deploy/verify-lock.mjs`: PASS, 31 packages.
- `node deploy/verify-frozen-build.mjs`: PASS, 61/61 frozen files.
- `npm run check`: PASS.
- `npm run preflight`: PASS, 32/32.
- Focused release/security/CI/runtime tests: PASS, 41/41.
- Six isolated regression shards: PASS, 459/459 tests, zero failures/cancellations/skips/todo.
  - Shard 1: 82/82
  - Shard 2: 104/104
  - Shard 3: 68/68
  - Shard 4: 75/75
  - Shard 5: 45/45
  - Shard 6: 85/85
- GitHub workflow YAML parsing: PASS, 5/5.

The 459 regression tests were executed as six individual shard runs. The legacy serial `npm test` aggregator did not complete within this environment's execution window. The hosted acceptance workflow now uses the six-shard matrix directly, and each shard has independent passing evidence.

## External acceptance still open
- Docker acceptance was reported complete by the user, but its logs and `artifacts/docker-local` have not been supplied for independent review.
- Hosted GitHub Actions has not yet run against the authorized repository and exact commit.
- Public HTTPS staging has not been deployed or contacted.
- Human visual sign-off and independent security review remain outstanding.

## Release decision
**NO-GO for production.** The source-level release gates are stronger and local automated regression is green, but external runtime/deployment/security acceptance is not yet evidenced.
