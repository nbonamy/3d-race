import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3, Vector4 } from 'three'
import { circuits, selectCircuit, length } from '../src/track.js'
import { fixtures, floodlights } from '../src/circuits/night.js'
import { weatherName, recordKey } from '../src/selection.js'

for (const route of circuits.filter((c) => c.night || c.streetlights)) {
  test(route.name + ' has fixed pools of light that continue across the start line', () => {
    selectCircuit(route.id)
    const lamps = Array.from({ length: fixtures.length + 4 }, () => new Vector3())
    const colors = lamps.map(() => new Vector4(0, 0, 0, 0))
    const directions = lamps.map(() => new Vector3())
    const scene = {
      uniforms: {
        lamps: { value: lamps },
        fixtureColor: { value: colors },
        fixtureDirection: { value: directions },
      },
    }
    const lit = (s) => {
      floodlights(scene, s)
      return lamps.map((p, i) => ({ p: p.clone(), power: colors[i].x })).filter((l) => l.power > 0.01)
    }
    assert.doesNotThrow(() => floodlights({ uniforms: {} }, 0))
    const line = lit(0)
    assert.ok(line.length >= 4)
    assert.ok(directions.slice(0, 4).every((v) => v.length() === 0))
    assert.ok(directions.slice(4).every((v) => v.y < -0.4 && Math.abs(v.length() - 1) < 1e-6))
    for (const s of [length, -0.01, length - 0.01, 0.01]) {
      const atLine = lit(s)
      for (const l of line)
        assert.ok(atLine.some((k) => k.p.distanceTo(l.p) < 0.001 && Math.abs(k.power - l.power) < 0.15))
    }
    // Strong fixtures stay put when the active range slides forward.
    for (let s = 0; s < length; s += 127) {
      const before = lit(s)
      const after = lit(s + 4)
      assert.ok(
        before.filter((l) => l.power > 70).every((l) => after.some((k) => k.p.distanceTo(l.p) < 0.001)),
      )
    }
  })
}
test('clear nights use the dry weather leaderboard', () => {
  selectCircuit('singapore')
  assert.equal(weatherName('sunny'), 'clear')
  assert.equal(weatherName('rain'), 'rain')
  assert.ok(recordKey('singapore', true, 'sunny').endsWith(':sunny'))
  selectCircuit('monaco')
  assert.equal(weatherName('sunny'), 'sunny')
})
