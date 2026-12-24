import { CatmullRomCurve3, Vector3 } from 'three'
import layout from './layouts/turini.json' with { type: 'json' }

// 2024 Rallye Monte-Carlo SS17. Local heights start at the timing beam.
// The roads widen through La Bollène and at the switchback entries.
const length = 14800
let route
function road() {
  const path = new CatmullRomCurve3(
    layout.points.map(([x, h, z]) => new Vector3(x / 100, (h - layout.points[0][1]) / 100, z / 100)),
  )
  path.arcLengthDivisions = 4 * length
  return path
}

const widths = [
  [0, 3.2],
  [62, 2.8],
  [342, 2.63],
  [1250, 2.66],
  [1900, 2.8],
  [2090, 2.63],
  [2530, 2.73],
  [3020, 2.64],
  [3212, 3.04],
  [3610, 3.28],
  [3880, 2.91],
  [4470, 2.84],
  [4890, 3],
  [5010, 3],
  [5490, 2.82],
  [6050, 2.94],
  [6420, 2.8],
  [7930, 2.87],
  [8700, 2.78],
  [10120, 2.88],
  [11100, 2.68],
  [12670, 2.83],
  [13200, 2.73],
  [13990, 2.88],
  [14690, 3],
  [length, 3.2],
]
const stops = [0]
for (const [s, , , detail] of layout.notes) {
  if (detail !== 'Hairpin') continue
  const apex = s + 23
  stops.push(apex)
  const i = widths.findIndex(([d]) => d > apex)
  const [a, u] = widths[i - 1],
    [b, v] = widths[i]
  const shoulder = (d) => [d, u + ((v - u) * (d - a)) / (b - a)]
  widths.splice(i, 0, shoulder(apex - 55), [apex - 8, 3.39], [apex + 8, 3.39], shoulder(apex + 47))
}

export default {
  id: 'turini',
  name: 'Col de Turini',
  country: 'France',
  surface: 'Tarmac',
  heightCredit: '© IGN France',
  category: 'rally',
  stage: true,
  geography: true,
  load: () => import('../rally/turini.js'),
  get route() {
    return (route ??= road())
  },
  altitude: layout.points[0][1] / 100,
  tunnels: layout.tunnels,
  bridges: layout.bridges,
  notes: layout.notes,
  length,
  stops,
  widths,
  halfWidth: 3.2,
  rail: 3.82,
  pavedVerge: true,
  roadColumns: 6,
}
