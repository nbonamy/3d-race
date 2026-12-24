import test from 'node:test'
import assert from 'node:assert/strict'
import { BufferAttribute } from 'three'
import { Race } from '../src/race.js'
import { isOffTrack } from '../src/track-limits.js'
import { angle, at, barrier, halfWidthAt, point, project, rallyStages, selectCircuit } from '../src/track.js'
import { checkedTrail, recorder } from '../src/records.js'
import { Heat } from '../src/multiplayer/heat.js'
import { TimeTrial } from '../src/time-trial.js'
import { ground } from '../src/rally/terrain.js'
import { nearby } from '../src/rally/collision.js'
import { distances, gravelEdge, landHeight } from '../src/rally/ground.js'
import { start, endOf } from '../src/rally/limits.js'
import { rallySnapshot, validRally } from '../src/rally/snapshot.js'

const dt = 1 / 120
const close = (x, y, error = .001) => assert.ok(Math.abs(x - y) < error, x + ' vs ' + y)

function run(s, offset, heading, speed, sunny = true, stage = 'ruuhimaki') {
  selectCircuit(stage)
  const r = new Race(Infinity, 'yaris', sunny)
  Object.assign(r, { started: true, s, offset, speed, heading })
  r.ride.sample(s, offset, heading, sunny)
  return r
}

for (const stage of rallyStages.filter(s => s.gravel)) {
  test(stage.name + ' driving heights, gravel edge and physical limits meet the rendered mesh', () => {
    selectCircuit(stage.id)
    const meshes = []
    ground({
      emit(g) {
        const { position } = g.attributes
        g.setAttribute('pigment', new BufferAttribute(new Float32Array(position.count * 4), 4))
        meshes.push(position)
      },
    }, true)
    const end = endOf(stage)
    for (const side of [-1, 1]) {
      const field = meshes[side === -1 ? 1 : 2]
      for (let s = 0; s <= stage.length; s += 31) {
        const width = gravelEdge(s, side)
        const cap = barrier(s, side)
        assert.ok(width > halfWidthAt(s) && cap > width, stage.id + ' ' + s)
        const i = (side === -1 ? s - start : end - s) * (distances.length + 1)
        const j = (end - s) * 19 + (side < 0 ? 0 : 18)
        for (const axis of ['getX', 'getY', 'getZ']) close(field[axis](i), meshes[0][axis](j))
        for (const k of [3, 6, 8, 11, distances.length - 1]) {
          const x = side * Math.min(cap, width + distances[k])
          const p = point(s, x, landHeight(s, x))
          close(p.x, field.getX(i + k))
          close(p.z, field.getZ(i + k))
          close(p.y, field.getY(i + k))
        }
      }
    }
  })

  const bank = { ruuhimaki: [2600, -92], argentiera: [2180, 32] }[stage.id]
  if (bank) test(stage.name + ' replays retain steep banks but reject impossible suspension heights', () => {
    selectCircuit(stage.id)
    const r = new Race(Infinity, 'yaris', true)
    const recording = recorder(0, r)
    const [s, x] = bank
    assert.ok(Math.abs(x) < barrier(s, Math.sign(x)))
    Object.assign(r, { time: 90, s, offset: x })
    r.ride.sample(s, x, 0)
    assert.ok(Math.abs(r.ride.height) > 15)
    recording.sample(r)
    r.ride.sample(stage.length, 0, 0)
    const ghost = recording.finish(300, 0)
    const frames = checkedTrail(ghost, 300000)
    assert.ok(Math.abs(frames[1][4]) > 15000)
    for (const k of [4, 10, 11, 12, 13]) {
      // Copy the real bank height to the flat grid, then the opposite.
      const bad = structuredClone(ghost)
      bad.frames[0][k] = frames[1][k]
      assert.throws(() => checkedTrail(bad, 300000), /Invalid ghost/)
      bad.frames[0][k] = frames[0][k]
      bad.frames[1][k] = frames[0][k]
      assert.throws(() => checkedTrail(bad, 300000), /Invalid ghost/)
    }
  })
}

