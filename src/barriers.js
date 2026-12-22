import { at, barrier, length, point, rail, narrowing } from './track.js'
import { getCar } from './vehicles.js'

// Work in metres along the current tangent and out towards the rail. The
// nose, wings, mirrors and turned front tyres all extend beyond the axles.
function footprint(open, yaw) {
  const car = getCar(open)
  const front = car.performance ? car.length / 2 + 0.04 : car.open ? 2.8 : 2.34,
    rear = car.performance ? car.length / 2 + 0.04 : car.open ? 2.32 : 2.38,
    width = car.performance ? car.width / 2 + 0.12 : car.open ? 1.09 : 1.26
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw)
  const corner = (f, x) => ({ f: f * cos - x * sin, x: x * cos + f * sin })
  // Only the two edges facing the wall can touch first. Split them at the
  // outermost corner so each edge runs from the rear towards the nose.
  return sin > 0
    ? [corner(-rear, width), corner(front, width), corner(front, -width)]
    : [corner(-rear, -width), corner(-rear, width), corner(front, width)]
}

function contact(s, side, car) {
  const p = at(s),
    sin = Math.sin(p.yaw),
    cos = Math.cos(p.yaw)
  const step = length / Math.ceil(length / 1.5)
  const centre = Math.floor(s / step)
  function sample(i) {
    const t = i * step
    // Allow for the corrugation, printed board faces and suspension roll.
    const q = point(t, side * (barrier(t, side) - 0.22))
    const dx = q.x - p.x,
      dz = q.z - p.z
    return { f: dx * sin - dz * cos, x: side * (dx * cos + dz * sin) }
  }
  let limit = Infinity,
    yaw = 0
  function check(a, b) {
    const df = b.f - a.f
    if (df <= 0 || b.f < car[0].f || a.f > car[2].f) return
    const slope = (b.x - a.x) / df
    for (let j = 0; j < 2; j++) {
      const c = car[j],
        d = car[j + 1]
      const lo = Math.max(c.f, a.f),
        hi = Math.min(d.f, b.f)
      if (hi < lo || d.f === c.f) continue
      // The gap is linear over this overlap, so its minimum is at an end.
      const tilt = (d.x - c.x) / (d.f - c.f)
      const f = slope > tilt ? lo : hi
      const gap = a.x + slope * (f - a.f) - c.x - tilt * (f - c.f)
      if (gap < limit) {
        limit = gap
        yaw = side * Math.atan(slope)
      }
    }
  }
  const mid = sample(centre)
  for (const dir of [-1, 1]) {
    let a = mid
    for (let i = 1; i <= 16; i++) {
      const b = sample(centre + dir * i)
      if (dir > 0) check(a, b)
      else check(b, a)
      if (b.f * dir > 3.3) break
      a = b
    }
  }
  return { limit, yaw }
}

export function guardrail(race) {
  const side = Math.sign(race.offset),
    d = Math.abs(race.offset)
  if (d < rail - narrowing(race.s) - 3.5) return
  const bounds = () => contact(race.s, side, footprint(race.carId ?? race.open, side * race.bodyHeading))
  const wall = bounds()
  if (d <= wall.limit) return
  const into = side * race.speed * Math.sin(race.heading - wall.yaw)
  if (into > 0) {
    const impulse = Math.min(1, into / 8)
    race.impact = Math.max(race.impact, impulse)
    race.speed *= 1 - 0.38 * impulse
    race.heading = wall.yaw - side * Math.sign(race.speed) * (0.04 + 0.08 * impulse)
    race.turn = 0
  }
  // Recheck after the nose turns away; the tail can swing into the rail.
  race.offset = side * (Math.min(wall.limit, bounds().limit) - 0.035)
}
