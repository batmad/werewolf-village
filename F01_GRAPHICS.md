# RC46.93 — UI rendering, session cleanup and world detail (implementation only)
- Continue RC46.92. Add React rendering for hero title, home feature badges and lobby heading. Expand the previous nine-surface inventory by three static surfaces: baseline 9/12, current 12/12. Equal-weight source-presence metric only; not whole-app migration. Existing controller continues to own transport, interactive state and shell control labels.
- Route timer, connection, ready and toast text through the HUD adapter. Roster now has synchronous rendering and explicit release/reset on session loss or exit; old function-style adapter remains supported. No server or game rule changes.
- Add cached transparent day/night paving inlays and fountain highlights over actual PNG assets or procedural fallback. Add narrow-screen layout CSS; collision geometry unchanged. No preview rendered.
- Extend future browser acceptance checks to three new shell surfaces, clock and connection. No tests, builds, compilation, runtime debugging or deployment executed, per development-first instruction.
- Historical F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; formal gates 0/6; NO-GO. Outstanding: React state ownership, locked dependency/build, artwork finalization and visual review, regression/endurance, Docker runtime, hosted CI and staging. No new production configuration in this batch.

## RC46.87 — verified local candidate

- Baseline RC46.86 retained. Added React 19 roster component, legacy roster adapter and optional esbuild bundle command. npm registry DNS EAI_AGAIN; no installed dependencies, lockfile or compiled React bundle. React browser parity not verified. Existing fallback is tested. Local React 16.0.0 was not used.
- Updated hall SVG generator and generated asset with window, heraldic and table detail; collision geometry unchanged. Chromium offline day/night/hall previews rendered successfully. Final visual acceptance remains pending.
- Endurance verifier now rejects >32 MiB retained post-GC heap growth or >384 MiB peak sampled RSS. These are provisional candidate engineering budgets, not leak certification.
- Full direct regression 432/432, 0 failed/cancelled/skipped/TODO, 32.600 s; focused 9/9 (subset); preflight 32/32; TypeScript and syntax checks passed. Offline Canvas renders 3/3. SQLite two-match attempt interrupted by execution limit after match 1/2, 31.197 s, 38 SSE packets across five players, +0.38 MiB post-GC heap drift; no final report. No 125-match endurance claim.
- Docker executable unavailable; no hosted CI run or authorized staging origin; live browser React/gameplay, physical devices, independent security review, visual sign-off remain pending. Production NO-GO. Six priority acceptances 0/6; formal phases 0/3. Historical planning estimates F01 99%, F02 local 100%, F03 98%, overall 99% unchanged; no justified completion increase. Fresh local verification coverage 3/6 using historical six-category rubric (regression, preflight, types passed; local HTTPS and mobile fixture not rerun; two-match incomplete). Offline art previews are separate from mobile layout fixture.
- Evidence: reports/rc46.87/ and previews/rc46.87/. Next: install pinned React dependencies in network-enabled environment, generate and commit lockfile, build and test actual bundle, migrate remaining UI, finish visual acceptance and hosted release workflow.

## RC46.68 — Plaza artwork refinement
Decorative day/night paving inlays, unchanged collision and gameplay. Offline Canvas previews generated; premium artwork acceptance remains open. Historical estimate 99%; formal acceptance 0/3; production NO-GO.
RC46.68 fresh evidence: 393/393 full regression, zero failures/cancellations/skips (32.979 s); asset tests 3/3 (subset); preflight 32/32; syntax and TypeScript passed. Offline Canvas day/night/hall screenshots in previews/rc46.68; no live browser acceptance. Reproduce paving from unmodified RC46.67 assets with deploy/polish-plaza.py. All external gates and React migration remain open.


# RC46.57 current status

RC46.57 current checkpoint: reduced-motion preference now suppresses decorative Canvas effects while preserving movement, resolution and frame budget. Two new tests. Full direct regression: 377/377, 0 failed/cancelled/skipped, 32.795 seconds; focused 17/17; preflight 32/32; offline Chromium layout 4/4; strict TypeScript and syntax passed. Evidence: reports/rc46.57/. Offline screenshots: previews/rc46.57/. No new premium artwork, React migration, live browser multiplayer, Docker, physical device or public staging acceptance. Historical 99% planning estimate retained, formal 0/3, production NO-GO.

# RC46.57 — Canvas reduced-motion accessibility

# RC45.36 — Baked window lighting

Ten ground-floor windows receive warm nighttime light spill and pane highlights, baked into day/night PNGs. Existing collision, roles, networking and renderer unchanged. Reproduce with `python deploy/polish-lighting.py <RC45.35 assets> public/assets`. Not premium visual acceptance. Prior entries below are historical.

# RC31 — Character costume differentiation