test('the Yaris can run wide through a clearing and steer back onto the road in either weather', () => {
  for (const sunny of [true, false]) {
    const r = run(486, 0, .65, 12, sunny)
    let widest = 0, left = false, returned = false
    for (let i = 0; i < 900; i++) {
      const gas = i < 80 || r.speed < 9 ? 1 : 0
      r.step(dt, gas, i > 80 && r.heading > -.65 ? -1 : 0)
      widest = Math.max(widest, r.offset)
      assert.equal(r.impact, 0)
      assert.ok(validRally(rallySnapshot(r)))
      left ||= isOffTrack(r)
      if (left && !isOffTrack(r)) {
        returned = true
        break
      }
    }
    assert.ok(widest > 14 && returned)
  }
})

test('wet grass allows a standing start and reverse back through the ditch', () => {
  for (const pedal of [1, -1]) {
    const r = run(480, 18, -pedal * Math.PI / 2, 0, false)
    for (let i = 0; i < 840 && isOffTrack(r); i++) r.step(dt, pedal, 0)
    assert.ok(!isOffTrack(r) && r.speed * pedal > 2)
  }
})

test('a tree, logs, tape and stones stop the car but the opening in the stone row is usable', () => {
  for (const [s, side, min, max] of [
    [170, 1, 5, 7], [88, -1, 4, 4.6], [30, -1, 4, 4.6], [1198, 1, 2, 3],
  ]) {
    const r = run(s, 0, side * Math.PI / 2, 12)
    for (let i = 0; i < 120 && !r.impact; i++) r.step(dt, 1, 0)
    assert.ok(r.impact > .1 && r.offset * side >= min && r.offset * side <= max, s + ' m, ' + r.offset)
  }
  const r = run(1212, 0, Math.PI / 2, 12)
  for (let i = 0; i < 100 && r.offset < 10; i++) r.step(dt, 1, 0)
  assert.ok(r.offset > 9.9 && !r.impact)
})

test('a fast diagonal strike stops at the trunk and a near miss goes through', () => {
  const r = run(219, 0, 0, 0)
  const p = point(219, -9.57)
  const trunk = nearby(p.x, p.z).find(o => o.radius && o.top > p.y + 8 && Math.hypot(o.x - p.x, o.z - p.z) < .25)
  assert.ok(trunk)
  const yaw = at(219).yaw - .95, sn = Math.sin(yaw), cs = Math.cos(yaw)
  for (const miss of [false, true]) {
    const gap = miss ? 1.3 : .45
    const pos = project(219, trunk.x - 10 * sn + gap * cs, trunk.z + 10 * cs + gap * sn)
    r.reset()
    Object.assign(r, pos, { speed: 44, heading: angle(yaw - at(pos.s).yaw) })
    r.ride.sample(r.s, r.offset, r.heading)
    let prev = point(r.s, r.offset)
    for (let i = 0; i < 32; i++) {
      r.step(dt, 1, 0)
      const current = point(r.s, r.offset)
      assert.ok(current.distanceTo(prev) < .4)
      assert.ok(validRally(rallySnapshot(r)))
      prev = current
    }
    if (miss) assert.ok(!r.impact && r.speed > 40)
    else assert.ok(r.impact > .6 && Math.hypot(r.speed, r.sideSpeed) < 7)
  }
})

test('a broadside bank strike stays stable through impact and landing', () => {
  const r = run(3627.4, 0, -1.62, 51.9)
  let impact = 0
  for (let i = 0; i < 540; i++) {
    r.step(dt, 1, 0)
    assert.ok(validRally(rallySnapshot(r)))
    assert.ok(Math.abs(r.ride.pitch) < 1 && Math.abs(r.ride.roll) < 1)
    impact = Math.max(impact, r.impact)
  }
  assert.ok(impact > .9)
})

