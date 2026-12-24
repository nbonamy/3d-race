# La Bollène-Vésubie – Col de Turini

The [paved stage](https://games.bonamy.fr/rainline/?car=yaris&circuit=turini&weather=sunny) follows the 14.80 km uphill Power Stage from the [2024 Rallye Monte-Carlo](https://acm.mc/wp-content/uploads/2024/01/RAMC-2024-Flash-n%C2%B028-WRC-ES17-POWERSTAGE-FR.pdf#page=1). It climbs from about 550 m to 1,600 m. The flying finish is at the pass.

Watch the pace notes through La Bollène-Vésubie. The road narrows between stone walls beyond the village and runs through a short tunnel at 4.9 km. From there, the exposed bends give you a view back down the valley. Brake early for the switchbacks, especially [in rain](https://games.bonamy.fr/rainline/?car=yaris&circuit=turini&weather=rain).

## Route and terrain

The course uses the [2024 itinerary](https://acm.mc/wp-content/uploads/2023/09/RAMC-2024-ITINERARY-VERSION-1-22.11.2023.pdf#page=5) and [spectator map](https://www.forum-rallye.com/uploads/guides/Guide_du_spectateur_Monte-Carlo_2024_par_Forum-Rallye.pdf#page=31) for the route. OpenStreetMap supplies the road, structures and building outlines. IGN France elevation samples shape both the hillside next to the road and the distant ridges. See the [data credits and terms](../public/circuits-LICENSE.txt).

Rainline smooths the alignment at junctions, widens tight apexes and corrects the road height at bridge decks and inside the tunnel. Scenery, roadside furniture and pace notes are interpretations for the game. The stage uses the Yaris's tarmac grip and a standing start.

## Rebuild

Use Python 3.10+ with NumPy, SciPy, NetworkX, pyproj and Shapely 2. The importer downloads the source extracts on its first run and reuses the supplied cache directory. The poster uses the game renderer in Chromium.

```sh
python3 tools/import-turini.py node_modules/.cache/turini
node tools/textures.js turini
node tools/rally-posters.js turini
npm run build -- --base=./
node tests/rally-drive.js turini
```
