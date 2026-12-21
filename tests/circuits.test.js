import test from 'node:test'
import assert from 'node:assert/strict'
import { Race } from '../src/race.js'
import { at, angle, barrier, length, rail, selectCircuit, circuit, shelter } from '../src/track.js'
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
      assert.ok(Math.abs(width - barrier(s - 1, side)) < 0.6, 'abrupt wall at ' + s)
      assert.ok(side * at(s).curve * width < 0.85, 'folded verge at ' + s)
      assert.equal(barrier(s - length, side), width)
    }
  }
  selectCircuit('monaco')
  assert.equal(barrier(620, -1), rail)
})
