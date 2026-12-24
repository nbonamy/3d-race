import { CatmullRomCurve3, Vector3 } from 'three'

import { calendar } from './circuits/calendar.js'
import descent from './circuits/descent.js'
import ruuhimaki from './circuits/ruuhimaki.js'
import argentiera from './circuits/argentiera.js'
import turini from './circuits/turini.js'
import { terrainLimit } from './rally/limits.js'
import monaco from './circuits/monaco.js'
import monza, { rettifilo, roggia, runoffs } from './circuits/monza.js'
import { roadWidths } from './circuits/widths.js'
import { createEscape } from './circuits/escape.js'

// Survey stations in metres, clockwise from the start lights.
const path = new CatmullRomCurve3(
  [
    [0, 0, 0],
    [0, -3, -120],
    [14, 2, -222],
    [71, 7, -272],
    [184, 9, -272],
    [266, 7, -300],
    [324, 1, -412],
    [407, -3, -449],
    [491, -6, -415],
    [517, -7, -337],
    [481, -5, -264],
    [390, 1, -213],
    [352, 5, -150],
    [388, 11, -89],
    [524, 17, -28],
    [585, 18, 59],
    [549, 13, 145],
    [450, 6, 168],
    [351, 2, 128],
    [239, 3, 155],
    [176, 8, 232],
    [87, 9, 245],
    [19, 6, 187],
    [0, 3, 100],
  ].map((p) => new Vector3(...p)),
  true,
)
path.arcLengthDivisions = 5000
export const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x))

