import { landHeight } from './rally/ground.js'
import { kerbAt, kerbPlans, kerbScale, riseAt, standardKerb } from './circuits/kerbs.js'
import { at, length, halfWidthAt, circuits, circuit, shelter, barrier, escapeAt } from './track.js'

// Survey the line from outside entry to late apex. Use the same wheel paths
// to draw the rubber map and to meter the spray from each tire.
const stations = [
  [0, 0],
  [145, -3.6],
  [266, 3.8],
  [362, 1.8],
  [425, 3.9],
  [511, -4],
  [575, -2.8],
  [647, 3.6],
  [765, 1.8],
  [858, 2.1],
  [930, 3.8],
  [1040, 4.1],
  [1106, -2.3],
  [1168, -4.5],
  [1310, 1.3],
  [1386, -3.4],
  [1518, 3.8],
  [1664, 1.2],
  [1730, 3.8],
  [1808, -2.8],
  [1860, 0.1],
  [1930, -4.2],
  [1977, -2.5],
  [2050, 3.7],
  [2140, 1.5],
  [2220, 3.9],
  [circuits[0].length, 0],
]
const wrap = (s) => ((s % length) + length) % length
export function racingHalfWidth(s) {
  return halfWidthAt(s) - (circuit.lineReserve ?? 0)
}
export function racingLine(s) {
  const pos = circuit.stage ? Math.max(0, Math.min(length - 1, s)) : wrap(s)
  const line = circuit.id === 'brume' ? stations : circuit.line
  if (!line || pos < line[0][0] || pos >= line.at(-1)[0]) {
    const bend = (d) => Math.tanh(48 * at(pos + d).curve)
    return (bend(0) - 0.69 * bend(27) - 0.31 * bend(-29)) * racingHalfWidth(s) * 0.42
  }
  const i = line.findIndex(([end]) => end > pos)
  const [a, x] = line[i - 1],
    [b, y] = line[i]
  return x + (y - x) * (0.5 - 0.5 * Math.cos((Math.PI * (pos - a)) / (b - a)))
}
export function drainage(offset) {
  const d = Math.abs(offset) - 0.86
  return Math.exp((-d * d) / 0.24)
}
export function surfaceWater(s, x) {
  const phase = (s * Math.PI * 2) / length
  const wet = 0.87 + 0.12 * Math.sin(phase * 111 + x * 0.15) + 0.15 * Math.sin(phase * 53 + x * 0.29)
  return wet * (1 - 0.96 * shelter(s)) * (1 - 0.48 * drainage(x - racingLine(s)))
}
export function roadHeight(s, x) {
  if (circuit.gravel) return landHeight(s, x)
  const a = (s * 2 * Math.PI) / length
  const crown = 1 - (x / halfWidthAt(s)) ** 2
  return (
    crown *
    (0.016 +
      0.005 * Math.sin(321 * a + x * 0.87) +
      0.003 * Math.cos(172 * a - x * 1.52) +
      0.004 * Math.sin(79 * a - 0.83 * x))
  )
}
export function kerb(s, side) {
  if (circuit.stage || circuit.kerbs === false || !side) return null
  const d = wrap(s)
  const plan = kerbPlans[circuit.id]
  if (plan) return kerbAt(plan, d, side)
  const pos = 3 * Math.floor(d / 3)
  const curve = at(pos).curve
  return curve * side > 0.004 || Math.abs(curve) > 0.012 || (circuit.id === 'brume' && pos < 122 && side < 0)
    ? standardKerb
    : null
}

export function hasKerb(s, side) {
  return !!kerb(s, side)
}

// All decorative paint and gravel start behind the actual kerb, including
// the second row on a wide exit. Leave a small shoulder on bare stretches.
export function apronEdge(s, side) {
  return halfWidthAt(s) + (kerb(s, side)?.width ?? 1.08)
}

export function apronWidth(from) {
  if (circuit.id !== 'monza') return 1.72
  return from === 4690 ? 2.74 : 1.44
}

// A narrow paved return lane follows the tyre barriers behind the gravel.
export function returnEdge(s, side) {
  return Math.max(apronEdge(s, side), barrier(s, side) - 5.2)
}

// Beyond the painted road, the drag of a gravel trap should start at the
// gravel itself. A concrete kerb, city street or escape lane stays firm.
export function pavedReturn(s, offset) {
  if (!circuit.widths) return false
  const side = Math.sign(offset), x = Math.abs(offset)
  const d = wrap(s)
  const strip = kerb(d, side)
  if (strip && x <= halfWidthAt(d) + strip.width) return true
  const escape = escapeAt(d, side)
  if (escape) return escape.paved(d, offset)
  for (const [sign, from, end, width] of circuit.gravelStrips ?? []) {
    if (side === sign && d >= from && d <= end && x < apronEdge(d, side) + width) return false
  }
  for (const [sign, from, , , end, , kind, pavedUntil = from] of circuit.runoffs ?? []) {
    if (side !== sign || d < from || d > end) continue
    if (!kind || d < pavedUntil) return true
    if (kind === 'gravel-road') return x >= returnEdge(d, side)
    if (kind === 'gravel-edge') return false
    if (circuit.id === 'monza') {
      if (d < from + 8 || d > end - 8) return false
      if (d >= 4740 && d <= 5170) return x <= apronEdge(d, side) + 5.64
    }
    return x <= apronEdge(d, side) + apronWidth(from)
  }
  return !!circuit.pavedVerge
}

// The white line itself remains smooth. The normalized load also drives
// the rumble sound, so a low entry kerb is quieter than a raised apex.
export function kerbContact(s, x) {
  const d = Math.abs(x) - halfWidthAt(s)
  if (d <= 0) return 0
  const run = kerb(s, Math.sign(x))
  if (!run) return 0
  if (run === standardKerb) return Math.max(0, Math.min(1, d / 0.22, (run.width - d) / 0.13))
  return (Math.abs(riseAt(run, d)) * kerbScale(run, wrap(s))) / Math.max(0.065, run.height)
}

export function wheelHeight(s, x, contact = kerbContact(s, x)) {
  if (circuit.gravel) return landHeight(s, x)
  const d = Math.abs(x)
  if (d < halfWidthAt(s)) return roadHeight(s, x)
  if (contact) {
    const run = kerb(s, Math.sign(x))
    const wave = Math.cos((2 * Math.PI * (s - run.from)) / run.stripe)
    if (run === standardKerb) return 0.062 * contact * (0.93 + 0.07 * wave)
    const direction = run.kind === 'recessed' ? -1 : 1
    return direction * Math.max(0.065, run.height) * contact * (0.95 + 0.05 * wave)
  }
  if (circuit.id === 'monaco') return 0
  if (circuit.id === 'monza' || circuit.survey) return -0.005 + 0.012 * Math.sin(5.5 * s + 2 * x)
  return -0.005 - 0.013 * Math.max(0, d - 7.6) + 0.012 * Math.sin(5.5 * s + 2 * x)
}
