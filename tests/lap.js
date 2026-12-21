import { brakeNow } from '../src/guide.js'
import { Race } from '../src/race.js'
import { at, angle, point, halfWidthAt } from '../src/track.js'

// Short keyboard taps and explicit countersteering without automatic road following.
export const inputStepMs = 50
export function driveLap(open = false, guide = null, sunny = false) {
  const race = new Race(Infinity, open, sunny),
    inputs = [],
    distances = []
  let maxOffset = 0,
    minClearance = Infinity
  for (let i = 0; i < 4600 && !race.finished && race.lap === 1; i++) {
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
    const ahead = race.s + Math.max(6, race.speed * (open ? 0.35 : 0.5))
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
    for (let j = 0; j < 6; j++) {
      race.step(1 / 120, gas, steer)
      minClearance = Math.min(minClearance, halfWidthAt(race.s) - Math.abs(race.offset))
    }
    distances.push(race.s)
    maxOffset = Math.max(maxOffset, Math.abs(race.offset))
  }
  return { inputs, maxOffset, minClearance, race, distances }
}
