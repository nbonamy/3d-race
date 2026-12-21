import { driveLap } from './lap.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, formatTime } from '../src/race.js'
import { at, length, point, rail } from '../src/track.js'

function run(race, seconds, gas = 1, steer = 0) {
  for (let i = 0; i < seconds * 120; i++) race.step(1 / 120, gas, steer)
}

test('the circuit joins smoothly and has clearance for the guardrails', () => {
  assert.ok(point(length - 0.1).distanceTo(point(0.1)) < 0.21)
  assert.ok(point(-10).distanceTo(point(length - 10)) < 0.001)
  for (let i = 0; i < length; i++) assert.ok(Math.abs(at(i).curve) < 1 / (rail * 2))
})
test('clock waits for launch, brake stops the car before engaging reverse', () => {
  const race = new Race()
  run(race, 3, 0)
  assert.equal(race.time, 0)
  run(race, 4)
  assert.ok(race.speed > 28 && gear(race.speed) > 1)
  assert.equal(formatTime(race.time), '0:04.000')
  run(race, 2.7, -1)
  assert.equal(race.speed, 0)
  run(race, 1, -1)
  assert.ok(race.speed < 0)
})
test('left and right steering, runoff drag, barriers and recovery', () => {
  for (const sign of [-1, 1]) {
    const race = new Race()
    run(race, 3)
    const v = race.speed
    run(race, 1.9, 1, sign)
    assert.ok(sign * race.offset > 6 && Math.abs(race.offset) < rail)
    assert.ok(race.speed < v)
    race.reset()
    assert.equal(race.offset, 0)
    assert.equal(race.time, 0)
  }
})
test('finish uses forward unwrapped progress, saves best, carries fractional time', () => {
  const race = new Race(81)
  run(race, 1, -1)
  run(race, 3)
  assert.equal(race.lap, 1)
  race.s = length - 0.1
  race.speed = 30
  race.time = 70
  race.step(1 / 120, 1, 0)
  assert.equal(race.lap, 2)
  assert.ok(race.best > 70 && race.best < 70.005)
  assert.ok(race.time > 0 && race.time < 0.008)
  race.reset()
  assert.equal(race.lap, 1)
  assert.ok(race.best < 71)
})

test('a lap with discrete taps can stay on the racing surface through every bend', () => {
  const { race, maxOffset, inputs } = driveLap()
  assert.equal(race.lap, 2)
  assert.ok(maxOffset < 3)
  assert.ok(inputs.some(([gas]) => gas < 0))
})

test('the open-wheel car has a faster launch and a shorter braking distance', () => {
  const gt = new Race(),
    formula = new Race(Infinity, true)
  run(gt, 4)
  run(formula, 4)
  assert.ok(formula.speed > gt.speed)
  gt.speed = formula.speed = 30
  gt.s = formula.s = 0
  run(gt, 2, -1)
  run(formula, 2, -1)
  assert.ok(formula.s < gt.s)
})

test('a personal best must beat the previous time in leaderboard milliseconds', () => {
  for (const [time, improved] of [
    [61.001, true],
    [61.0003, false],
    [61, false],
    [60, false],
  ]) {
    const race = new Race(time)
    race.started = true
    race.s = length - 0.001
    race.speed = 30
    race.time = 61
    race.step(1 / 120, 1, 0)
    assert.equal(race.lap, 2)
    assert.equal(race.newBest, improved)
    race.reset()
    assert.equal(race.newBest, false)
  }
})
