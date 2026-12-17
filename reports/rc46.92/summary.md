# RC46.92 — Shell rendering and title artwork (implementation only)
- Added react/shell.jsx: one-time React rendering for entry form, chat composer and game controls, mounted before native controller listeners. Existing IDs, form semantics and input values retained; controller still owns live state. Canvas and other static UI remain legacy.
- Browser acceptance now requires React markers on all three shell surfaces. No test, build, compilation or deployment executed per development-first instruction.
- Enhanced Ravenwood title SVG with atmospheric details; no collision changes; visual review deferred.
- Expanded source inventory (nine equal-weight surfaces, retrospectively defined): RC46.91 6/9 (66.67%), RC46.92 9/9 (100%). Prior 6/6 metric was narrower. This is implementation presence, not full React migration or production readiness. Historical F01 99%, F02 100% local, F03 98%, overall 99% unchanged; acceptance 0/6, NO-GO.
- Outstanding: remaining static UI and controller ownership migration, artwork finalization, locked dependencies and React build, regression/endurance, Docker, hosted CI and staging.
