# Issue register

Statuses: open, implemented pending verification, verified, blocked. Severity: P0 critical, P1 high, P2 medium, P3 low. Evidence is identified precisely; source inspection does not count as a playthrough.

| ID | Severity | Location, reproduction and observed result | Expected result and cause | Status / verification |
| --- | --- | --- | --- | --- |
| LW-001 | P2 | Open the V71 title or share the URL. Title and social metadata call the product “Lakeland Rush — Windermere 3D Parkour Runner”; the title screen says “18 km Real-World Parkour”. Browser title and `index.source.html` confirm this. | Current identity and prototype scope should be clear. Legacy copy. | Verified locally and on live title screen 2 Dec 2026; source `4d78755`, generated release `2a4a9c7`. |
| LW-002 | P3 | Enter Free Roam. `V71` is visible over the bottom HUD in the Chromium screenshot captured on 2 Dec 2026. | Player HUD should avoid development labels. Hard-coded element in `ExploreHUD.tsx`. | Verified in local production build; [matched captures](evidence/2026-12-02/LW-002/README.md). Live gameplay check blocked by Cloud Chrome WebGL. Source `4d78755`. |
| LW-003 | P1 | Open the public application in the available Cloud Chrome. WebGLRenderer reports “Error creating WebGL context”; compatibility mode also fails. | Application should render where WebGL is available. Browser environment lacks a working context; no product root cause established. | Blocked for this browser. Local Chromium with software rendering entered Free Roam; physical and other browser coverage needed. |
| LW-004 | P2 | Review `AGENTS.md` and `DEVELOPMENT_STATUS.md` on `main`. Both still instruct or describe work on `waterhead-reconstruction`. | Instructions should match authorised current `main` workflow. Stale historical text. | `AGENTS.md` corrected and linked to current master report; historical status remains marked as stale. |

Other visually approximate geography and untested mechanics are tracked as limitations, not closed defects. Add a new ID with reproducible steps, screenshot or test evidence, root cause, fix SHA and verification before treating a new issue as resolved.
