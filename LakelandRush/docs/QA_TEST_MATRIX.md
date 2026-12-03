# QA test matrix · 2 December 2026

Test environment: Debian cloud, Node 24.22.3, Chromium headless at 1280 × 800 using software WebGL (`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`). This is browser automation, not physical-device testing. Public Cloud Chrome failed to create a WebGL context, including its compatibility mode.

| Scenario | Result | Evidence / limit |
| --- | --- | --- |
| Public URL loads title UI | Pass | Public browser showed V71 title and mode buttons at the production URL. |
| Public Free Roam renders | Blocked | WebGL context error in Cloud Chrome; `?safe=1` did not recover. |
| Local Free Roam starts | Pass | Clicked Free Roam and Explore freely; Waterhead Pier, player, road, buildings, lake and HUD rendered. `/tmp/lakeland-before.png` was a local working screenshot, not repository evidence. |
| Business panel, menu, simulated ice cream purchase, seating and backpack | Pass in test build | Existing mobile smoke exercised these with `VITE_ENABLE_CRUISE_TEST=1` and its `leisure-test` entry. This is an automated fixture, not an ordinary visitor journey. |
| Guide, route preview and return to player | Pass in test build | Existing smoke selected Lakeside Picnic to Bridge House, previewed, paused and closed the guide. Real-world pedestrian access remains unverified. |
| Arcade routes and steamer | Pass in test build | Seven mapped race launches, repeated launch, flight landing, steamer helm, stop, passenger and exit passed in smoke. Route completion and normal waterfront boarding were not covered. |
| Weather, other boats, animals, traffic and all geographic locations | Unverified | Source and unit tests inspected; no complete runtime journey exercised here. |
| Phone and tablet sized Chromium emulation | Pass for scripted controls | Smoke covered title scroll, joystick, pace, camera gesture and flight controls. No physical devices or Safari/WebKit session used. |

The test-enabled production build and full `CRUISE_SMOKE=1` script passed on 2 December 2026. Its telemetry reported startup ready in 5,907 ms in that run; this is neither a controlled cold-cache benchmark nor a physical-device result. The initial attempt against a normal build timed out waiting for the test-only business position; rebuilding with the workflow's required flag resolved the setup error. External Google Fonts failed certificate validation in this cloud environment; the scripted gameplay checks still passed.

## Continued audit, 2 December 2026

In an ordinary Free Roam URL, the player selected Lakeside Picnic in the map destination list and used Fast travel. The arrival placed the player near the shop with the business information button visible. In V72 the waypoint obscured that button and a normal click timed out. The V73 candidate separated the controls; a normal click opened the business panel. The project's 390 × 650 mobile smoke now sets a shop waypoint before opening the panel and passes the same interaction. A deliberately failed remote photograph request displayed the new fallback. The 39 Node tests, TypeScript check and normal production build passed. No physical device was used. Nearby SVG map pins still overlap at the default zoom; the text destination list works.

Evidence review found an intermittently blank Waterhead Inn screenshot in a passing V73 smoke run. An isolated test of the same viewpoint rendered a detailed scene. The smoke check now waits for a rendered frame after viewport resizing and rejects a blank landmark image; the prior log's “rendered” claim should not be read as visual proof for that capture.

The strengthened full smoke completed locally. Its Inn capture needed two attempts and produced a 721,751-byte PNG; Hills needed one attempt and produced a 527,512-byte PNG. Both were visually inspected. The earlier black Inn image was 29 KB. The file-size threshold is scoped to these fixed daylight viewpoints and is a guard against empty frames, not a general image-quality metric. The finding concerns the test capture timing; an ordinary visitor's long-session visual behaviour remains unmeasured.

The [V73 QA follow-up workflow](https://github.com/Mo31D/Elasrag/actions/runs/46931553577) passed, and the Pages API reported source commit `36c4545` built. No generated application asset changed in that test-only follow-up.

For V74, the smoke tapped the visible centre of the Lakeside Picnic marker with Chromium touch emulation at the default local-map zoom, verified the selection card, and checked a zero-detail assistive click on Bridge House. The full 390 × 650 Chromium smoke passed, including map zoom, waypoint and fast travel. The [screenshot](evidence/2026-12-02/LW-006/README.md) records the selection. The normal build, TypeScript check and 39 Node tests also passed. No physical touchscreen, Safari or WebKit run was available. The unchanged gameplay renderer telemetry at the sampled smoke point was 178 draw calls, 1,136,729 triangles and 29 textures; these are not a controlled before-and-after performance comparison.

V74 source `1aa3e91` passed the [publication](https://github.com/Mo31D/Elasrag/actions/runs/46932939607) and [independent mobile smoke](https://github.com/Mo31D/Elasrag/actions/runs/46932939549) workflows. The generated commit `e1dae49` passed [Pages deployment](https://github.com/Mo31D/Elasrag/actions/runs/46933112604); the Pages API reported it built and the public page served `index-BCOicC-w.js` with HTTP 200. This verifies publication of the tested code, not live gameplay in the WebGL-limited Cloud Chrome session.

For each future feature test, record location, input sequence, expected and observed state, browser, viewport, frame and network evidence where relevant, plus a capture path. Repeated use, cancellation and transitions back to walking remain high value coverage.

## V75 startup investigation

The player reported a long wait and a white screen. Their browser and device were unknown. On 2 December the V74 public URL redirected to www.elasrag.com. A fresh 390 × 844 Chromium session with software WebGL entered ordinary Free Roam in 10.95 seconds. After holding W, the position on the local map changed from (86.2, −235) to (86.74, −236.08). This single run does not measure typical startup time. The isolated browser allowed the cloud proxy certificate for this diagnostic. A separate curl request validated TLS using the environment trust store.

Three independent browser fault tests on that same deployed version left the React root empty: aborting the entry bundle, denying the localStorage getter, and holding the optional Google Fonts stylesheet pending for ten seconds. These are reproducible causes of a blank startup. The original player's cause is unknown.

The V75 regression aborts the entry script once, activates the HTML retry button and enters Free Roam on the next request with the localStorage getter throwing and the font stylesheet still pending. Run the usual mobile smoke against the workflow build to repeat it.

## V76 route and character rendering

An ordinary Chromium Free Roam playthrough calculated a 164 m walk to Lakeside Picnic, opened the route overview, used Follow and returned to the playable HUD. See the [matched ground and overhead captures and model comparisons](evidence/2026-12-03/V76/README.md). The TypeScript check, 39 Node tests, production build and full flagged Chromium mobile smoke passed. The latter exercised the guide preview, human flight and landing, seating and equipment interactions. Controlled model views exercised the animal pose functions. Individual wildlife journeys on physical devices remain outstanding.

V76 public Chromium repeated the 164 m guide and Follow flow on 3 December. In a separate local development session the test harness placed the player beside a spawned swan, mallard, dog and sheep and preselected each one. It switched into each animal, pressed the bird take-off/land or animal feed/graze control as applicable and returned to the human HUD. Natural discovery, selection by touch and extended animal journeys remain unverified. A second attempt to collect settled-camera images stopped after the two birds when the local development page lost its injected fixture during the dog scenario. The comparison sheets above use the independent model inspection scene.
