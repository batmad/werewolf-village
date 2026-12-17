# RC47.04 — Locked dependency integration / feature freeze candidate

- User supplied RC47.03 package-lock.json; SHA-256 matched CMD output 6210cf6ce5230a2c13eb196e39d0e0e1b75806b49012ab390fe3e746daf33846. User reported npm ci added 6 packages, all four direct dependencies installed, esbuild executable 0.27.2 and lock verifier passed on Windows. Source commit was all zeros; provenance remains unverified.
- Integrated real lockfile; changed only root release identity to RC47.04, retaining every dependency entry. Local RC47.04 lock verifier passed (31 packages). Added npm run build to verify lock, compile TypeScript and bundle React; hosted browser workflows use this build command. Docker retains explicit equivalent sequence. No new gameplay or artwork changes.
- Fixed RC47.00 three-item implementation inventory now 3/3 (100%), previously 2/3. Historical whole-project estimates F01 99%, F02 local 100%, F03 98%, overall 99% remain unchanged; not measured acceptance. Formal gates 0/6, production NO-GO.
- Application tests, compilation, React bundle execution, Docker and deployment not performed in this batch. Next: in extracted project run npm ci --no-audit --no-fund then npm run build; collect output. Review React runtime parity, artwork, endurance, Docker, hosted CI and staging before stable release. No new feature expansion.

