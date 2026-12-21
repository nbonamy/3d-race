import { test } from 'node:test'
import assert from 'node:assert/strict'
import { circuits, selectCircuit, at, angle, barrier, length, point } from '../src/track.js'
import { outline } from '../src/selection.js'

test('Spa climbs from Eau Rouge over the blind Raidillon crest before Kemmel', () => {
  selectCircuit('spa')
  assert.equal(length, 7004)
  assert.ok(at(1170).y - at(900).y > 30)
  assert.ok(at(1030).pitch > 0.145)
  assert.ok(at(2250).y - at(5000).y > 95)
  assert.ok(at(250).curve > 0.025)
  assert.ok(barrier(1780, 1) < barrier(2270, -1))
})

test('Silverstone starts at Hamilton Straight and threads Maggotts and Becketts', () => {
  selectCircuit('silverstone')
  assert.equal(length, 5891)
  assert.ok(at(300).curve > 0.01 && at(785).curve > 0.03 && at(928).curve < -0.03)
  assert.deepEqual(
    [3503, 3607, 3791, 3934, 4081].map((s) => Math.sign(at(s).curve)),
    [-1, 1, -1, 1, -1],
  )
})

test('Red Bull Ring gains 65 metres including a 12 percent ramp to turn three', () => {
  selectCircuit('spielberg')
  assert.equal(length, 4326)
  assert.ok(at(1278).y > 64 && at(1120).pitch > 0.117)
  assert.ok(at(1274).curve > 0.05 && at(2750).pitch < -0.06)
})

for (const track of circuits.filter((c) => c.load)) {
  test(track.name + ' has a continuous course, safe corners and a usable map', () => {
    selectCircuit(track.id)
    assert.deepEqual(at(0), at(length))
    assert.equal(track.levels.at(-1)[0], length)
    assert.ok(!outline(track).path.includes('NaN'))
    assert.ok(track.stops.length)
    for (let s = 0; s < length; s++) {
      const p = at(s),
        q = at(s + 1)
      assert.ok(Math.abs(point(s).distanceTo(point(s + 1)) - 1) < 0.05, 'step at ' + s)
      assert.ok(Math.abs(p.pitch) < 0.19, 'grade at ' + s)
      for (const sign of [-1, 1]) {
        const wall = barrier(s, sign)
        assert.ok(wall >= track.halfWidth + 0.63, 'no verge at ' + s)
        assert.ok(Math.abs(wall - barrier(s - 1, sign)) < 0.75, 'wall jumps at ' + s)
        assert.ok(Math.max(sign * p.curve, sign * angle(q.yaw - p.yaw)) * wall < 0.91, 'wall folds at ' + s)
      }
    }
  })
}
