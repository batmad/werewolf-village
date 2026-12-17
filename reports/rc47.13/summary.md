# Werewolf Village RC47.13 — Hosted CI Evidence Aggregation

## Scope
No gameplay, React bundle, or artwork changes. Feature scope remains frozen.

## Implemented
- Added `deploy/create-evidence-index.mjs` to index collected workflow artifacts by relative path, byte size, and SHA-256.
- The index records GitHub source commit, repository, workflow, run ID/attempt, ref, event, package version, package-lock hash, and frozen-manifest hash.
- Added a release-candidate `evidence` job that downloads artifacts from acceptance and endurance reusable workflows, creates the evidence index, and uploads the index plus collected evidence.
- Staging now requires successful acceptance, endurance, and evidence jobs before read-only HTTPS checks can run.
- Updated package and lock release identity to `1.0.0-rc.47.13`; dependency versions remain unchanged.

## Verification completed in packaging environment
- `npm run check`: PASS.
- `npm run preflight`: 32/32 PASS.
- `node deploy/verify-lock.mjs`: PASS, 31 packages.
- `node deploy/verify-frozen-build.mjs`: PASS, 60/60 file hashes.
- Focused workflow/evidence tests: 21/21 PASS.
- GitHub workflow YAML parsing: 3/3 PASS.

## Incomplete / external
- Full `npm test` attempt was interrupted by the packaging execution time limit after shard 1 completed 79/79; shard 2 did not finish within the available execution window. This is not a full regression pass.
- Docker acceptance was reported complete by the user, but logs and `artifacts/docker-local` have not been supplied for independent review.
- Hosted GitHub Actions has not been executed against an authorized repository/commit.
- Public staging has not been contacted or deployed.

## Release decision
Production remains **NO-GO**. The evidence index improves traceability but does not prove test truth, independent source authorship, or deployment by itself.
