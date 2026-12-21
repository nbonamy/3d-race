import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, electricPower } from '../src/race.js'
import { axleZ, halfTrack, tyreWidth } from '../src/ride.js'
import { film, lateralGrip, brakingGrip } from '../src/tyres.js'
import { racingLine } from '../src/pavement.js'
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

function turnIn(kph, sunny, gas = 0) {
  selectCircuit('monza')
  const race = new Race(Infinity, true, sunny)
  race.started = true
  race.speed = kph / 3.6
  const loads = []
  for (let i = 0; i < 54; i++) {
    race.step(1 / 120, gas, i < 36 ? 1 : 0)
    loads.push((race.speed * race.turn) / 9.81)
  }
  return { race, early: loads[17], sustained: loads[35], released: loads[53] }
}

test('Formula builds lateral load promptly in a fast bend and releases on lift of the steering key', () => {
  const fast = turnIn(250, true)
  assert.ok(fast.early > 3, fast.early)
  assert.ok(fast.sustained > 4.1 && fast.sustained < 5.4, fast.sustained)
  assert.ok(Math.abs(fast.released) < 0.9, fast.released)
  const wet = turnIn(250, false)
  assert.ok(wet.sustained > 3.5 && wet.sustained < fast.sustained)
  const slow = turnIn(100, true)
  assert.ok(slow.sustained > 1.8 && slow.sustained < 2.5)
})

test('Monaco stays in high downforce mode even at full throttle inside the tunnel', () => {
  selectCircuit('monaco')
  const race = new Race(Infinity, true, true)
  race.s = 1520
  race.speed = 60
  for (let i = 0; i < 24; i++) race.step(1 / 120, 1, 0)
  assert.equal(race.aero, 0)
})

test('brake pressure trails off when steering uses the available tyre grip', () => {
  const { race, sustained } = turnIn(200, true, -1)
  const straight = new Race(Infinity, true, true)
  straight.speed = 200 / 3.6
  for (let i = 0; i < 54; i++) straight.step(1 / 120, -1, 0)
  assert.ok(race.speed > straight.speed + 1)
  assert.ok(sustained > 2)
})

test('dry straight braking from 276 to 132 km/h stays close to the Sainte Devote simulation', () => {
  selectCircuit('monza')
  const r = new Race(Infinity, true, true)
  r.speed = 276 / 3.6
  const initial = r.speed
  r.step(1 / 120, -1, 0)
  assert.ok((initial - r.speed) * 120 > 32)
  while (r.speed > 132 / 3.6 && r.time < 3) r.step(1 / 120, -1, 0)
  assert.ok(Math.abs(r.s - 91) < 7, r.s)
  assert.ok(Math.abs(r.time - 1.67) < 0.2, r.time)
})

test('wet tyres find more grip in drained tracks and under cover, with more water loss at speed', () => {
  selectCircuit('monaco')
  const line = racingLine(1400)
  const drained = film(1400, line),
    wet = film(1400, line + 2.6),
    covered = film(1600, 0)
  assert.ok(covered < drained && drained < wet)
  for (const force of [lateralGrip, brakingGrip]) {
    assert.ok(force(3600, covered) > force(3600, drained))
    assert.ok(force(3600, drained) > force(3600, wet))
    assert.ok(force(4900, wet) / force(4900, 0) < force(400, wet) / force(400, 0))
    assert.ok(force(3600, 0) > force(3600, 0, 1))
  }
})

test('high-speed steering uses less lock than a hairpin', () => {
  const slow = turnIn(55, true).race
  const fast = turnIn(250, true).race
  assert.ok(slow.steeringLock > 0.36 && slow.steeringLock <= 0.42)
  assert.ok(fast.steeringLock < 0.105 && fast.steeringLock > 0.05)
})

test('a quick correction at 250 km/h settles on the Monza straight without costing launch speed', () => {
  selectCircuit('monza')
  for (const sunny of [true, false]) {
    const race = new Race(Infinity, true, sunny)
    const hold = (ticks, steer) => {
      for (let i = 0; i < ticks; i++) race.step(1 / 120, 1, steer)
    }
    hold(696, 0)
    assert.ok(Math.abs(race.speed * 3.6 - 250) < 5)
    hold(12, 1)
    assert.ok(race.turn > 0)
    hold(12, -1)
    hold(276, 0)
    assert.ok(Math.abs(race.heading) < 0.01 && Math.abs(race.offset) < 1.5)
    assert.ok(race.speed * 3.6 > 300)
  }
})

test('Formula brakes hard on entry and bleeds pressure across the long 2026 stops', () => {
  // Approach speeds and dry braking zones from Brembo's GP simulations.
  for (const [id, start, kph, target, duration, metres, g] of [
    ['miami', 4540, 320, 78, 3.66, 165, 4],
    ['montreal', 3920, 306, 147, 1.93, 114, 3.7],
    ['mexico', 915, 340, 114, 3.51, 193, 3.6],
  ]) {
    selectCircuit(id)
    const car = new Race(Infinity, true, true)
    car.s = start
    car.speed = kph / 3.6
    car.aero = 1
    let peak = 0
    while (car.speed > target / 3.6 && car.time < 5) {
      const v = car.speed
      car.step(1 / 120, -1, 0)
      peak = Math.max(peak, ((v - car.speed) * 120) / 9.81)
    }
    assert.ok(Math.abs(peak - g) < 0.25, id + ' peak ' + peak)
    assert.ok(Math.abs(car.s - start - metres) < metres * 0.09, id + ' distance ' + (car.s - start))
    assert.ok(Math.abs(car.time - duration) < duration * 0.12, id + ' time ' + car.time)
    assert.equal(car.impact, 0)
  }
})