// The GPS outlines supply plan coordinates only. These height profiles are
// art-directed in metres relative to the line, with smooth grades at crests.
function survey(points, metres, levels, sigma) {
  const outline = new CatmullRomCurve3(
    points.map(([x, z]) => new Vector3(x, 0, z)),
    true,
  )
  outline.arcLengthDivisions = metres * 4
  const samples = Array.from({ length: metres }, (_, i) => {
    const p = outline.getPointAt(i / metres)
    const j = levels.findIndex(([s]) => s > i)
    const [s, y] = levels[j - 1],
      [t, h] = levels[j]
    p.y = y + ((h - y) * (i - s)) / (t - s)
    return p
  })
  // Smooth GPS kinks in arc distance, particularly around the hotel hairpin.
  const stations = []
  for (let i = 0; i < metres; i += 3) {
    const p = new Vector3()
    let weight = 0
    for (let d = -3 * sigma; d <= 3 * sigma; d++) {
      const w = Math.exp(-0.5 * (d / sigma) ** 2)
      p.addScaledVector(samples[(i + d + metres) % metres], w)
      weight += w
    }
    stations.push(p.multiplyScalar(1 / weight))
  }
  const start = stations[0].clone()
  const route = new CatmullRomCurve3(stations, true)
  route.arcLengthDivisions = metres * 4
  const scale = metres / route.getLength()
  for (const p of stations) p.sub(start).multiplyScalar(scale)
  route.updateArcLengths()
  return route
}
export const tunnel = [1480, 1900]
export const circuits = [
  {
    id: 'brume',
    name: 'Col de Brume',
    country: 'France',
    length: Math.round(path.getLength()),
    halfWidth: 6.6,
    rail: 10.5,
    route: path,
    stops: [174, 453, 589, 1040, 1135, 1426, 1752, 1876, 1975],
  },
  {
    id: 'monaco',
    name: 'Monaco',
    country: 'Monaco',
    tunnel,
    length: 3337,
    halfWidth: 4.7,
    widths: roadWidths.monaco,
    pavedVerge: true,
    // Sainte Dévote and Mirabeau have paved pockets outside the right turns.
    runoffs: [
      [-1, 107, 138, 146, 184, 18],
      [-1, 1019, 1054, 1064, 1097, 20],
      [-1, 2013, 2027, 2045, 2067, 7.65],
    ],
    // Side, incoming tangent, open section, end of lane, merge, kerb
    // allowance and outer wall measured from the incoming centreline.
    escapes: [[1, 2006, 2022, 2129, 2223, 1.75, 7.25]],
    rail: 5.48,
    stops: [138, 675, 844, 1053, 1186, 1276, 1371, 2015, 2300, 2450, 2620, 2835, 2942],
    route: survey(
      monaco,
      3337,
      [
        [0, 0],
        [150, 2],
        [235, 7],
        [443, 27],
        [611, 38],
        [720, 42],
        [856, 40],
        [945, 36],
        [1070, 27],
        [1110, 25],
        [1190, 18],
        [1250, 15],
        [1380, 8],
        [1430, 7],
        [1640, 8],
        [1710, 7],
        [1910, 1],
        [2020, -2],
        [2800, -2],
        [2980, 0],
        [3337, 0],
      ],
      5,
    ),
  },
  {
    id: 'monza',
    name: 'Monza',
    country: 'Italy',
    length: 5793,
    halfWidth: 6.6,
    widths: roadWidths.monza,
    runoffs,
    escapes: [
      [-1, 540, 614, 760, 864, 2, 14.8, rettifilo],
      [1, 1740, 1820, 1870, 2020, 2, 17.5, roggia],
    ],
    rail: 10.5,
    stops: [617, 1823, 2186, 2542, 3624, 4815],
    route: survey(
      monza,
      5793,
      [
        [0, 0],
        [940, 4],
        [1740, 8],
        [2260, 10],
        [2540, 8],
        [3320, 1],
        [3640, 0],
        [3960, 1],
        [4800, -2],
        [5300, -2],
        [5793, 0],
      ],
      8,
    ),
  },
  descent,
  ...calendar.map((event) => {
    let route
    return {
      ...event,
      widths: roadWidths[event.id] ?? event.widths,
      get route() {
        return (route ??= survey(event.survey.points, event.length, event.levels, event.smoothing ?? 8))
      },
    }
  }),
]
// Rally timing, notes and cameras apply on both tarmac and gravel.
export const rallyStages = [ruuhimaki, argentiera, turini]
export const isRally = (track = circuit) => track.category === 'rally'
export const courses = [...circuits, ...rallyStages]
export const isOther = (track) => track.id === 'brume' || track.id === 'alpine' || track.category === 'other'
export let circuit, length, halfWidth, rail, tunnels
let stations, escapes
const wrap = (s) => (circuit.stage ? Math.max(0, Math.min(length, s)) : ((s % length) + length) % length)
export function selectCircuit(id) {
  circuit = courses.find((c) => c.id === id) ?? circuits[0]
  ;({ length, halfWidth, rail } = circuit)
  tunnels = circuit.tunnels ?? (circuit.tunnel ? [circuit.tunnel] : [])
  const { route } = circuit
  let widthIndex = 1
  stations = Array.from({ length: circuit.stage ? length + 1 : length }, (_, i) => {
    const { x, y, z } = route.getPointAt(i / length)
    const t = route.getTangentAt(i / length)
    let width = halfWidth
    if (circuit.widths) {
      while (circuit.widths[widthIndex][0] < i) widthIndex++
      const [a, w] = circuit.widths[widthIndex - 1], [b, v] = circuit.widths[widthIndex]
      width = w + ((v - w) * (i - a)) / (b - a)
    }
    return { x, y, z, yaw: Math.atan2(t.x, -t.z), pitch: Math.asin(t.y), width }
  })
  for (let i = 0; i < stations.length; i++) {
    stations[i].curve = angle(stations[wrap(i + 3)].yaw - stations[wrap(i - 3)].yaw) / 6
  }
  escapes = circuit.escapes?.map((e) => createEscape(e, at, halfWidthAt, angle))
}
selectCircuit(new URLSearchParams(globalThis.location?.search).get('circuit'))
export function shelter(s) {
  if (!tunnels.length) return 0
  const d = wrap(s)
  for (const [a, end] of tunnels) {
    if (d > a && d < end) return Math.min(1, (d - a) / 9, (end - d) / 9)
  }
  return 0
}
export function at(s) {
  if (circuit.stage && (s < 0 || s >= length)) {
    const end = wrap(s),
      p = stations[end],
      delta = s - end
    if (delta > 0 && circuit.runout) return circuit.runout(p, delta)
    const run = delta * Math.cos(p.pitch)
    return {
      ...p,
      x: p.x + run * Math.sin(p.yaw),
      y: p.y + delta * Math.sin(p.pitch),
      z: p.z - run * Math.cos(p.yaw),
      curve: 0,
    }
  }
  const d = wrap(s),
    i = Math.floor(d),
    f = d - i
  const a = stations[i],
    b = stations[i + 1] ?? stations[0]
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: a.yaw + angle(b.yaw - a.yaw) * f,
    pitch: a.pitch + (b.pitch - a.pitch) * f,
    curve: a.curve + (b.curve - a.curve) * f,
  }
}
// A banking zone eases in/out along the road. Slopes interpolate across
// the width. Integrating the cross slope gives one surface shared by the
// pavement, both cars, the camera, marker arrows and contact shadows.
export function bank(s, offset = 0) {
  if (!circuit.banks) return null
  const d = wrap(s)
  for (const [a, b, c, end, left, right = left] of circuit.banks) {
    if (d <= a || d >= end) continue
    const t = Math.min(1, (d - a) / (b - a), (end - d) / (end - c))
    const blend = t * t * (3 - 2 * t)
    const l = Math.tan((left * Math.PI) / 180) * blend
    const r = Math.tan((right * Math.PI) / 180) * blend
    const width = halfWidthAt(s)
    const x = Math.max(-width, Math.min(width, offset))
    const slope = (l + r) * 0.5 + ((r - l) * x) / (2 * width)
    const rise = x * ((l + r) * 0.5 + ((r - l) * x) / (4 * width))
    // Taper the slope to zero over the first two metres of runoff so a
    // wheel crossing the kerb never snaps between two different tilts.
    const extra = Math.min(2, Math.max(-2, offset - x))
    const fade = 1 - Math.abs(extra) / 2
    return { rise: rise + (slope * extra * (1 + fade)) / 2, roll: Math.atan(slope * fade) }
  }
  return null
}

