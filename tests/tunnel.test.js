import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Vector4 } from 'three'
import { point, selectCircuit, tunnel, shelter, circuit } from '../src/track.js'
import { lightGallery } from '../src/circuits/harbour.js'
import { world } from '../src/world.js'

test('Monaco pools stay under fixed ceiling lights as the car passes between them', () => {
  selectCircuit('monaco')
  const count = world([], []).lighting.lamps.length
  const lamps = Array.from({ length: count }, () => new Vector3())
  const colors = lamps.map(() => new Vector4())
  const scene = { uniforms: { lamps: { value: lamps }, fixtureColor: { value: colors } } }
  const [entry, exit] = tunnel
  function active(s) {
    lightGallery(scene, s)
    return lamps.map((p, i) => ({ p: p.clone(), power: colors[i].x })).filter((l) => l.power > 0)
  }
  assert.equal(active(entry - 60).length, 0)
  for (let d = entry + 6; d < exit; d += 12) {
    const fixed = active(d)
    for (const side of [-1, 1]) {
      const lamp = fixed.find(({ p }) => p.distanceTo(point(d, side * 1.72, 5.2)) < 0.25)
      assert.ok(lamp, 'missing pool at ' + d)
      for (const shift of [-5, 5]) {
        assert.ok(active(d + shift).some(({ p, power }) => p.equals(lamp.p) && power === lamp.power))
      }
    }
  }
  assert.equal(active(exit + 20).length, 0)
  lightGallery({ uniforms: {} }, entry) // basic mode
})

test('Madrid lights both M-11 underpasses and returns to open rain between them', () => {
  selectCircuit('madrid')
  const count = world([], []).lighting.lamps.length
  const lamps = Array.from({ length: count }, () => new Vector3())
  const colors = lamps.map(() => new Vector4())
  const scene = { uniforms: { lamps: { value: lamps }, fixtureColor: { value: colors } } }
  for (const [a, end] of circuit.tunnels) {
    assert.equal(shelter(a + 12), 1)
    assert.equal(shelter(a - 5), 0)
    lightGallery(scene, a + 18)
    assert.ok(lamps.some((p, i) => colors[i].x > 0 && p.distanceTo(point(a + 18, 1.72, 5.18)) < 0.03))
    lightGallery(scene, end + 30)
    assert.ok(colors.every((c) => c.x === 0))
    assert.equal(shelter(end + 8), 0)
  }
  assert.equal(shelter(2720), 0)
})
