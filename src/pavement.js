import { at, length, halfWidthAt, circuits, circuit, shelter } from './track.js'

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
export function racingLine(s) {
  const pos = circuit.stage ? Math.max(0, Math.min(length - 1, s)) : wrap(s)
  const line = circuit.id === 'brume' ? stations : circuit.line
  if (!line || pos < line[0][0] || pos >= line.at(-1)[0]) {
    const bend = (d) => Math.tanh(48 * at(pos + d).curve)
    return (bend(0) - 0.69 * bend(27) - 0.31 * bend(-29)) * halfWidthAt(s) * 0.42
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
export function hasKerb(s, side) {
  if (circuit.stage || circuit.kerbs === false) return false
  const segment = circuit.id === 'monaco' ? 2 : 3
  const pos = segment * Math.floor(wrap(s) / segment)
  const curve = at(pos).curve
  return (
    curve * side > 0.004 || Math.abs(curve) > 0.012 || (circuit.id === 'brume' && pos < 122 && side === -1)
  )
}
// The outside edge of the white line is still asphalt. Ramp in as
// the tread climbs the painted bevel, and taper off at the far shoulder.
export function kerbContact(s, x) {
  const d = Math.abs(x)
  const street = circuit.id === 'monaco'
  const halfWidth = halfWidthAt(s)
  const outer = street ? 5.36 : halfWidth + 1.08
  if (d <= halfWidth || d >= outer || !hasKerb(s, Math.sign(x))) return 0
  return Math.min(1, (d - halfWidth) / (street ? 0.12 : 0.22), (outer - d) / 0.13)
}
export function wheelHeight(s, x, kerb = kerbContact(s, x)) {
  const d = Math.abs(x)
  if (d < halfWidthAt(s)) return roadHeight(s, x)
  if (kerb) {
    const street = circuit.id === 'monaco'
    const wave = Math.cos((2 * Math.PI * s) / (street ? 2 : 3))
    return (street ? 0.048 : 0.062) * kerb * (0.93 + 0.07 * wave)
  }
  if (circuit.id === 'monaco') return 0
  if (circuit.id === 'monza' || circuit.survey) return -0.005 + 0.012 * Math.sin(5.5 * s + 2 * x)
  return -0.005 - 0.013 * Math.max(0, d - 7.6) + 0.012 * Math.sin(5.5 * s + 2 * x)
}
