# RC47.00 — Feature freeze candidate (implementation only)

- Centralized lobby, settings, private notice, action panel and toast visibility in shared game-session store. React subscribes to scalar selectors, retaining existing native focus and transport handlers; fallback uses the same projection. Session cleanup clears snapshot and panel visibility. No runtime verification.
- Added cached pavement engraving details for day/night and keyboard focus/touch-target CSS. No collision changes or new gameplay features. Premium art sign-off remains pending.
- Added manually dispatched read-only GitHub dependency-lock workflow producing a lock candidate with source commit and SHA256 checksums. It does not deploy, modify the repository, or certify reproducibility. Actual lockfile remains blocked: npm registry DNS EAI_AGAIN. Review and commit the generated lock, then switch Docker and CI to npm ci before production acceptance.
- Feature freeze candidate scope: panel state, decorative art, accessibility and lock-generation workflow implemented; actual lockfile missing. No testing, compilation, React build, visual review or deployment performed as requested. Historical F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; formal gates 0/6, NO-GO. No claim of full migration or 100% development.
- Next: obtain actual lockfile, review remaining UI ownership (including save button and chat visibility), then consolidate build and acceptance after user-authorized testing. Preserve server authority and Canvas services.

