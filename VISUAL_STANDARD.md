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

---

# Visual standard
Target: detailed medieval pixel-art RPG, warm village by day and mysterious blue night, consistent 32/48px tiles, four-direction sprite animation, polished dark/gold interface, mobile landscape, 30–60 FPS target subject to measurement. Role appearance must not reveal identity. Private skill effects only. Current Canvas art is a procedural prototype and not the target quality; replace with coherent licensed or original assets and verify in actual browser. Concept art is not a tilemap or usable sprite atlas.

- v0.7.0: incremental procedural environment and UI refinements; not accepted against target concept art.


## RC6 — 2026-12-04
Added persistent local graphics quality settings: Low (0.75 DPR cap, 30 FPS scheduling target, no decorative particles or animated fountain highlights), Medium (1 DPR cap, 60 FPS scheduling target), High (1.5 DPR cap, 60 FPS scheduling target). Character interpolation uses elapsed time. Keyboard movement excludes focused form controls. Medium is default. These settings do not alter server gameplay. Syntax checks passed; full regression 26/26 passed in 30.608 s (Node v22.16.0). Actual browser FPS and device UI are not measured. npm ping still EAI_AGAIN; framework migration and premium world assets remain incomplete. Staging only.
