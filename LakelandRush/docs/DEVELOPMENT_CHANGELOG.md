# Browser development changelog

## Wildlife rebuild · candidate, not deployed

- Replaced the browser's mallards, mute swans, Herdwick sheep and dogs with original articulated meshes. Male and female mallards have individual plumage and bill colour. Waterfowl switch between paddling, walking, feeding and flight postures; sheep and dogs have gait, swim and grazing/sniffing poses.
- The mallard uses a short push-off; the swan accelerates along the surface and needs clear room to take off. Held forward or upward input powers flight, left/right steers with species-specific banking, letting go glides, and pulling back brakes. Landing flares, then keeps some momentum on the water or ground.
- Visual references, not imported assets: [RSPB mallard](https://www.rspb.org.uk/birds-and-wildlife/mallard/), [RSPB UK swans](https://www.rspb.org.uk/birds-and-wildlife/identifying-birds/uk-swan-identification), [Cornell Lab mallard](https://www.allaboutbirds.org/guide/Mallard/id/) and [Herdwick breed standard](https://www.herdwick-sheep.com/breed-standard). Takeoff distances, speed and stamina are tuned for gameplay, not measured wildlife behaviour.
- Main, Unity and the public deployment are unchanged. See the candidate section of the [QA matrix](QA_TEST_MATRIX.md) for verification limits.

## V74 · 2 December 2026 · source commit `1aa3e9130b398080c2dae269c53c808a2864bb62`

- Corrected overlapping local-map touch targets by choosing the nearest visible marker centre for a pointer click while preserving the existing enlarged touch area. Keyboard and assistive clicks still select the focused marker. This resolves [LW-006](ISSUE_REGISTER.md) in local Chromium; the default mobile map remains visually dense.
- Added a smoke regression that taps the Lakeside Picnic circle centre and checks assistive activation. TypeScript, 39 Node tests, normal build and full flagged mobile smoke passed locally. The [publication workflow](https://github.com/Mo31D/Elasrag/actions/runs/46932939607), [mobile smoke workflow](https://github.com/Mo31D/Elasrag/actions/runs/46932939549) and [Pages deployment](https://github.com/Mo31D/Elasrag/actions/runs/46933112604) passed. Generated publication commit: `e1dae49a9286a33b30694a8a1915f1c2e680ed94`. Public HTML and asset hash were checked.

## V73 QA follow-up · 2 December 2026

- Strengthened the existing mobile smoke so Waterhead Inn and Hills Station landmark screenshots are retained only after a rendered frame and fail when nearly blank. The previous test could log success for a black Inn screenshot. A full local smoke rerun passed; the Inn frame required two capture attempts. See [LW-008 evidence](evidence/2026-12-02/LW-008/README.md). No player-facing game code changed in this follow-up.
- The [Pages workflow](https://github.com/Mo31D/Elasrag/actions/runs/46931553577) passed; the Pages API reported source commit `36c4545` built. Generated application assets were unchanged.

## V73 · 2 December 2026 · source commit `48f53c372e326dbbde9c0b6f0fcd82daea69cdd3`

- Separated the nearby Lakeside Picnic information button from the waypoint chip so both remain clickable after map fast travel. Reproduced the original interception and verified the normal Free Roam journey after the fix.
- Added a clear fallback when the remote shop photograph cannot be loaded; no third-party photo was added to the repository.
- Added a mobile smoke regression covering the shop profile with a waypoint present. Logged the still-open overlap of nearby SVG map markers as LW-006.
- The [Pages workflow](https://github.com/Mo31D/Elasrag/actions/runs/46929606998) passed and generated publication commit `da0460815848268b9337cbfb846e2f140615b7e2`. The public HTML and served JavaScript hash were checked. See [issue register](ISSUE_REGISTER.md) and [QA matrix](QA_TEST_MATRIX.md).

## V72 · 2 December 2026 · source commit `4d78755318139f9bfbd12e4c38479d6cb23760ff`

- Aligned the page title, share metadata, title screen and loading curtain with the Lakeland World public identity and prototype scope.
- Removed the visible V71 label from the Free Roam HUD.
- Added a current browser project documentation index, master report, feature inventory, issue register, QA matrix, performance note, roadmap and public-safe media readiness report.
- Updated development instructions to reflect the active `main` release workflow.
- Verified 39 Node tests, TypeScript check, normal production build and the project's flagged Chromium mobile smoke. See [QA matrix](QA_TEST_MATRIX.md). The [Pages workflow](https://github.com/Mo31D/Elasrag/actions/runs/46874205779) succeeded and published generated commit `2a4a9c706b84ec74f094aa5f3988976428977587`. Live HTML and title screen were checked; live WebGL remained unavailable in Cloud Chrome.

Keep future entries scoped to the browser source. Link the tested source commit and any generated publication commit separately.
