// Inside a tight second apex, the track normals intersect a few metres past
// the kerb. A wide runoff there would fold both the mesh and the car's path.
// Continue the approach straight past the kerbs, blending back to the local
// road normal over the last few metres where the two roads have merged.
function ramp(t) {
  t = Math.max(0, Math.min(1, t))
  return t * t * (3 - 2 * t)
}

export function createEscape([side, start, open, end, merge, shoulder, outside, lane], at, halfWidthAt, angle) {
  const origin = at(start)
  const { yaw } = origin
  const sin = Math.sin(yaw), cos = Math.cos(yaw)
  const edge = (s) => halfWidthAt(s) + shoulder
  const direction = (s) => s <= merge - 24 ? yaw : yaw + angle(at(s).yaw - yaw) * ramp((s - merge + 24) / 24)

  function section(s) {
    const p = at(s)
    const w = edge(s)
    return { x: p.x + side * w * Math.cos(p.yaw), z: p.z + side * w * Math.sin(p.yaw) }
  }
  // Lateral position of the track-side lip in the incoming straight's frame.
  function across(s) {
    const p = section(s)
    return side * ((p.x - origin.x) * cos + (p.z - origin.z) * sin)
  }
  function wall(s, base) {
    const t = ramp(Math.min((s - start) / (open - start), (merge - 24 - s) / (merge - 24 - end)))
    return base + Math.max(0, edge(s) + outside - across(s) - base) * t
  }

  function paved(s, offset) {
    if (!lane) return true
    const [inner, outer] = lane(s, edge(s), across(s))
    return inner <= side * offset && side * offset <= outer
  }

  // Move in world metres and find the cross section containing the new
  // position. This inversion is only needed for a car off the main circuit.
  function advance(race, distance, turn, lateral = 0) {
    const s = race.s
    const extra = race.offset - side * edge(s)
    const outside = side * extra > 0
    if (!outside && Math.abs(extra) > Math.abs(distance) + Math.abs(lateral) + 0.1) return false
    if (!distance && !lateral) {
      if (outside) race.heading += turn
      return outside
    }
    // A single simulation step can cross the seam in either direction.
    // Always use the old frame for the origin, the new one for the result.
    const p = section(s), roadYaw = at(s).yaw
    const heading = race.heading + roadYaw
    const frame = outside ? direction(s) : roadYaw
    const x = p.x + extra * Math.cos(frame) + distance * Math.sin(heading) + lateral * Math.cos(heading)
    const z = p.z + extra * Math.sin(frame) - distance * Math.cos(heading) + lateral * Math.sin(heading)
    function ahead(t) {
      const q = section(t), a = direction(t)
      return (x - q.x) * Math.sin(a) - (z - q.z) * Math.cos(a) > 0
    }
    if (!ahead(start) || ahead(merge)) return false
    let low = start, high = merge
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2
      if (ahead(mid)) low = mid
      else high = mid
    }
    let next = (low + high) / 2
    const q = section(next), a = direction(next)
    let offset = side * edge(next) + (x - q.x) * Math.cos(a) + (z - q.z) * Math.sin(a)
    if (side * offset <= edge(next)) {
      if (!outside) return false
      // The car is rejoining. Project the last fraction of a metre onto
      // the curved road again, where the normal rotates with the corner.
      for (let i = 0; i < 6; i++) {
        const r = at(next), dx = x - r.x, dz = z - r.z
        offset = dx * Math.cos(r.yaw) + dz * Math.sin(r.yaw)
        const along = dx * Math.sin(r.yaw) - dz * Math.cos(r.yaw)
        if (Math.abs(along) < 0.00001) break
        next += along / Math.max(0.1, 1 - r.curve * offset)
      }
    }
    race.s = next
    race.offset = offset
    race.heading = angle(heading + turn - at(next).yaw)
    return true
  }
  return { side, start, merge, edge, across, direction, wall, advance, lane, paved }
}
