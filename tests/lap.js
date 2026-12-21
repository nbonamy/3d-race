import { brakeNow } from '../src/guide.js'
import { Race } from '../src/race.js'
import { at, angle, point, halfWidthAt, circuit } from '../src/track.js'
import { poleReferences } from '../src/circuits/pole-lines.js'

// Plan taps at 10 Hz. Brake for the tightest upcoming radius with room for turn-in.
export function driveLap(open = false, guide = null, sunny = false) {
  const race = new Race(Infinity, open, sunny),
    inputs = [],
    distances = []
  let maxOffset = 0,
    minClearance = Infinity
  for (let i = 0; i < 2300 && !race.finished && race.lap === 1; i++) {
    const road = at(race.s + race.speed * 0.19)
    let gas,
      target = 0
    if (guide) {
      // Drive using just the displayed brake call and the line ahead.
      gas = brakeNow(race.speed, guide.predict(race.s, race.speed, open, race.brakeEntry)) ? -1 : 1
      target = guide.offset(race.s + race.speed * 0.55, open)
    } else {
      let limit = 65
      for (let j = 0; j < 125; j += 5) {
        const curve = Math.abs(at(race.s + j).curve)
        limit = Math.min(limit, Math.sqrt((open ? 16 : 13) / curve + Math.max(0, j - 8) * (open ? 24 : 20)))
      }
      gas = race.speed > limit + 1 ? -1 : race.speed > limit ? 0 : 1
    }
    const error = road.curve * race.speed * 0.66 - race.heading * 2.7 - (race.offset - target) * 0.082
    const correction = (error * race.speed) / 20 - race.steer * 0.52
    let steer = Math.abs(correction) > 0.115 ? Math.sign(correction) : 0
    if (guide && open && poleReferences[circuit.id]) {
      // Follow the displayed path in world space. The old centreline feed-forward
      // cuts inside a sustained offset and cannot verify an edge-hugging trace.
      // Close the loop on measured yaw rate, still using keyboard taps at 10 Hz.
      const ahead = race.s + Math.max(6, race.speed * 0.35)
      const goal = point(ahead, guide.offset(ahead, open)).sub(point(race.s, race.offset))
      const heading = angle(Math.atan2(goal.x, -goal.z) - at(race.s).yaw - race.heading)
      const turn = (2 * race.speed * Math.sin(heading)) / Math.max(1, Math.hypot(goal.x, goal.z))
      const feedback = ((turn - race.turn) * race.speed) / 20
      steer = Math.abs(feedback) > 0.03 ? Math.sign(feedback) : 0
    }
    inputs.push([gas, steer])
    for (let j = 0; j < 12; j++) {
      race.step(1 / 120, gas, steer)
      minClearance = Math.min(minClearance, halfWidthAt(race.s) - Math.abs(race.offset))
    }
    distances.push(race.s)
    maxOffset = Math.max(maxOffset, Math.abs(race.offset))
  }
  return { inputs, maxOffset, minClearance, race, distances }
}
