# Browser development changelog

## V73 QA follow-up · 2 December 2026

- Strengthened the existing mobile smoke so Waterhead Inn and Hills Station landmark screenshots are retained only after a rendered frame and fail when nearly blank. The previous test could log success for a black Inn screenshot. A full local smoke rerun passed; the Inn frame required two capture attempts. See [LW-008 evidence](evidence/2026-12-02/LW-008/README.md). No player-facing game code changed in this follow-up.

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
