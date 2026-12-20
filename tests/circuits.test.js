import test from 'node:test'
import assert from 'node:assert/strict'
import { at, angle, length, rail, selectCircuit, circuit, shelter } from '../src/track.js'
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
