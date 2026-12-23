import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { Race } from '../src/race.js'
import { checkedTrail } from '../src/records.js'
import { rollingStart } from '../src/rolling-start.js'
import { TimeTrial } from '../src/time-trial.js'
import { length, selectCircuit } from '../src/track.js'
import { vehicles } from '../src/vehicles.js'

const camera = { view: 3, heading: 1.25, seconds: 17 }
const dt = 1 / 120

function setup(id, car = 'formula', sunny = true) {
  selectCircuit(id)
  const race = new Race(Infinity, car, sunny)
  const results = [], writes = []
  const storage = { getItem: () => null, setItem: (...args) => writes.push(args) }
  const trial = new TimeTrial(race, sunny ? 'sunny' : 'rain', (...args) => results.push(args), storage)
  trial.restart(rollingStart(car, sunny), Infinity)
  return { trial, race, results, writes }
}

function state(race) {
  return structuredClone({ ...race, spec: undefined })
}

test('all five cars can retry the identical moving, braking pose after a crash', () => {
  for (const { id } of vehicles) {
    const { trial, race } = setup('monza', id, false)
    assert.equal(trial.saveCheckpoint(camera), false)
    assert.equal(trial.rewind(), null)
    while (race.rolling) trial.step(dt, 1, 0)
    for (let i = 0; i < 13; i++) trial.step(dt, -1, 1)
    assert.ok(race.speed > 0 && race.braking && race.turn !== 0, id)
    assert.ok(trial.saveCheckpoint(camera))
    const mark = state(race)
    for (let i = 0; i < 30; i++) trial.step(dt, 0, -1)
    const continuation = state(race)
    for (let attempt = 0; attempt < 2; attempt++) {
      for (let i = 0; i < 600 && !race.impact; i++) trial.step(dt, 1, 1)
      assert.ok(race.impact > 0, id)
      assert.deepEqual(trial.rewind(), camera)
      assert.deepEqual(state(race), { ...mark, practice: true })
      for (let i = 0; i < 30; i++) trial.step(dt, 0, -1)
      assert.deepEqual(state(race), { ...continuation, practice: true })
    }
  }
})

test('a Command tap saves the instant of the press, while a shortcut preserves the previous save', () => {
  const { trial, race } = setup('monaco')
  assert.equal(trial.beginCheckpoint(camera), false)
  while (race.rolling) trial.step(dt, 1, 0)
  assert.equal(trial.confirmCheckpoint(), false)
  const first = state(race)
  assert.ok(trial.beginCheckpoint(camera))
  for (let i = 0; i < 12; i++) trial.step(dt, 0, 1)
  assert.equal(trial.checkpoint, null)
  assert.ok(trial.confirmCheckpoint())
  assert.equal(trial.confirmCheckpoint(), false)
  assert.ok(trial.beginCheckpoint({ ...camera, view: 1 }))
  trial.cancelPendingCheckpoint()
  assert.equal(trial.confirmCheckpoint(), false)
  assert.deepEqual(trial.rewind(), camera)
  assert.deepEqual(state(race), { ...first, practice: true })
})

test('releasing Command after a lap boundary or restart cannot restore an old checkpoint', () => {
  const { trial, race } = setup('monaco')
  while (race.rolling) trial.step(dt, 1, 0)
  Object.assign(race, { s: length - .1, time: 70, offset: 0, speed: 40 })
  assert.ok(trial.beginCheckpoint(camera))
  trial.step(dt, 1, 0)
  assert.equal(race.lap, 2)
  assert.equal(trial.confirmCheckpoint(), false)
  assert.ok(trial.beginCheckpoint(camera))
  trial.restart(rollingStart('formula', true), Infinity)
  assert.equal(trial.confirmCheckpoint(), false)
  assert.equal(trial.rewind(), null)
})

