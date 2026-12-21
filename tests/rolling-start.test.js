import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, topSpeed } from '../src/race.js'
import { rollingStart } from '../src/rolling-start.js'
import { circuits, selectCircuit, at, angle, barrier, length } from '../src/track.js'
import { Heat } from '../src/multiplayer/heat.js'
import { recorder, checkedTrail } from '../src/records.js'
import { driveLap } from './lap.js'
import { createGuide } from '../src/guide.js'

test('solo approaches stay on every circuit and hand over only at the line', () => {
  for (const circuit of circuits) {
    selectCircuit(circuit.id)
    for (const open of [false, true]) for (const sunny of [false, true]) {
      const race = new Race(123, open, sunny)
      race.beginRollingStart(rollingStart(open, sunny))
      assert.ok(race.s < 0 && race.speed > 0, circuit.id)
      if (circuit.stage) assert.ok(race.s >= -40)
      let elapsed = 0
      while (race.rolling && elapsed < 5) {
        assert.equal(race.time, 0)
        assert.equal(race.started, false)
        assert.equal(race.last, null)
        assert.equal(race.lap, 1)
        assert.ok(race.speed > 0 && race.speed <= topSpeed(open))
        const extent = (open ? 1.05 : 1.26) + Math.abs(Math.sin(race.heading)) * 2.8
        assert.ok(Math.abs(race.offset) + extent < barrier(race.s, Math.sign(race.offset)), circuit.id)
        race.step(1 / 120, -1, 1)
        elapsed += 1 / 120
      }
      assert.equal(race.rolling, false, circuit.id)
      assert.equal(race.started, true)
      assert.equal(race.launch, null)
      assert.equal(race.lap, 1)
      assert.equal(race.last, null)
      assert.equal(race.best, 123)
      assert.ok(race.s >= 0 && race.time >= 0 && race.time < 1 / 120)
      assert.equal(race.impact, 0)
    }
  }
})

test('run-up speed reflects the preceding track, car and weather', () => {
  function crossing(id, open, sunny) {
    selectCircuit(id)
    const race = new Race(Infinity, open, sunny)
    race.beginRollingStart(rollingStart(open, sunny))
    while (race.rolling) race.step(1 / 120, 0, 0)
    return race.speed
  }
  const monza = crossing('monza', true, true)
  const monaco = crossing('monaco', true, true)
  assert.ok(monza > 300 / 3.6 && monza > monaco + 15)
  assert.ok(monaco > crossing('monaco', true, false))
  assert.ok(monza > crossing('monza', false, true))
  assert.ok(crossing('alpine', true, true) < 150 / 3.6, 'respect the short paved stage run-up')
})

test('pre-line inputs cannot change the approach and control is released within the crossing step', () => {
  selectCircuit('monza')
  const plan = rollingStart(true, true)
  const a = new Race(Infinity, true, true), b = new Race(Infinity, true, true)
  a.beginRollingStart(plan)
  b.beginRollingStart(plan)
  for (let i = 0; i < 120; i++) {
    a.step(1 / 120, -1, -1)
    b.step(1 / 120, 1, 1)
  }
  assert.equal(a.s, b.s)
  assert.equal(a.speed, b.speed)
  assert.equal(a.offset, b.offset)
  assert.equal(a.time, 0)
  while (a.s < -1) {
    a.step(1 / 120, 0, 0)
    b.step(1 / 120, 0, 0)
  }
  a.step(0.1, -1, -1)
  b.step(0.1, 1, 1)
  assert.equal(a.rolling, false)
  assert.ok(a.time > 0 && a.time < 0.1)
  assert.ok(a.speed < b.speed)
  assert.ok(a.steer < b.steer)
  assert.equal(a.time, b.time)
  a.beginRollingStart(plan)
  assert.equal(a.s, plan.start)
  assert.equal(a.time, 0)
  assert.equal(a.started, false)
})

test('after handover the car does not steer itself towards the road', () => {
  selectCircuit('monza')
  const race = new Race(Infinity, true, true)
  race.beginRollingStart(rollingStart(true, true))
  while (race.rolling) race.step(1 / 120, 0, 0)
  race.heading = 0.02
  race.turn = race.steer = 0
  const initial = at(race.s).yaw + race.heading
  race.step(1 / 120, 0, 0)
  assert.equal(race.turn, 0)
  assert.ok(Math.abs(angle(at(race.s).yaw + race.heading - initial)) < 1e-10)
})

test('ghost recordings start at the handover offset and multiplayer retains its standing grid', () => {
  selectCircuit('monza')
  const plan = rollingStart(true, true)
  const trail = recorder(plan.lineOffset)
  trail.sample({ time: 0.1, s: 8, offset: plan.lineOffset })
  const ghost = trail.finish(80, 0)
  assert.equal(checkedTrail(ghost, 80000)[0][2], Math.round(plan.lineOffset * 100) / 100)
  assert.equal(ghost.frames.at(-1)[1], length)
  const heat = new Heat(true, true, true)
  for (const race of [heat.me, heat.other]) {
    assert.equal(race.s, 0)
    assert.equal(race.speed, 0)
    assert.equal(race.rolling, false)
  }
})

test('the approach joins playable laps on fast, tight and downhill courses', () => {
  for (const id of ['brume', 'monza', 'monaco', 'alpine']) {
    selectCircuit(id)
    for (const open of [false, true]) {
      const { race, minClearance } = driveLap(open, createGuide(true), true, true)
      assert.ok(race.finished || race.lap === 2, id)
      assert.ok(minClearance > 0.8, id)
      assert.ok(Number.isFinite(race.last))
    }
  }
})
