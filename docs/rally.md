# Rally Finland in Rainline

[Drive the GR Yaris Rally1 on dry gravel](http://127.0.0.1:5187/?circuit=ruuhimaki&car=yaris&weather=sunny) or [try it in rain](http://127.0.0.1:5187/?circuit=ruuhimaki&car=yaris&weather=rain). Every car can enter a rally stage. The Yaris and [Alpine A110 Rally](cars.md#alpine-a110-rally) keep their handbrakes on paved courses too.

For a different surface, try [Sassari – Argentiera in Sardinia](rally-italy.md). Its softer sandy climb gives way to firmer gravel by the sea.

## Getting through the first stage

- Hold throttle through the three-second countdown. Timing starts at Go, including your reaction time. Chase is the initial rally camera. **C** cycles the other views.
- Read the pace notes from left to right. **N** and the pause menu toggle them on or off. They are visual only and stay visible with sound muted.
- Tap **⌘ Command** on the approach to the first square right, about 600 m from the start. Brake while straight. At about 50 km/h, hold **Right** and pull **Shift** for 0.3–0.4 seconds. Release **Shift** and tap **Left** as you get back on the gas. You can keep **Right** held throughout. Releasing **Left** resumes the turn. **A** and **D** work the same way. On a touchscreen use **Drift**.
- Press **R** to practise from your saved point. Rewinding restores the suspension, slide and pace notes as well as the clock. It makes the run ineligible for records. **Shift+R** gives you a fresh attempt. Checkpoints are solo only.
- Aim before the jump sequence near 5.87 km. Keep left on the second takeoff and line up early for the final jump. The clock stops at 7.760 km even if the car is airborne. Watch the landing before the results appear.

## Reading the pace notes

The arrows show turn direction. A **1** is tight and a **6** is fast. **Sq** marks a square turn and **Hp** marks a hairpin. A hump indicates a crest and an arrow above a broken ramp indicates a jump. Watch for **!** on particularly hazardous sections.

The display shows the next call on its own. A second can appear when the two are less than 55 m apart. Even in a longer sequence, you see at most two at a time. A **→** means to go straight into the next manoeuvre. **>** means the bend tightens and **<** means it opens. On long straights the underlined distance to the next call appears alone, in 50 m steps.

The display looks farther ahead as speed rises. Linked turns stay visible while you brake. The design draws on [DiRT Rally 2.0 in Finland](https://www.youtube.com/watch?v=hOLkEOYdPWs&t=46s) and [Argentina](https://www.youtube.com/watch?v=60qorbuSTrA&t=159s), with calls placed along each Rainline stage.

## Route and terrain

The course follows the 7.76 km version of Ruuhimäki used for [Rally Finland 2025](https://www.rally-maps.com/Rally-Finland-2025/Ruuhim%C3%A4ki). The [organiser's road book, pp. 41–44](https://sectorallyfinland.fi/wp-content/uploads/2021/07/Vetomies_Tiekirja-2024_web.pdf#page=43), [official recce](https://www.youtube.com/watch?v=TmtOxBIdwds) and [2025 route preview](https://itgetsfasternow.wordpress.com/2025/07/24/rally-finland-2025-route-preview/) guided the junctions, jump straight and arena. [Hyundai's shorter shakedown onboard](https://www.youtube.com/watch?v=Eo2-0mAGAKo) shows the driver's inputs and suspension response on the shared portion.

| Distance | What to look for |
| --- | --- |
| 0–2.39 km | Narrow lanes, two square rights, then a left at a junction |
| 2.39–3.83 km | Crests and linked turns leading to the wider main road |
| 3.83–6.51 km | Faster gravel, changes of grade and three successive jumps |
| 6.51–7.76 km | Two tight rights, the arena loop and the flying finish |

The importer projects the [OpenStreetMap roads](../public/maps/ruuhimaki/roads.json) into ETRS-TM35FIN metres. It smooths the road more gently near junctions, matches the leg lengths to the road book and samples the 3D centreline every 5 m. The [elevation extract](../public/maps/ruuhimaki/elevation.json) uses the [National Land Survey of Finland's 2 m elevation model](https://www.maanmittauslaitos.fi/en/maps-and-spatial-data/datasets-and-interfaces/product-descriptions/elevation-model-2-m) in N2000 heights, from [Paituli](https://paituli.csc.fi/download?data_id=mml_korkeusmalli_2m_all_tif_euref). Terrain cross-sections sample out to 90 m on either side. The playable profile spans about 87 m vertically.

The mapped roads and laser elevation grid have finite resolution. Widths, shoulders and roadside scenery are estimates from footage. The temporary arena ramp is modelled on top of the surveyed road. Ruts, gravel grains, roadside ditches and bumps are procedural. The same surface functions drive the visible road, suspension samples, grip and spray.

The **Off track** warning appears when the last tyre clears the visible gravel edge. Each tyre still responds to its own surface. The ditch is passable, and you can drive into a clearing and back, even in reverse on wet grass. Terrain extends up to 133 m from the centreline at Ruuhimäki and narrows where two stretches of road approach each other.

The scenery and collision checks use the same positions. Tree trunks, poles, rocks, log piles, cabins, signs and fences have simplified solid shapes. Grass, leaves and bushes let the car through. The car can slide along a barrier or clear a low object in a jump. Landings and impacts use the suspension model, which limits extreme body rotation and does not simulate full rollovers.

Road data © OpenStreetMap contributors under [ODbL 1.0](https://www.openstreetmap.org/copyright). Contains data from the National Land Survey of Finland, Elevation model 2 m, 12/2026, tiles N4342A–C, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). See [credits and transformations](../public/circuits-LICENSE.txt).

## Vehicle and handling

[Toyota's 2026 specifications and photos](https://toyotagazooracing.com/wrc/cars/2026/) informed the original game model. It has a compact three-door shell, extended arches, gravel wheels, a roof intake, a high rear wing and simplified red, white and black paint. The [FIA Rally1 regulations](https://www.fia.com/sites/default/files/262_2026_jt-mr.pdf) informed the minimum mass with crew and the handbrake's rear drive disconnect.

| Component | In the simulation |
| --- | --- |
| Body | 4.225 m long, 1.875 m wide, 2.630 m wheelbase |
| Mass | 1,180 kg vehicle plus a 170 kg crew allowance |
| Drivetrain | Turbo four, five-speed box with automatic shifts, four driven wheels, 201 km/h gearing ceiling |
| Suspension | Four loaded wheel contacts with 270 mm travel, separate hub velocities and progressive end stops |
| Braking | Pedal acts on both axles. Handbrake pressure disconnects the rear drive and progressively locks the rear wheels |
| Weather | Reduced adhesion and more rolling resistance in the wet, especially in the loose shoulders |

The 280 kW and 440 Nm peaks are game estimates above Toyota's published minimum figures. The torque curve, gear spacing, tyre forces, differential behaviour, spring and damper rates, aerodynamic coefficients and ramp shape are tuned approximations. The model omits damage, rut evolution between cars and tyre wear.

[DiRT Rally 2.0 on Finnish gravel](https://www.youtube.com/watch?v=QIwV9HnLmg4) and [the developers' discussion of handling](https://www.redbull.com/int-en/dirt-rally2-interview-codemasters) were qualitative references for turn-in, weight transfer and readable terrain. [Toyota's Ouninpohja onboard](https://www.youtube.com/watch?v=wAYyhtkjzTA) shows a Rally1 on a different Finnish stage. The [gravel driving interview](https://www.skoda-motorsport.com/en/rally-through-a-drivers-eyes-how-to-race-on-gravel/) and [suspension and landing explanation](https://www.skoda-storyboard.com/en/models/fabia/how-to-fly-a-rally-car/) describe the techniques behind the comparisons.

The wheel solver runs at 360 Hz or finer. Individual tyre forces depend on load, surface, slip and steering. Locked rears resist the direction of travel and lose lateral grip. The front wheels still respond to steering. In flight, unweighted tyres cannot turn or accelerate the car. Speed and the shape of the road determine where it leaves the ground. The suspension compresses on contact and produces a separate landing thump.

The Yaris has about 10% more grip for straight-line braking than for cornering. The pedal and the braking guide use the same ratio. From 100 km/h on the opening straight at Ruuhimäki, the car stops in about 31 m dry or 37 m wet in the game. Steering while braking uses some of that grip.

Toyota specifies hydraulic rack-and-pinion steering. [Elfyn Evans on Finnish gravel](https://www.evo.co.uk/features/209345/one-last-ride-in-the-toyota-gr-yaris-rally1-with-elfyn-evans) illustrates how quickly a driver can catch the car with opposite lock and throttle. The keyboard response is a game calibration. Short taps build steering faster at corner speeds, with less lock for small corrections on fast straights. With both directions held, the Yaris follows the most recent press. When countersteering, available lock tapers as the slide settles. No input is added for the player.

Between 54 and 68 km/h the steering responds progressively faster near centre. At 90 and 120 km/h, a 100 ms steering tap rotates the Yaris 6–7% more than the original balanced setup in dry and wet tests at Ruuhimäki. The increase fades as the wheel turns or the rear slides. Braking, pulling the handbrake, unwinding the wheel and reversing the steering direction keep their usual rates.

For slow hairpins, hold the turn key and ease off it as the exit comes into view. Extra steering travel builds near full lock below 41 km/h. The inside front wheel turns more sharply than the outside wheel (Ackermann steering). While the rear tyres have grip, the wheels can turn at different speeds with less resistance. This lets the car turn in about a 5 m radius at 20 km/h on gravel. The countersteering adjustment checks for sideways movement at the rear axle so normal rotation through a hairpin keeps the available steering angle.

The keyboard and touch handbrakes share a progressive response. A straight pull can fully lock the rear wheels. As estimated slip rises from about 3° to 12°, target pressure eases to 6% so the rear tyres regain lateral grip. At low speed the estimate uses the car's direction of travel. Between 36 and 72 km/h it blends in the rear axle's motion to detect the start of a slide sooner.

Release **Shift** as the car rotates and apply throttle. In the simulation, handbrake pressure drops by 95% in about 42 ms. When the rear tyres slip and the body is sliding sideways under power, the front tyres use more of their available grip for drive. The rears keep more lateral grip to settle the car. This effect fades out as the tyres regain grip or speed reaches 58 km/h. Unwinding the steering helps stop any remaining rotation.

The optional **L** guide estimates corner speed and braking distance from local grip, grade and contact load. Its line allows for sideways travel across the jumps. During a timed run only the player operates the controls. After the beam, a separate display copy settles the car, corrects the landing and brakes. This copy cannot change the time, ghost or multiplayer result.

## Rally handling baseline

The **Toyota GR Yaris Rally1** is the reference for future rally cars. Start with its keyboard response, low-speed steering, gravel grip, braking and Shift behaviour. The 6–7% increase in rotation from a quick tap is already included. Apply any further tuning to the new car, accounting for its wheelbase, mass, drivetrain and tyres.

These are in-game measurements at Ruuhimäki. The steering figures average left and right turns. For the taps, accelerate from the start to the indicated speed, lift off and hold one steering key for 100 ms.

| Yaris check | Dry | Wet |
| --- | ---: | ---: |
| Turn radius at 20 km/h with the key held | 4.96 m | 5.08 m |
| Rotation during a tap at 90 km/h | 0.688° | 0.547° |
| Rotation during a tap at 120 km/h | 0.478° | 0.453° |
| Stopping distance from 100 km/h | 31.0 m | 36.4 m |

For drift recovery, the dry Sardinia test enters the right hairpin at 4,402 m at 36 km/h. Steer right for 200 ms, hold Shift for 600 ms, then release Shift and accelerate while still steering right. The Yaris goes from 24.6 km/h at release to 27.3 km/h one second later.

Run `node --test tests/rally-steering.test.js tests/rally-braking.test.js tests/rally.test.js` to check the reference car after changing shared rally physics.

## Reproducing and testing

- `node --test tests/alpine.test.js` checks the A110’s geometry, rear-wheel drive, wheel loads and gravel guide.
- `node --test tests/rally.test.js` covers the Yaris pairing, handbrake turn, terrain, airborne forces, checkpoint recovery, ghost poses, finishing and head-to-head prediction.
- `node --test tests/track-limits.test.js tests/rally-runoff.test.js` checks tyre contact, usable runoff, dry and wet recovery, obstacle strikes, terrain edges, ghosts, checkpoints and multiplayer.
- `node --test tests/rally-braking.test.js` checks dry and wet stopping distances, steering under braking and the red arrows on the approach to the first square right.
- `node --test tests/rally-steering.test.js` checks 100 ms steering taps at 55, 90 and 120 km/h, overlapping keys between frames and a 400 ms handbrake pull at 52 km/h with up to 200 ms of delay before countersteering.
- `npm run build` then `node tests/rally-drive.js` drives the Yaris on all three stages through the production UI in Chromium in both weather modes. Append a stage ID for one stage, or a stage and car ID such as `turini a110` to drive the Alpine. The test records the inputs inside the same browser engine that plays them. Small differences in JavaScript maths across runtimes accumulate on a full replay. An installed Chrome can be used via `PLAYWRIGHT_CHANNEL=chrome`.
- [The offline driver](../tools/rally-driver.js) uses discrete steering and pedal states. Its clean-run check requires the entire tyre width to stay on the road and zero bank impacts. It is separate from the playable build. At 20 decisions per second, the development runs take about 3:52 dry and 4:05 wet. The [2025 SS5 results](https://rally-base.com/2025/secto-rally-finland-2025/?ssGroupId=1&ssId=8995) give a rough real-world pace comparison.
- `python3 tools/import-ruuhimaki.py node_modules/.cache/ruuhimaki` regenerates the data with NumPy, SciPy, NetworkX, pyproj and Pillow. The first run downloads the map and three elevation tiles. Retain the cache for repeatable builds as source data changes.
- With Playwright Chromium installed, `node tools/gravel.js` and `node tools/yaris-paint.js` regenerate the texture assets. `node tools/rally-posters.js` renders both rally cars and all three stage posters from the playable scenes. Append a car or stage ID to render a single poster. The shipped game uses local assets.
