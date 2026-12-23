import test from 'node:test'
import assert from 'node:assert/strict'
import { Race } from '../src/race.js'
import { at, angle, barrier, escapeAt, point, length, rail, selectCircuit, circuit, shelter } from '../src/track.js'
import { driveLap } from './lap.js'

for (const [id, metres] of [
  ['monaco', 3337],
  ['monza', 5793],
]) {
  test(id + ' has a closed, continuous and driveable centreline', () => {
    selectCircuit(id)
    assert.equal(length, metres)
    assert.deepEqual(at(0), at(length))
    assert.ok(Math.hypot(at(0).x, at(0).z) < 0.001)
    let worst = 0
    for (let i = 0; i < length; i++) {
      const a = at(i),
        b = at(i + 1)
      const ds = Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y)
      assert.ok(Math.abs(ds - 1) < 0.05, `step ${i} is ${ds}`)
      worst = Math.max(worst, Math.abs(angle(a.yaw - b.yaw)) * rail)
      assert.ok(Math.abs(a.pitch) < 0.13)
    }
    assert.ok(worst < 0.85, 'inside barrier folds at ' + worst)
    for (const open of [false, true]) {
      const { race, maxOffset } = driveLap(open)
      assert.equal(race.lap, 2)
      assert.ok(maxOffset < rail - 1.25, 'contact at ' + maxOffset)
    }
  })
}
test('Casino is above the port and the tunnel shelters rain only on the lower road', () => {
  selectCircuit('monaco')
  assert.ok(at(850).y - at(2050).y > 35)
  assert.equal(shelter(1550), 1)
  assert.equal(shelter(900), 0)
  assert.equal(shelter(2050), 0)
  selectCircuit('bad-link')
  assert.equal(circuit.id, 'brume')
  assert.equal(shelter(1550), 0)
})

test('Monza opens up outside each Lesmo and Parabolica, then rejoins the park straight', () => {
  selectCircuit('monza')
  for (const [s, side] of [
    [620, -1],
    [1830, 1],
    [2240, -1],
    [2580, -1],
    [3640, 1],
    [4920, -1],
  ]) {
    assert.ok(barrier(s, side) >= 20)
    assert.equal(barrier(s, -side), rail)
    const car = new Race()
    car.s = s
    car.offset = side * 15
    car.step(1 / 120, 1, 0)
    assert.equal(car.offset, side * 15)
    car.offset = side * barrier(s, side)
    car.step(1 / 120, 1, 0)
    assert.ok(Math.abs(car.offset) < barrier(s, side) - 1)
  }
  for (const side of [-1, 1]) {
    assert.equal(barrier(3000, side), rail)
    for (let s = 0; s < length; s++) {
      const width = barrier(s, side)
      const escape = escapeAt(s, side)
      if (escape) {
        // At the chicanes, compare world positions along the escape lane.
        // The local track normal turns almost 90° away from the straight.
        const step = point(s, side * width).sub(point(s - 1, side * barrier(s - 1, side)))
        const yaw = escape.direction(s)
        assert.ok(step.length() < 1.5, 'abrupt wall at ' + s)
        assert.ok(step.x * Math.sin(yaw) - step.z * Math.cos(yaw) > 0, 'folded verge at ' + s)
      } else {
        assert.ok(Math.abs(width - barrier(s - 1, side)) < 0.6, 'abrupt wall at ' + s)
        assert.ok(side * at(s).curve * width < 0.85, 'folded verge at ' + s)
      }
      assert.equal(barrier(s - length, side), width)
    }
  }
  selectCircuit('monaco')
  assert.equal(barrier(620, -1), rail)
})

test('both cars can round the Monaco hotel hairpin with one held steering input', () => {
  selectCircuit('monaco')
  for (const open of [true, false]) {
    for (const sunny of [true, false]) {
      const entry = (open ? 60 : 56) - (sunny ? 0 : 3)
      for (const [kph, gas] of [
        [40, 0],
        [entry, 0],
        [entry, 1],
      ]) {
        // Vary turn-in by two metres without correcting the steering at the apex.
        for (const start of [1177, 1179]) {
          const car = new Race(Infinity, open, sunny)
          car.s = start
          car.offset = 1.75
          car.speed = kph / 3.6
          car.started = true
          while (car.s < 1217 && car.time < 5) {
            car.step(1 / 120, gas, -1)
            assert.ok(
              Math.abs(car.offset) < 3.7,
              `${open ? 'Formula' : 'GT'} ${sunny ? 'dry' : 'wet'} at ${kph} km/h from ${start} at ${car.s} m, offset ${car.offset}`,
            )
          }
          assert.ok(car.s >= 1217)
        }
      }
    }
  }
})
