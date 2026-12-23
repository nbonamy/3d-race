import { racingLine } from '../src/pavement.js'
import test from 'node:test'
import { driveLap } from './lap.js'
import assert from 'node:assert/strict'
import { circuit, selectCircuit, length, halfWidthAt, circuits } from '../src/track.js'
import { poleLine, poleReferences } from '../src/circuits/pole-lines.js'
import { createModelBuilder } from '@nbonamy/3d'
import { createGuide, cue, racingGuide } from '../src/guide.js'

for (const { id } of circuits)
  test(id + ' racing line is smooth and stays on the asphalt', () => {
    selectCircuit(id)
    const guide = createGuide()
    for (let s = 0; s < length; s++) {
      assert.ok(Math.abs(guide.offset(s)) < halfWidthAt(s) - 1.1)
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
  // Different paths and calibrated corner entries can change the order;
  // the Formula car must use its own cue rather than sharing the GT's.
  assert.notEqual(guide.predict(430, 60, true), gt)
  assert.ok(guide.predict(430, 48, false) > gt)
  assert.equal(guide.predict(550, 60, false), 0)
  assert.equal(guide.state(4), cue.brake)
  assert.equal(guide.state(135), cue.go)
  assert.ok(guide.predict(550, 14, false) > 0)
  assert.equal(guide.state(4), cue.go)
  assert.equal(guide.predict(0, 0, false), Infinity)
})

test('Monza braking cues account for the sports cars’ grip, approach speed and weather', () => {
  selectCircuit('monza')
  const dry = createGuide(true), wet = createGuide(false)
  // The cars are at the same station and speed on the start straight.
  // At 216 km/h the Porsche needs to brake first and the Toyota last.
  const distances = ['gt3-rs', 'amg-gt3', 'tr010'].map((id) => {
    const distance = dry.predict(410, 60, id)
    assert.equal(dry.state(distance), cue.brake, id)
    assert.equal(dry.state(distance - 5), cue.prepare, id)
    assert.ok(dry.predict(410, 70, id) < distance, id)
    assert.ok(wet.predict(410, 60, id) < distance, id)
    return distance
  })
  assert.ok(distances[0] < distances[1] && distances[1] < distances[2], distances.join(', '))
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

test('Formula stays flat through the Monaco tunnel bend before braking for Nouvelle', () => {
  selectCircuit('monaco')
  for (const sunny of [true, false]) {
    const guide = createGuide(sunny)
    for (const [s, speed] of [[1615, 73], [1640, 75], [1700, 80]]) {
      const distance = guide.predict(s, speed, true)
      assert.ok(distance > 100, 'stay flat through the tunnel at ' + s + ' m')
    }
    assert.ok(guide.predict(1850, 86, true) < 20)
  }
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
          const { race, minClearance } = driveLap(open, guide, sunny)
          if (circuit.stage) assert.ok(race.finished)
          else assert.equal(race.lap, 2)
          assert.ok(minClearance > 1, 'keep all four wheels within the local road width, clearance ' + minClearance)
          if (open && poleReferences[id])
            assert.ok(minClearance > 1, 'whole-car clearance through local road pinches: ' + minClearance)
        }
      },
    )

test('Formula follows the reviewed Verstappen approaches, apexes and exits at Monaco and Monza', () => {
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
      [1665, 2.3],
      [1810, -2.4],
      [1900, -2.2],
      [1986, 2.7],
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
    const guide = createGuide(false, [])
    for (const [s, expected] of stations) {
      const offset = guide.offset(s, true)
      // Preserve the reviewed side and proximity to the local painted edge.
      const reach = Math.min(Math.abs(expected), halfWidthAt(s) - 1.601)
      assert.ok(offset * Math.sign(expected) >= reach, id + ' at ' + s + ' m, offset ' + offset)
    }
    for (let i = 0; i < length; i++) {
      const x = guide.offset(i, true)
      assert.ok(Math.abs(x) < halfWidthAt(i) - 1.1)
      assert.ok(Math.abs(x - guide.offset(i - 1, true)) < 0.42)
    }
    assert.equal(guide.offset(-1, true), guide.offset(length - 1, true))
    assert.equal(guide.offset(0, true), guide.offset(length, true))
  }
})

test('every reviewed Formula trace is continuous and clears the road edges, including street pinches', () => {
  for (const id of Object.keys(poleReferences)) {
    assert.ok(circuits.some((c) => c.id === id), 'reference has a playable circuit: ' + id)
    selectCircuit(id)
    const path = poleLine(id, halfWidthAt)
    assert.equal(path.length, length, id + ' covers exactly one lap')
    const guide = createGuide(true)
    for (let s = 0; s < length; s++) {
      const x = guide.offset(s, true)
      assert.ok(Number.isFinite(x), id + ' has a finite line at ' + s)
      assert.ok(Math.abs(x) <= halfWidthAt(s) - 1.59, id + ' road clearance at ' + s)
      assert.ok(Math.abs(x - guide.offset(s - 1, true)) < 0.42, id + ' smooth transition at ' + s)
    }
    assert.equal(guide.offset(length + 0.5, true), guide.offset(0.5, true))
    assert.equal(guide.offset(-0.5, true), guide.offset(length - 0.5, true))
  }
  for (const id of ['brume', 'alpine', 'madrid', 'vegas']) assert.equal(poleLine(id), null)
})

test('the reconstructed line preserves distinctive banking, linked corners and Yas Marina setups', () => {
  selectCircuit('zandvoort')
  let guide = createGuide(true, [])
  // 2023 onboard 0:20: stay high/right throughout the banked left at Hugenholtz.
  for (let s = 870; s <= 960; s += 10) assert.ok(guide.offset(s, true) > 3.5)
  assert.ok(guide.offset(3820, true) > 3.5, 'low/right line at the final banking')

  selectCircuit('spa')
  guide = createGuide(true, [])
  assert.ok(guide.offset(3685, true) < -3.5)
  assert.ok(guide.offset(3800, true) > 1, 'open between the two Pouhon apexes')
  assert.ok(guide.offset(3950, true) < -3.5)

  selectCircuit('yas')
  guide = createGuide(true, [])
  // 2025 onboard: right entries to the hairpin, chicane and banked T9.
  for (const s of [1190, 2435, 3440]) assert.ok(guide.offset(s, true) > 4)
  assert.ok(guide.offset(1345, true) < -3.8)
  assert.ok(guide.offset(2537, true) < -3.8)
  assert.ok(guide.offset(2596, true) > 3.8)
  assert.ok(guide.offset(5110, true) < -4, 'release left onto the finish straight')
})

test('untuned GT and fictional-course seeds retain the rubber-based geometry', () => {
  for (const { id } of circuits) {
    selectCircuit(id)
    const guide = createGuide(false, [])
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
