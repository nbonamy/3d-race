# Clean-lap racing-line calibration

27 tracks × two cars × dry/wet conditions = 108 saved clean runs.
4542 rolling-start attempts (1338 rejected) plus 449 standing-start checks. The median improvement over clean untuned rolling-start runs was 9.6%.

## Method

The automated driver uses the actual Race physics at 120 Hz, with discrete throttle, brake and steering taps at 20 Hz. It follows the displayed guide and reacts to the same brake prompt as a player. In the game the driver takes full control at the start line.

The search varies line width, apex placement, corner speed and braking timing for each car and weather combination. It keeps a fast lap that also works from the grid. Each result is a clean simulated time from a limited set of candidates.

A clean run must finish, make no wall contact, keep the car centre at least 1.05 m inside the road edge, and keep each outer tyre edge within 15 cm of the asphalt edge (kerb tolerance). The wheel checks account for steering direction and front/rear track widths at every physics step.

Braking cues adapt to speed. The saved parameters reproduce the selected run’s braking inputs at its approach speed. A faster approach brings the cue forward, while a slower approach lets you brake later. The two cars have separate paths, including on the fictional tracks.

## Best clean runs

| Track | GT dry | Formula dry | GT wet | Formula wet |
| --- | ---: | ---: | ---: | ---: |
| Col de Brume | [0:56.152](lap-runs/brume-gt-dry.json) | [0:36.569](lap-runs/brume-formula-dry.json) | [1:00.008](lap-runs/brume-gt-wet.json) | [0:41.095](lap-runs/brume-formula-wet.json) |
| Monaco | [1:43.467](lap-runs/monaco-gt-dry.json) | [1:24.475](lap-runs/monaco-formula-dry.json) | [1:48.152](lap-runs/monaco-gt-wet.json) | [1:27.867](lap-runs/monaco-formula-wet.json) |
| Monza | [1:54.020](lap-runs/monza-gt-dry.json) | [1:22.530](lap-runs/monza-formula-dry.json) | [1:57.479](lap-runs/monza-gt-wet.json) | [1:26.286](lap-runs/monza-formula-wet.json) |
| Lac des Cimes | [1:33.084](lap-runs/alpine-gt-dry.json) | [1:08.899](lap-runs/alpine-formula-dry.json) | [1:38.918](lap-runs/alpine-gt-wet.json) | [1:13.371](lap-runs/alpine-formula-wet.json) |
| Circuit de la Sarthe · Le Mans | [4:15.938](lap-runs/lemans-gt-dry.json) | [3:14.362](lap-runs/lemans-formula-dry.json) | [4:23.277](lap-runs/lemans-gt-wet.json) | [3:20.766](lap-runs/lemans-formula-wet.json) |
| Nürburgring Nordschleife | [7:33.639](lap-runs/nordschleife-gt-dry.json) | [5:43.241](lap-runs/nordschleife-formula-dry.json) | [8:02.321](lap-runs/nordschleife-gt-wet.json) | [5:55.566](lap-runs/nordschleife-formula-wet.json) |
| Chicago · Grant Park | [1:26.521](lap-runs/chicago-gt-dry.json) | [1:10.880](lap-runs/chicago-formula-dry.json) | [1:31.444](lap-runs/chicago-gt-wet.json) | [1:14.119](lap-runs/chicago-formula-wet.json) |
| Spa-Francorchamps | [2:32.404](lap-runs/spa-gt-dry.json) | [1:47.481](lap-runs/spa-formula-dry.json) | [2:38.570](lap-runs/spa-gt-wet.json) | [1:53.944](lap-runs/spa-formula-wet.json) |
| Silverstone | [2:13.559](lap-runs/silverstone-gt-dry.json) | [1:34.161](lap-runs/silverstone-formula-dry.json) | [2:19.229](lap-runs/silverstone-gt-wet.json) | [1:40.944](lap-runs/silverstone-formula-wet.json) |
| Red Bull Ring | [1:32.505](lap-runs/spielberg-gt-dry.json) | [1:08.839](lap-runs/spielberg-formula-dry.json) | [1:35.368](lap-runs/spielberg-gt-wet.json) | [1:13.663](lap-runs/spielberg-formula-wet.json) |
| Suzuka | [2:13.570](lap-runs/suzuka-gt-dry.json) | [1:34.861](lap-runs/suzuka-formula-dry.json) | [2:19.297](lap-runs/suzuka-gt-wet.json) | [1:40.997](lap-runs/suzuka-formula-wet.json) |
| Albert Park | [1:56.206](lap-runs/melbourne-gt-dry.json) | [1:25.024](lap-runs/melbourne-formula-dry.json) | [2:00.168](lap-runs/melbourne-gt-wet.json) | [1:31.264](lap-runs/melbourne-formula-wet.json) |
| Gilles Villeneuve | [1:39.981](lap-runs/montreal-gt-dry.json) | [1:14.663](lap-runs/montreal-formula-dry.json) | [1:42.881](lap-runs/montreal-gt-wet.json) | [1:19.034](lap-runs/montreal-formula-wet.json) |
| Interlagos | [1:39.760](lap-runs/interlagos-gt-dry.json) | [1:14.723](lap-runs/interlagos-formula-dry.json) | [1:45.157](lap-runs/interlagos-gt-wet.json) | [1:19.001](lap-runs/interlagos-formula-wet.json) |
| Barcelona | [1:45.951](lap-runs/barcelona-gt-dry.json) | [1:17.798](lap-runs/barcelona-formula-dry.json) | [1:51.916](lap-runs/barcelona-gt-wet.json) | [1:23.813](lap-runs/barcelona-formula-wet.json) |
| Austin | [2:12.744](lap-runs/austin-gt-dry.json) | [1:40.435](lap-runs/austin-formula-dry.json) | [2:19.234](lap-runs/austin-gt-wet.json) | [1:47.302](lap-runs/austin-formula-wet.json) |
| Zandvoort | [1:43.710](lap-runs/zandvoort-gt-dry.json) | [1:18.736](lap-runs/zandvoort-formula-dry.json) | [1:48.809](lap-runs/zandvoort-gt-wet.json) | [1:23.278](lap-runs/zandvoort-formula-wet.json) |
| Hungaroring | [1:49.756](lap-runs/hungaroring-gt-dry.json) | [1:23.676](lap-runs/hungaroring-formula-dry.json) | [1:54.769](lap-runs/hungaroring-gt-wet.json) | [1:29.088](lap-runs/hungaroring-formula-wet.json) |
| Mexico City | [1:41.860](lap-runs/mexico-gt-dry.json) | [1:21.704](lap-runs/mexico-formula-dry.json) | [1:46.369](lap-runs/mexico-gt-wet.json) | [1:24.384](lap-runs/mexico-formula-wet.json) |
| Miami | [1:59.077](lap-runs/miami-gt-dry.json) | [1:33.086](lap-runs/miami-formula-dry.json) | [2:04.700](lap-runs/miami-gt-wet.json) | [1:38.180](lap-runs/miami-formula-wet.json) |
| Shanghai | [2:09.662](lap-runs/shanghai-gt-dry.json) | [1:36.925](lap-runs/shanghai-formula-dry.json) | [2:13.581](lap-runs/shanghai-gt-wet.json) | [1:43.839](lap-runs/shanghai-formula-wet.json) |
| Singapore | [2:05.101](lap-runs/singapore-gt-dry.json) | [1:40.723](lap-runs/singapore-formula-dry.json) | [2:09.044](lap-runs/singapore-gt-wet.json) | [1:45.603](lap-runs/singapore-formula-wet.json) |
| Baku | [2:20.469](lap-runs/baku-gt-dry.json) | [1:51.134](lap-runs/baku-formula-dry.json) | [2:22.854](lap-runs/baku-gt-wet.json) | [1:56.014](lap-runs/baku-formula-wet.json) |
| Las Vegas | [2:07.030](lap-runs/vegas-gt-dry.json) | [1:37.234](lap-runs/vegas-formula-dry.json) | [2:11.763](lap-runs/vegas-gt-wet.json) | [1:40.184](lap-runs/vegas-formula-wet.json) |
| Madrid | [2:09.388](lap-runs/madrid-gt-dry.json) | [1:38.346](lap-runs/madrid-formula-dry.json) | [2:16.371](lap-runs/madrid-gt-wet.json) | [1:43.751](lap-runs/madrid-formula-wet.json) |
| Lusail | [2:01.353](lap-runs/lusail-gt-dry.json) | [1:30.271](lap-runs/lusail-formula-dry.json) | [2:07.618](lap-runs/lusail-gt-wet.json) | [1:37.182](lap-runs/lusail-formula-wet.json) |
| Yas Marina | [2:00.463](lap-runs/yas-gt-dry.json) | [1:29.415](lap-runs/yas-formula-dry.json) | [2:05.501](lap-runs/yas-gt-wet.json) | [1:34.766](lap-runs/yas-formula-wet.json) |

## Reproduce

Run `node --test tests/lap-tuning.test.js` to replay the saved keyboard inputs and check every brake cue and track limit. Run `node tools/tune-lines.js --verify` to drive the published settings again.

To replace the recordings, run `node tools/tune-lines.js` followed by `node tools/stabilize-lines.js` for standing starts. Both accept `--track=monza` and either `--car=formula` or `--car=gt` to narrow the search. Run `node tools/report-lines.js` to refresh this table.

Each linked recording contains 50 ms keyboard inputs. Telemetry samples record elapsed seconds, distance along the track, lateral offset, speed in m/s, pedal and steering. The calibration JSON stores each braking zone as [start metres, end metres, entry km/h].
