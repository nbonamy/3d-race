import { createGuide } from './guide.js'
import { at, angle, circuit, point } from './track.js'
import { clamp } from './race.js'
import { Ride } from './ride.js'
import { straightMode } from './tyres.js'
import { getCar, wheelbase } from './vehicles.js'
import { rsWing } from './dynamics.js'

// The rally clock starts on GO even if the driver is slow to react.
export function stageStart() {
  return {
    start: 0,
    lineOffset: 0,
    begin(race) { race.countdown = 3 },
    advance(race, dt) {
      const remaining = race.countdown - dt
      race.countdown = remaining > 1e-9 ? remaining : 0
      if (race.countdown) return 0
      race.launch = null
      race.rolling = false
      race.started = true
      return Math.max(0, -remaining)
    },
  }
}

// Only the untimed approach is automatic. This plan is discarded at the line.
export function rollingStart(open, sunny, guide = createGuide(sunny)) {
  const position = (s) => point(s, guide.offset(s, open))
  function pose(s) {
    const a = position(s - 0.5), b = position(s + 0.5)
    const tangent = b.clone().sub(a)
    const yaw = Math.atan2(tangent.x, -tangent.z)
    return {
      offset: guide.offset(s, open),
      heading: angle(yaw - at(s).yaw),
      speed: guide.speed(s, open),
      metres: a.distanceTo(b),
      yaw,
    }
  }
  // Show roughly three seconds of the actual run-up, including the last
  // corner when it is close to the line. Never leave the stage's paved apron.
  let start = 0, duration = 0
  while (duration < 3 && start > (circuit.stage ? -40 : -400)) {
    start--
    const p = pose(start)
    duration += p.metres / Math.max(1, p.speed)
  }
  function place(race, s, dt = 0) {
    const before = pose(race.s)
    const next = pose(s)
    race.s = s
    race.offset = next.offset
    race.heading = next.heading
    race.speed = next.speed
    race.braking = next.speed < before.speed - 0.001
    race.brakeEntry = race.braking ? Math.max(race.brakeEntry, before.speed) : 0
    race.acceleration = dt ? (next.speed - before.speed) / dt : 0
    race.turn = dt ? angle(next.yaw - before.yaw) / dt : 0
    race.aero = race.carId === 'gt3-rs'
      ? rsWing(next.speed, race.braking ? -1 : 1, race.turn * next.speed)
      : Number(getCar(open).open && !race.braking && straightMode(next.speed ** 2, at(s).curve, at(s + 25).curve))
    race.steer = clamp(Math.atan(wheelbase(open) * race.turn / Math.max(1, next.speed)) / race.steeringLock, -1, 1)
    race.spin += next.speed * dt / 0.352
    if (race.spec.rally) {
      // Hand over the actual rally suspension, settled on the local slope.
      race.rearSpin = race.spin
      race.ride.sample(s, race.offset, race.heading, race.sunny)
      race.ride.rates.height = next.speed * Math.sin(at(s).pitch)
      for (const wheel of race.ride.wheels) wheel.speed = race.ride.rates.height
    } else if (dt) race.ride.update(race, dt)
  }
  return {
    start,
    lineOffset: guide.offset(0, open),
    begin(race) {
      place(race, start)
      if (!race.spec.rally) race.ride = new Ride(open, start, race.offset, race.bodyHeading)
    },
    advance(race, dt) {
      const p = pose(race.s)
      const rate = p.speed / Math.max(0.1, p.metres)
      const untilLine = -race.s / rate
      if (dt < untilLine) {
        place(race, race.s + rate * dt, dt)
        return 0
      }
      place(race, 0, untilLine)
      race.rolling = false
      race.started = true
      race.launch = null
      return Math.max(0, dt - untilLine)
    },
  }
}
