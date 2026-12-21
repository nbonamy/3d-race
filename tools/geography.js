// Save an independent copy of the selected OpenStreetMap features so players
// can inspect and reuse the exact same data as the game under the ODbL.
import { readFile, writeFile } from 'node:fs/promises'
const layers = {
  vegas: { buildings: { minimumHeight: 24, bounds: [-1800, -2340, 365, 820] }, water: ['osm-way-22971030'] },
  baku: { buildings: { minimumHeight: 21, bounds: [-2460, -714, 866, 1659] } },
  singapore: { buildings: { minimumHeight: 28, bounds: [-1980, -1170, 180, 1589] } },
  shanghai: { water: ['osm-relation-2094966'] },
  mexico: { buildings: ['osm-way-1315400018', 'osm-way-377679562'] },
  interlagos: { water: ['osm-way-138417940'] },
  montreal: { water: ['osm-way-129924946', 'osm-relation-2223658', 'osm-way-697836070'] },
  melbourne: { water: ['osm-relation-346429'] },
}
const name = process.argv[2]
const include = layers[name]
if (!include) throw Error('Missing layer selection')
const { id, origin } = JSON.parse(
  await readFile(new URL('../src/circuits/layouts/' + name + '.json', import.meta.url)),
)
const base =
  'https://raw.githubusercontent.com/Makakashan/F1TrackViewer/10c0b6c5ac09cdbc2023c6485a4421d3c6e44af7/public/environments/' +
  id +
  '/'
async function firstPoint() {
  const route = await fetch(
    'https://raw.githubusercontent.com/bacinger/f1-circuits/fda4a2f74728fa033c81ba8d3b628966a4a095d2/circuits/' +
      id +
      '.geojson',
  )
  if (!route.ok) throw Error('Missing circuit origin')
  return (await route.json()).features[0].geometry.coordinates[0]
}
const [lon, lat] = origin ?? (await firstPoint())
const local = ([x, y]) => [
  Math.round((x - lon) * 111195 * Math.cos((lat * Math.PI) / 180)),
  Math.round((lat - y) * 111195),
]
const data = {
  credit: '© OpenStreetMap contributors',
  license: 'https://opendatacommons.org/licenses/odbl/1-0/',
  source: base,
  origin: [lon, lat],
}
for (const [layer, ids] of Object.entries(include)) {
  const response = await fetch(base + layer + '.json')
  if (!response.ok) throw Error(layer)
  const raw = await response.json()
  const items = raw.polygons ?? raw[layer]
  const selected = Array.isArray(ids)
    ? ids.map((id) => items.find((row) => row.id === id))
    : items.filter((item) => {
        if (item.height < ids.minimumHeight || !item.height) return false
        const [x, z] = local(item.footprint[0])
        const [left, top, right, bottom] = ids.bounds
        return x >= left && x <= right && z >= top && z <= bottom
      })
  data[layer] = selected.map((item) => {
    const points = (item.points ?? item.footprint).map(local)
    return {
      id: item.id,
      ...(item.height && !Array.isArray(ids) ? { height: item.height } : {}),
      points: points.filter(([x, y], i) => !i || x !== points[i - 1][0] || y !== points[i - 1][1]),
    }
  })
}
await writeFile(new URL('../public/maps/' + name + '.json', import.meta.url), JSON.stringify(data) + '\n')
