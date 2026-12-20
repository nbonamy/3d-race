import test from 'node:test'
import { driveLap } from './lap.js'
import assert from 'node:assert/strict'
import { selectCircuit, length, halfWidth, circuits } from '../src/track.js'
import { createModelBuilder } from '@nbonamy/3d'
import { createGuide, cue, racingGuide } from '../src/guide.js'

for (const { id } of circuits)
  test(id + ' racing line is smooth, loops and stays on the asphalt', () => {
    selectCircuit(id)
    const guide = createGuide()
    for (let s = 0; s < length; s++) {
      assert.ok(Math.abs(guide.offset(s)) < halfWidth - 1.1)
      assert.ok(Math.abs(guide.offset(s) - guide.offset(s - 1)) < 0.29)
    }
    assert.equal(guide.offset(-1), guide.offset(length - 1))
    assert.equal(guide.offset(length), guide.offset(0))
    assert.equal(guide.predict(-1, 46, false), guide.predict(length - 1, 46, false))
  })

test('approach speed and the car change the braking point for the first Monza chicane', () => {
  selectCircuit('monza')
  const guide = createGuide()
  const gt = guide.predict(430, 60, false)
  assert.ok(gt > 0 && gt < 75, gt)
  assert.ok(guide.predict(430, 60, true) > gt)
  assert.ok(guide.predict(430, 48, false) > gt)
  assert.equal(guide.predict(550, 60, false), 0)
  assert.equal(guide.state(4), cue.brake)
  assert.equal(guide.state(135), cue.go)
  assert.ok(guide.predict(550, 14, false) > 0)
  assert.equal(guide.state(4), cue.go)
  assert.equal(guide.predict(0, 0, false), Infinity)
})

test('Monaco warns across the finish line, prepares for the hairpin and releases after the apex', () => {
  selectCircuit('monaco')
  const guide = createGuide()
  const distance = guide.predict(length - 26, 48, false)
  assert.ok(distance > 0 && distance < 100, distance)
  assert.equal(guide.state(distance), cue.brake)
  assert.equal(guide.state(distance - 6), cue.prepare)
  assert.equal(guide.predict(1170, 30, false), 0)
  assert.equal(guide.state(3), cue.brake)
  guide.predict(1217, 9, true)
  assert.equal(guide.state(3), cue.go)
})

test('disabling the line removes all markers and clears the braking prompt', () => {
  selectCircuit('monza')
  const guide = racingGuide()
  const b = createModelBuilder(1)
  guide.build(b)
  const model = b.finish()
  const positions = model.geometry.attributes.position
  const parked = positions.array.slice()
  const race = { s: 550, speed: 60, open: false }
  assert.equal(guide.update(model, race, false), Infinity)
  assert.deepEqual(positions.array, parked)
  assert.equal(guide.update(model, race, true), 0)
  assert.ok(positions.array.some((value, i) => i % 3 === 1 && value > -20))
  race.s += 100
  guide.update(model, race, true)
  assert.equal(guide.update(model, race, false), Infinity)
  assert.deepEqual(positions.array, parked)
  model.geometry.dispose()
})

for (const { id } of circuits)
  for (const sunny of [true, false])
    test(
      id +
        (sunny ? ' dry' : ' wet') +
        ' can be driven using only the racing line and brake prompts for both cars',
      () => {
        selectCircuit(id)
        const guide = createGuide(sunny)
        for (const open of [false, true]) {
          const { race, maxOffset } = driveLap(open, guide, sunny)
          assert.equal(race.lap, 2)
          assert.ok(maxOffset < halfWidth - 1, 'keep all four wheels on the road, peak offset ' + maxOffset)
        }
      },
    )
