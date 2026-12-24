// Offline validation only. Drive using ordinary keyboard states, at 20 Hz.
// The player never calls this controller.
import { createGuide } from '../src/guide.js'
import { Race } from '../src/race.js'
import { angle, at, circuit, halfWidthAt, length, point, selectCircuit } from '../src/track.js'
import { slipAngle } from '../src/rally/physics.js'
import { wheelbase } from '../src/vehicles.js'

export function stageInputs(r, guide) {
  const { s, speed: v, offset } = r
  const overJumps = circuit.id === 'ruuhimaki' && s > 5710 && s < 6220
  const ahead = s + Math.max(7, v * (overJumps ? 0.75 : 0.54))
  const goal = point(ahead, guide.offset(ahead, r.carId)).sub(point(s, offset))
  const error = angle(Math.atan2(goal.x, -goal.z) - at(s).yaw - r.heading + 0.45 * slipAngle(r))
  const turn = 2 * v * Math.sin(error) / Math.max(1, Math.hypot(goal.x, goal.z))
  const feed = Math.atan((wheelbase(r.spec) / Math.max(5, v) + 0.0032 * v) * turn) * 1.45
  const target = Math.min(1, Math.max(-1, (feed + 0.105 * (turn - r.turn)) / r.steeringLock))
  // At 20 Hz the rack unwinds about halfway between decisions. Compare
  // against that neutral position and only press a key if a tap gets closer.
  const correction = target - .5 * r.steer
  const steer = correction > .18 ? 1 : correction < -.18 ? -1 : 0
  // The paved guide returns a flying profile rather than the gravel
  // braking limit. Leave a small reserve for discrete steering inputs.
  const look = s + v * .17
  const limit = circuit.gravel ? guide.target(look, r.carId) : Math.max(2, guide.speed(look, r.carId) * .94)
  const gas = v > limit + 0.1 ? -1 : v > limit - 0.55 ? 0 : 1
  return [gas, r.ride.air > 0.02 ? 0 : steer]
}

export function driveStage(sunny, ticks = 6, stage = 'ruuhimaki', car = 'yaris') {
  selectCircuit(stage)
  const guide = createGuide(sunny)
  const race = new Race(Infinity, car, sunny)
  const inputs = [], jumps = []
  let margin = Infinity, impact = 0, flight = 0, peak = 0
  for (let i = 0; i < Math.max(420, length / 15) * 120 / ticks && !race.finished; i++) {
    const input = stageInputs(race, guide)
    inputs.push(input)
    for (let n = 0; n < ticks && !race.finished; n++) {
      race.step(1 / 120, ...input)
      const sn = Math.sin(race.heading), cs = Math.cos(race.heading)
      for (const w of race.ride.wheels) {
        const edge = halfWidthAt(race.s + w.z * cs - w.x * sn)
        const x = race.offset + w.x * cs + w.z * sn
        margin = Math.min(margin, edge - Math.abs(x) - race.spec.tyres[0] / 2)
      }
      impact = Math.max(impact, race.impact)
      peak = Math.max(peak, race.speed)
      if (race.ride.flight > 0) flight = race.ride.flight
      else if (flight) {
        if (flight > 8) jumps.push({ takeoff: race.s - flight, distance: flight })
        flight = 0
      }
    }
  }
  const clean = race.s === length && race.finished && margin >= 0 && impact === 0
  return { race, inputs, margin, impact, jumps, peak, clean }
}
