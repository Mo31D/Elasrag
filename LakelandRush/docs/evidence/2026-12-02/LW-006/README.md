# LW-006: overlapping map markers

The V73 local Ambleside map used overlapping transparent 24-pixel SVG hit strokes. Clicking the visible centre of Lakeside Picnic could select Waterhead Pier, while Playwright's normal marker click could time out because another marker intercepted the event. The destination list remained usable.

The [V74 candidate screenshot](selected-marker.jpg) shows the 390 × 650 Chromium mobile viewport after a simulated touch at the visible Lakeside Picnic circle centre. The selection card names Lakeside Picnic. The browser was a local production build with software WebGL on 2 December 2026. The smoke also checked a zero-detail assistive click on Bridge House and the existing map zoom, waypoint and travel flows. This is browser emulation, not physical-device evidence.

The map still appears visually dense at the default mobile scale. Place names and route access need further cartographic and field review; marker selection alone does not validate destination accuracy.
