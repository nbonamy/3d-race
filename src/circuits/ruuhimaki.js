import { CatmullRomCurve3, Vector3 } from 'three'
import layout from './layouts/ruuhimaki.json' with { type: 'json' }

// The event builds this lip in the arena. It is missing in the laser scan.
// Its approach and landing are part of the mesh, never a launch trigger.
function ramp(s) {
  const d = s - 7720
  return 2.45 * Math.exp(-((d / (d < 0 ? 23 : 19)) ** 2))
}

function road() {
  const path = new CatmullRomCurve3(layout.points.map(([x, h, z], i) =>
    new Vector3(x / 100, (h - layout.points[0][1]) / 100 + ramp(i * 5), z / 100)))
  path.arcLengthDivisions = 31040
  return path
}

export function crossSection(s, column) {
  const n = Math.min(layout.banks.length - 1, Math.max(0, s / 20))
  const i = Math.floor(n), next = Math.min(layout.banks.length - 1, i + 1)
  return layout.banks[i][column] * (1 - n + i) + layout.banks[next][column] * (n - i)
}

let route

export default {
  id: 'ruuhimaki',
  name: 'Ruuhimäki',
  country: 'Finland',
  surface: 'Gravel',
  heightCredit: '© NLS Finland',
  category: 'rally',
  mapCredit: true,
  stage: true,
  gravel: true,
  get route() { return route ??= road() },
  length: 7760,
  crossSection,
  ramp,
  arena: s => s > 6802 && s < 7370,
  junctions: [[730, -1], [1550, -1], [2390, 1], [3830, -1], [5260, 1], [6510, -1], [6800, -1], [7650, 0]],
  // Gravel edge to centre estimates from recce, widened at road mouths.
  halfWidth: 2.75,
  rail: 5.85,
  widths: [
    [0, 3.25], [70, 2.73], [375, 2.59], [699, 2.55], [728, 3.65], [754, 2.44],
    [1110, 2.4], [1380, 2.55], [1523, 2.6], [1551, 3.58], [1570, 2.68],
    [1850, 2.5], [2362, 2.6], [2390, 3.36], [2410, 2.51], [2720, 2.48],
    [3050, 2.75], [3460, 2.56], [3800, 2.55], [3830, 4.25], [3870, 3.35],
    [4360, 3.28], [5030, 3.36], [5380, 3.24], [5640, 3.45], [6280, 3.25],
    [6490, 3.35], [6510, 4.08], [6540, 2.96], [6660, 2.83], [6770, 2.85],
    [6800, 3.95], [6840, 3.05], [7040, 3.22], [7215, 3.56], [7315, 3.76],
    [7380, 3.23], [7540, 3.02], [7690, 3.47], [7760, 4.38],
  ],
  stops: [0, 730, 1550, 2390, 2710, 3630, 3830, 4380, 5260, 5560, 5880, 6042, 6510, 6800, 7280, 7720],
}
