import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, electricPower } from '../src/race.js'
import { axleZ, halfTrack, tyreWidth } from '../src/ride.js'
import { selectCircuit } from '../src/track.js'

test('Formula dimensions include the different front and rear tyre widths', () => {
  const [front, rear] = axleZ(true)
  assert.ok(Math.abs(rear - front - 3.4) < 1e-6)
  for (const front of [true, false]) assert.equal(2 * halfTrack(true, front) + tyreWidth(front), 1.9)
})
test('Formula power tapers at speed and braking returns both wings to corner mode', () => {
  selectCircuit('monza')
  assert.equal(electricPower(290 / 3.6), 350)
  assert.equal(electricPower(320 / 3.6), 200)
  assert.equal(electricPower(345 / 3.6), 0)
  const race = new Race(Infinity, true, true)
  const gears = new Set()
  for (const [kph, min, max] of [
    [100, 2, 2.6],
    [200, 4, 5.5],
    [300, 7.5, 10],
    [310, 8, 11],
  ]) {
    while (race.speed * 3.6 < kph && race.time < max) {
      race.step(1 / 120, 1, 0)
      gears.add(gear(race.speed, true))
    }
    assert.ok(race.time >= min && race.time < max, '0–' + kph + ' in ' + race.time)
  }
  assert.deepEqual([...gears], [1, 2, 3, 4, 5, 6, 7, 8])
  assert.ok(race.aero > 0.99)
  for (let i = 0; i < 24; i++) race.step(1 / 120, -1, 0)
  assert.ok(race.aero < 0.02)
})
