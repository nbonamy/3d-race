# Cars

The garage contains five cars. The GT 27 and Formula 53 preserve their original driving profiles and saved records. Mercedes-AMG GT3, Porsche 911 GT3 RS and Toyota TR010 Hybrid use separate stable IDs (`amg-gt3`, `gt3-rs`, `tr010`) throughout selection, physics, tyres, barriers, timing, records, ghost replay and multiplayer.

## Specifications and modelling

| Car | Length × width × height | Mass | Power | Gearbox | Game top speed |
| --- | --- | ---: | ---: | --- | ---: |
| Mercedes-AMG GT3 | 4.746 × 2.049 × 1.280 m | 1,285 kg | 410 kW | 6 speed | 285 km/h |
| Porsche 911 GT3 RS (992) | 4.572 × 1.900 × 1.322 m | 1,450 kg | 386 kW | 7 speed | 296 km/h |
| Toyota TR010 Hybrid (2026) | 4.900 × 2.000 × 1.150 m | 1,040 kg | 520 kW total | 7 speed | 340 km/h |

Porsche dimensions, DIN mass, power, wheelbase (2.457 m), tyre sizes and top speed follow [Porsche's model specifications](https://www.porsche.com/international/models/911/911-gt3-rs/911-gt3-rs/) and [technical data](https://newsroom.porsche.com/dam/jcr%3A1d390f77-93c3-49c0-89c7-634f5f02b26a/S22_3515_en.pdf). It has staggered 20/21-inch wheels and red detailing.

The AMG is based on the [Mercedes-AMG GT3](https://www.mercedes-amg.com/en/mercedes-amg-gt3) with representative [ADAC race specifications](https://www.adac-motorsport.de/en/adac-gt-masters/vehicle/2026/mercedes-amg-gt3/). Height, track widths, race tyres, gearing and top speed are modelling approximations; actual specifications vary with Balance of Performance and setup. Its clean green finish follows the user-supplied AMG road-car references: saturated green bodywork, black roof and mirrors, dark wheels and amber calipers, without bonnet stripes or large side lettering. The GT3 body and aero remain unchanged.

The Toyota name is **TR010**, the 2026 car, rather than GR010. Dimensions, mass, power and transmission follow [Toyota Racing's 2026 information](https://toyota-racing.com/toyota-racing-wec/) and [media guide](https://toyota-racing-newsroom.com/verwaltung/fafcms-filemanager/filemanager/get-file?id=173426). The hybrid motor contributes **within** the 520 kW total envelope, rather than adding 200 kW to it. Its 3.14 m wheelbase, track widths, gearing and top speed are game estimates. Hybrid delivery is represented by the combined power curve; there is no separate battery strategy simulation.

These are lightweight procedural interpretations, not exact manufacturer CAD models or certified vehicle simulations. Suspension response, aerodynamic grip, braking and wet traction are tuned game parameters. Body dimensions exclude mirrors, antennae and some aerodynamic fittings. Painted names and wheel lettering use the existing Barlow vector glyph system. Tyres and bodies are generated locally, with no additional runtime asset downloads. Only the selected car (and its rival in multiplayer) is built into a race scene.

## Guidance and validation

Each added car has its own line offset, corner-speed envelope, acceleration and braking prediction, derived from its width and performance. Existing replay-calibrated Formula/GT guidance is preserved. These new profiles are conservative playable baselines, not claimed optimal racing laps.

Automated driving completed all **156** combinations of 26 tracks × 3 added cars × dry/wet conditions with no impacts and the existing tyre/road-clearance criteria. `tests/vehicles.test.js` retains regression laps at Monza, Monaco and Le Mans, plus geometry, acceleration, shifts, braking, record isolation and multiplayer standing-grid checks. Solo starts still approach the line already moving; multiplayer still uses standing starts.

## Visual reference rebuild

The first simplified meshes were replaced with separately shaped bodies. The GT 27 is the in-game construction/detail benchmark; its model is unchanged. The new meshes use smooth height/width sections, curved roof and glass surfaces, cockpit openings with seats/dashboard/cage, recessed front openings, conforming lamps, panel gaps, split-spoke wheels and brake calipers. The prototype uses distinct fender pods and an elevated nose over the open splitter mouth. Formula body sections and sidepods are now smooth, its front wing spans the car's width, and carbon/paint finishes have been revised.

Reference images inspected for shape and proportions (reference only; no external photos ship in the game):

- [AMG GT3 Evo front three-quarter](https://www.endurance-info.com/auto/article/109155-jules-gounon-debutera-sur-la-coupe-du-monde-fia-gt-de-macao): long bonnet, swept lamp cups, wide Panamericana grille, rear-set cabin and sculpted sills.
- [Porsche 992 GT3 RS front, side, rear and top views](https://www.behance.net/gallery/150896153/PORSCHE-911-GT3-RS-%28992%29-CONFIGS): sloping bonnet, oval lamps, rounded roof, rear haunches, hood exits and swan-neck wing.
- [Toyota TR010 front three-quarter](https://www.as-web.jp/sports-car/1281774/attachment/toyota-racing-tr010hybrid-20260107-5): separate wheel pods, enclosed wraparound canopy, swept headlight bands, dorsal fin and an open lower nose.
- [Red Bull RB22 reveal](https://www.as-web.jp/f1/1286413): nose/wing proportions, high engine cover, undercut sidepods, halo and tyre stance.

Garage thumbnails are fresh in-game captures, not concept art. Handling, racing-line calibration and record keys are unaffected by this visual rebuild.

The follow-up realism pass adds fuller Porsche shoulders, sculpted Toyota pod noses and rear cooling outlets, slimmer Formula sidepod entrances, aerofoil suspension members and flat carbon wing supports. Bonnet seams/catches, glazing borders, convex lamp covers, less pronounced metallic flakes and quieter carbon finishes refine the surfaces. The added cars have concave forged-style spokes, drilled rotor faces and separate calipers that follow steering/suspension without spinning with the tyres. Their geometry remains below 100,000 vertices per car; the Formula remains below 150,000. Low graphics retains its simplified rendering and visible headlight elements.

A finish pass brings the cars closer to the GT 27's cleaner presentation: brighter neutral silver/white, stronger red and blue paint, finer charcoal panel seams, flat white lettering, and less crowded wheel spokes. Porsche uses five Y-spokes; AMG and Toyota use ten single spokes. Body proportions and driving profiles are preserved. Garage captures show the revised finishes.

The Mercedes green was subsequently deepened to emerald with its own `metallicPaint` finish (material 19): tinted highlights, softer reflections and subtle flakes. It preserves direct highlights in Low without enabling scene reflections. This finish uses the linked sibling engine's metallic-paint preset; publishing requires an engine revision containing that preset.

The latest geometry pass rounds the AMG/Porsche bumper ends, sculpts their lower doors and fender crowns, and adds opaque smoked side/rear glass with an interior windscreen layer. AMG now has swept elliptical lamp cups and a finer grille; Porsche has smaller oval lamps, roof air guides and a continuous rear light bar. Both have shaped rear lamp housings, bumper recesses and diffusers following the body. Toyota gains rolled wheel-pod noses, closed inner pod walls, a narrower canopy, integrated side intakes and separate lower headlamp clusters. Formula gains narrower undercut sidepods, thinner separated front-wing elements, a curved rear flap and body-conforming nose numbers. The GT 27 and driving profiles are unchanged.

Validation for this pass: all five targeted geometry/caliper tests and the production build pass; sports models remain under 100,000 vertices and Formula under 150,000. Front/rear shape checks used offline renders of the actual meshes with simplified lighting. Browser approval timeouts prevented the final in-game material review and replacement garage captures, so the existing garage photos still depict the preceding model revision.
