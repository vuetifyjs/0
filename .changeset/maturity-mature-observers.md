---
"@vuetify/v0": patch
---

useBreakpoints, useResizeObserver, and useIntersectionObserver are frozen

Vuetify already depends on them, including useElementSize and useElementIntersection. Behavior and signatures are unchanged, so nothing to update. A breaking change to any of them now needs a major version.
