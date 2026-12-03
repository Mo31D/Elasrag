# Lakeland World: browser project master report

Audit started 2 December 2026 from `main` at `c6a2e7f58bc83f6836fe0abf38fb78b2b6f2e82d` (V71). V72 source is `4d78755318139f9bfbd12e4c38479d6cb23760ff`, with Pages generated commit `2a4a9c706b84ec74f094aa5f3988976428977587`. V73 source is `48f53c372e326dbbde9c0b6f0fcd82daea69cdd3`, with Pages generated commit `da0460815848268b9337cbfb846e2f140615b7e2`. V74 source is `1aa3e9130b398080c2dae269c53c808a2864bb62`, with Pages generated commit `e1dae49a9286a33b30694a8a1915f1c2e680ed94`. This report concerns the React, TypeScript, Three.js and Vite browser product, technically named LakelandRush. It does not describe or govern the independent Unity track.

**V76 is live as of 3 December 2026.** The public build entered Windermere Free Roam, calculated a 164 m walking route to Lakeside Picnic and returned to play through Follow. The revised hiker and wildlife models use original geometry. [Visual comparisons, release checks and performance measurements](evidence/2026-12-03/V76/README.md).

**V75 startup and recovery, 2 December 2026.** The [source](https://github.com/Mo31D/Elasrag/commit/578ef4063d999846078b66aba7aeabc7631abfae) and [generated Pages files](https://github.com/Mo31D/Elasrag/commit/1c432d4256fc18d9612a94e9a0e0653f00ff9486) were deployed. Ordinary Free Roam and joystick movement were exercised on the public URL, as was recovery from a failed entry download. See [startup evidence and limitations](evidence/2026-12-02/LW-010/README.md).

## Purpose and state

Lakeland World is an early interactive 3D prototype of parts of the Lake District. It combines free exploration, arcade activities, approximate geography, visitor routing and a first local business profile. Its aim is to inspire physical visits and offer an accessible way to explore the region. It is not a surveyed digital twin, authoritative route planner or commercial booking service.

The detailed [feature inventory](FEATURE_INVENTORY.md) separates implemented systems from browser verified behaviour. The [QA matrix](QA_TEST_MATRIX.md) records the limited playthrough completed during this audit; features not exercised remain unverified. The [issue register](ISSUE_REGISTER.md) is the active defect source. Legacy `DEVELOPMENT_STATUS.md` has stale branch and verification descriptions; this document takes precedence for current release state.

## Architecture and world

`src/App.tsx` coordinates React screens and the engine. `src/engine/LakelandEngine.ts` drives Three.js rendering and player interaction; adjacent engine modules build terrain, mapped roads, buildings, water, weather, animals and leisure activities. `src/geo` handles projection, mapped features, routing and travel. `src/data` contains navigation and profile records. `src/components` provides title, HUD, map, guide, business and settings interfaces. `src/game` contains gameplay logic. `regions/` and `public/` supply world and media assets. This architecture keeps most geometry and control logic outside React.

Mapped footprints, roads and shoreline data come from documented sources including OpenStreetMap; local terrain uses Environment Agency elevation in the priority area. Many facades, roof forms, heights, vegetation and public space details are approximations. See the geographic and licensing documents linked from the [index](README.md). The current priority scene is Waterhead to Ambleside; regional coverage uses coarser assets and should not be described as equally detailed.

## Building and releasing

Use Node 24 and Bun 1.4.5. Run `bun install --frozen-lockfile`, `npm run lint`, `node --import tsx --test src/{geo,game}/*.test.ts`, and `npm run build -- --base=/LakelandRush/`. Run the browser regression in `scripts/mobile-smoke.mjs` as configured in the Pages workflow. For local play use `npm run dev`, then choose Windermere Free Roam. Software WebGL may be needed on virtualised Chromium. A browser without a WebGL context cannot play the game.

The Pages workflow builds and tests source pushes to `main`, then stages only generated `LakelandRush/index.html`, `assets/`, and `regions/`. Do not edit those generated files manually. A passing source commit alone is not proof of production release: check the workflow, generated commit and live URL separately.

## Current priorities

1. Preserve startup and mobile performance, establish reproducible frame and memory measurements on actual devices.
2. Validate Waterhead and Ambleside geographic appearance against licensed, current reference images and local review.
3. Exercise boat, traffic, animal, route and business flows end to end in a WebGL capable browser; resolve the resulting high severity defects.
4. Verify commercial profile facts and route access before wider publicity.

See [roadmap](PRODUCT_ROADMAP.md), [performance](PERFORMANCE_BASELINE.md) and [media readiness](MEDIA_READINESS.md). The [V72 Pages workflow](https://github.com/Mo31D/Elasrag/actions/runs/46874205779) succeeded, and the Pages API reported commit `2a4a9c7` built at 11:49 UTC on 2 December 2026. The live `https://elasrag.com/LakelandRush/` HTML then served the new title and asset hash `index-Bt6DrDLe.js`; Cloud Chrome displayed the new title screen. Its WebGL context remained unavailable, so live gameplay on that browser was not verified. Local production Chromium with software WebGL entered Free Roam and passed the project smoke test.

The [V73 Pages workflow](https://github.com/Mo31D/Elasrag/actions/runs/46929606998) succeeded. The Pages API reported generated commit `da04608` built on 2 December 2026. The public URL returned `index-B1IYXoVb.js`, and the served asset contains the corrected waypoint position and photograph fallback. An ordinary local Free Roam route from the map to Lakeside Picnic verified that the previously blocked information button opens the profile. The Cloud Chrome WebGL limitation still prevents an equivalent live gameplay check on that browser.

The [V74 publication workflow](https://github.com/Mo31D/Elasrag/actions/runs/46932939607), [independent mobile smoke](https://github.com/Mo31D/Elasrag/actions/runs/46932939549) and [Pages deployment](https://github.com/Mo31D/Elasrag/actions/runs/46933112604) all succeeded. The Pages API reported `e1dae49` built on 2 December 2026. The public HTML served `index-BCOicC-w.js`; that asset returned HTTP 200 and contained the new marker selection attributes. Local Chromium touch emulation verified that tapping the visible Lakeside Picnic marker selected that shop despite overlapping hit areas. A physical touchscreen and live WebGL playthrough remain unverified. The map's default mobile view is still visually narrow ([LW-009](ISSUE_REGISTER.md)).
