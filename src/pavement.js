import { at, length, halfWidth } from './track.js'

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
  [length, 0],
]
const wrap = (s) => ((s % length) + length) % length
export function racingLine(s) {
  const pos = wrap(s)
  const i = stations.findIndex(([end]) => end > pos)
  const [a, x] = stations[i - 1],
    [b, y] = stations[i]
  return x + (y - x) * (0.5 - 0.5 * Math.cos((Math.PI * (pos - a)) / (b - a)))
}
export function drainage(offset) {
  const d = Math.abs(offset) - 0.86
  return Math.exp((-d * d) / 0.24)
}
export function surfaceWater(s, x) {
  const phase = (s * Math.PI * 2) / length
  const wet = 0.87 + 0.12 * Math.sin(phase * 111 + x * 0.15) + 0.15 * Math.sin(phase * 53 + x * 0.29)
  return wet * (1 - 0.48 * drainage(x - racingLine(s)))
}
export function roadHeight(s, x) {
  const a = (s * 2 * Math.PI) / length
  const crown = 1 - (x / halfWidth) ** 2
  return (
    crown *
    (0.016 +
      0.005 * Math.sin(321 * a + x * 0.87) +
      0.003 * Math.cos(172 * a - x * 1.52) +
      0.004 * Math.sin(79 * a - 0.83 * x))
  )
}
export function hasKerb(s, side) {
  const pos = 3 * Math.floor(wrap(s) / 3)
  const curve = at(pos).curve
  return curve * side > 0.004 || Math.abs(curve) > 0.012 || (pos < 122 && side === -1)
}
export function wheelHeight(s, x) {
  const d = Math.abs(x)
  if (d < 6.59) return roadHeight(s, x)
  if (d < 7.68 && hasKerb(s, x < 0 ? -1 : 1)) {
    return (
      0.062 *
      Math.min(1, (d - 6.59) / 0.23, (7.68 - d) / 0.13) *
      (0.93 + 0.07 * Math.cos((2 * Math.PI * s) / 3))
    )
  }
  return -0.005 - 0.013 * Math.max(0, d - 7.6) + 0.012 * Math.sin(5.5 * s + 2 * x)
}
