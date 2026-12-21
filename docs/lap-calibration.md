# Clean-lap racing-line calibration

27 tracks × two cars × dry/wet conditions = 108 saved clean runs.
3624 rolling-start attempts (781 rejected) plus 498 standing-start checks. Median improvement over clean untuned rolling-start runs: 9.7%.

## Method

The automated driver uses the actual Race physics at 120 Hz, with discrete throttle, brake and steering taps at 20 Hz. It follows the displayed guide and reacts to the same brake prompt as a player. Only the untimed rolling approach is automatic; no road-following assistance is added after the line.

Each car and weather combination searches line width, apex placement, corner-speed allowance and braking timing. The fastest tested candidate that is clean from both rolling and standing starts is retained. These are bounded-search results, not claims of globally optimal laps or human lap times.

A clean run must finish, make no wall contact, keep the car centre at least 1.05 m inside the road edge, and keep each outer tyre edge within 15 cm of the asphalt edge (kerb tolerance). The wheel checks account for steering direction and front/rear track widths at every physics step.

Braking cues remain speed-sensitive: the saved parameters reproduce the winning run’s braking inputs at its approach speed, while earlier/later cues are calculated when the player approaches faster/slower. Different cars have separately calibrated paths, including on the fictional tracks.

## Best clean runs

