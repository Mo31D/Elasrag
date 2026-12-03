# Feature inventory

Status definitions: **IMPLEMENTED AND VERIFIED** means exercised in this audit; **IMPLEMENTED BUT UNVERIFIED** means source and UI exist but no completed interaction test; **PARTIALLY IMPLEMENTED** means some flow or data is incomplete; **EXPERIMENTAL** denotes prototype behaviour; **BROKEN** requires reproduced failure; **PLANNED** and **DEFERRED** are future work. Automated tests alone do not verify the full player journey.

| Feature | Status | Activation, source and evidence / next step |
| --- | --- | --- |
| Free Roam at Waterhead | IMPLEMENTED AND VERIFIED | Select “Windermere Free Roam”, then “Explore freely”. Local software-rendered Chromium entered the Waterhead Pier scene on 2 Dec 2026. `App.tsx`, `LakelandEngine.ts`, `ExploreHUD.tsx`. Test extended movement and camera flows. |
| Weather presets | IMPLEMENTED BUT UNVERIFIED | Select Clear, Overcast, Fell Mist, Lake Rain, Sunset or Night on title screen. `TitleScreen.tsx`, `atmosphere.ts`. Compare in-game transitions. |
| Walking pace, jumping and flight | PARTIALLY IMPLEMENTED | HUD or keyboard controls after Free Roam. `ExploreHUD.tsx`, `exploreControls.ts`, `flightRig.test.ts`. Automated smoke verified pace labels, flight controls and landing in a test build; full keyboard and repeated transition playthrough remains. |
| World map and fast travel | PARTIALLY IMPLEMENTED | Map button in Free Roam. A normal Free Roam route to Lakeside Picnic and its arrival were browser verified; the V74 local marker selection regression is [documented](evidence/2026-12-02/LW-006/README.md). `InteractiveMapModal.tsx`, `AmblesideMap.tsx`, `MapTools.tsx`, `mapTravel.ts`. Other destinations and ground contact still need field and browser review. |
| 3D visitor guide and route sharing | PARTIALLY IMPLEMENTED | Guide button or in-world navigation. `GuideOverlay.tsx`, `guideRouting.ts`; smoke exercised a route preview and return in a test build. Share parsing has a unit test; real-world access remains unverified. |
| Lakeside Picnic business profile | PARTIALLY IMPLEMENTED | Select shop building or nearby information button. `BusinessPanel.tsx`, `businessProfiles.ts`. Smoke exercised panel, menu, simulated purchase and seat from a test position; normal building selection remains unverified. Displayed prices, address and shop history were checked on 2 Dec 2026 against the [official menu](https://www.lakesidepicnic.co.uk/menu.html) and [shop story](https://www.lakesidepicnic.co.uk/about.html); availability can change. |
| Boats, rowing, steamers and parasailing | PARTIALLY IMPLEMENTED | Waterfront interactions. `rowBoats.ts`, `boatAttendant.ts`, `parasailVisual.ts`, `waterNavigation.ts`. Smoke exercised test-position steamer helm, stop, passenger and exit; normal boarding, rowing and parasailing remain unverified. Parasailing is fictional gameplay. |
| Animals and bird perspectives | IMPLEMENTED BUT UNVERIFIED | In-world animal interactions and character switch. `animalPlayer.ts`, `animalMotion.ts`. Verify specific species and transitions. |
| Vehicles and buses | IMPLEMENTED BUT UNVERIFIED | Road interactions. `busMotion.ts`, `LakelandEngine.ts`. Test driving, traffic side, camera and exit. |
| Arcade sprint routes | PARTIALLY IMPLEMENTED | Choose route on title screen. `routes.ts`, `rules.ts`. Smoke launched seven mapped routes and repeated one; completion and interruption remain unverified. |
| Business accounts, booking, verified live listings | PLANNED | No account or transaction backend. Require consent, data governance and partner agreements before implementation. |

Consult [QA matrix](QA_TEST_MATRIX.md) before claiming a player-facing feature works. Source file names are starting points, not proof of complete behaviour.

V76 appearance evidence covers the guide route in both cameras and the revised walker, dog, sheep and waterfowl rigs. See [visual comparisons and scope](evidence/2026-12-03/V76/README.md).
