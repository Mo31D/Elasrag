# V76 visual comparison

| View | V75 | V76 |
| --- | --- | --- |
| Walker, Herdwick, swan, two mallards and companion dog | [Before](actors-before.jpg) | [After](actors-after.jpg) |
| Waterhead spawn to Lakeside Picnic in the 3D Guide | [Before](guide-before.jpg) | [After](guide-after.jpg) |
| Same route immediately after Follow | [Before](follow-before.jpg) | [After](follow-after.jpg) |

The gameplay pairs use the ordinary Free Roam entry, the current position as the start, and the same 164 m walking route. The Chromium viewport was 1060 × 670. V75 was captured from the public release at source 578ef40 and the V76 candidate from a local production build. Traffic and tree streaming can vary. No route coordinates changed.

The model strips use the actual model factories, posed under the same lights in a separate Chromium WebGL inspection scene. Each subject has a fixed camera for both versions. The scales between subjects are for inspection. The [articulated pose strip](poses.jpg) shows a stride, grazing posture, deployed wings and a dog gait driven by the existing rig functions. These images document appearance and articulation. They do not exercise the complete in-world animal possession flow.

Summing the renderer counters for the six resting models gave 52,398 triangles and 127 draw calls on V75 and 45,982 triangles and 120 draw calls on V76. This comparison excludes scenery and route rendering. The normal entry module grew from about 422.5 to 431.55 kB gzip, including Three.js screen-space line support. Physical device frame times remain unmeasured.
