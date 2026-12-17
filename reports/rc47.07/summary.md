# RC47.07 — Offline visual review and partial SQLite endurance

- Baseline RC47.06: full regression 438/438 on pre-bump RC47.05 with corrected tests, retained as historical evidence; not rerun in this batch.
- Chromium offline fixture rendering passed 3/3 (day, night, hall); screenshots visually inspected. No live React browser or premium artwork sign-off. One fixture player label is clipped at the upper viewport edge; review live camera behavior before any change.
- SQLite endurance on RC47.06: one of two requested matches completed in 30.847 seconds, five persistent sessions, SSE packets 6/7/7/6/7, post-GC heap drift +0.38 MiB, peak sampled RSS 40.8125 MiB. Tool execution interrupted before final report; formal 125-match / 60-minute gate not met. Partial evidence retained.
- Added Windows local acceptance launcher deploy/acceptance-local.cmd (not executed on Windows here). Requires Python Playwright and installed Chromium. Executes required React five- and fifteen-player browser tests followed by 125-match SQLite endurance and verification. Stops on first failure. No Docker/hosted/public staging evidence. No gameplay, React bundle or artwork modifications. Version metadata updated; frozen checksums refreshed.
- Historical F01 99%, F02 local 100%, F03 98%, overall 99%; formal gates 0/6; production NO-GO. Next use authorized Windows runner for browser and long endurance; review visual screenshots and run Docker/hosted/staging separately.

- Preflight initially 31/32 due to stale README version, corrected before final packaging.
