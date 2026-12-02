# Lakeland World: browser project master report

Audit started 2 December 2026 from `main` at `c6a2e7f58bc83f6836fe0abf38fb78b2b6f2e82d` (V71). This report concerns the React, TypeScript, Three.js and Vite browser product, technically named LakelandRush. It does not describe or govern the independent Unity track.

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

See [roadmap](PRODUCT_ROADMAP.md), [performance](PERFORMANCE_BASELINE.md) and [media readiness](MEDIA_READINESS.md). The current deployment is `https://elasrag.com/LakelandRush/`; the last independently confirmed deployed code at audit start was V71. Update this line only after checking the new live application.
