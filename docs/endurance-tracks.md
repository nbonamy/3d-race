# Le Mans and the Nürburgring Nordschleife

Both full circuits appear in **Others**, with separate dry/wet racing-line calibration for the GT 27 and Formula 53.

## Geometry and accuracy

- **Le Mans:** the modern Circuit des 24 Heures, including both Hunaudières chicanes, **13,626 m**. The official distance is published in the [ACO 2026 circuit guide](https://assets.lemans.org/explorer/pdf/courses/2026/24-heures-du-mans/spotter-le-mans-2026.pdf). The plan uses the connected OSM centreline from [track-atlas](https://github.com/tobi/track-atlas/tree/8c12ac414ea74ffe4a3ef74b294a2eafab7ee60d/tracks/circuit-de-la-sarthe); width comes from its track edges measured from IGN BD ORTHO 2022 and LiDAR registration. The measured edge source reports approximately **1.45 m absolute accuracy** in measured sections, with larger uncertainty in obscured/interpolated sections. This figure does not apply to the OSM centreline. Using the OSM plan avoids false bends where the automatically measured midline jumps between lane markings near pit/service junctions. Public-road widths include the full paved road.
- **Nordschleife:** the complete **20,832 m T13-to-T13 lap**, including Hohenrain; neither the tourist bridge-to-gantry lap nor the combined GP/24-hour layout. This is the [circuit operator's official record-lap configuration](https://nuerburgring.de/info/nuerburgring/records?locale=en). Its connected centreline and section widths come from [OpenStreetMap relation 38566](https://www.openstreetmap.org/relation/38566). The timing origin projects the [mapped T13 marker](https://www.openstreetmap.org/node/344795876) onto the centreline. OSM width tags are estimates, not a certified survey.

The final three-dimensional centreline is normalized to each official lap length, as with the game's other surveyed circuits. Widths remain in metres and change continuously along the course; road edges, kerbs, barriers, tyres and guidance all use the same profile. Small source kinks are smoothed over four metres. These are source-based reconstructions, **not exact laser-scanned reproductions**: local corner dimensions, edge positions, cambers and timing-line placement retain the source uncertainty. No track is widened to make the automated driver pass.

Road elevation is sampled roughly every 50 m from **Copernicus GLO-90 through Open-Meteo**, with smoothing to suppress DEM noise. The Nordschleife profile is constrained to its [published +17% / −11% road gradients](https://irp.cdn-website.com/ded8359b/files/uploaded/Info_Nordschleife1.pdf), avoiding spurious slopes from adjacent hillsides or tree tops. Terrain uses a separate 32 × 32 height grid. This reproduces the broad hills and valleys, not every bump or crest. The two Karussell bowls have approximate progressive banking and concrete surfaces.

## Surroundings

Le Mans has the pit/hospitality ribbon and timing tower, the tyre-shaped Dunlop footbridge, blue/yellow kerbs, grandstands, gravel runoffs, roadside buildings and wooded public-road straights. The Nordschleife has dense forest, narrow grass verges and guardrails, T13 buildings, Breidscheid houses, the Nürburg castle silhouette, camping clearings, and the two concrete Karussells. Landmark meshes are deliberately simplified. Both tracks use fewer tree placements; Le Mans also uses a coarser terrain mesh. The Nordschleife keeps a finer mesh so hillside triangles stay clear of its narrow, banked road.

## Sources and regeneration

The independently reusable extracts live in [public/maps/endurance](../public/maps/endurance), under the **Open Database License 1.0**, © OpenStreetMap contributors. The Le Mans extracts retain their upstream measurement/source metadata. Elevation is © Open-Meteo, CC BY 4.0, using Copernicus DEM GLO-90 supplied by the European Union and ESA. See [credits](../public/circuits-LICENSE.txt).

`python3 tools/import-endurance.py` rebuilds geometry, widths and terrain using cached source responses. Missing responses are downloaded and existing ones are reused. `node tools/endurance-posters.js` renders the picker images from the game in Chromium. `node tools/textures.js lemans` and `node tools/textures.js nordschleife` build their asphalt wear maps.

For each new track, run `node tools/tune-lines.js --track=lemans` followed by `node tools/stabilize-lines.js --track=lemans` (replace the ID with `nordschleife` for the other circuit). `node tools/report-lines.js` refreshes the [lap results and replay links](lap-calibration.md). Calibration retains the fastest tested clean lap from the bounded search; it does not claim a globally optimal racing line.