// Resolve horizontal acceleration into the road surface before comparing
// it with tyre grip. Gravity already acts down the slope in that plane.
export function bankForces(s, x) {
  const camber = bank(s, x)
  if (!camber) return null
  return { gravity: -9.81 * Math.sin(camber.roll), projection: Math.cos(camber.roll) }
}

export function bankAssist(s, x, turn) {
  const forces = bankForces(s, x)
  return forces ? forces.gravity * Math.sign(turn) : 0
}

export function escapeAt(s, side) {
  if (!escapes) return null
  for (const e of escapes) {
    if (side === e.side && s >= e.start && s <= e.merge) return e
  }
  return null
}

export function point(s, offset = 0, height = 0) {
  const { x, y, z, yaw } = at(s)
  const rise = bank(s, offset)?.rise ?? 0
  const d = escapes && wrap(s)
  const escape = escapes && escapeAt(d, Math.sign(offset))
  if (escape && Math.abs(offset) > escape.edge(d)) {
    const edge = escape.side * escape.edge(d), a = escape.direction(d)
    return new Vector3(
      x + edge * Math.cos(yaw) + (offset - edge) * Math.cos(a),
      y + height + rise,
      z + edge * Math.sin(yaw) + (offset - edge) * Math.sin(a),
    )
  }
  return new Vector3(x + offset * Math.cos(yaw), y + height + rise, z + offset * Math.sin(yaw))
}

// Project a nearby world position onto the current stretch of road. The
// station scale changes on the inside and outside of a bend. Stay local so
// a wheel beside a hairpin cannot jump to the opposite leg of the route.
export function project(s, x, z) {
  for (let i = 0; ; i++) {
    const p = at(s), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw)
    const dx = x - p.x, dz = z - p.z
    const offset = dx * cs + dz * sn
    const along = dx * sn - dz * cs
    if (i === 3 || Math.abs(along) < 0.0001) return { s, offset }
    s += Math.max(-4, Math.min(4, along / Math.max(0.35, Math.cos(p.pitch) - p.curve * offset)))
  }
}

// Bring the painted edge and guardrail in together through a street pinch.
// The width in the survey is the gap between the two exposed wall faces.
export function narrowing(s) {
  if (!circuit.narrow) return 0
  const [a, b, c, e, gap] = circuit.narrow
  const d = wrap(s)
  if (d <= a || d >= e) return 0
  const t = Math.min(1, (d - a) / (b - a), (e - d) / (e - c))
  return (rail - (gap * 0.5 + 0.165)) * t * t * (3 - 2 * t)
}
export function halfWidthAt(s) {
  if (!circuit.widths) return halfWidth - narrowing(s)
  const d = wrap(s), i = Math.floor(d), f = d - i
  return stations[i].width * (1 - f) + (stations[i + 1] ?? stations[0]).width * f - narrowing(s)
}

// The walls at street circuits follow the local edge. On permanent circuits
// the grass strip can change width independently of the crash barrier.
export function verge(s) {
  if (!circuit.widths) return rail - narrowing(s)
  const width = halfWidthAt(s)
  return circuit.id === 'monza' ? rail : width + (rail - halfWidth)
}

export function barrier(s, side) {
  if (circuit.gravel) return terrainLimit(circuit, at, s, side)
  const base = verge(s)
  const verges = circuit.runoffs
  if (circuit.narrow && narrowing(s)) return base
  if (!verges && !escapes) return base
  const d = wrap(s)
  let distance = base
  for (const [sign, a, b, c, e, width] of verges ?? []) {
    if (side !== sign || d <= a || d >= e) continue
    const t = Math.min(1, (d - a) / (b - a), (e - d) / (e - c))
    distance += (width - base) * t * t * (3 - 2 * t)
    break
  }
  const escape = escapeAt(d, side)
  return escape ? escape.wall(d, distance) : distance
}
