import { at, barrier, circuit, point, halfWidthAt } from '../track.js'
import { gravelHeight, smooth } from './gravel.js'

export const mix = (a, b, t) => a + (b - a) * t
export const noise = (x, z) => .48 * Math.sin(.61 * x + .19 * z) + .29 * Math.sin(.44 * z - .35 * x) +
  .23 * Math.cos(x * .163 - z * .063)
export const junction = (s, side, gap = 12) => circuit.junctions?.some(([t, a]) => (!a || a === side) && Math.abs(t - s) < gap)
export const arena = s => circuit.arena?.(s)
const edgeAt = (s, side) => halfWidthAt(s) + .18 + .115 * noise(s * 2.45, side * 8.53)

// Mesh rows sit on whole metres. Sample the line between their vertices
// so a wheel crossing the irregular gravel edge agrees with the picture.
export function gravelEdge(s, side) {
  const i = Math.floor(s)
  return i === s ? edgeAt(i, side) : mix(edgeAt(i, side), edgeAt(i + 1, side), s - i)
}

export const distances = [0, .51, 1.22, 1.92, 2.74, 4.1, 6, 9.5, 15, 23, 36, 61, 96, 142]

export function groundVertex(s, x) {
  const d = Math.abs(x), w = halfWidthAt(s)
  if (d <= w + 2.45) return gravelHeight(s, x, w)
  const side = Math.sign(x)
  const base = gravelHeight(s, side * (w + 2.45), w)
  const { crossSection } = circuit
  const a = side < 0 ? 3 : 4
  const shoulder = crossSection(s, a) * .1
  const middle = crossSection(s, a + side) * .1
  const far = crossSection(s, a + 2 * side) * .1
  const terrain = d < 10 ? mix(base, shoulder, smooth((d - w - 2.45) / (10 - w - 2.45))) :
    d < 32 ? mix(shoulder, middle, (d - 10) / 22) : mix(middle, far, Math.min(1, (d - 32) / 58))
  // Long shallow undulations suit the increasingly wide triangles in a
  // field. Metre-scale detail here would become a series of launch ramps.
  const ground = terrain + (.39 + noise(s * .111, x) * .21) * noise(s * .43, x * .49) * smooth((d - 5) / 9)
  // The spectator-built jump is only as wide as the finish lane.
  const ramp = circuit.ramp?.(s) ?? 0
  return (circuit.shapeTerrain?.(s, x, ground, at(s), barrier(s, side)) ?? ground) - ramp * smooth((d - 6) / 7)
}

// Beyond the ditch the visible triangles are widely spaced. Sample their
// vertices instead of riding over bumps that only exist in the noise field.
function row(s, side, d) {
  const start = gravelEdge(s, side)
  let k = 1
  while (k < distances.length - 1 && start + distances[k] < d) k++
  const end = Math.min(start + distances[k], barrier(s, side))
  const a = start + distances[k - 1]
  if (d >= end) return groundVertex(s, side * end)
  return mix(groundVertex(s, side * a), groundVertex(s, side * end), (d - a) / (end - a))
}

export function landHeight(s, x) {
  const d = Math.abs(x), w = halfWidthAt(s)
  if (d <= w + 2.45) return gravelHeight(s, x, w)
  const i = Math.floor(s), side = Math.sign(x)
  const y = mix(row(i, side, d), row(i + 1, side, d), s - i)
  return d < w + 2.75 ? mix(gravelHeight(s, x, w), y, smooth((d - w - 2.45) / .3)) : y
}

export function root(s, x, lift = 0) {
  return point(s, x, landHeight(s, x) + lift)
}
