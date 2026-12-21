import test from 'node:test'
import assert from 'node:assert/strict'
import { valleyGrid, shoreProfile } from '../src/circuits/alpine.js'
import { Race } from '../src/race.js'
import { selectCircuit, at, length, circuit, shelter } from '../src/track.js'
import { outline } from '../src/selection.js'
import { hasKerb } from '../src/pavement.js'
import { createModelBuilder } from '@nbonamy/3d'
import { createGuide, racingGuide } from '../src/guide.js'

selectCircuit('alpine')
test('the descent has separate ends, full road clearance and a sheltered tunnel', () => {
  assert.ok(circuit.stage)
  assert.ok(at(0).y - at(length).y > 150)
  assert.ok(at(-5).z > at(0).z)
  assert.ok(at(length + 10).z < at(length).z)
  assert.ok(!outline(circuit).path.endsWith('Z'))
  for (let i = 0; i < length; i++) {
    assert.ok(at(i).pitch <= 0.001 && at(i).pitch > -0.17)
    assert.equal(hasKerb(i, 1), false)
  }
  assert.equal(shelter(circuit.tunnel[0] + 45), 1)
  assert.equal(shelter(length), 0)
  assert.equal(createGuide().predict(length - 10, 74, false), Infinity)
})

test('the start blocks reverse and the flying finish records the crossing once until reset', () => {
  const race = new Race()
  for (let i = 0; i < 120; i++) race.step(1 / 120, -1, 0)
  assert.equal(race.s, 0)
  assert.equal(race.speed, 0)
  race.s = length - 0.1
  race.speed = 24
  race.time = 90
  race.step(1 / 120, 1, 0)
  assert.equal(race.s, length)
  assert.ok(race.finished)
  assert.ok(Math.abs(race.last - (90 + 0.1 / 24)) < 1e-10)
  race.step(1 / 120, -1, 1)
  assert.equal(race.time, race.last)
  assert.equal(race.best, race.last)
  assert.equal(race.newBest, true)
  const best = race.best
  race.reset()
  assert.equal(race.s, 0)
  assert.equal(race.finished, false)
  assert.equal(race.best, best)
  race.s = length - 0.1
  race.speed = 24
  race.time = 93
  race.step(1 / 120, 1, 0)
  assert.ok(race.finished)
  assert.ok(race.last > best)
  assert.equal(race.newBest, false)
  assert.equal(race.best, best)
})

test('the guide clears every arrow at the finish and restores them on restart', () => {
  const b = createModelBuilder(1)
  const guide = racingGuide()
  guide.build(b)
  const model = b.finish()
  const positions = model.geometry.attributes.position.array
  const parked = positions.slice()
  const race = new Race()
  race.s = length - 100
  guide.update(model, race, true)
  assert.notDeepEqual(positions, parked)
  race.s = length
  guide.update(model, race, true)
  assert.deepEqual(positions, parked)
  race.reset()
  guide.update(model, race, true)
  assert.notDeepEqual(positions, parked)
  model.geometry.dispose()
})

test('the meadow has no abrupt steps between neighboring survey cells', () => {
  const rows = valleyGrid()
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const p = rows[j][i]
      for (const q of [rows[j - 1]?.[i], rows[j][i - 1]]) {
        if (!q) continue
        const rise = Math.abs(p.y - q.y)
        const run = Math.hypot(p.x - q.x, p.z - q.z)
        assert.ok(rise <= run * 1.6, `Steep terrain at ${p.x}, ${p.z}: ${rise} m`)
      }
    }
})

test('the opposite shore rises from below the water and leaves the sailing channel open', () => {
  for (let z = 0; z >= -3100; z -= 8) {
    const row = shoreProfile(z)
    assert.ok(row[0].y < 0 && row[1].y > 0.18)
    assert.ok(row[0].x < -575)
    assert.ok(row.some((p) => p.y > 80))
    for (let i = 1; i < row.length; i++) assert.ok(row[i].x < row[i - 1].x)
  }
})