- Updated `deploy/create-character-atlas.py` and packaged `public/assets/characters.png`: mantle silhouettes, shoulder guards, long side locks, rear costume details and accessories. Original programmatic artwork; not premium artist acceptance. Atlas remains 768 × 576, 128 frames, eight cosmetic skins, four directions; no gameplay, collision or role changes.
- Syntax check passed; targeted asset/renderer tests 3/3; full regression 53/53 passed, 0 failed (30.716 s); local smoke 12/12 passed; offline Chromium day/night/hall fixture renders succeeded. Node.js 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining. No npm retest, framework migration, real browser multiplayer, physical device, Docker or hosting acceptance. Premium art still incomplete.

# RC30 — Village material and plaza palette redesign

- Added `deploy/redesign-village.py`, deterministic material palette zoning applied to RC29 day/night PNGs. Differentiates central plaza, avenues, borders and warm wall colors; retains collision, world geometry, character atlas, hall and gameplay. This is a palette polish, not an independently accepted premium artwork replacement.
- Reproduce from a separate RC29 asset directory: `python deploy/redesign-village.py /path/to/rc29/public/assets public/assets`. Do not use already modified RC30 assets as input.
- Syntax check passed; offline Chromium day/night/hall fixture rendering passed; targeted tests 6/6; full regression 53/53 passed (30.900 s); local smoke 12/12 passed on Node.js 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates; 0/3 accepted, 3 remaining. No framework migration, npm connectivity retest, live browser multiplayer, physical device, Docker build or hosting acceptance.

# RC29 — Village Hall artwork redesign

- Replaced hall SVG with original deterministic layered artwork: masonry, timber floor, leaded windows, banners, hearth, rug, furniture, props and warm localized lighting. Source generator: `python deploy/create-hall-art.py`. Existing world size, furniture collision footprints, server logic and gameplay unchanged. The art is programmatically authored, not a professional artist acceptance result.
- Offline Chromium hall, day and night fixture rendering succeeded. Updated hall preview in `previews/hall-gameplay.png`. Targeted asset and interior tests 6/6; syntax passed; full regression 53/53 passed (30.707 s); local smoke 12/12 passed on Node 22.16.0.
- F01 45%, F02 42%, F03 20% carried estimates, 0/3 accepted and 3 remaining. No framework migration or npm connectivity retest; no live browser multiplayer, physical device, Docker or hosting acceptance. Outdoor and character artwork unchanged.

# RC12 / F01 graphics increment 3

- Updated chibi head silhouette, hair, face and cosmetic accessories; eight outfits, four directions and four animation frames per direction retained.
- Added decorative dormer windows and hall clock. No changes to collision, gameplay or networking.
- npm run check passed; npm test passed 30/30, 0 failures, 30.971 seconds. Landing-page version label updated separately.
- Chromium offline fixture rendering succeeded for day and night; see previews/day.png and previews/night.png. Not live browser multiplayer acceptance.
- F01 remains partial: procedural graphics, no premium asset pack or interiors. F02–F05 remain open. No npm connectivity retest or framework migration this increment. Physical device and hosting testing pending.
- Private staging only. Start with npm start.

---

# F01 graphics increment 2 — v1.0.0-rc.11

- Added cached roof tile details, shutter trim, flower boxes, public hall banners, clustered wildflowers and character costume/hair accents.
- Preserved world coordinates, collision, network protocol, and 128-frame atlas. Decorations are noninteractive.
- Actual offline Chromium rendering with fixture players, day and night; not live multiplayer or full UI acceptance.
- Syntax checks passed; full regression 30/30 passed (30.695 s), before version-only metadata update.
- F01 remains incomplete: procedural art still does not meet premium target, and building interiors are absent. No framework migration or npm connectivity retest in this increment. F02–F05 remain open.
- Private staging only; run npm start. Physical devices and hosting not validated.

---

# F01 graphics increment — v1.0.0-rc.10

- Irregular rounded cobblestones with highlights and mortar; denser grass textures; foliage details; wood grain, door planks and window highlights; fountain reflections; four decorative planters; revised night tint.
- Refined character shading and outfit detail, preserving the 128-frame atlas and existing role privacy.
- No gameplay, networking, or collision changes. New planters are decorative.
- Actual Chromium Canvas rendering with five fixture players in day/night phases, using injected local source rather than a live HTTP navigation. Screenshots show renderer only, not complete UI or live multiplayer.
- `npm run check` passed; `npm test` passed 30/30 (30.617 s), before version-only metadata updates.
- Chromium navigation to localhost was blocked (`ERR_BLOCKED_BY_ADMINISTRATOR`). No physical mobile/hosting acceptance.
- F01 remains partial: art is still procedural; no separate premium art pack or interiors. F02–F05 remain open. No framework migration attempted this turn.

## RC13 — Replaceable raster assets
See PROGRESS.md. Existing artwork exported to PNG and integrated with fallback; visual quality unchanged.