test('a wet landing astride a Finnish rock clears it without a sideways jump', () => {
  const r = run(7475.4, -6.8, -.4, 0, false)
  // Drop vertically onto the low stone beside the spruce stand.
  for (const body of [r.ride, ...r.ride.wheels]) body.y += 1
  r.ride.rates.height = -2
  for (const w of r.ride.wheels) w.speed = -2
  let prev = point(r.s, r.offset)
  for (let i = 0; i < 240; i++) {
    r.step(dt, 0, 0)
    const p = point(r.s, r.offset)
    assert.ok(p.distanceTo(prev) < .05)
    assert.ok(validRally(rallySnapshot(r)))
    prev = p
  }
  assert.ok(r.offset > -6.2 && !r.ride.airborne)
})

test('an Argentiera double strike followed by a rock landing stays stable at every substep', () => {
  const r = run(2211.7719884216785, 0, -.6922706669545733, 52.5575739541091, true, 'argentiera')
  let prev = point(r.s), impacts = 0
  for (let i = 0; i < 1296; i++) {
    const before = r.impact
    r.step(1 / 360, 1, 0)
    const p = point(r.s, r.offset)
    if (r.impact > before && r.impact > .9) impacts++
    assert.ok(p.distanceTo(prev) < .16)
    assert.ok(Math.abs(r.ride.rates.height) < 10 && Math.abs(r.ride.roll) < 1)
    assert.ok(validRally(rallySnapshot(r)))
    prev = p
  }
  assert.ok(impacts >= 2 && r.s > 2230 && !r.ride.airborne)
})

test('bottoming out against a steep hillside spends forward momentum', () => {
  const r = run(2180, 0, 1.63, 54.7, false, 'argentiera')
  for (let i = 0; i < 600; i++) {
    r.step(dt, 1, 0)
    assert.ok(Math.hypot(r.speed, r.sideSpeed, r.ride.rates.height) < 55)
    assert.ok(r.ride.height - landHeight(r.s, r.offset) < 6)
    assert.ok(validRally(rallySnapshot(r)))
  }
  assert.ok(r.offset > 10 && r.speed < 15 && !r.ride.airborne)
})

test('the vehicle can reach the last field triangles and reverse off the terrain boundary', () => {
  const r = run(488, 118, Math.PI / 2, 18)
  for (let i = 0; i < 180 && !r.impact; i++) r.step(dt, 1, 0)
  const gap = barrier(r.s, 1) - r.offset
  assert.ok(r.impact > 0 && gap > 2 && gap < 2.25)
  const limit = r.offset
  for (let i = 0; i < 180; i++) r.step(dt, -1, 0)
  assert.ok(limit - r.offset > 2)
})

test('wide field positions survive checkpoint, ghost and network round trips within the local bounds', () => {
  const r = run(0, 0, 0, 0)
  const recording = recorder(0, r)
  Object.assign(r, { s: 488, offset: 118, heading: Math.PI / 2, speed: 18 })
  r.ride.sample(r.s, r.offset, r.heading)
  const trial = new TimeTrial(r, 'sunny', () => {}, { getItem: () => null })
  assert.ok(trial.saveCheckpoint({ view: 1 }))
  const repeat = () => {
    for (let i = 0; i < 88; i++) r.step(dt, 1, 0)
    return [r.s, r.offset, r.impact, ...rallySnapshot(r)]
  }
  const first = repeat()
  assert.ok(r.impact)
  trial.rewind()
  assert.deepEqual(repeat(), first)

  const host = new Heat(true, 'yaris', true), guest = new Heat(false, 'yaris', true)
  host.me = r
  assert.ok(guest.sync(host.snapshot(true)))
  close(guest.other.offset, r.offset)
  const outside = host.snapshot(true)
  outside.leader.offset = barrier(r.s, 1) + .1
  assert.equal(guest.sync(outside), false)

  recording.sample(r)
  r.ride.sample(7760, 0, 0)
  const ghost = recording.finish(300, 0)
  const frames = checkedTrail(ghost, 300000)
  close(frames[1][2], r.offset, .006)
  frames[1][2] = barrier(r.s, 1) + .1
  assert.throws(() => checkedTrail(ghost, 300000))
})