test('a later point replaces the first and a full restart clears practice and the point', () => {
  const { trial, race } = setup('monaco')
  while (race.rolling) trial.step(dt, 1, 0)
  trial.saveCheckpoint(camera)
  trial.rewind()
  for (let i = 0; i < 60; i++) trial.step(dt, 1, 0)
  trial.saveCheckpoint({ ...camera, view: 1 })
  const later = state(race)
  trial.step(dt, -1, 0)
  assert.equal(trial.rewind().view, 1)
  assert.deepEqual(state(race), later)
  assert.equal(race.practice, true)
  trial.restart(rollingStart('formula', true), 88)
  assert.equal(trial.rewind(), null)
  assert.ok(race.rolling && !race.practice && race.time === 0)
  assert.equal(race.best, 88)
})

for (const id of ['brume', 'alpine']) {
  test(id + ' restores sector history and keeps practice out of all records', async () => {
    const { trial, race, results, writes } = setup(id)
    const { inputs, lap } = JSON.parse(await readFile('docs/lap-runs/' + id + '-formula-dry.json', 'utf8'))
    const { timing } = trial
    // Both the reference and the signed best are slower than this run.
    timing.setReference([[0, 0, 0], [180000, length, 0]])
    race.best = 179
    function drive(start, end) {
      for (let i = start; i < end; i++) {
        for (let j = 0; j < 6; j++) {
          trial.step(dt, ...inputs[i])
          if (race.finished || race.lap === 2) return
        }
      }
    }
    const saved = Math.floor(inputs.length * 0.55), later = Math.floor(inputs.length * 0.88)
    drive(0, saved)
    assert.equal(timing.sectors.length, 1)
    trial.saveCheckpoint(camera)
    const first = structuredClone(timing.view(race))
    for (let i = 0; i < 2; i++) {
      drive(saved, later)
      assert.equal(timing.sectors.length, 2)
      trial.rewind()
      assert.deepEqual(timing.view(race), first)
    }
    drive(saved, inputs.length)
    assert.ok(Math.abs(race.last - lap) < 0.001)
    assert.ok(timing.completed.practice)
    assert.equal(timing.completed.sectors.length, 3)
    const total = timing.completed.sectors.reduce((sum, s) => sum + s.time, 0)
    assert.ok(Math.abs(total - race.last) < 1e-8)
    assert.equal(race.best, 179)
    assert.equal(timing.best, 180)
    assert.equal(race.newBest, false)
    assert.deepEqual(results, [])
    assert.deepEqual(writes, [])
    assert.equal(trial.rewind(), null)
    if (race.finished) {
      assert.equal(trial.saveCheckpoint(camera), false)
      assert.equal(race.practice, true)
    } else {
      assert.equal(race.practice, false)
      const offset = race.offset
      // Cross the next finish and check the new replay starts at the line.
      Object.assign(race, { s: length - 0.1, time: 70, offset: 0, speed: 40 })
      trial.step(dt, 1, 0)
      assert.equal(results.length, 1)
      assert.equal(writes.length, 1)
      assert.ok(race.newBest)
      assert.deepEqual(results[0][1].frames[0], [0, 0, Math.round(offset * 100) / 100])
    }
  })
}

test('saving without restoring still records a continuous, eligible lap', async () => {
  const { trial, race, writes, results } = setup('brume')
  const { inputs } = JSON.parse(await readFile('docs/lap-runs/brume-formula-dry.json', 'utf8'))
  for (const input of inputs) {
    if (race.started && !trial.checkpoint) trial.saveCheckpoint(camera)
    for (let j = 0; j < 6 && race.lap === 1; j++) trial.step(dt, ...input)
  }
  assert.equal(race.lap, 2)
  assert.equal(trial.rewind(), null)
  assert.ok(race.newBest)
  assert.equal(results.length, 1)
  assert.equal(writes.length, 1)
  const [seconds, replay, best] = results[0]
  assert.equal(best, true)
  assert.equal(seconds, race.last)
  assert.ok(checkedTrail(replay, Math.round(seconds * 1000)).length > 100)
})
