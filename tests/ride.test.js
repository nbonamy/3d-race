import { shutterFraction } from '../src/ride.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Race } from '../src/race.js'
import { length } from '../src/track.js'
import { roadHeight, wheelHeight, racingLine, surfaceWater } from '../src/pavement.js'

test('road crown, rubber and drainage join at the start line', () => {
  for (let x = -6.5; x <= 6.5; x += 0.5) {
    assert.ok(Math.abs(roadHeight(0, x) - roadHeight(length, x)) < 1e-6)
    assert.ok(Math.abs(surfaceWater(-3, x) - surfaceWater(length - 3, x)) < 1e-5)
  }
  for (let s = 0; s < length; s += 3) {
    const line = racingLine(s)
    assert.ok(Math.abs(line) < 4.8)
    assert.ok(surfaceWater(s, line + 0.86) < surfaceWater(s, line + 1.94))
    assert.ok(Math.abs(roadHeight(s, 0)) < 0.035)
  }
  assert.ok(wheelHeight(30, -7) > 0.05)
  assert.ok(wheelHeight(30, 7) < 0.01)
})

test('GT transfers load, dives under braking and settles after stopping', () => {
  const car = new Race()
  const step = (gas, steer, n) => {
    for (let i = 0; i < n; i++) car.step(1 / 120, gas, steer)
  }
  step(1, 0, 350)
  assert.ok(car.ride.pitch > 0)
  step(-1, 1, 38)
  assert.ok(car.ride.pitch < -0.01)
  assert.ok(car.ride.roll > 0.012)
  assert.ok(car.ride.chase < 0)
  step(-1, 0, 190)
  step(0, 0, 240)
  assert.ok(Math.abs(car.ride.chase) < 0.001)
  car.reset()
  assert.equal(car.ride.roll, 0)
  assert.equal(car.ride.pitch, 0)
})

test('only the wheels on the kerb lift, then the chassis leans away', () => {
  const race = new Race()
  race.s = 30
  race.offset = -6.17
  for (let i = 0; i < 120; i++) race.ride.update(race, 1 / 120)
  const [lf, lr, rf, rr] = race.ride.contact
  assert.ok(lf > 0.05 && lr > 0.05)
  assert.ok(rf < 0.02 && rr < 0.02)
  assert.ok(race.ride.roll < -0.02)
})

test('shutter follows speed with consistent exposure across frame rates', () => {
  assert.equal(shutterFraction(0, 1 / 60), 0)
  assert.equal(shutterFraction(50, 0), 0)
  assert.ok(shutterFraction(45, 1 / 60) > shutterFraction(12, 1 / 60))
  assert.equal(shutterFraction(40, 1 / 60) / 60, shutterFraction(40, 1 / 30) / 30)
  assert.ok(shutterFraction(80, 1 / 144) <= 1)
})
