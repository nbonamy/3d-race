import { CatmullRomCurve3, Vector3 } from 'three'

import { calendar } from './circuits/calendar.js'
import descent from './circuits/descent.js'
import monaco from './circuits/monaco.js'
import monza from './circuits/monza.js'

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
      get route() {
        return (route ??= survey(event.survey.points, event.length, event.levels, event.smoothing ?? 8))
      },
    }
  }),
]
export let circuit, length, halfWidth, rail, tunnels
let stations
const wrap = (s) => (circuit.stage ? Math.max(0, Math.min(length, s)) : ((s % length) + length) % length)
export function selectCircuit(id) {
  circuit = circuits.find((c) => c.id === id) ?? circuits[0]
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

export function bankAssist(s, x, turn) {
  const camber = bank(s, x)
  return camber ? -9.81 * Math.sin(camber.roll) * Math.sign(turn) : 0
}

export function point(s, offset = 0, height = 0) {
  const { x, y, z, yaw } = at(s)
  const rise = bank(s, offset)?.rise ?? 0
  return new Vector3(x + offset * Math.cos(yaw), y + height + rise, z + offset * Math.sin(yaw))
}
// Outside runoffs at Monza. Each trap is defined by the start of the flare,
// full width, end of the trap and return to the standard verge, in metres.
export const runoffs = [
  [-1, 540, 620, 626, 653, 20],
  [1, 649, 704, 748, 864, 24],
  [-1, 895, 1120, 1570, 1760, 26],
  [1, 1740, 1825, 1837, 1867, 21],
  [-1, 1866, 1932, 1970, 2040, 23],
  [-1, 2050, 2210, 2330, 2430, 35],
  [-1, 2440, 2570, 2650, 2790, 33],
  [1, 3550, 3635, 3650, 3700, 26],
  [-1, 3670, 3730, 3750, 3810, 24],
  [1, 3790, 3880, 3980, 4130, 25],
  [-1, 4690, 4820, 5000, 5250, 40],
]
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
  return stations[i].width * (1 - f) + (stations[i + 1] ?? stations[0]).width * f
}

export function barrier(s, side) {
  const base = rail + (circuit.widths ? halfWidthAt(s) - halfWidth : 0)
  const verges = circuit.id === 'monza' ? runoffs : circuit.runoffs
  if (circuit.narrow) {
    const offset = narrowing(s)
    if (offset) return rail - offset
  }
  if (!verges) return base
  const d = wrap(s)
  for (const [sign, a, b, c, e, width] of verges) {
    if (side !== sign || d <= a || d >= e) continue
    const t = Math.min(1, (d - a) / (b - a), (e - d) / (e - c))
    return base + (width - base) * t * t * (3 - 2 * t)
  }
  return base
}
