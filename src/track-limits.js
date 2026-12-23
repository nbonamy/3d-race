import { at, circuit, halfWidthAt, isOther, point, project } from './track.js'
import { kerb } from './pavement.js'
import { rsRearSteer } from './dynamics.js'
import { gravelEdge } from './rally/ground.js'

function touches({ s, offset }) {
  const side = Math.sign(offset)
  const edge = circuit.gravel ? gravelEdge(s, side) : halfWidthAt(s) + (kerb(s, side)?.width ?? 0)
  return Math.abs(offset) <= edge + 1e-8
}

// Count contact anywhere across the tread. Body heading differs from
// velocity in a slide, and a single inside wheel can be the last one on.
export function isOffTrack(race) {
  const { s, offset, spec } = race
  if (isOther(circuit)) return Math.abs(offset) > halfWidthAt(s) + 0.55
  if (Math.abs(offset) <= halfWidthAt(s)) return false
  const p = point(s, offset)
  const yaw = at(s).yaw + race.bodyHeading, sn = Math.sin(yaw), cs = Math.cos(yaw)
  const front = race.steer * race.steeringLock
  const rear = spec.id === 'gt3-rs' ? rsRearSteer(race.speed, front) : 0
  for (let axle = 0; axle < 2; axle++) {
    const z = spec.axles[axle], steering = yaw + (axle ? rear : front)
    const dx = Math.cos(steering) * spec.tyres[axle] / 2
    const dz = Math.sin(steering) * spec.tyres[axle] / 2
    for (const x of [-spec.tracks[axle], spec.tracks[axle]]) {
      const cx = p.x + cs * x - sn * z, cz = p.z + sn * x + cs * z
      const a = project(s, cx - dx, cz - dz), b = project(s, cx + dx, cz + dz)
      if (touches(a) || touches(b)) return false
      // Width samples, gravel vertices and kerb ends can split a tread
      // at a whole metre, with the road touching only the middle.
      const i = Math.ceil(Math.min(a.s, b.s))
      if (i < Math.max(a.s, b.s)) {
        const x = a.offset + (b.offset - a.offset) * (i - a.s) / (b.s - a.s)
        if (touches({ s: i, offset: x }) || touches({ s: i - 1e-8, offset: x })) return false
      }
    }
  }
  return true
}
