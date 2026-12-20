import { Race } from '../src/race.js'
import { at } from '../src/track.js'

// Plan taps at 10 Hz. Brake for the tightest upcoming radius with room for turn-in.
export function driveLap(open = false) {
  const race = new Race(Infinity, open),
    inputs = []
  let maxOffset = 0
  for (let i = 0; i < 2300 && race.lap === 1; i++) {
    const road = at(race.s + race.speed * 0.19)
    let limit = 65
    for (let j = 0; j < 125; j += 5) {
      const curve = Math.abs(at(race.s + j).curve)
      limit = Math.min(limit, Math.sqrt((open ? 16 : 13) / curve + Math.max(0, j - 8) * (open ? 24 : 20)))
    }
    const error = road.curve * race.speed * 0.66 - race.heading * 2.7 - race.offset * 0.082
    const correction = (error * race.speed) / 20 - race.steer * 0.52
    const steer = Math.abs(correction) > 0.115 ? Math.sign(correction) : 0
    const gas = race.speed > limit + 1 ? -1 : race.speed > limit ? 0 : 1
    inputs.push([gas, steer])
    for (let j = 0; j < 12; j++) race.step(1 / 120, gas, steer)
    maxOffset = Math.max(maxOffset, Math.abs(race.offset))
  }
  return { inputs, maxOffset, race }
}
