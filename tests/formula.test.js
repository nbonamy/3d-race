import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, electricPower } from '../src/race.js'
import { axleZ, halfTrack, tyreWidth } from '../src/ride.js'
import { film, lateralGrip, brakingGrip } from '../src/tyres.js'
import { racingLine } from '../src/pavement.js'
import { selectCircuit, at, angle } from '../src/track.js'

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
      // Measure acceleration along a fixed tangent, without relying on road following.
      race.s = race.offset = race.heading = 0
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

test('neutral steering does not follow road bends or pull towards the road heading', () => {
  selectCircuit('monza')
  for (const open of [false, true]) {
    for (const sunny of [false, true]) {
      for (const heading of [-0.08, 0, 0.08]) {
        const race = new Race(Infinity, open, sunny)
        race.started = true
        race.s = 1100
        race.speed = 35
        race.heading = heading
        const initial = at(race.s).yaw + race.heading
        for (let i = 0; i < 24; i++) race.step(1 / 120, 0, 0)
        assert.equal(race.turn, 0)
        assert.ok(Math.abs(angle(at(race.s).yaw + race.heading - initial)) < 1e-10)
        assert.equal(race.impact, 0)
      }
    }
  }
})

test('steering still returns smoothly to neutral without straightening the cars heading', () => {
  selectCircuit('monza')
  for (const open of [false, true]) {
    for (const sunny of [false, true]) {
      const race = new Race(Infinity, open, sunny)
      race.started = true
      race.speed = 100 / 3.6
      const initial = at(race.s).yaw + race.heading
      for (let i = 0; i < 12; i++) race.step(1 / 120, 0, 1)
      assert.ok(race.steer > 0 && race.steer < 1, 'retain gradual steering response')
      assert.ok(race.turn > 0)
      for (let i = 0; i < 120; i++) race.step(1 / 120, 0, 0)
      assert.ok(Math.abs(race.turn) < 0.001 && Math.abs(race.steer) < 0.001)
      assert.ok(angle(at(race.s).yaw + race.heading - initial) > 0.02, 'keep the direction chosen by the driver')
      assert.equal(race.impact, 0)
    }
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
