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

For each future feature test, record location, input sequence, expected and observed state, browser, viewport, frame and network evidence where relevant, plus a capture path. Repeated use, cancellation and transitions back to walking remain high value coverage.
