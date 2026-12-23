import { circuit, halfWidthAt } from '../track.js'

export const saturate = (x) => Math.min(1, Math.max(0, x))
export function smooth(t) {
  t = saturate(t)
  return t * t * (3 - 2 * t)
}

// A pair of packed wheel paths wander across the road. Loose marbles
// accumulate between them and at the edges. No force points at the paths.
export function rutCentre(s) {
  return 0.19 * Math.sin(s * 0.037) + 0.08 * Math.cos(s * 0.073)
}
export function packed(s, x) {
  const d = Math.abs(x - rutCentre(s)) - 0.79
  return Math.exp((-d * d) / 0.29)
}
export function roughness(s) {
  if (circuit.roughness) return circuit.roughness(s)
  return 0.52 + 0.31 * Math.sin(0.081 * s) + 0.17 * Math.cos(0.23 * s) +
    0.55 * smooth((s - 6780) / 80) * smooth((7390 - s) / 80)
}

export function gravelHeight(s, x, width = halfWidthAt(s)) {
  const d = Math.abs(x) - width
  const shoulder = smooth((d + 0.4) / 1.24)
  const t = Math.max(-width, Math.min(width, x))
  const slope = (circuit.crossSection?.(s, 0) ?? 0) * 0.001
  const crown = (1 - (t / width) ** 2) * 0.052
  const rough = roughness(s) + 0.8 * shoulder
  const wave = 0.010 * Math.sin(0.84 * s + x * 1.36) + 0.007 * Math.cos(1.71 * s - x * 0.73)
    + 0.018 * Math.sin(0.43 * s + x * 0.42)
  const ditch = -0.23 * smooth(d / 1.36) + 0.33 * smooth((d - 1.45) / 2.45)
  return crown + t * slope - 0.024 * packed(s, x) + rough * wave + ditch
}

// Grip, rolling resistance and particle colour use the same material mix.
export function gravelAt(s, x, sunny, out) {
  const edge = Math.abs(x) - halfWidthAt(s)
  const verge = smooth((edge + 0.04) / 0.72)
  const loose = 1 - packed(s, x) * (1 - smooth((edge + 1) / 0.88))
  const fines = 0.5 + 0.32 * Math.sin(s * 0.053) + 0.18 * Math.sin(s * 0.174 - x)
  const water = sunny ? 0 : 0.62 + 0.38 * fines
  // Soft grass still has to support a standing start, including in reverse
  // in the rain. The previous drag exceeded all four tyres' available grip.
  out.grip = (1.13 - 0.117 * loose - 0.048 * fines - 0.15 * smooth((edge + 0.5) / 0.7)
    - 0.24 * verge) * (1 - water * (0.197 + 0.092 * verge))
  out.drag = 0.275 + 0.166 * loose + 0.12 * water + 0.82 * smooth(edge + 0.64) + 0.24 * verge
  out.loose = loose
  out.verge = verge
  circuit.tuneSurface?.(s, x, sunny, out)
  return out
}
