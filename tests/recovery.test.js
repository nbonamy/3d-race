import assert from 'node:assert/strict'
import test from 'node:test'
import { Heat } from '../src/multiplayer/heat.js'
import { Race } from '../src/race.js'
import { RallyRide } from '../src/rally/suspension.js'
import { checkedTrail, frameAt } from '../src/records.js'
import { Ride } from '../src/ride.js'
import { rollingStart, stageStart } from '../src/rolling-start.js'
import { TimeTrial } from '../src/time-trial.js'
import { circuit, courses, length, selectCircuit } from '../src/track.js'
import { isOffTrack } from '../src/track-limits.js'
import { garage } from '../src/vehicles.js'

const dt = 1 / 120

test('every car recovers facing forward at the same distance and stays still until a pedal is pressed', () => {
  for (const track of courses) {
    selectCircuit(track.id)
    for (const { id, rally } of garage) {
      const race = new Race(123, id, false)
      assert.equal(race.recover(), false)
      const s = length * .6367
      Object.assign(race, {
        started: true, s, offset: 13, speed: -4, heading: -.7, steer: 1, turn: .5,
        time: 87, lap: 3, last: 127, impact: 1, acceleration: -8, spin: 700,
        braking: true, reverseDelay: .3, brakeEntry: 34, aero: 1,
      })
      if (rally) {
        Object.assign(race, { sideSpeed: 12, handbrake: .8, skid: 1, rearSpin: 45, sideForce: 8 })
        Object.assign(race.ride, { air: .3, flight: 5, landing: .2 })
      }
      race.ride.rates.height = -8
      assert.ok(race.recover(), id + ' at ' + track.id)
      assert.equal(race.s, s)
      assert.equal(race.time, 87)
      assert.equal(race.lap, 3)
      assert.equal(race.last, 127)
      assert.equal(race.best, 123)
      assert.equal(race.practice, false)
      assert.equal(isOffTrack(race), false)
      assert.equal(race.braking, false)
      for (const k of ['offset', 'speed', 'heading', 'bodyHeading', 'steer', 'turn', 'impact', 'spin',
        'acceleration', 'reverseDelay', 'brakeEntry', 'aero']) assert.equal(race[k], 0, k)
      if (rally) {
        for (const k of ['sideSpeed', 'handbrake', 'rearSpin', 'skid', 'sideForce']) assert.equal(race[k], 0, k)
      }
      assert.deepEqual(race.ride, rally ? new RallyRide(race.spec, s, 0, 0, false) : new Ride(id, s))
      for (let i = 0; i < 120; i++) race.step(dt, 0, 0)
      assert.ok(Math.abs(race.time - 88) < 1e-8)
      assert.equal(race.s, s)
      assert.equal(race.speed, 0)
      assert.equal(race.offset, 0)
      for (let i = 0; i < 24; i++) race.step(dt, 1, 0)
      assert.ok(race.s > s && race.speed > 0, id + ' at ' + track.id)
    }
  }
})

function start(track, car) {
  selectCircuit(track)
  const race = new Race(Infinity, car, true)
  const results = [], writes = []
  const storage = { getItem: () => null, setItem: (...args) => writes.push(args) }
  const trial = new TimeTrial(race, 'sunny', (...args) => results.push(args), storage)
  trial.restart(circuit.gravel ? stageStart() : rollingStart(car, true), Infinity)
  assert.equal(trial.recover(), false)
  assert.ok(race.rolling)
  while (race.rolling) trial.step(dt, 1, 0)
  return { race, trial, results, writes }
}

test('recovery preserves splits, checkpoint and eligible ghosts through the finish', () => {
  for (const [track, car] of [['monaco', 'formula'], ['argentiera', 'yaris']]) {
    const { race, trial, results, writes } = start(track, car)
    assert.ok(trial.saveCheckpoint({ view: 2 }))
    const saved = trial.checkpoint
    // Cross both splits, then recover with a periodic ghost sample at the same millisecond.
    const s = Math.floor(length * .75)
    Object.assign(race, { s, time: 78, offset: 4 })
    trial.timing.update({ s: 0, time: 0, lap: race.lap }, race)
    trial.recording.sample(race)
    const splits = structuredClone(trial.timing.sectors)
    assert.equal(splits.length, 2)
    assert.ok(trial.recover())
    assert.deepEqual(trial.timing.sectors, splits)
    assert.equal(trial.checkpoint, saved)
    assert.equal(race.time, 78)
    assert.equal(race.practice, false)
    for (let i = 0; i < 24; i++) trial.step(dt, 0, 0)
    Object.assign(race, { s: length - .05, speed: 20, recovered: false, time: 94 })
    race.ride.sample(race.s, 0, 0)
    trial.step(dt, 1, 0)
    assert.equal(writes.length, 1)
    assert.equal(results.length, 1)
    assert.ok(race.newBest && race.best === race.last)
    const frames = checkedTrail(results[0][1], Math.round(race.last * 1000), car)
    assert.deepEqual(frameAt(frames, 77999).slice(0, 2), [s, 4])
    assert.deepEqual(frameAt(frames, 78000).slice(0, 2), [s, 0])
    assert.equal(trial.timing.completed.sectors.length, 3)
    if (circuit.stage) assert.equal(trial.recover(), false)
  }
})

test('recovery preserves a previous save and cannot turn a rewind into a record', () => {
  const { trial, race } = start('monza', 'gt')
  const original = race.speed
  assert.ok(trial.saveCheckpoint({ view: 3 }))
  race.s = -12.75
  assert.ok(trial.recover())
  assert.equal(race.s, -12.75)
  assert.equal(trial.rewind().view, 3)
  assert.equal(race.speed, original)
  assert.ok(trial.recover())
  assert.ok(race.practice)
  assert.equal(trial.recording, null)
  assert.ok(trial.recover())
  assert.equal(race.speed, 0)
})

test('both drivers recover independently and guest retries replay the recovery exactly once', () => {
  for (const [id, car] of [['ruuhimaki', 'yaris'], ['monza', 'gt']]) {
    selectCircuit(id)
    const host = new Heat(true, car, false), guest = new Heat(false, car, false)
    for (const h of [host, guest]) {
      assert.equal(h.recover(), false)
      h.step(120, 1, 0)
    }
    host.accept(guest.inputs())
    const pending = host.snapshot(true)
    const here = guest.me.s
    assert.ok(guest.recover())
    guest.step(126, 0, 0)
    assert.ok(guest.sync(pending))
    assert.equal(guest.me.s, here)
    assert.equal(guest.me.speed, 0)
    host.step(126, 1, 0)
    const packet = guest.inputs()
    const hostOffset = host.me.offset
    host.accept(packet)
    assert.equal(host.other.s, here)
    assert.equal(host.other.offset, 0)
    assert.equal(host.me.offset, hostOffset)
    assert.equal(host.other.time, host.me.time)
    assert.ok(guest.sync(host.snapshot(true)))
    assert.ok(host.recover())
    host.step(144, 0, 0)
    guest.step(144, 1, 0)
    host.accept(guest.inputs())
    host.accept(packet)
    assert.ok(guest.sync(host.snapshot(true)))
    assert.equal(guest.other.speed, 0)
    assert.equal(guest.other.offset, 0)
    assert.equal(host.other.s, guest.me.s)
    assert.ok(host.other.s > here)
    assert.equal(guest.me.time, host.me.time)
  }
})
