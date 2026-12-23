# Sassari – Argentiera

[Drive the GR Yaris Rally1 in Sardinia](http://127.0.0.1:5187/?circuit=argentiera&car=yaris&weather=sunny) or [try it in rain](http://127.0.0.1:5187/?circuit=argentiera&car=yaris&weather=rain). The 6.960 km stage starts in the hills and finishes near the sea at Porto Palmas. Choose **Rally** to switch between this route and [Ruuhimäki in Finland](rally.md).

## Driving the stage

| Distance | What to expect |
| --- | --- |
| 0–1.87 km | A narrow climb between pastures. Watch for wire fences and stone walls. Ease off over the crests before the linked bends. |
| 1.87–4.22 km | A tight junction and an early hairpin lead down through scrub and cork oaks. The sea appears over the last rise. |
| 4.22–5.39 km | A right, left and right in quick succession. Keep the nose pointed uphill on the loose sandy climb. |
| 5.39–5.96 km | A sharp left at the top, then the steepest descent and two tight lefts near the shore. |
| 5.96–6.96 km | The road widens and the gravel firms up. Follow the coast back past the same spectator area and through the finish flags. |

Tap **⌘ Command** at about 5.8 km to practise the two lefts in solo mode. Brake in a straight line. As you turn in, try **Shift** for about 0.4 seconds, then release and briefly steer right to catch the slide. **R** returns to the saved point. Rewinding keeps the timer and splits running for practice and excludes the result from records. **Shift+R** gives you a fresh stage start.

## Route references

The stage follows the 2018 [SS18 and SS20 route](https://www.rally-maps.com/Rally-d-Italia-Sardegna-2018/Sassari-Argentiera) and [published distance](https://press.motorsport.hyundai.com/presskits/2018/hyundai-media-guide-rally-italia-sardegna-web.pdf#page=21). [Sébastien Ogier’s SS18 onboard excerpt](https://www.youtube.com/watch?v=jx8oI9bFY0Y) informed the gravel, fences, scattered rocks, vegetation and sightlines. The [organiser’s spectator guide, pages 29–30](https://2017.rallyitaliasardegna.com/wp-content/uploads/2017/Gold_guida_area.pdf#page=29) shows the approach to zone 11 and the view across both passes. The [2019 route preview](https://itgetsfasternow.wordpress.com/2019/06/03/route-preview-rally-ditalia-sardegna-2019/) describes the change from tight sandy roads to faster hard gravel by the beach.

The [regional road inventory](https://www.sardegnageoportale.it/areetematiche/databasegeotopografico/) supplies the main alignment. The importer joins secondary roads in UTM zone 32N and uses control points for two missing links near the viewing area and beach. It softens the ridge hairpin and rescales horizontal distances by about 0.14% to match the timed length in 3D. Road width, the missing links, temporary event furniture, scenery and the road beyond the finish are approximations.

The [regional elevation models](https://webgis2.regione.sardegna.it/geonetwork/geonetwork/api/records/R_SARDEG%3Ae2327002-a91f-4e77-a0b8-6518c020d2c2) supply the road and terrain. A 2008 coastal LiDAR survey with 1 m spacing gives the smoothed road height and camber. The game samples the profile every 5 m and the banks every 10 m, with about 209 m between the highest and lowest road points. A 20 m mesh combines the coastal survey with the regional 10 m elevation model farther afield. The coast narrows the available runoff to about 26 m from the centreline at its closest point. See the [credits and transformations](../public/circuits-LICENSE.txt) for the modified regional data, © Regione Autonoma della Sardegna, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The 94 pace notes, bumps and surface parameters are specific to this playable route. Soft sand increases rolling resistance and reduces grip, while the compacted coastal road offers more bite and fewer bumps. The optional **L** guide uses the tyre model’s grip and braking ratio, with extra allowance for unloading over crests. The handbrake, pedal and steering controls work as in [Finland](rally.md).

## Reproducing and testing

- `python3 tools/import-argentiera.py node_modules/.cache/argentiera` regenerates the data using NumPy, SciPy and pyproj. The first run downloads the public vector data and ten elevation archives. Keep the cache to reproduce the same survey revision later. The game itself needs no survey service.
- `node --test tests/argentiera.test.js tests/rally-runoff.test.js` covers the route, stage switching, physical limits, weather, the two handbrake turns, timing and replays.
- After building, `node tests/rally-drive.js argentiera` drives both weather modes in Chromium. It checks every tyre against the road and requires a finish with no impacts. During development the keyboard driver took about 5:08 dry and 5:28 wet. The [2018 SS18 leaderboard](https://rally-base.com/2018/rally-italia-sardegna-2018/?cupId=55&ssGroupId=1&ssId=4754) provides a loose comparison with different cars, conditions and drivers.
- `node tools/rally-posters.js argentiera` renders the setup image from the playable scene. Omit the stage ID to render all three rally posters.
