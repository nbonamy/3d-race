# Rainline

Race the 2.39 km Col de Brume circuit at dusk. Select the GT 27 or Formula 53 on the grid, then accelerate to start the clock. Each car keeps its own best lap in this browser.

## Local play

With Node.js 22.12+ and a WebGL 2 browser, run `npm ci` and `npm start`. Open [the circuit](http://127.0.0.1:5187). Game and engine edits won't interrupt your lap. Run `npm start` again after stopping the server to pick up changes.

For development with live reload, use `npm run dev` on [port 5188](http://127.0.0.1:5188).

`npm ci` installs the pinned [3D engine](https://github.com/nbonamy/3d) from GitHub. To test local engine edits, install dependencies in `../3d`, then run `npm run engine:local` here. Run `npm ci` again to restore the pinned version.

| Control | Action |
| --- | --- |
| Arrow keys or WASD | Accelerate, brake and steer |
| Hold brake after stopping | Reverse |
| V | Switch cars on the grid |
| C | Cycle chase, wide and hood views |
| R | Restart at the grid |
| Esc | Pause or resume |
| M | Toggle audio |
| P | Freeze for a photo. Drag to orbit and scroll to zoom |

Touch controls appear on small screens and touch devices.

## Checks

Run `npm test` for handling and timing tests. Install Chromium with `npx playwright install chromium --only-shell`, then run `npm run build && npm run smoke` to drive both cars in the production build. Set `SHOTS` to an existing directory to save screenshots.

Run `node tools/textures.js` to regenerate the original road, terrain and spray textures. Run `node tools/atlas.js` with Playwright Chromium installed to regenerate the foliage and lettering.
