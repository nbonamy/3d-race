import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Vector4 } from 'three'
import { point, selectCircuit, tunnel } from '../src/track.js'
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
