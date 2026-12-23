import { slipAngle, stepRally } from './physics.js'

export const runoutTime = 1.8

// The finish beam can catch the car in mid-air. Animate an independent
// copy past it, leaving the official clock, ghost and network state frozen.
export function afterFinish(race, car, dt) {
  if (!race?.finished || !race.spec.rally) return null
  if (!car) {
    const ride = Object.assign(Object.create(Object.getPrototypeOf(race.ride)), structuredClone(race.ride))
    return Object.assign(Object.create(Object.getPrototypeOf(race)), race, { ride, elapsed: 0 })
  }
  const end = Math.min(car.elapsed + dt, runoutTime)
  // Let the tyres settle before braking. Correct for the drift the car
  // carried over the jump. This never runs on a player-controlled car.
  while (car.elapsed < end - 1e-9) {
    const h = Math.min(1 / 120, end - car.elapsed)
    const aim = Math.atan2(car.offset, Math.max(12, car.speed * .85))
    // Aim from the direction of travel. Unwind most of the slip at
    // the front wheels so a sideways touchdown doesn't steer into the bank.
    const slip = slipAngle(car)
    const course = car.heading - slip + aim
    const steer = Math.max(-1, Math.min(1, -8 * course - car.turn - .75 * slip / car.steeringLock))
    const brake = car.elapsed > .56 && car.speed > 5
    stepRally(car, h, brake ? -1 : 0, steer, false)
    car.elapsed += h
  }
  car.elapsed = end
  return car
}
