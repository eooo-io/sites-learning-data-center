# First assembly to release

Five specialist agents worked in separate subsystem files in one shared checkout. The orchestrator supplied the meter-based coordinate and port contract and owned the integration, renderer, navigation, deployment and release checks. Each specialist delivered a rough module before receiving the signal to expand it.

| Issue and owner | First handoff | Final contribution and coordination |
| --- | --- | --- |
| #2 campus | Slab, bay, person, removable roof and wall | Kept the north fiber riser, west busway penetration and east coolant crossing clear. Reported a fallback depth-order artifact during review. |
| #3 compute | Rack, sled, GPU, NIC and power supply | Established the worker and interfaces shared by three other owners, built 14 racks, then checked extracted sled transforms and the GPU contact. |
| #4 electrical | Two source branches and the busway-to-PSU route | Agreed wall elevation and PSU handoff with campus and compute. Delivered equipment detailing, a branch power meter and the UPS bridging sequence. |
| #5 cooling | GPU-to-outdoor heat path | Measured the gap with compute, added a thermal interface pad, and specified coincident GPU and pad contact ports. Added the second fluid loop, dry-cooler fan bank, air handler and thermal experiment. |
| #6 network | Fiber-to-NIC path and a warm-worker timeline | Confirmed switch elevation and NIC endpoint with compute, then delivered the service leaf, detailed fabric, return path and checked FIFO simulator. |

| Check | First assembled rack | Integrated release |
| --- | ---: | ---: |
| Selectable components | 23 | 40 |
| Directed system connections | 18 | 21 |
| Duplicate component IDs | 0 | 0 |
| Unresolved edge endpoints or explicitly named ports | 0 | 0 |
| Misaligned checked interfaces (NIC, PSU, GPU/plate) | 1 | 0 |
| Incomplete core routes (data, power, heat) | 0 | 0 |

**Observed conflict.** The GPU package ended at 1.310 m and the cold plate began at 1.312 m. The two specialist owners confirmed the 2 mm gap. The cooling agent added the interface material and both owners verified the shared contact at [0, 1.31, 0]. The rough graph already reached the GPU successfully, which illustrates why checking a route alone missed the physical defect.

**Orchestrator rework.** A campus inspection exposed overlapping foreground polygons in the first software projection. The orchestrator replaced polygon sorting with a per-pixel depth buffer, separated coincident architectural surfaces, and applied the fix to the shared renderer and inspection plates. No subsystem required a rewrite. Other integration changes included camera tracking for the eight moving compute records and deferred construction of their close-up detail.

**Visual comparison.** Both plates use the same headless projection of the site’s actual Three.js scene, 1040 × 590, vertical FOV 36°, target [0, 0.45, 0], camera 39 m away along [19,16,24], roof and wall removed. The first plate uses the uncorrected geometry saved by all five specialists at the initial checkpoint. The rack and server plates use close-up cameras. [First assembly](first.png) · [Final campus](campus.png) · [Rack](rack.png) · [Server](server.png)

**Verification.** Node integration checks covered every selectable ID, route, named endpoint, hierarchy and all simulated queue rates. Browser walkthroughs covered selection across maps, roof/wall/sled controls, search/index links, themes, inspector collapse, reset, keyboard zoom/orbit, tour stepping and deep-link reload. At eight arrivals per second the displayed queue result was 4,937.5 ms. A 390 × 844 portrait frame had a 375 CSS-pixel content area and no horizontal page overflow. The sticky theme control retained a 44-pixel tap target after scrolling.

**Performance boundary.** Cloud Chrome disabled WebGL. The interactive depth-buffer fallback rendered the tested desktop camera changes in an average 90.28 ms per sampled full redraw at 850 × 548 internal pixels and the portrait sequence in 85.97 ms at 349 × 360. These are CPU redraw times, not GPU frame-rate measurements. Static scenes redraw on interaction and animate route arrows separately. The 45 FPS desktop and 30 FPS phone targets for hardware rendering still require measurements on a WebGL-enabled device. Portrait controls were exercised at phone width with browser automation; synthetic touch-pointer regressions separately confirmed one-finger orbit and two-finger pinch on the camera controller. Physical multitouch and iPhone Safari remain unverified.
