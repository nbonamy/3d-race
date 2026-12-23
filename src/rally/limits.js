export const start = -48
export const endOf = stage => stage.length + 116

// Restrict each cross-section to its side of the bisector between two
// stretches of road. This matters at the tight hairpins and around the arena.
function bounds(at, end) {
  const limits = new Float32Array(2 * (Math.ceil((end - start) / 4) + 1))
  const stations = []
  for (let s = start; s < end + 4; s += 4) stations.push(at(s))
  for (let i = 0; i < stations.length; i++) {
    const p = stations[i], ux = Math.cos(p.yaw), uz = Math.sin(p.yaw)
    let left = 133, right = 133
    for (let k = 0; k < stations.length; k++) {
      if (i === k) continue
      const x = stations[k].x - p.x, z = stations[k].z - p.z
      if (Math.abs(x) > 267 || Math.abs(z) > 267) continue
      const f = x * ux + z * uz
      const t = (x * x + z * z) / (2 * f)
      if (t > 0) right = Math.min(t, right)
      if (t < 0) left = Math.min(-t, left)
    }
    limits[i * 2] = left
    limits[i * 2 + 1] = right
  }
  return limits
}

// The shoulder mesh and the physical boundary end at the same survey.
// Interpolate rather than jumping to the next normal every four metres.
const surveys = new WeakMap()
export function terrainLimit(stage, at, s, side) {
  const end = endOf(stage)
  if (!surveys.has(stage)) surveys.set(stage, bounds(at, end))
  const limits = surveys.get(stage)
  const t = (Math.max(start, Math.min(end, s)) - start) / 4
  const i = Math.floor(t), k = i * 2 + (side > 0 ? 1 : 0)
  const limit = t === i ? limits[k] : limits[k] + (limits[k + 2] - limits[k]) * (t - i)
  return stage.terrainLimit ? Math.min(limit, stage.terrainLimit(s, side, limit)) : limit
}
