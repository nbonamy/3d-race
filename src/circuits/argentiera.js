import { CatmullRomCurve3, Vector3 } from 'three'
import layout from './layouts/argentiera.json' with { type: 'json' }

const length = 6960
let route
function road() {
  const path = new CatmullRomCurve3(layout.points.map(([x, h, z]) =>
    new Vector3(x / 100, (h - layout.points[0][1]) / 100, z / 100)))
  path.arcLengthDivisions = 4 * length
  return path
}

function smooth(t) {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
function sample(rows, t, column) {
  const d = Math.min(rows.length - 1, Math.max(0, t))
  const i = Math.floor(d), j = Math.min(i + 1, rows.length - 1)
  const a = rows[i], b = rows[j]
  return column === undefined ? a + (b - a) * (d - i) : a[column] + (b[column] - a[column]) * (d - i)
}

export const seaLevel = -layout.points[0][1] / 100
export const shoreline = s => sample(layout.coast, (s - 5700) / 5)

// Use the very triangles drawn on the skyline to join the outer banks.
// In a hairpin, both runs of road must meet at one world-space height.
export const grid = { step: 20, col: 216, row: 96 }
export function hillside(x, z) {
  const u = x / grid.step + grid.col, v = z / grid.step + grid.row
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
  const top = layout.hills[j], bottom = layout.hills[j + 1]
  return seaLevel + (a + b <= 1
    ? top[i] * (1 - a - b) + top[i + 1] * a + bottom[i] * b
    : bottom[i + 1] * (a + b - 1) + top[i + 1] * (1 - b) + bottom[i] * (1 - a))
}

function shapeTerrain(s, x, height, road, cap) {
  const d = Math.abs(x), start = Math.max(5.5, .52 * cap)
  const bank = smooth((d - start) / Math.max(.1, Math.min(108, cap) - start))
  if (bank > 0) {
    const tx = road.x + x * Math.cos(road.yaw), tz = road.z + x * Math.sin(road.yaw)
    const edge = hillside(tx, tz) - road.y + .08
    height += (edge - height) * bank
  }
  if (s >= 5700 && x > 5) {
    const width = shoreline(s)
    const water = smooth((133 - width) / 12) * smooth((x / width - .68) / .32)
    height += (seaLevel - road.y - .12 - height) * water
  }
  return height
}

// Past the beam the service road turns right towards the beach. Keep a
// straight braking lane before it peels away from the earlier hairpins.
function runout(p, d) {
  const lead = 55, radius = 23.5, sweep = 1.45
  const arc = Math.max(0, Math.min(d - lead, radius * sweep))
  const yaw = p.yaw + arc / radius
  const ramp = Math.max(0, Math.min(1, (d - 8) / 87))
  const tail = Math.max(0, d - lead - arc), line = Math.min(d, lead)
  return {
    ...p, yaw, pitch: Math.atan(Math.sin(p.pitch) + 48 / 87 * ramp * (1 - ramp)),
    x: p.x + line * Math.sin(p.yaw) + radius * (Math.cos(p.yaw) - Math.cos(yaw)) + tail * Math.sin(yaw),
    y: p.y + d * Math.sin(p.pitch) + 8 * smooth(ramp),
    z: p.z - line * Math.cos(p.yaw) + radius * (Math.sin(p.yaw) - Math.sin(yaw)) - tail * Math.cos(yaw),
    curve: arc > 0 && !tail ? 1 / radius : 0,
  }
}

// Gradual transitions. The loose sandy climb starts above Porto Palmas.
// The last kilometre switches to a wider, firmer coastal service road.
export const sand = s => smooth((s - 3940) / 370) * smooth((5990 - s) / 80)
export const hardpack = s => smooth((s - 5905) / 110)
function roughness(s) {
  const patches = .55 * Math.cos(s * .072) + .25 * Math.sin(s * .18) + .2 * Math.cos(s * .255)
  return (.77 + .43 * patches + .14 * sand(s)) * (1 - .55 * hardpack(s))
}

function tuneSurface(s, x, sunny, out) {
  const soft = sand(s), hard = hardpack(s), road = 1 - out.verge
  const rut = out.loose
  // Soft sand moves under the wheel. The lower rolling resistance and
  // greater bite of the compacted exit are felt through both axles.
  out.grip *= 1 + road * (-.057 - soft * (.075 + .048 * rut) + hard * (sunny ? .091 : .057))
  out.drag += road * (.086 + soft * (.204 + .145 * rut) - .136 * hard)
  out.loose = rut + road * (.42 * (1 - rut) * soft - .4 * rut * hard)
}

export default {
  id: 'argentiera',
  name: 'Sassari – Argentiera',
  country: 'Italy',
  surface: 'Sand & gravel',
  heightCredit: '© Regione Sardegna',
  category: 'rally',
  stage: true,
  gravel: true,
  get route() { return route ??= road() },
  length,
  halfWidth: 2.6,
  rail: 5.7,
  widths: [
    [0, 3.36], [52, 2.85], [240, 2.67], [490, 2.59], [800, 2.51], [1060, 2.66],
    [1320, 2.54], [1650, 2.65], [1868, 2.72], [1898, 3.21], [1945, 2.75],
    [1986, 3.44], [2012, 2.59], [2098, 2.85], [2215, 2.7], [2410, 2.49],
    [2530, 2.65], [2760, 2.47], [2920, 2.55], [3160, 2.79], [3410, 2.64],
    [3710, 2.59], [3760, 3.07], [3880, 2.67], [4110, 2.61], [4219, 2.91],
    [4257, 3.67], [4300, 2.87], [4340, 3.46], [4370, 2.95], [4414, 3.8],
    [4460, 2.77], [4520, 2.43], [4640, 2.46], [4752, 2.62], [4783, 3.47],
    [4818, 2.52], [4868, 3.03], [4920, 2.51], [5060, 2.68], [5220, 2.5],
    [5340, 2.66], [5393, 3.55], [5433, 2.6], [5550, 2.56], [5655, 3.18],
    [5717, 2.77], [5823, 3.11], [5863, 2.92], [5901, 3.69], [5950, 3.36],
    [6090, 3.08], [6260, 3.28], [6520, 3.16], [6690, 3.27], [6880, 3.46], [6960, 3.59],
  ],
  stops: [0, 444, 815, 1030, 1440, 1898, 1986, 2095, 2449, 2758, 3755, 4257, 4340,
    4414, 4782, 4868, 5202, 5394, 5560, 5656, 5820, 5901, 5962, 6505, 6880],
  junctions: [[1898, -1], [1986, -1], [2223, 1], [3754, 0], [4257, -1], [4414, -1],
    [4782, 1], [4868, -1], [5656, -1], [5963, 1], [6230, -1]],
  roughness,
  tuneSurface,
  runout,
  shapeTerrain,
  crossSection: (s, column) => sample(layout.banks, s / 10, column),
  terrainLimit: (s, side, limit) => side > 0 && s >= 5700 ? shoreline(s) : limit,
}
