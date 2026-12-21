// node tools/survey.js spa be-1925
// Reproject the MIT-licensed circuit outline into local metres. Keep the
// Copernicus terrain separate so only the selected venue loads its landscape.
import { writeFile } from 'node:fs/promises'
const [, , name, id] = process.argv
if (!/^[a-z]+$/.test(name ?? '') || !/^[a-z]{2}-\d{4}$/.test(id ?? ''))
  throw Error('Expected route and survey ID')
const routes = 'bacinger/f1-circuits/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/'
const maps =
  'Makakashan/F1TrackViewer/10c0b6c5ac09cdbc2023c6485a4421d3c6e44af7/public/environments/' + id + '/'
async function json(path) {
  const r = await fetch('https://raw.githubusercontent.com/' + path)
  if (!r.ok) throw Error(path + ' ' + r.status)
  return r.json()
}
const [outline, manifest, terrain] = await Promise.all([
  json(routes + id + '.geojson'),
  json(maps + 'manifest.json'),
  json(maps + 'terrain.json'),
])
const coordinates = outline.features[0].geometry.coordinates
// The Singapore feature follows the road in the reverse of Grand Prix direction.
if (id === 'sg-2008') coordinates.reverse()
const [lon, lat] = coordinates[0]
const round = (n) => Math.round(n * 100) / 100
const east = (x) => round((x - lon) * 111195 * Math.cos((lat * Math.PI) / 180))
const south = (y) => round((lat - y) * 111195)
let points = coordinates.slice(0, -1).map(([x, y]) => [east(x), south(y)])
// Along the shared boulevard in Baku the two centre lines are as little
// as 9.4 m apart. Move both lanes out from the median by up to 3.3 m so
// neither direction's concrete wall or catch fence occupies the other road.
if (id === 'az-2016') {
  function shift(i, d) {
    const [x, z] = points[i]
    points[i] = [round(x + 0.61 * d), round(z + 0.7924 * d)]
  }
  ;[0.65, 1.96, 2.95, 3.3, 3.3, 3.3, 3.3, 1.95, 0.58].forEach((d, i) => shift(24 + i, -d))
  ;[1.74, 3.28, 3.3, 3.3, 3.3, 2.81, 1.38].forEach((d, i) => shift(73 + i, d))
}
if (coordinates.at(-1)[0] !== lon || coordinates.at(-1)[1] !== lat) throw Error('Unclosed course')
const { minLon, maxLon, minLat, maxLat } = manifest.bbox
const { gridSize, heights } = terrain
if (gridSize ** 2 !== heights.length || manifest.sources.terrain !== 'open-meteo-elevation')
  throw Error('Check terrain source')
const grid = {
  left: east(minLon),
  top: south(maxLat),
  right: east(maxLon),
  bottom: south(minLat),
  gridSize,
  heights,
}
// Some files start at the historic line. Timing fractions are from
// F1TrackViewer's FastF1 markers, except Madrid where the control line is
// about 253 m before the first point, based on the FIA sector distances.
const timing = { 'es-2026': 0.95325, 'cn-2004': 0.9469, 'es-1991': 0.032, 'gb-1948': 0.53798 }
let origin
if (timing[id]) {
  const d = [0]
  for (const [i, [x, z]] of points.entries()) {
    const [a, b] = points[(i + 1) % points.length]
    d.push(d[i] + Math.hypot(x - a, z - b))
  }
  const station = d.at(-1) * timing[id]
  const j = d.findIndex((s) => s >= station)
  const t = (station - d[j - 1]) / (d[j] - d[j - 1])
  const next = points[j % points.length]
  const start = points[j - 1].map((c, k) => round(c + (next[k] - c) * t))
  const [x0, z0] = start
  // Use the same timing origin for the independently loaded shoreline and buildings.
  origin = [lon + x0 / (111195 * Math.cos((lat * Math.PI) / 180)), lat - z0 / 111195]
  points = [start, ...points.slice(j), ...points.slice(0, j)].map(([x, z]) => [round(x - x0), round(z - z0)])
  grid.left = round(grid.left - x0)
  grid.right = round(grid.right - x0)
  grid.top = round(grid.top - z0)
  grid.bottom = round(grid.bottom - z0)
}
for (const [part, data] of [
  ['layouts', { id, origin, points }],
  ['venues', grid],
]) {
  await writeFile(
    new URL('../src/circuits/' + part + '/' + name + '.json', import.meta.url),
    JSON.stringify(data) + '\n',
  )
}
