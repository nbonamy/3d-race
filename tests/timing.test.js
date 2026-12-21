import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { LapTiming, referenceClock, formatDelta } from '../src/timing.js'
import { selectCircuit, length } from '../src/track.js'
import { Race } from '../src/race.js'
import { recorder } from '../src/records.js'
import { rollingStart } from '../src/rolling-start.js'

const memory = () => {
  const data = new Map()
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
}
const ghost = (seconds = 60) => ({ version: 1, frames: [
  [0, 0, 0], [seconds * 1000 / 3, length / 3, 0],
  [seconds * 2000 / 3, length * 2 / 3, 0], [seconds * 1000, length, 0],
] })
const position = (s, time, extra = {}) => ({ s, time, started: true, rolling: false, lap: 1, best: 60, ...extra })
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, `${a} != ${b}`)

test('delta formatting communicates direction without a negative zero', () => {
  assert.equal(formatDelta(-0.354), '−0.35 s')
  assert.equal(formatDelta(1.235), '+1.24 s')
  assert.equal(formatDelta(-0.001), '±0.00 s')
  assert.equal(formatDelta(null), '—')
})

test('reference clock compares equal distance, including stops and reverse driving', () => {
  const at = referenceClock([[0, 0], [1000, 10], [2000, 10], [3000, 5], [4000, 15], [5000, 20]])
  near(at(5), 0.5)
  near(at(10), 1)
  near(at(12), 3.7)
  near(at(20), 5)
  assert.equal(at(-1), null)
  assert.equal(at(21), null)
})

test('first lap interpolates sector boundaries and freezes the finished results', () => {
  selectCircuit('monza')
  const timing = new LapTiming(false, 'sunny', memory())
  assert.equal(timing.view(position(0, 0)).delta, null)
  timing.update(position(0, 0), position(length * 0.4, 24))
  near(timing.sectors[0].time, 20)
  assert.equal(timing.sectors[0].delta, null)
  timing.update(position(length * 0.4, 24), position(length * 0.8, 48))
  timing.update(position(length * 0.8, 48), position(2, 0.02, { lap: 2, last: 60 }))
  timing.finish(ghost())
  const view = timing.view(position(2, 0.02, { lap: 2 }))
  assert.equal(view.lastLap, true)
  assert.equal(view.sectors.length, 3)
  for (const sector of view.sectors) near(sector.time, 20)
  assert.ok(view.sectors.every(s => s.delta === null))
  assert.equal(timing.view(position(10, 9, { lap: 2 })).lastLap, false)
})

test('live delta and individual sector differences use the old best until the lap ends', () => {
  selectCircuit('monza')
  const timing = new LapTiming(true, 'sunny', memory())
  timing.finish(ghost())
  near(timing.view(position(length / 6, 9.65)).delta, -0.35)
  timing.update(position(0, 0), position(length / 3, 19))
  timing.update(position(length / 3, 19), position(length * 2 / 3, 40))
  timing.update(position(length * 2 / 3, 40), position(0, 0, { lap: 2, last: 59 }))
  assert.deepEqual(timing.completed.sectors.map(s => s.delta), [-1, 1, -1])
  timing.finish(ghost(59.1))
  assert.equal(timing.best, 59.1)
  assert.equal(timing.completed.delta, -1)
  assert.deepEqual(timing.view(position(0, 0, { lap: 2 })).sectors.map(s => s.delta), [-1, 1, -1])
})

test('reverse crossing cannot award a sector twice and a stopped car loses time', () => {
  selectCircuit('monza')
  const timing = new LapTiming(false, 'rain', memory())
  timing.finish(ghost())
  timing.update(position(0, 0), position(length / 2, 30))
  timing.update(position(length / 2, 30), position(1, 40))
  timing.update(position(1, 40), position(length / 2, 70))
  assert.equal(timing.sectors.length, 1)
  near(timing.sectors[0].time, 20)
  near(timing.view(position(length / 2, 70)).delta, 40)
})

test('rolling approach is untimed; restart clears sectors and keeps the reference', () => {
  selectCircuit('monza')
  const timing = new LapTiming(false, 'sunny', memory())
  timing.finish(ghost())
  timing.update(position(-30, 0, { rolling: true }), position(-2, 0, { rolling: true }))
  assert.equal(timing.view(position(-2, 0, { rolling: true })).delta, null)
  assert.equal(timing.sectors.length, 0)
  timing.update(position(-2, 0, { rolling: true }), position(length / 2, 30))
  near(timing.sectors[0].time, 20)
  timing.reset()
  assert.equal(timing.sectors.length, 0)
  assert.equal(timing.completed, null)
  assert.equal(timing.best, 60)
})

test('reference persists by car, weather and circuit, and slower laps do not replace it', () => {
  selectCircuit('monza')
  const store = memory(), timing = new LapTiming(false, 'sunny', store)
  timing.finish(ghost())
  timing.finish(ghost(63))
  assert.equal(new LapTiming(false, 'sunny', store).best, 60)
  assert.equal(new LapTiming(true, 'sunny', store).reference, null)
  assert.equal(new LapTiming(false, 'rain', store).reference, null)
  selectCircuit('monaco')
  assert.equal(new LapTiming(false, 'sunny', store).reference, null)
})

test('old bests without telemetry are labelled honestly and storage failures are harmless', () => {
  selectCircuit('monza')
  const store = { getItem() { return '{corrupt' }, setItem() { throw Error('full') } }
  const timing = new LapTiming(false, 'sunny', store)
  assert.equal(timing.reference, null)
  timing.finish(ghost())
  assert.equal(timing.view(position(1, 1, { best: 50 })).label, 'vs recorded best')
  assert.equal(timing.view(position(1, 1)).label, 'vs best lap')
  assert.equal(timing.best, 60)
})

for (const id of ['brume', 'alpine']) test(`${id}: full physics replay produces three splits adding up to the lap`, async () => {
  selectCircuit(id)
  const saved = JSON.parse(await readFile(`docs/lap-runs/${id}-formula-dry.json`, 'utf8'))
  const timing = new LapTiming(true, 'sunny', memory())
  const race = new Race(Infinity, true, true)
  race.beginRollingStart(rollingStart(true, true))
  const recording = recorder(race.launch.lineOffset)
  outer: for (const [gas, steer] of saved.inputs) for (let j = 0; j < 6; j++) {
    const before = { s: race.s, time: race.time, lap: race.lap, rolling: race.rolling }
    race.step(1 / 120, gas, steer)
    timing.update(before, race)
    if (race.finished || race.lap === 2) {
      timing.finish(recording.finish(race.last, race.offset))
      break outer
    }
    if (!race.rolling) recording.sample(race)
  }
  const result = timing.view(race)
  assert.equal(result.sectors.length, 3)
  near(result.sectors.reduce((sum, s) => sum + s.time, 0), race.last)
  assert.ok(result.sectors.every(s => s.time > 0))
  assert.ok(Math.abs(race.last - saved.lap) < 0.001)
  // Reloaded telemetry reproduces the sector crossings within its 100 ms sample precision.
  timing.referenceSectors.forEach((s, i) => assert.ok(Math.abs(s - result.sectors[i].time) < 0.01))
})
