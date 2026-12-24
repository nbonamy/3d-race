import assert from 'node:assert/strict'
import test from 'node:test'
import { Matrix4 } from 'three'
import { createGuide } from '../src/guide.js'
import { Heat } from '../src/multiplayer/heat.js'
import { Race } from '../src/race.js'
import { gravelSpray } from '../src/rally/dust.js'
import { checkedTrail } from '../src/records.js'
import { rollingStart, stageStart } from '../src/rolling-start.js'
import { TimeTrial } from '../src/time-trial.js'
import { angle, at, barrier, circuit, courses, length, point, project, selectCircuit } from '../src/track.js'
import { vehicles, a110, yaris } from '../src/vehicles.js'

const dt = 1 / 120

test('both rally cars can launch on paved courses and road cars can launch on gravel', () => {
  for (const track of courses) {
    selectCircuit(track.id)
    const guide = createGuide(false)
    for (const spec of track.gravel ? vehicles : [yaris, a110]) {
      const event = spec.id + ' at ' + track.id
      const race = new Race(Infinity, spec.id, false)
      const plan = track.gravel ? stageStart() : rollingStart(spec.id, false, guide)
      const trial = new TimeTrial(race, 'rain', null, { getItem: () => null })
      trial.restart(plan, Infinity)
      assert.equal(race.speed === 0, !!track.gravel, event)
      for (let i = 0; i < 720 && race.rolling; i++) trial.step(dt, 1, 0)
      for (let i = 0; i < 90; i++) trial.step(dt, 1, 0, i > 83)
      assert.equal(race.spec, spec)
      assert.equal(!!race.handbrake, !!spec.rally, event)
      assert.ok(race.started && race.s > 0 && race.time > 0 && race.speed > 0, event)
      assert.ok([race.heading, race.ride.height, ...race.ride.contact].every(Number.isFinite), event)
      assert.ok(guide.predict(race.s, race.speed, spec.id) >= 0, event)
      assert.ok(Number.isFinite(guide.state(4) + guide.offset(race.s, spec.id)), event)
      if (track.gravel) {
        const dust = gravelSpray()(new Matrix4(), race, .25)
        assert.ok(dust.length && dust.every(p => Number.isFinite(p.x + p.y + p.z)), event)
      }
      const distance = race.s
      assert.ok(trial.saveCheckpoint({ view: 1 }), event)
      trial.step(dt, 1, 1)
      assert.deepEqual(trial.rewind(), { view: 1 })
      assert.equal(race.s, distance)
      trial.step(dt, 1, 1)
      assert.ok(race.practice && race.s > distance, event)
    }
  }
})

test('ghost format and online driving state follow the selected vehicle', () => {
  for (const [track, car] of [['monaco', 'yaris'], ['alpine', 'yaris'], ['ruuhimaki', 'formula'], ['argentiera', 'gt3-rs'],
    ['argentiera', 'a110'], ['monza', 'a526']]) {
    selectCircuit(track)
    const race = new Race(Infinity, car, true)
    let saved, ghost
    const storage = { getItem: () => saved, setItem: (key, value) => { saved = value } }
    const trial = new TimeTrial(race, 'sunny', (_, replay) => { ghost = replay }, storage)
    trial.restart(circuit.gravel ? stageStart() : rollingStart(car, true), Infinity)
    for (let i = 0; i < 600 && race.rolling; i++) trial.step(dt, 1, 0)
    const startSpeed = race.speed
    for (let i = 0; i < 90; i++) trial.step(dt, 1, 0)
    Object.assign(race, { s: length - .05, offset: 0, speed: 20, heading: 0 })
    race.ride.sample(race.s, 0, 0)
    trial.step(dt, 1, 0)
    const ms = Math.round(race.last * 1000)
    const first = checkedTrail(ghost, ms, car)[0]
    assert.equal(first.length, race.spec.rally ? 14 : 3)
    if (race.spec.rally) assert.equal(first[9], Math.round(startSpeed * 1000))
    assert.throws(() => checkedTrail(ghost, ms, race.spec.rally ? 'gt' : 'yaris'), /Invalid ghost/)
    assert.ok(new TimeTrial(race, 'sunny', null, storage).timing.reference)

    const host = new Heat(true, car, true), guest = new Heat(false, car, true)
    for (const heat of [host, guest]) {
      heat.step(120, 1, 0)
      heat.step(126, 1, 1, true)
      assert.equal(heat.key, race.spec.rally ? 17 : 8)
    }
    host.accept(guest.inputs())
    assert.ok(guest.sync(host.snapshot(true)))
    assert.equal(guest.other.s, host.me.s)
    assert.equal(guest.me.s, host.other.s)
    assert.equal(guest.other.handbrake, host.me.handbrake)
  }
})

test('road cars hit gravel obstacles and a sideways Yaris hits the circuit wall', () => {
  selectCircuit('ruuhimaki')
  const tree = point(219, -9.57)
  const yaw = at(219).yaw - .9
  const pos = project(219, tree.x - 10 * Math.sin(yaw), tree.z + 10 * Math.cos(yaw))
  for (const spec of vehicles) {
    const race = new Race(Infinity, spec.id, true)
    Object.assign(race, pos, { speed: 44, heading: angle(yaw - at(pos.s).yaw) })
    race.ride.sample(race.s, race.offset, race.heading)
    for (let i = 0; i < 32; i++) race.step(dt, 1, 0)
    assert.ok(race.impact > .6 && Math.abs(race.speed) < 7, spec.id)
  }
  selectCircuit('monaco')
  const race = new Race(Infinity, 'yaris', true)
  Object.assign(race, { s: 120, offset: barrier(120, 1) - 1.5, speed: 15, sideSpeed: 14 })
  race.ride.sample(race.s, race.offset, 0)
  for (let i = 0; i < 12; i++) race.step(dt, 1, 0)
  assert.ok(race.impact > .6 && race.offset < barrier(race.s, 1) - 1)
})
