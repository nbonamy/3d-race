import { brakeNow } from '../src/guide.js'
import { Race } from '../src/race.js'
import { rollingStart } from '../src/rolling-start.js'
import { at, angle, point, halfWidthAt, length } from '../src/track.js'
import { axleZ, halfTrack } from '../src/ride.js'
import { getCar } from '../src/vehicles.js'

// Short keyboard taps and explicit countersteering without automatic road following.
export const inputStepMs = 50
export function driveLap(open = false, guide = null, sunny = false, flying = false, audit = false) {
  const spec = getCar(open)
  const race = new Race(Infinity, open, sunny),
    inputs = [],
    distances = []
  if (flying) race.beginRollingStart(rollingStart(open, sunny, guide ?? undefined))
  let maxOffset = 0,
    minClearance = Infinity,
    minTyreMargin = Infinity,
    maxImpact = 0
  const brakes = [], trace = []
  let brakeZone, lastSample = -Infinity
  const axles = axleZ(open)
  // Long endurance circuits need more than the original five-minute budget.
  const maxInputs = Math.max(6000, Math.ceil(length / 15 / (inputStepMs / 1000)))
  for (let i = 0; i < maxInputs && !race.finished && race.lap === 1; i++) {
    let gas
    if (guide) {
      // Drive using just the displayed brake call and the line ahead.
      gas = brakeNow(race.speed, guide.predict(race.s, race.speed, open, race.brakeEntry)) ? -1 : 1
    } else {
      let limit = 65
      for (let j = 0; j < 125; j += 5) {
        const curve = Math.abs(at(race.s + j).curve)
        limit = Math.min(limit, Math.sqrt((open ? 16 : 13) / curve + Math.max(0, j - 8) * (open ? 24 : 20)))
      }
      gas = race.speed > limit + 1 ? -1 : race.speed > limit ? 0 : 1
    }
    const ahead = race.s + Math.max(6, race.speed * (spec.open ? 0.35 : 0.5))
    const goal = point(ahead, guide ? guide.offset(ahead, open) : 0).sub(point(race.s, race.offset))
    const heading = angle(Math.atan2(goal.x, -goal.z) - at(race.s).yaw - race.heading)
    const turn = (2 * race.speed * Math.sin(heading)) / Math.max(1, Math.hypot(goal.x, goal.z))
    // Predict the wheel's return after each short tap so the test driver can
    // countersteer before the car overshoots. This controller is test-only.
    let steer = 0,
      score = Infinity
    for (const candidate of [0, -1, 1]) {
      const probe = Object.assign(Object.create(Race.prototype), race, { ride: { update() {} } })
      for (let j = 0; j < 12; j++) probe.step(1 / 120, gas, j < 6 ? candidate : 0)
      const predicted = angle(at(probe.s).yaw + probe.heading - at(race.s).yaw - race.heading) / 0.1
      const error = (probe.turn - turn) ** 2 + (predicted - turn) ** 2
      if (error < score) {
        score = error
        steer = candidate
      }
    }
    inputs.push([gas, steer])
    if (audit && !race.rolling) {
      if (gas < 0 && !brakeZone) {
        brakeZone = [race.s, race.s, race.speed * 3.6]
        brakes.push(brakeZone)
      }
      if (brakeZone) brakeZone[1] = race.s
      if (gas >= 0) brakeZone = null
      if (race.time >= lastSample + 0.1) {
        trace.push([race.time, race.s, race.offset, race.speed, gas, steer])
        lastSample = race.time
      }
    }
    for (let j = 0; j < 6; j++) {
      race.step(1 / 120, gas, steer)
      minClearance = Math.min(minClearance, halfWidthAt(race.s) - Math.abs(race.offset))
      if (audit) {
        maxImpact = Math.max(maxImpact, race.impact)
        // Use the rendered chassis yaw, including slip. Negative local Z
        // points forward, exactly as it does when Ride samples the wheel.
        const sn = Math.sin(race.bodyHeading), cs = Math.cos(race.bodyHeading)
        for (const z of axles) for (const side of [-1, 1]) {
          const x = side * (halfTrack(open, z < 0) + (spec.open || spec.performance ? spec.tyres[z < 0 ? 0 : 1] / 2 : 0.15))
          const s = race.s - x * sn - z * cs
          const offset = race.offset + x * cs - z * sn
          minTyreMargin = Math.min(minTyreMargin, halfWidthAt(s) - Math.abs(offset))
        }
      }
      if (race.finished || race.lap !== 1) break
    }
    distances.push(race.s)
    maxOffset = Math.max(maxOffset, Math.abs(race.offset))
    if (audit && (maxImpact > 0 || minTyreMargin < -0.15 || minClearance < 1.05)) break
  }
  const clean = (race.finished || race.lap === 2) && maxImpact === 0 && minTyreMargin >= -0.15 && minClearance >= 1.05
  return { inputs, maxOffset, minClearance, minTyreMargin, maxImpact, clean, brakes, trace, race, distances }
}
