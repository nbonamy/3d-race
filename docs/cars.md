# Rainline cars

Every car has separate times and ghosts for each course and weather condition. Solo runs start with a rolling approach. Multiplayer races start from rest.

## Choosing a car

- **GT 27** is a forgiving coupé with a wide margin for braking and steering together.
- **Formula 53** has the shortest braking zones and the most downforce at speed. See the [Formula handling guide](../README.md#formula-53).
- **Mercedes-AMG GT3** has a long bonnet, a rearward driving position and a naturally aspirated V8. The six-speed gearbox holds first gear just past 100 km/h. Feed in power as the steering unwinds.
- **Porsche 911 GT3 RS** is the road car on staggered 20 and 21-inch wheels. Allow more room to brake, especially in the wet. Its rear wing flattens under full throttle on fast straights and pitches up under heavy braking.
- **Toyota TR010 Hybrid** is the fastest closed-cockpit car down the straights. High-speed grip falls away on the approach to a slow turn. Brake hardest on the straight and ease off as you turn in.

## Dimensions and performance

Dimensions are nominal body measurements in metres. The driving model adds a 75 kg driver to the listed mass. The last two columns are measurements from a standing start on level, dry tarmac in Rainline, with no rollout or slipstream.

| Car | Length × width × height | Mass | Power | 0–100 km/h | Peak |
| --- | --- | ---: | ---: | ---: | ---: |
| Mercedes-AMG GT3 | 4.746 × 2.049 × 1.238 | 1,285 kg | 404 kW | 2.99 s | 292 km/h |
| Porsche 911 GT3 RS | 4.572 × 1.900 × 1.322 | 1,450 kg | 386 kW | 3.22 s | 296 km/h |
| Toyota TR010 Hybrid | 4.900 × 2.000 × 1.150 | 1,040 kg | 520 kW combined | 2.40 s | 344 km/h |

### Mercedes-AMG GT3

[Mercedes-AMG](https://www.mercedes-amg.com/en/mercedes-amg-gt3) lists 650 Nm and a 3.0-second sprint to 100 km/h. The car uses the [factory dimensions and 18-inch tyre sizes](https://media.mercedes-benz.com/en/article/95b50386-2739-4ab1-a5cc-974ce3d8b7f2), a [2.625 m wheelbase](https://www.goodsmileracing.com/en/team2020/) and a representative [ADAC race weight](https://www.adac-motorsport.de/en/adac-gt-masters/vehicle/2026/mercedes-amg-gt3/). Track widths account for the 325 mm front tyres.

### Porsche 911 GT3 RS

The [technical data](https://newsroom.porsche.com/dam/jcr%3A1d390f77-93c3-49c0-89c7-634f5f02b26a/S22_3515_en.pdf) give the 2.457 m wheelbase, tyre dimensions, seven PDK ratios and acceleration targets. In its high-downforce configuration the model matches [Porsche's aerodynamic loads](https://newsroom.porsche.com/en/2022/products/porsche-911-gt3-rs-world-premiere-29177.html) of 409 kg at 200 km/h and 860 kg at 285 km/h. [Car and Driver's instrumented test](https://www.caranddriver.com/reviews/a44903120/2023-porsche-911-gt3-rs-test/) supplies skidpad and stopping-distance targets. In Rainline, 0–200 km/h takes 10.63 seconds and a stop from 70 mph takes 40.6 metres.

### Toyota TR010 Hybrid

[Toyota Racing's 2026 guide, page 11](https://toyota-racing-newsroom.com/verwaltung/fafcms-filemanager/filemanager/get-file?id=173426#page=11) specifies the body dimensions, 3.5-litre twin-turbo V6, seven-speed sequential transmission and 29/71-18 front and 34/71-18 rear tyres. The game uses an estimated 3.14 m wheelbase and Le Mans gearing. The [front motor joins above 190 km/h](https://www.motorsportmagazine.com/articles/sports-cars/le-mans-hypercar-latest-entries-rules-and-specs-for-the-new-sports-car-category/). Its 200 kW contribution shares the total power limit with the V6. The simulation assumes sufficient battery charge on every acceleration.

### Calibration

Race mass and power vary with Balance of Performance. [FIA WEC's 2026 Le Mans practice speed traps](https://fiawec.alkamelsystems.com/Results/15_2026/03_LE%20MANS/657_FIA%20WEC/202606111445_Free%20Practice%203/14_BestTopSpeed_Free%20Practice%203.PDF#page=1) recorded 292.3 km/h for the number 62 Mercedes and 344.1 and 348.5 km/h for the two Toyotas. Those figures provide a reference for straight-line pace. Race gearing, intermediate torque values, aerodynamic drag, wet grip and suspension response are game estimates.

The in-game models are built from original geometry. Engine notes are synthesised from revs and firing harmonics. The racing line uses each car's footprint and available traction to position apexes and predict braking distances. Rain changes grip across the width of the road.

## Braking and steering

The Formula 53, AMG, Porsche and Toyota each have their own steering response. A key press builds steering angle progressively, then the chassis changes direction. The response rates are gameplay settings. During braking the tyres share grip between slowing and turning. Formula 53 keeps its extra low-speed steering grip when braking. The other three cars account for banking and the water under their front tyres.

| Car | Dry 200–80 km/h | Steering reversal at 160 km/h |
| --- | ---: | ---: |
| Formula 53 | 55.7 m | 92 ms |
| Mercedes-AMG GT3 | 68.1 m | 133 ms |
| Porsche 911 GT3 RS | 92.6 m | 117 ms |
| Toyota TR010 Hybrid | 61.3 m | 108 ms |

These are game measurements on the Monza straight at 120 Hz. The distance uses full braking with straight wheels and an interpolated final step. Reversal measures the delay until the car starts turning left after holding right for 200 ms, then immediately pressing left. The GT 27 retains its original handling.

- The [Formula 53 calibration](#formula-53-braking) uses qualifying speed traces for hard braking and separate reference runs with a lighter pedal.
- The [AMG GT3](https://www.mercedes-amg.com/en/mercedes-amg-gt3) has race ABS in real life. The game approximates its braking with a strong mechanical component and a smaller speed-dependent component.
- The Porsche uses the road car’s measured stopping distances and models the change in drag and downforce when its [active airbrake](https://newsroom.porsche.com/en/2022/products/porsche-911-gt3-rs-world-premiere-29177.html) deploys.
- The Toyota uses [Brembo’s Le Mans Hypercar peak of 3 g](https://www.brembo.com/en/motorsport/wec/le-mans-2025) including drag on level ground. This is a class reference. The game's full-pedal straight-line test from 331 to 114 km/h takes about 145 m, well short of the published 301 m for the full Daytona Chicane braking zone. The model does not reproduce Toyota team telemetry or a driver’s exact pedal trace.

### Formula 53 braking

The [FIA rules for the 2026 Austrian GP, sections C5.2 and C11](https://www.fia.com/system/files/documents/fia_2026_f1_regulations_-_section_c_technical_-_iss_19_-_2026-06-25.pdf#page=119) require each rear brake to deliver at least 2,500 Nm without power-unit assistance. The [Mercedes W17](https://www.mercedesamgf1.com/f1-w17-2026-technical-specifications) has carbon discs, rear brake-by-wire and a 350 kW MGU-K. [Brembo describes how energy recovery shares the rear braking load](https://www.brembogroup.com/en/media/news/formula-1-2026-brembo-accelerates-innovation-for-a-new-era). These hardware limits alone cannot predict stopping distance. In the game the motor and friction brakes share a single tyre force limit.

The brake model uses the same wing position and speed-squared downforce as cornering. The longitudinal contribution is 65% of the lateral downforce term. A held key keeps pressure high through the fast part of the stop, then progressively reduces it as speed falls. Air resistance counts towards the dry level-ground peak of about 3.9 g, or 3.6 g at Mexico City. Turning and surface water reduce tyre braking. Slope applies separately. These coefficients are game estimates. There is no wheel-by-wheel brake pressure, disc temperature or battery state simulation.

#### Qualifying checks

Each pair shows the sampled 2026 lap first and the game second. The speed range runs from the first to the last sample with the brake pressed. The game test holds the brake with straight wheels from the same entry speed and measures the speed crossings at 120 Hz. All four circuits use the same brake model.

| 2026 qualifying sample | Speed range (km/h) | Distance (m) | Time (s) | 275–200 km/h (m) | 200–150 km/h (m) |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Austria · Verstappen · lap 8](https://api.openf1.org/v1/car_data?session_key=11311&driver_number=3&date%3E=2026-06-27T14:52:07Z&date%3C=2026-06-27T14:52:13Z) | 301–87 | 114 / 110 | 2.44 / 2.29 | 36 / 38 | 26 / 26 |
| [Miami · Antonelli · lap 14](https://api.openf1.org/v1/car_data?session_key=11276&driver_number=12&date%3E=2026-05-02T20:56:48Z&date%3C=2026-05-02T20:56:54Z) | 323–78 | 151 / 140 | 3.20 / 2.96 | 37 / 39 | 25 / 28 |
| [Monza · Gasly · lap 17](https://api.openf1.org/v1/car_data?session_key=11357&driver_number=10&date%3E=2026-09-05T14:59:55Z&date%3C=2026-09-05T15:00:01Z) | 305–92 | 123 / 116 | 2.72 / 2.35 | 33 / 39 | 29 / 27 |
| [Mexico City · Hamilton · lap 19](https://api.openf1.org/v1/car_data?session_key=11400&driver_number=44&date%3E=2026-10-31T22:06:06Z&date%3C=2026-10-31T22:06:12Z) | 323–117 | 133 / 129 | 2.48 / 2.29 | 40 / 45 | 35 / 31 |

[OpenF1](https://openf1.org/docs/#car-data) records speed at approximately 3.7 Hz and indicates whether the brake is pressed. It does not report pedal pressure. To estimate distance, interpolate the times at which speed crosses the two thresholds, then sum average speed in m/s times elapsed seconds between consecutive samples. Sampling gaps and the driver’s own inputs limit precision. The board position cannot be inferred exactly from these speed samples.

Complete braking zones also include the approach to turn-in. The [Brembo reference checks](../README.md#formula-53) in `tests/formula.test.js` use a synthetic driver that presses firmly at first and then modulates the key in 50 ms steps. Those runs check whether the driver can reproduce the simulated distances. The full-brake tests above are independent of that input pattern.

#### Spielberg uphill hairpin

The second big stop is Turn 3. [Brembo’s Austrian GP simulation](https://www.brembo.com/en/motorsport/formula1/2026/facts-austria-2026) gives a speed reduction of 216 km/h in 135 m over 3.0 s, with a 3.8 g peak. Braking distance and distance to a trackside board have different reference points.

The Formula line stays left longer and crosses the road closer to the crest. The track and board positions are unchanged. In a dry run the dashboard calls for braking about 142 m out. Keyboard replays in Chrome began braking about 147 and 133 m out at 323 km/h, reached 67 and 70 km/h respectively, and exited without contact. In the wet the guide calls earlier. During a timed lap the guide only gives visual cues.

## Guidance and validation

The AMG, Porsche and Toyota each have their own line, corner speeds, acceleration and braking prediction. Their braking cues account for how much grip is already in use for turning, plus drag and slope. The Formula 53 and GT 27 have [recorded calibration laps](lap-calibration.md). Only the Formula recordings changed with this handling update. Additional checks covered the Spielberg boards, Monaco’s tunnel and run-up, Col de Brume and Lac des Cimes.

Automated driving completed **432** clean runs across 27 tracks, four updated cars, dry and wet conditions, and rolling and standing starts. Each run checks impacts, road clearance and tyre position. `tests/handling.test.js` checks braking distance, steering response and braking through tight turns. `tests/vehicles.test.js` keeps regression laps at Monza, Monaco, Le Mans and Madrid.
