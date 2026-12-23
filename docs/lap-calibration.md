# Clean-lap racing-line calibration

27 tracks × two cars × dry/wet conditions = 108 saved clean runs.
5487 rolling-start attempts (1795 rejected) plus 608 standing-start checks. The median improvement over clean untuned rolling-start runs was 9.8%.

## Method

The automated driver uses the actual Race physics at 120 Hz, with discrete throttle, brake and steering taps at 20 Hz. It follows the displayed guide and reacts to the same brake prompt as a player. In the game the driver takes full control at the start line.

The search varies line width, apex placement, corner speed and braking timing for each car and weather combination. It keeps a fast lap that also works from the grid. Each result is a clean simulated time from a limited set of candidates.

A clean run must finish, make no wall contact, keep the car centre at least 1.05 m inside the road edge, and keep each outer tyre edge within 15 cm of the asphalt edge (kerb tolerance). The wheel checks account for steering direction and front/rear track widths at every physics step.

Braking cues adapt to speed. The saved parameters reproduce the selected run’s braking inputs at its approach speed. A faster approach brings the cue forward, while a slower approach lets you brake later. The two cars have separate paths, including on the fictional tracks.

## Best clean runs

| Track | GT dry | Formula dry | GT wet | Formula wet |
| --- | ---: | ---: | ---: | ---: |
| Col de Brume | [0:56.152](lap-runs/brume-gt-dry.json) | [0:36.569](lap-runs/brume-formula-dry.json) | [1:00.008](lap-runs/brume-gt-wet.json) | [0:41.095](lap-runs/brume-formula-wet.json) |
| Monaco | [1:43.239](lap-runs/monaco-gt-dry.json) | [1:24.545](lap-runs/monaco-formula-dry.json) | [1:49.285](lap-runs/monaco-gt-wet.json) | [1:27.505](lap-runs/monaco-formula-wet.json) |
| Monza | [1:52.169](lap-runs/monza-gt-dry.json) | [1:24.776](lap-runs/monza-formula-dry.json) | [1:56.706](lap-runs/monza-gt-wet.json) | [1:29.019](lap-runs/monza-formula-wet.json) |
| Lac des Cimes | [1:33.084](lap-runs/alpine-gt-dry.json) | [1:08.899](lap-runs/alpine-formula-dry.json) | [1:38.918](lap-runs/alpine-gt-wet.json) | [1:13.371](lap-runs/alpine-formula-wet.json) |
| Circuit de la Sarthe · Le Mans | [4:16.923](lap-runs/lemans-gt-dry.json) | [3:15.633](lap-runs/lemans-formula-dry.json) | [4:23.255](lap-runs/lemans-gt-wet.json) | [3:21.022](lap-runs/lemans-formula-wet.json) |
| Nürburgring Nordschleife | [7:33.771](lap-runs/nordschleife-gt-dry.json) | [5:40.337](lap-runs/nordschleife-formula-dry.json) | [7:55.779](lap-runs/nordschleife-gt-wet.json) | [5:57.668](lap-runs/nordschleife-formula-wet.json) |
| Chicago · Grant Park | [1:26.611](lap-runs/chicago-gt-dry.json) | [1:10.336](lap-runs/chicago-formula-dry.json) | [1:29.881](lap-runs/chicago-gt-wet.json) | [1:14.113](lap-runs/chicago-formula-wet.json) |
| Spa-Francorchamps | [2:31.069](lap-runs/spa-gt-dry.json) | [1:49.277](lap-runs/spa-formula-dry.json) | [2:37.210](lap-runs/spa-gt-wet.json) | [1:54.084](lap-runs/spa-formula-wet.json) |
| Silverstone | [2:11.569](lap-runs/silverstone-gt-dry.json) | [1:35.142](lap-runs/silverstone-formula-dry.json) | [2:17.546](lap-runs/silverstone-gt-wet.json) | [1:42.688](lap-runs/silverstone-formula-wet.json) |
| Red Bull Ring | [1:30.925](lap-runs/spielberg-gt-dry.json) | [1:08.936](lap-runs/spielberg-formula-dry.json) | [1:33.282](lap-runs/spielberg-gt-wet.json) | [1:12.751](lap-runs/spielberg-formula-wet.json) |
| Suzuka | [2:10.024](lap-runs/suzuka-gt-dry.json) | [1:35.355](lap-runs/suzuka-formula-dry.json) | [2:16.539](lap-runs/suzuka-gt-wet.json) | [1:41.642](lap-runs/suzuka-formula-wet.json) |
| Albert Park | [1:52.733](lap-runs/melbourne-gt-dry.json) | [1:26.798](lap-runs/melbourne-formula-dry.json) | [1:58.059](lap-runs/melbourne-gt-wet.json) | [1:32.781](lap-runs/melbourne-formula-wet.json) |
| Gilles Villeneuve | [1:36.710](lap-runs/montreal-gt-dry.json) | [1:16.542](lap-runs/montreal-formula-dry.json) | [1:42.004](lap-runs/montreal-gt-wet.json) | [1:19.931](lap-runs/montreal-formula-wet.json) |
| Interlagos | [1:37.750](lap-runs/interlagos-gt-dry.json) | [1:14.607](lap-runs/interlagos-formula-dry.json) | [1:43.326](lap-runs/interlagos-gt-wet.json) | [1:20.439](lap-runs/interlagos-formula-wet.json) |
| Barcelona | [1:45.330](lap-runs/barcelona-gt-dry.json) | [1:18.274](lap-runs/barcelona-formula-dry.json) | [1:49.758](lap-runs/barcelona-gt-wet.json) | [1:24.989](lap-runs/barcelona-formula-wet.json) |
| Austin | [2:14.956](lap-runs/austin-gt-dry.json) | [1:45.084](lap-runs/austin-formula-dry.json) | [2:19.897](lap-runs/austin-gt-wet.json) | [1:51.875](lap-runs/austin-formula-wet.json) |
| Zandvoort | [1:41.722](lap-runs/zandvoort-gt-dry.json) | [1:18.385](lap-runs/zandvoort-formula-dry.json) | [1:46.677](lap-runs/zandvoort-gt-wet.json) | [1:24.276](lap-runs/zandvoort-formula-wet.json) |
| Hungaroring | [1:47.789](lap-runs/hungaroring-gt-dry.json) | [1:24.724](lap-runs/hungaroring-formula-dry.json) | [1:53.577](lap-runs/hungaroring-gt-wet.json) | [1:30.062](lap-runs/hungaroring-formula-wet.json) |
| Mexico City | [1:41.695](lap-runs/mexico-gt-dry.json) | [1:20.151](lap-runs/mexico-formula-dry.json) | [1:43.516](lap-runs/mexico-gt-wet.json) | [1:24.252](lap-runs/mexico-formula-wet.json) |
| Miami | [1:58.376](lap-runs/miami-gt-dry.json) | [1:32.338](lap-runs/miami-formula-dry.json) | [2:03.260](lap-runs/miami-gt-wet.json) | [1:38.579](lap-runs/miami-formula-wet.json) |
| Shanghai | [2:07.538](lap-runs/shanghai-gt-dry.json) | [1:37.839](lap-runs/shanghai-formula-dry.json) | [2:11.381](lap-runs/shanghai-gt-wet.json) | [1:44.667](lap-runs/shanghai-formula-wet.json) |
| Singapore | [2:03.435](lap-runs/singapore-gt-dry.json) | [1:42.302](lap-runs/singapore-formula-dry.json) | [2:06.783](lap-runs/singapore-gt-wet.json) | [1:47.330](lap-runs/singapore-formula-wet.json) |
| Baku | [2:17.554](lap-runs/baku-gt-dry.json) | [1:49.828](lap-runs/baku-formula-dry.json) | [2:23.358](lap-runs/baku-gt-wet.json) | [1:55.281](lap-runs/baku-formula-wet.json) |
| Las Vegas | [2:05.194](lap-runs/vegas-gt-dry.json) | [1:36.848](lap-runs/vegas-formula-dry.json) | [2:08.765](lap-runs/vegas-gt-wet.json) | [1:39.865](lap-runs/vegas-formula-wet.json) |
| Madrid | [2:08.809](lap-runs/madrid-gt-dry.json) | [1:39.467](lap-runs/madrid-formula-dry.json) | [2:14.252](lap-runs/madrid-gt-wet.json) | [1:46.042](lap-runs/madrid-formula-wet.json) |
| Lusail | [2:00.482](lap-runs/lusail-gt-dry.json) | [1:30.271](lap-runs/lusail-formula-dry.json) | [2:05.715](lap-runs/lusail-gt-wet.json) | [1:37.543](lap-runs/lusail-formula-wet.json) |
| Yas Marina | [1:58.908](lap-runs/yas-gt-dry.json) | [1:29.825](lap-runs/yas-formula-dry.json) | [2:03.055](lap-runs/yas-gt-wet.json) | [1:35.663](lap-runs/yas-formula-wet.json) |

## Reproduce

Run `node --test tests/lap-tuning.test.js` to replay the saved keyboard inputs and check every brake cue and track limit. Run `node tools/tune-lines.js --verify` to drive the published settings again.

To replace the recordings, run `node tools/tune-lines.js` followed by `node tools/stabilize-lines.js` for standing starts. Both accept `--track=monza` and either `--car=formula` or `--car=gt` to narrow the search. Run `node tools/report-lines.js` to refresh this table.

Each linked recording contains 50 ms keyboard inputs. Telemetry samples record elapsed seconds, distance along the track, lateral offset, speed in m/s, pedal and steering. The calibration JSON stores each braking zone as [start metres, end metres, entry km/h].
