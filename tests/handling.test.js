import test from 'node:test'
import assert from 'node:assert/strict'
import { Race } from '../src/race.js'
import { selectCircuit } from '../src/track.js'

const cars = ['formula', 'amg-gt3', 'gt3-rs', 'tr010']
const dt = 1 / 120

// Use the same stretch of the Monza straight for each manoeuvre, away from
// banking and kerbs. Keep the actual speed, heading and suspension dynamics.
function approach(car, kph, sunny = true) {
  const race = new Race(Infinity, car, sunny)
  race.started = true
  race.s = 120
  race.speed = kph / 3.6
  return race
}

test('slowing from 200 to 80 km/h is car-specific and takes more distance in rain', () => {
  selectCircuit('monza')
  // 200–80 km/h at full pedal. These are game calibration bands in metres,
  // separate from the individual high-speed F1 braking zones in formula.test.js.
  for (const [car, min, max] of [
    ['formula', 54, 58],
    ['amg-gt3', 68, 74],
    // The RS uses the road tyres, active rear wing and measured 70 and
    // 100 mph stopping targets covered by performance.test.js.
    ['gt3-rs', 90, 95],
    ['tr010', 57, 62],
  ]) {
    const distance = (sunny) => {
      const race = approach(car, 200, sunny)
      const start = race.s
      race.aero = race.open ? 1 : 0
      const target = 80 / 3.6
      for (let i = 0; i < 5 / dt; i++) {
        const { s, speed } = race
        race.step(dt, -1, 0)
        assert.equal(race.impact, 0, car)
        if (race.speed <= target) {
          const fraction = (speed - target) / (speed - race.speed)
          return s - start + fraction * (race.s - s)
        }
      }
      assert.fail(car + ' did not slow to 80 km/h in five seconds')
    }
    const dry = distance(true)
    assert.ok(dry >= min && dry <= max, car + ' used ' + dry + ' m')
    assert.ok(distance(false) > dry, car)
  }
})

test('the Toyota stays near the Hypercar 3 g peak, including air resistance', () => {
  selectCircuit('monza')
  const race = approach('tr010', 331)
  let peak = 0
  for (let i = 0; i < 60; i++) {
    const speed = race.speed
    race.step(dt, -1, 0)
    peak = Math.max(peak, (speed - race.speed) / dt / 9.81)
  }
  assert.ok(peak > 2.9 && peak < 3.1, peak)
})

test('a short steering input builds progressively and a correction reverses the turn promptly', () => {
  selectCircuit('monza')
  // Time for yaw to reverse after 200 ms of sustained right steering.
  for (const [car, minMs, maxMs] of [
    ['formula', 75, 100],
    ['amg-gt3', 115, 145],
    ['gt3-rs', 100, 130],
    ['tr010', 90, 120],
  ]) {
    const race = approach(car, 160)
    for (let i = 0; i < 12; i++) race.step(dt, 0, 1)
    const early = race.turn
    for (let i = 0; i < 12; i++) race.step(dt, 0, 1)
    assert.ok(early > 0.53 * race.turn && early < 0.8 * race.turn, car)
    let ticks = 0
    while (race.turn >= 0 && ticks < 24) {
      race.step(dt, 0, -1)
      ticks++
    }
    const delay = ticks * dt * 1000
    assert.ok(delay >= minMs && delay <= maxMs, car + ' reversed after ' + delay + ' ms')
    assert.equal(race.impact, 0)
  }
})

test('a held hairpin turn retains braking authority without allowing full straight-line braking', () => {
  selectCircuit('monza')
  for (const car of cars) for (const sunny of [true, false]) {
    const turn = (steer, pedal) => {
      const race = approach(car, 60, sunny)
      for (let i = 0; i < 36; i++) race.step(dt, 0, steer)
      const entry = race.speed
      for (let i = 0; i < 30; i++) race.step(dt, pedal, steer)
      assert.equal(race.impact, 0)
      return { loss: entry - race.speed, lateral: steer * race.turn * race.speed }
    }
    const straight = turn(0, -1)
    for (const steer of [-1, 1]) {
      // Compare against the same car and surface. The road car on wet
      // tyres has much less lateral grip than the dry single-seater.
      const braking = turn(steer, -1), coasting = turn(steer, 0)
      const share = braking.lateral / coasting.lateral
      assert.ok(coasting.lateral > 8 && share > 0.74 && share < 0.87, car + ' lateral share ' + share)
      const fraction = braking.loss / straight.loss
      assert.ok(fraction > 0.4 && fraction < 0.8, car + ' braking fraction ' + fraction)
    }
  }
})
