# PC-12 NGX showroom evidence

The before screenshots use the validated Directive 064 commit `06db05a5523f4f50101db85d1215b94dee993daa`. The updated showroom is implemented in `429200ef2282ab6e80cd63a392c65486d82ab753`. The work builds on the Directive 062 showroom and Directive 063 brand system.

| Surface | Before at 390 px | After at 390 px | Before at 1440 px | After at 1440 px |
| --- | --- | --- | --- | --- |
| Cabin | [Before](before-cabin-390.jpg) | [After](club-390.jpg) | [Before](before-cabin-1440.jpg) | [After](club-1440.jpg) |
| Floor plan | [Before](before-plan-390.jpg) | [After](floor-plan-390.jpg) | [Before](before-plan-1440.jpg) | [After](floor-plan-1440.jpg) |

The entry, extended tables, aft cabin and flight-deck views are also captured at both widths. Chromium verified all five images, URL-based area selection, the shared club highlight, keyboard navigation from the floor plan and no horizontal page overflow. Local lint, type checking, 612 tests and the client and SSR build passed.

The imagery and plan are Altivelor concepts derived from the supplied references. The plan depicts the six-seat executive arrangement, with approximate locations for the airstair, windows and baggage area. Individual aircraft configurations and avionics may differ. Independent visual acceptance and persistent private CTO staging remain open.
