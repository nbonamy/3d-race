# Rainline

Race at dusk on Col de Brume, Monaco or Monza. Click the circuit name or press **T** to choose a track. Select the GT 27 or Formula 53 on the grid, then accelerate to start the clock. Each car keeps a separate best lap for every circuit in this browser.

| Circuit | Length | Highlights |
| --- | ---: | --- |
| [Col de Brume](http://127.0.0.1:5187/?circuit=brume) | 2.39 km | Hill crests, sweeping bends and a wet downhill braking zone |
| [Monaco](http://127.0.0.1:5187/?circuit=monaco) | 3.337 km | Casino Square, the hotel hairpin, the tunnel and Port Hercule |
| [Monza](http://127.0.0.1:5187/?circuit=monza) | 5.793 km | Parkland straights, tight chicanes and the banking overpass before Ascari |

Press **L** or select **Racing line** in the pause menu to see the suggested path. Green arrows turn amber as you approach a braking zone. Brake at the red bars. The countdown above the speedometer adapts to your speed and car. Your browser remembers the setting across circuits.

Listen for the kerb rumble on the side of the car that touches the red and white strips. The faster you drive, the faster it pulses.

## Local play

With Node.js 22.12+ and a WebGL 2 browser, run `npm ci` and `npm start`. Open [the circuit](http://127.0.0.1:5187). Game and engine edits won't interrupt your lap. Run `npm start` again after stopping the server to pick up changes.

For development with live reload, use `npm run dev` on [port 5188](http://127.0.0.1:5188).

`npm ci` installs the pinned [3D engine](https://github.com/nbonamy/3d) from GitHub. To test local engine edits, install dependencies in `../3d`, then run `npm run engine:local` here. Run `npm ci` again to restore the pinned version.

| Control | Action |
| --- | --- |
| Arrow keys or WASD | Accelerate, brake and steer |
| Hold brake after stopping | Reverse |
| T | Choose a circuit from the grid or during a lap |
| V | Switch cars on the grid |
| C | Cycle chase, wide, hood and TV Pod views |
| L | Toggle the racing line and braking points |
| R | Restart at the grid |
| Esc | Pause or resume |
| M | Toggle audio |
| P | Freeze for a photo. Drag to orbit and scroll to zoom |

Touch controls appear on small screens and touch devices.

## Checks

Run `npm test` for handling and timing tests. Install Chromium with `npx playwright install chromium --only-shell`, then run `npm run build && npm run smoke` to drive both cars and all three circuits in the production build. Set `SHOTS` to an existing directory to save screenshots.

Run `node tools/textures.js` to regenerate the original road, terrain, tunnel and spray textures. Run `node tools/atlas.js` with Playwright Chromium installed to regenerate the foliage and lettering. Run `node tools/facades.js` to regenerate the window and grandstand textures.

## Circuit sources

Monaco and Monza use smoothed outlines adapted from Tomislav Bacinger’s [F1 circuits dataset](https://github.com/bacinger/f1-circuits/tree/fda4a2f74728fa033c81ba8d3b628966a4a095d2) under the [MIT license](public/circuits-LICENSE.txt). Lap lengths follow the Formula 1 guides for [Monaco](https://www.formula1.com/en/latest/article/circuit-guide-everything-you-need-to-know-about-the-circuit-de-monaco.vFsmfGHr6RWyLFtxi58wi) and [Monza](https://www.formula1.com/en/latest/article/circuit-guide-everything-you-need-to-know-about-the-autodromo-nazionale-monza.51PKqBRlxNs0fzLWQzsnd0). The [Monaco event map](https://api.fia.com/sites/default/files/dossier_media_2025_gb_-_bat2.pdf#page=9) informed the placement of landmarks. Elevation, road widths and scenery are artistic approximations.
