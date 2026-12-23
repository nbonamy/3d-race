import { ghostParts } from './car.js'
import { frameAt } from './records.js'
import { clamp, topSpeed } from './race.js'
import { Ride } from './ride.js'
import { angle, at, circuit, escapeAt, isOther, point } from './track.js'
import { straightMode } from './tyres.js'
import { getCar } from './vehicles.js'
import { rsWing } from './dynamics.js'

function rallyPose(position) {
  const [s, offset, bodyHeading, height, pitch, roll, steer, handbrake, speed, ...contact] = position
  return { s, offset, bodyHeading, spin: s / 0.352, speed, handbrake,
    steer, steeringLock: 1, ride: { height, pitch, roll, contact } }
}

// Paved runs store distance and offset, not orientation. Sample either
// side of the clock to face along the recorded line even between 10 Hz ticks.
function replayPose(frames, t, s, offset, open) {
  const start = Math.max(0, t - 120)
  const end = Math.min(frames.at(-1)[0], t + 120)
  const [a, x] = frameAt(frames, start)
  const [b, y] = frameAt(frames, end)
  const { curve } = at(s)
  const escape = !isOther(circuit) && escapeAt(s, Math.sign(offset))
  const outside = escape && Math.abs(offset) > escape.edge(s)
  const forward = (b - a) * (1 - curve * offset)
  const direction = Math.sign(outside ? b - a : forward)
  const travel = outside && point(b, y).sub(point(a, x))
  const distance = travel ? Math.hypot(travel.x, travel.z) : Math.hypot(forward, y - x)
  const speed = clamp((direction * distance * 1000) / (end - start), -9, topSpeed(open))
  // While backing up, the nose still points down the course.
  const bodyHeading = travel && distance > .05 && direction
    ? angle(Math.atan2(travel.x * direction, -travel.z * direction) - at(s).yaw)
    : clamp(Math.atan2((y - x) * direction, Math.max(0.25, Math.abs(forward))), -0.95, 0.95)
  const ride = new Ride(open, s, offset, bodyHeading)
  const wheelbase = ride.axles[1] - ride.axles[0]
  // Estimate the driver's change of direction relative to the centreline.
  // Ignore centimetre-level sampling noise when stopped or changing direction.
  let bend = outside ? 0 : curve
  if (!outside && (b - s) * (s - a) > 1) {
    const entry = Math.atan((offset - x) / (s - a))
    const exit = Math.atan((y - offset) / (b - s))
    bend += (2 * (exit - entry)) / (b - a)
  }
  const steer = clamp(Math.atan(wheelbase * bend) / 0.32, -1, 1)
  const spec = getCar(open)
  let aero = spec.open && straightMode(speed ** 2, curve, at(s + 25).curve) ? 1 : 0
  if (spec.id === 'gt3-rs' && t > start && t < end) {
    const change = 1000 * ((b - s) / (end - t) - (s - a) / (t - start))
    aero = rsWing(speed, change < -0.5 ? -1 : 1, bend * speed ** 2)
  }
  return { s, offset, speed, spin: s / 0.352, bodyHeading, ride, steer, steeringLock: 0.32, aero }
}

const fade = (x) => clamp(x, 0, 1)

export function drawGhost(scene, car, race, frames) {
  const time = race.time * 1000
  const position = frames && frameAt(frames, time)
  if (position) {
    const [s, offset] = position
    const lead = s - race.s
    // Allow side-by-side passes but never fill the chase camera with the ghost.
    const spacing = Math.hypot(Math.max(0, lead) / 4.5, (offset - race.offset) / 2)
    const opacity = 0.56 * fade((spacing - 0.12) / 0.88) * fade((lead + 3) / 3) * fade((240 - lead) / 40)
    if (opacity > 0) {
      const pose = car.spec.rally ? rallyPose(position) : replayPose(frames, time, s, offset, car.carId)
      scene.setTranslucentCopies(ghostParts(car, pose), { opacity, color: [0.25, 0.85, 1] })
      return
    }
  }
  scene.setTranslucentCopies([])
}
