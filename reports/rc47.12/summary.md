# RC47.12 — Staging acceptance origin and DNS hardening

## Change
- Require the supplied staging origin to exactly match the `STAGING_ORIGIN` variable configured in the GitHub `staging` environment.
- Reject missing/mismatched allowlists, credentials, URL paths, query strings, fragments, IP literals, and reserved local/test hostnames.
- Resolve the allowlisted hostname before any HTTP request and reject DNS answers containing private, loopback, link-local, multicast, documentation, or mixed public/private addresses.
- Continue to reject redirects and keep probes read-only: liveness, readiness, release identity, security headers, and method restriction.
- No gameplay, React source, bundle, or artwork changes. Dependency versions unchanged.

## Verification
- `node --test tests/staging-acceptance.test.js tests/ci-pipeline.test.js`: **27/27 passed**.
- Includes exact origin allowlist, missing allowlist, mismatched origin, private DNS, mixed DNS, wrong release, redirect policy and read-only response contracts.
- Lock verification, frozen artifact verification, syntax check, release preflight, production environment preflight, YAML parsing and focused tests passed. Full six-shard regression was attempted but did not complete within the packaging execution window; no new aggregate full-regression pass is claimed.

## Not executed
- No Docker engine/runtime in packaging environment.
- No authorized Git remote or hosted GitHub Actions execution.
- No public staging origin or deployment credentials supplied.
- No human visual sign-off or independent security review.

Production remains **NO-GO**.
