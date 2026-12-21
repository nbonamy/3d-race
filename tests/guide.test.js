import { racingLine } from '../src/pavement.js'
import test from 'node:test'
import { driveLap } from './lap.js'
import assert from 'node:assert/strict'
import { circuit, selectCircuit, length, halfWidth, circuits } from '../src/track.js'
import { createModelBuilder } from '@nbonamy/3d'
import { createGuide, cue, racingGuide } from '../src/guide.js'

for (const { id } of circuits)
  test(id + ' racing line is smooth and stays on the asphalt', () => {
    selectCircuit(id)
    const guide = createGuide()
    for (let s = 0; s < length; s++) {
      assert.ok(Math.abs(guide.offset(s)) < halfWidth - 1.1)
      assert.ok(Math.abs(guide.offset(s) - guide.offset(s - 1)) < 0.29)
    }
    if (circuit.stage) {
      assert.equal(guide.offset(-1), guide.offset(0))
      assert.equal(guide.offset(length), guide.offset(length - 1))
      return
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
          if (circuit.stage) assert.ok(race.finished)
          else assert.equal(race.lap, 2)
          assert.ok(maxOffset < halfWidth - 1, 'keep all four wheels on the road, peak offset ' + maxOffset)
        }
      },
    )

test('Formula follows the 2026 pole lap approaches, apexes and exits on the real circuits', () => {
  for (const [id, stations] of Object.entries({
    monza: [
      [520, -4],
      [624, 3.8],
      [660, -3.6],
      [760, 4],
      [1140, 3.5],
      [1700, 4],
      [1835, -3.5],
      [1875, 3.6],
      [2070, -4],
      [2260, 3.5],
      [2420, -4],
      [2570, 3.5],
      [3560, 4],
      [3640, -3.7],
      [3740, 3.3],
      [3830, -3.7],
      [3970, 4],
      [4700, -4],
      [4860, 3.6],
      [5030, -3],
    ],
    monaco: [
      [101, -2.5],
      [137, 2.4],
      [200, -2.5],
      [585, 2.5],
      [704, -2.4],
      [835, 2.5],
      [1010, -2.5],
      [1063, 2.5],
      [1160, 2.4],
      [1197, -2.5],
      [1280, 2.4],
      [1330, -2.4],
      [1370, 2.4],
      [1450, -2.5],
      [1810, 2.4],
      [1950, 2.5],
      [2029, -2],
      [2050, 2],
      [2230, 2.5],
      [2310, -2.5],
      [2465, -2.4],
      [2506, 2.4],
      [2633, 2.1],
      [2661, -2.1],
      [2820, -2.3],
      [2858, 2.4],
      [2946, 2.4],
      [2976, -2.2],
    ],
  })) {
    selectCircuit(id)
    const guide = createGuide()
    for (const [s, expected] of stations) {
      const offset = guide.offset(s, true)
      assert.ok(offset * Math.sign(expected) >= Math.abs(expected), id + ' at ' + s + ' m, offset ' + offset)
    }
    for (let i = 0; i < length; i++) {
      const x = guide.offset(i, true)
      assert.ok(Math.abs(x) < halfWidth - 1.1)
      assert.ok(Math.abs(x - guide.offset(i - 1, true)) < 0.42)
    }
    assert.equal(guide.offset(-1, true), guide.offset(length - 1, true))
    assert.equal(guide.offset(0, true), guide.offset(length, true))
  }
})

test('GT and both cars at Brume retain the rubber-based guide', () => {
  for (const { id } of circuits) {
    selectCircuit(id)
    const guide = createGuide()
    for (let s = 0; s < length; s += 19) {
      let x = 0
      for (let i = -21; i <= 21; i++) x += racingLine(s + i) * (22 - Math.abs(i))
      assert.ok(Math.abs(guide.offset(s, false) - x / 484) < 1e-5)
      if (id === 'brume') assert.equal(guide.offset(s, true), guide.offset(s, false))
    }
  }
})

test('switching cars on the grid moves the guide even when all arrows stay green', () => {
  selectCircuit('monza')
  const guide = racingGuide()
  const b = createModelBuilder(1)
  guide.build(b)
  const model = b.finish()
  const positions = model.geometry.attributes.position.array
  const race = { s: 0, speed: 0, open: false, sunny: true }
  guide.update(model, race, true)
  const gt = positions.slice()
  race.open = true
  guide.update(model, race, true)
  assert.ok(positions.some((x, i) => Math.abs(x - gt[i]) > 3))
  race.open = false
  guide.update(model, race, true)
  assert.deepEqual(positions, gt)
  model.geometry.dispose()
})
