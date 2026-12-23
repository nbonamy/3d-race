import test from 'node:test'
import assert from 'node:assert/strict'
import { createGuide } from '../src/guide.js'
import { Race } from '../src/race.js'
import { selectCircuit } from '../src/track.js'

const dt = 1 / 120

// Use the actual approach so the car reaches the braking point with the
// correct wheel loads, pitch and speed for the current weather.
function approach(sunny) {
  selectCircuit('ruuhimaki')
  const car = new Race(Infinity, 'yaris', sunny)
  for (let i = 0; i < 720 && car.speed * 3.6 < 100; i++) car.step(dt, 1, 0)
  assert.ok(car.speed * 3.6 >= 100)
  return car
}

test('the Yaris stops from 100 km/h on the opening straight and retains the wet penalty', () => {
  function stop(sunny) {
    const car = approach(sunny)
    const start = car.s
    for (let i = 0; i < 480 && car.speed > 0; i++) car.step(dt, -1, 0)
    assert.equal(car.speed, 0)
    assert.equal(car.impact, 0)
    assert.equal(car.handbrake, 0)
    return car.s - start
  }
  const dry = stop(true), wet = stop(false)
  assert.ok(dry > 29 && dry < 32.5, 'dry stop in ' + dry + ' m')
  assert.ok(wet > dry + 3 && wet < 38.5, 'wet stop in ' + wet + ' m')
})

test('turning under the pedal still shares grip between braking and steering', () => {
  const straight = approach(true)
  const turning = approach(true)
  for (let i = 0; i < 36; i++) {
    straight.step(dt, -1, 0)
    turning.step(dt, -1, 1)
  }
  assert.ok(turning.turn > 0.3)
  assert.ok(turning.speed > straight.speed && turning.speed * 3.6 < 90)
  assert.equal(turning.handbrake, 0)
})

test('the first square right gives a later braking cue on dry gravel', () => {
  selectCircuit('ruuhimaki')
  // Hold approach speed constant to isolate the red arrows from acceleration.
  const speed = 150 / 3.6
  for (const [sunny, before, after] of [[true, 635, 645], [false, 622, 632]]) {
    const guide = createGuide(sunny)
    const distance = guide.predict(before, speed)
    assert.ok(distance > 0 && distance <= after - before)
    assert.equal(guide.predict(after, speed), 0)
  }
})
