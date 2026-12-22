import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, electricPower } from '../src/race.js'
import { axleZ, halfTrack, tyreWidth } from '../src/ride.js'
import { film, lateralGrip, brakingGrip } from '../src/tyres.js'
import { racingLine } from '../src/pavement.js'
import { selectCircuit, at, angle, circuit } from '../src/track.js'
import { brakeNow, createGuide } from '../src/guide.js'
import { driveLap } from './lap.js'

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

// A repeatable, progressively lighter keyboard input for comparing complete
// braking zones. This is a test driver, not a measured F1 pedal-pressure trace.
function modulatedStop(race, target) {
  let peak = 0, pedal = -1
  for (let tick = 0; race.speed > target / 3.6 && tick < 600; tick++) {
    // Hold for 450 ms, then use two of every three 50 ms taps. At low speed
    // alternate between braking and coasting as the driver approaches turn-in.
    if (tick >= 54 && tick % 6 === 0) {
      const cycle = race.speed < 150 / 3.6 ? 2 : 3
      pedal = (tick / 6) % cycle === 0 ? 0 : -1
    }
    const v = race.speed
    race.step(1 / 120, pedal, 0)
    const decel = (v - race.speed) * 120
    if (tick === 0) assert.ok(decel > 32, 'initial bite ' + decel)
    peak = Math.max(peak, decel / 9.81)
  }
  assert.ok(race.speed <= target / 3.6)
  assert.equal(race.impact, 0)
  return peak
}

test('a modulated stop from 276 to 132 km/h stays close to the Sainte Devote simulation', () => {
  selectCircuit('monza')
  const r = new Race(Infinity, true, true)
  r.speed = 276 / 3.6
  modulatedStop(r, 132)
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

test('modulated Formula braking covers the long 2026 reference zones', () => {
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
    const peak = modulatedStop(car, target)
    assert.ok(Math.abs(peak - g) < 0.25, id + ' peak ' + peak)
    assert.ok(Math.abs(car.s - start - metres) < metres * 0.09, id + ' distance ' + (car.s - start))
    assert.ok(Math.abs(car.time - duration) < duration * 0.12, id + ' time ' + car.time)
    assert.equal(car.impact, 0)
  }
})

test('held Formula brakes reproduce the high-speed and sustained parts of 2026 qualifying stops', () => {
  // OpenF1 speed samples, integrated between speed crossings (docs/cars.md).
  // Entry and exit are the first and last samples with the brake pressed.
  for (const [id, start, entry, exit, fastMetres, middleMetres, totalMetres, seconds] of [
    ['spielberg', 1106, 301, 87, 36, 26, 113.5, 2.439],
    ['miami', 4540, 323, 78, 37, 25, 151.0, 3.201],
    ['monza', 120, 305, 92, 33, 29, 123.0, 2.719],
    ['mexico', 915, 323, 117, 40, 35, 133.0, 2.481],
  ]) {
    selectCircuit(id)
    const race = new Race(Infinity, true, true)
    race.s = start
    race.speed = entry / 3.6
    race.aero = 1
    let peak = 0
    const distances = [275, 200, 150, exit].map((kph) => {
      const target = kph / 3.6
      while (race.time < 4) {
        const { speed, s } = race
        race.step(1 / 120, -1, 0)
        const decel = (speed - race.speed) * 120
        if (race.time < 0.01) assert.ok(decel > 30, id + ' initial bite')
        peak = Math.max(peak, decel / 9.81)
        if (race.speed <= target) return s + (race.s - s) * (speed - target) / (speed - race.speed)
      }
      assert.fail(id + ' did not reach ' + kph + ' km/h')
    })
    const fast = distances[1] - distances[0], middle = distances[2] - distances[1]
    assert.ok(Math.abs(fast - fastMetres) < 7, id + ' 275–200 km/h in ' + fast + ' m')
    assert.ok(Math.abs(middle - middleMetres) < 5, id + ' 200–150 km/h in ' + middle + ' m')
    // Pressure is unknown near turn-in. Allow more variation there than
    // on the straight, while keeping the uphill hairpin check tight.
    const total = distances[3] - start
    const tolerance = id === 'spielberg' ? 0.05 : 0.09
    assert.ok(Math.abs(total - totalMetres) < totalMetres * tolerance, id + ' distance ' + total)
    assert.ok(Math.abs(race.time - seconds) < (id === 'spielberg' ? 0.2 : 0.4), id + ' time ' + race.time)
    assert.ok(peak >= 3.5 && peak < 4.1, id + ' peak ' + peak)
    assert.equal(race.impact, 0)
  }
})

test('the Spielberg brake call comes between 150 and 135 m in the dry and earlier in rain', () => {
  selectCircuit('spielberg')
  const turn = circuit.stops[1]
  const speed = 323 / 3.6
  const dry = createGuide(true), wet = createGuide(false)
  assert.equal(brakeNow(speed, dry.predict(turn - 150, speed, true)), false)
  assert.equal(brakeNow(speed, dry.predict(turn - 135, speed, true)), true)
  assert.equal(brakeNow(speed, wet.predict(turn - 150, speed, true)), true)
})

test('Formula can wait for the Spielberg 150 board or brake 15 m later and clear the uphill hairpin', () => {
  selectCircuit('spielberg')
  const guide = createGuide(true)
  const turn = circuit.stops[1]
  for (const distance of [150, 135]) {
    // Stay flat until the requested marker, then hold the brake through the
    // approach. Steering still has to turn the actual car with keyboard taps.
    const run = driveLap(true, {
      ...guide,
      predict(s, v, car, brakeEntry) {
        if (s >= turn - 260 && s < turn - distance) return Infinity
        if (s >= turn - distance && s < turn + 24 && v > 70 / 3.6) return 0
        return guide.predict(s, v, car, brakeEntry)
      },
    }, true, true, true)
    const zone = run.brakes.find(([s]) => s > turn - 260 && s < turn)
    assert.ok(zone, 'missing uphill braking zone')
    const [start, , speed] = zone
    assert.ok(start >= turn - distance && start < turn - distance + 5, start)
    assert.ok(speed > 320, speed)
    assert.ok(run.clean, distance + ' m, station ' + run.race.s + ', tyre margin ' + run.minTyreMargin)
    const minimum = Math.min(...run.trace.filter(([, s]) => s >= turn - 26 && s <= turn + 54).map((row) => row[3] * 3.6))
    assert.ok(minimum > 55 && minimum < 85, minimum)
  }
})