| Track | GT dry | Formula dry | GT wet | Formula wet |
| --- | ---: | ---: | ---: | ---: |
| Col de Brume | [0:56.152](lap-runs/brume-gt-dry.json) | [0:37.170](lap-runs/brume-formula-dry.json) | [1:00.008](lap-runs/brume-gt-wet.json) | [0:41.509](lap-runs/brume-formula-wet.json) |
| Monaco | [1:43.467](lap-runs/monaco-gt-dry.json) | [1:25.823](lap-runs/monaco-formula-dry.json) | [1:48.152](lap-runs/monaco-gt-wet.json) | [1:31.525](lap-runs/monaco-formula-wet.json) |
| Monza | [1:54.020](lap-runs/monza-gt-dry.json) | [1:24.417](lap-runs/monza-formula-dry.json) | [1:57.479](lap-runs/monza-gt-wet.json) | [1:28.165](lap-runs/monza-formula-wet.json) |
| Lac des Cimes | [1:33.084](lap-runs/alpine-gt-dry.json) | [1:09.837](lap-runs/alpine-formula-dry.json) | [1:38.918](lap-runs/alpine-gt-wet.json) | [1:13.964](lap-runs/alpine-formula-wet.json) |
| Circuit de la Sarthe · Le Mans | [4:15.938](lap-runs/lemans-gt-dry.json) | [3:17.128](lap-runs/lemans-formula-dry.json) | [4:23.277](lap-runs/lemans-gt-wet.json) | [3:25.227](lap-runs/lemans-formula-wet.json) |
| Nürburgring Nordschleife | [7:33.639](lap-runs/nordschleife-gt-dry.json) | [5:49.597](lap-runs/nordschleife-formula-dry.json) | [8:02.321](lap-runs/nordschleife-gt-wet.json) | [6:03.429](lap-runs/nordschleife-formula-wet.json) |
| Chicago · Grant Park | [1:26.521](lap-runs/chicago-gt-dry.json) | [1:11.874](lap-runs/chicago-formula-dry.json) | [1:31.444](lap-runs/chicago-gt-wet.json) | [1:15.978](lap-runs/chicago-formula-wet.json) |
| Spa-Francorchamps | [2:32.404](lap-runs/spa-gt-dry.json) | [1:48.718](lap-runs/spa-formula-dry.json) | [2:38.570](lap-runs/spa-gt-wet.json) | [1:56.875](lap-runs/spa-formula-wet.json) |
| Silverstone | [2:13.559](lap-runs/silverstone-gt-dry.json) | [1:37.108](lap-runs/silverstone-formula-dry.json) | [2:19.229](lap-runs/silverstone-gt-wet.json) | [1:44.747](lap-runs/silverstone-formula-wet.json) |
| Red Bull Ring | [1:32.505](lap-runs/spielberg-gt-dry.json) | [1:11.390](lap-runs/spielberg-formula-dry.json) | [1:35.368](lap-runs/spielberg-gt-wet.json) | [1:15.211](lap-runs/spielberg-formula-wet.json) |
| Suzuka | [2:13.570](lap-runs/suzuka-gt-dry.json) | [1:36.245](lap-runs/suzuka-formula-dry.json) | [2:19.297](lap-runs/suzuka-gt-wet.json) | [1:42.896](lap-runs/suzuka-formula-wet.json) |
| Albert Park | [1:56.206](lap-runs/melbourne-gt-dry.json) | [1:26.587](lap-runs/melbourne-formula-dry.json) | [2:00.168](lap-runs/melbourne-gt-wet.json) | [1:32.570](lap-runs/melbourne-formula-wet.json) |
| Gilles Villeneuve | [1:39.981](lap-runs/montreal-gt-dry.json) | [1:17.978](lap-runs/montreal-formula-dry.json) | [1:42.881](lap-runs/montreal-gt-wet.json) | [1:21.360](lap-runs/montreal-formula-wet.json) |
| Interlagos | [1:39.760](lap-runs/interlagos-gt-dry.json) | [1:15.805](lap-runs/interlagos-formula-dry.json) | [1:45.157](lap-runs/interlagos-gt-wet.json) | [1:20.957](lap-runs/interlagos-formula-wet.json) |
| Barcelona | [1:45.951](lap-runs/barcelona-gt-dry.json) | [1:19.442](lap-runs/barcelona-formula-dry.json) | [1:51.916](lap-runs/barcelona-gt-wet.json) | [1:25.825](lap-runs/barcelona-formula-wet.json) |
| Austin | [2:12.744](lap-runs/austin-gt-dry.json) | [1:42.718](lap-runs/austin-formula-dry.json) | [2:19.234](lap-runs/austin-gt-wet.json) | [1:49.686](lap-runs/austin-formula-wet.json) |
| Zandvoort | [1:43.710](lap-runs/zandvoort-gt-dry.json) | [1:19.877](lap-runs/zandvoort-formula-dry.json) | [1:48.809](lap-runs/zandvoort-gt-wet.json) | [1:26.334](lap-runs/zandvoort-formula-wet.json) |
| Hungaroring | [1:49.756](lap-runs/hungaroring-gt-dry.json) | [1:25.700](lap-runs/hungaroring-formula-dry.json) | [1:54.769](lap-runs/hungaroring-gt-wet.json) | [1:30.805](lap-runs/hungaroring-formula-wet.json) |
| Mexico City | [1:41.860](lap-runs/mexico-gt-dry.json) | [1:22.079](lap-runs/mexico-formula-dry.json) | [1:46.369](lap-runs/mexico-gt-wet.json) | [1:28.537](lap-runs/mexico-formula-wet.json) |
| Miami | [1:59.077](lap-runs/miami-gt-dry.json) | [1:33.597](lap-runs/miami-formula-dry.json) | [2:04.700](lap-runs/miami-gt-wet.json) | [1:39.429](lap-runs/miami-formula-wet.json) |
| Shanghai | [2:09.662](lap-runs/shanghai-gt-dry.json) | [1:39.272](lap-runs/shanghai-formula-dry.json) | [2:13.581](lap-runs/shanghai-gt-wet.json) | [1:45.520](lap-runs/shanghai-formula-wet.json) |
| Singapore | [2:05.101](lap-runs/singapore-gt-dry.json) | [1:44.178](lap-runs/singapore-formula-dry.json) | [2:09.044](lap-runs/singapore-gt-wet.json) | [1:50.816](lap-runs/singapore-formula-wet.json) |
| Baku | [2:20.469](lap-runs/baku-gt-dry.json) | [1:54.220](lap-runs/baku-formula-dry.json) | [2:22.854](lap-runs/baku-gt-wet.json) | [2:00.762](lap-runs/baku-formula-wet.json) |
| Las Vegas | [2:07.030](lap-runs/vegas-gt-dry.json) | [1:39.673](lap-runs/vegas-formula-dry.json) | [2:11.763](lap-runs/vegas-gt-wet.json) | [1:43.446](lap-runs/vegas-formula-wet.json) |
| Madrid | [2:09.388](lap-runs/madrid-gt-dry.json) | [1:40.732](lap-runs/madrid-formula-dry.json) | [2:16.371](lap-runs/madrid-gt-wet.json) | [1:48.566](lap-runs/madrid-formula-wet.json) |
| Lusail | [2:01.353](lap-runs/lusail-gt-dry.json) | [1:31.609](lap-runs/lusail-formula-dry.json) | [2:07.618](lap-runs/lusail-gt-wet.json) | [1:38.799](lap-runs/lusail-formula-wet.json) |
| Yas Marina | [2:00.463](lap-runs/yas-gt-dry.json) | [1:30.887](lap-runs/yas-formula-dry.json) | [2:05.501](lap-runs/yas-gt-wet.json) | [1:36.612](lap-runs/yas-formula-wet.json) |

## Reproduce

`node tools/tune-lines.js` reruns the search; follow it with `node tools/stabilize-lines.js` to check standing starts; `--track=monza` limits it to one track. `node tools/tune-lines.js --verify` re-drives the published settings. `node --test tests/lap-tuning.test.js` replays the saved keyboard inputs and checks every brake cue and track limit. `node tools/report-lines.js` refreshes this table.

Each linked recording contains 50 ms keyboard inputs and telemetry samples: elapsed seconds, distance along the track, lateral offset, speed in m/s, pedal and steering. The calibration JSON stores each braking zone as [start metres, end metres, entry km/h].
