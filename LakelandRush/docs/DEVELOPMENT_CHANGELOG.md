# Browser development changelog

## Lakeside Picnic doorway and front-wall merchandising
- Keep the measured-depth room, green double door and existing counter/fridges. Fill both solid entrance-wall flanks with shallow stock displays, clear of the walking line.
- Add a light doorway-only pavement and road proxy, and use a closer clipping plane only in the indoor scene so the frame stays visible when approached.
- Show the held first-person cone with a visible grip and no clipping through nearby furniture. The purchase, flavours and vendor handoff are unchanged.


## Lakeside Picnic entrance correction
- Replace the accidental full-width interior glazing with solid masonry on both sides of the existing central double door. Only its two door leaves are glazed. The exterior model, room depth, and shelf interaction are unchanged.

## Lakeside Picnic shallow fit-out and shelf pilot
- Model the public room at roughly four metres door-to-wall; unchanged exterior frontage is about nine metres. Preserve the metres-scale J9 and refrigerators, adapt modular fixtures, re-route the virtual handoff, and retain the lower-middle V ceiling.
- One proximity-gated magnifier opens the Romney’s Kendal Mint Cake shelf with three official product pages. The session basket is virtual only, with a fallback for unavailable catalogue photos.
- Density and shelf assignment are initial design choices, not a measured stock survey. No inventory, real ordering, or payment integration.

## Lakeside Picnic doorway and virtual service
- Accessible icon-only entry and virtual-ice buttons are projected onto the actual shop door; E enters, and the cone starts a separate virtual purchase.
- The purchase uses the same on-demand V4 room, J9 and apron-clad vendor as free exploration. A short customer-side camera sequence shows the handoff, then returns outdoors with the existing ice-cream and seating mechanics intact.
- The obsolete shop-within-the-exterior is no longer rendered; the tinted door avoids showing a contradictory interior without loading the full room outside.


## V76 · 3 December 2026 · source commit `8ac1ec8`

The 3D guide and Follow use a 3 px route with a 5 px casing and screen-sized endpoint symbols. The previous 3.2 m ribbon covered most of the road at close range. The walker has a shaped face, peaked cap, fitted shell and revised stride. New sheep, waterfowl and dog contours retain their articulated joints. The original geometry and colours are generated locally. [Matched browser captures and render counts](evidence/2026-12-03/V76/README.md).

## V75 · 2 December 2026

The entry HTML now shows a loading message while the application downloads and offers a retry on module failure or a long wait. A pending optional font no longer blocks startup. When the browser denies storage, the player can start with an in-memory save. See [startup QA](QA_TEST_MATRIX.md) and LW-010 in the [issue register](ISSUE_REGISTER.md).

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

## Lakeside Picnic exterior ice-cream menu
- Mounted a separate thin textured plaque on the existing white front wall to the right of the entry, along the authoring frame between the planters. The exterior GLB, door, and interior were not replaced.
- Menu artwork derives from Mo's supplied 3 December storefront photo. The original photo is not in the repository; the WebP is the print-only texture. Its size and height are fitted to the game facade, not field measurements.
