import { test } from 'node:test'
import assert from 'node:assert/strict'
import { selectCircuit, halfWidthAt } from '../src/track.js'
import { Ride } from '../src/ride.js'
import { kerbContact } from '../src/pavement.js'

for (const [id, s, side] of [
  ['brume', 30, -1],
  ['monaco', 1195, -1],
  ['monza', 623, 1],
]) {
  test(id + ' rumble follows the wheels on the striped side only', () => {
    selectCircuit(id)
    const halfWidth = halfWidthAt(s)
    for (const open of [false, true]) {
      const ride = new Ride(open)
      const left = side < 0 ? 0 : 2
      ride.sample(s, side * (halfWidth - 0.1 - ride.width), 0)
      assert.deepEqual(ride.kerbs, [0, 0, 0, 0], 'white line')
      ride.sample(s, side * (halfWidth + 0.38 - ride.width), 0)
      assert.ok(ride.kerbs[left] && ride.kerbs[left + 1])
      assert.equal(ride.kerbs[2 - left] + ride.kerbs[3 - left], 0)
      assert.ok(ride.contact[left] > 0.035)
      ride.sample(s, side * (halfWidth - ride.width), side * 0.16)
      assert.ok(ride.kerbs[left] && !ride.kerbs[left + 1], 'only front wheel reaches kerb')
    }
  })
}
test('grass, unpainted shoulders and the lap seam', () => {
  selectCircuit('brume')
  assert.equal(kerbContact(30, 7), 0)
  assert.equal(kerbContact(30, -8), 0)
  assert.equal(kerbContact(0, -7), 1)
})
