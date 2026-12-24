import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { Race, gear } from '../src/race.js'
import { circuit, courses, halfWidthAt, length, selectCircuit } from '../src/track.js'
import { garage, vehicles, yaris } from '../src/vehicles.js'
import { createGuide } from '../src/guide.js'
import { roadHeight, wheelHeight } from '../src/pavement.js'
import { stageStart } from '../src/rolling-start.js'
import { TimeTrial } from '../src/time-trial.js'
import { checkedTrail, frameAt } from '../src/records.js'
import { vehicle } from '../src/car.js'
import { drawGhost } from '../src/ghost.js'
import { Heat } from '../src/multiplayer/heat.js'
import { validSetup } from '../src/multiplayer/match.js'
import { notes, callIndex } from '../src/rally/notes.js'
import { gravelAt, gravelHeight, rutCentre } from '../src/rally/gravel.js'
import { gravelSpray } from '../src/rally/dust.js'
import { slipAngle } from '../src/rally/physics.js'
import { afterFinish, runoutTime } from '../src/rally/finish.js'
import { RallyRide } from '../src/rally/suspension.js'
import { rallySnapshot, validRally } from '../src/rally/snapshot.js'
import { driveStage, stageInputs } from '../tools/rally-driver.js'

const dt = 1 / 120
const stage = 'ruuhimaki'
const car = 'yaris'
const close = (x, y, tolerance = 1e-8) => assert.ok(Math.abs(x - y) < tolerance, x + ' vs ' + y)
function start(sunny = true) {
  selectCircuit(stage)
  const race = new Race(Infinity, car, sunny)
  const writes = [], finishes = []
  const storage = { getItem: () => null, setItem: (key, value) => writes.push([key, value]) }
  const trial = new TimeTrial(race, sunny ? 'sunny' : 'rain', (...args) => finishes.push(args), storage)
  trial.restart(stageStart(), Infinity)
  return { race, trial, finishes, writes }
}

test('all cars can enter every course and the handbrake stays exclusive to rally cars', () => {
  for (const course of courses) for (const spec of garage) {
    assert.ok(validSetup({ car: spec.id, circuit: course.id, weather: 'rain' }))
  }
  selectCircuit('monza')
  for (const spec of vehicles) {
    const off = new Race(Infinity, spec.id, true), on = new Race(Infinity, spec.id, true)
    for (let i = 0; i < 430; i++) {
      const turn = i < 385 ? 0 : 1
      off.step(dt, 1, turn)
      on.step(dt, 1, turn, true)
    }
    assert.deepEqual(on, off)
    const heat = new Heat(true, spec.id, true)
    heat.step(1, 1, 1, true)
    assert.equal(heat.key, 8)
    heat.accept({ from: 0, keys: [17] })
    assert.equal(heat.peerTick, 0)
  }
})

test('the standing countdown locks inputs and GO includes reaction time', () => {
  const { race, trial } = start()
  trial.step(2.98, 1, 1, true)
  assert.equal(race.s, 0)
  assert.equal(race.handbrake, 0)
  assert.equal(trial.saveCheckpoint({}), false)
  trial.step(.03, 0, 0)
  close(race.time, .01)
  assert.equal(race.started, true)
  assert.equal(race.rolling, false)
  for (let i = 0; i < 480; i++) trial.step(dt, 1, 0)
  close(race.time, 4.01)
  assert.ok(race.speed * 3.6 > 98 && race.speed * 3.6 < 116)
  assert.equal(gear(180 / 3.6, car), 5)
})

test('the stage has the surveyed relief, ordered calls and one common gravel surface', () => {
  selectCircuit(stage)
  assert.equal(length, 7760)
  assert.equal(circuit.route.closed, false)
  const heights = circuit.route.getSpacedPoints(1000).map(p => p.y)
  close(Math.max(...heights) - Math.min(...heights), 87.4, .5)
  assert.ok(halfWidthAt(730) > halfWidthAt(650) + .8)
  assert.ok(notes.every((n, i) => (!i || n.s > notes[i - 1].s) && callIndex(n.s) === i))
  assert.equal(notes.at(-1).s, length)
  assert.equal(notes[callIndex(702)].call, 'Square right')
  assert.equal(notes[callIndex(730)].call, 'Square right')
  assert.equal(notes[callIndex(740)].call, 'crest')
  for (const s of [0, 352, 1550, 6090, 6890, length]) {
    const x = rutCentre(s) + .79
    close(roadHeight(s, x), gravelHeight(s, x))
    close(wheelHeight(s, x), roadHeight(s, x))
    const packed = gravelAt(s, x, true, {})
    const loose = gravelAt(s, rutCentre(s), true, {})
    const ditch = gravelAt(s, halfWidthAt(s) + .9, true, {})
    assert.ok(packed.grip > loose.grip && loose.grip > ditch.grip)
    assert.ok(packed.drag < loose.drag && loose.drag < ditch.drag)
    assert.ok(gravelAt(s, x, false, {}).grip < packed.grip)
  }
})

test('a pull and countersteer rotate the Yaris through the first square right', () => {
  selectCircuit(stage)
  const guide = createGuide(true)
  function turn(pull) {
    const r = new Race(Infinity, car, true)
    let tick = 0, peak = 0, margin = Infinity
    while (r.s < 760 && r.time < 35) {
      let [pedal, steering] = stageInputs(r, guide)
      const entering = r.s >= 719
      if (entering) {
        if (tick < 13) pedal = tick < 3 ? 0 : 1
        if (tick < 14) steering = tick < 9 ? 1 : -1
      }
      for (let i = 0; i < 6; i++) {
        r.step(dt, pedal, steering, pull && entering && tick < 10)
        peak = Math.max(peak, Math.abs(slipAngle(r)))
        assert.equal(r.impact, 0)
        for (const w of r.ride.wheels) {
          const x = r.offset + w.x * Math.cos(r.heading) + w.z * Math.sin(r.heading)
          margin = Math.min(margin, halfWidthAt(r.s + w.z) - Math.abs(x) - yaris.tyres[0] / 2)
        }
      }
      if (entering) tick++
    }
    assert.ok(r.s >= 760 && margin > 0 && Math.abs(slipAngle(r)) < .05)
    return { peak, spinLoss: r.spin - r.rearSpin }
  }
  const normal = turn(false), drift = turn(true)
  assert.ok(drift.peak > .26 && drift.peak > 4 * normal.peak)
  assert.ok(drift.spinLoss > 8)
  close(normal.spinLoss, 0)
})

test('a late Shift release stays recoverable on dry and wet gravel', () => {
  selectCircuit(stage)
  function pull(sunny, duration) {
    const r = new Race(Infinity, car, sunny)
    r.s = 715
    r.speed = 52 / 3.6
    r.started = true
    r.ride.sample(r.s, 0, 0, sunny)
    let peak = 0
    // Turn in for 200 ms, pull Shift, then give the same 300 ms of
    // opposite lock and throttle regardless of how late we let go.
    for (let i = -24; i < duration + 96; i++) {
      const sinceRelease = i - duration
      const counter = sinceRelease >= 0 && sinceRelease < 36
      r.step(dt, sinceRelease < 0 ? 0 : 1, counter ? -1 : 1, i >= 0 && i < duration)
      if (i === 11) assert.ok(r.handbrake > .7 && r.handbrake < .92)
      if (sinceRelease === 11) assert.ok(r.handbrake < .1)
      peak = Math.max(peak, Math.abs(slipAngle(r)))
      assert.equal(r.impact, 0)
    }
    assert.ok(Math.abs(slipAngle(r)) < .07)
    return peak
  }
  for (const sunny of [true, false]) {
    const normal = pull(sunny, 48), late = pull(sunny, 60), held = pull(sunny, 84)
    // A 400 ms tap should produce a visible 14–17° slide. An extra
    // 300 ms on Shift should add at most three degrees, even in rain.
    assert.ok(normal > .24 && normal < .30)
    assert.ok(late > normal && held >= late)
    assert.ok(held < .34 && held - normal < .053)
  }
})

test('a backwards strike against the log stack cannot inject a spurious vertical impulse', () => {
  selectCircuit(stage)
  const r = new Race(Infinity, car, true)
  r.s = 88
  r.heading = -2.72
  r.speed = 3.9
  r.offset = -4.7
  r.ride.sample(r.s, r.offset, r.heading)
  for (let i = 0; i < 15 && !r.impact; i++) r.step(dt, 1, 0)
  assert.ok(r.impact > 0)
  close(r.heading, -2.72, .03)
  for (let i = 0; i < 180; i++) {
    r.step(dt, -1, 0)
    assert.ok(validRally(rallySnapshot(r)))
    assert.ok(Math.abs(r.ride.height) < .5)
  }
})

test('the same crest stays grounded slowly and produces a longer jump with more speed', () => {
  selectCircuit(stage)
  function jump(kph) {
    const speed = kph / 3.6
    const road = { s: 5770, speed, offset: 0, heading: 0, sunny: true }
    const ride = new RallyRide(yaris, road.s)
    let flight = 0, touchdown = 0, travel = 0
    while (road.s < 5940) {
      road.s += speed / 360
      ride.update(road, 1 / 360, 0, 0)
      assert.equal(road.speed, speed)
      flight = Math.max(flight, ride.flight)
      touchdown = Math.max(touchdown, ride.landing)
      travel = Math.max(travel, ...ride.wheels.map(w => w.stroke))
      assert.ok(ride.wheels.every(w => w.load >= 0 && w.stroke >= -.118 && w.stroke <= .153))
    }
    return { flight, touchdown, travel }
  }
  const slow = jump(55), fast = jump(145), flat = jump(175)
  assert.ok(slow.flight < .5 && slow.touchdown === 0)
  assert.ok(fast.flight > 25 && flat.flight > fast.flight + 10)
  assert.ok(fast.travel > slow.travel && fast.touchdown > .3)
})

test('tyre forces and gravel spray stop when all four wheels leave the ground', () => {
  selectCircuit(stage)
  const cars = [0, 1].map(() => {
    const r = new Race(Infinity, car, true)
    r.s = 5900
    r.started = true
    r.speed = 32
    r.ride.sample(r.s, 0, 0)
    r.ride.y += 1.5
    for (const w of r.ride.wheels) {
      w.y += 1.4
      w.load = 0
    }
    return r
  })
  const [a, b] = cars
  const dust = gravelSpray()
  const base = new Matrix4()
  for (let i = 0; i < 24; i++) {
    a.step(dt, 1, 1, true)
    b.step(dt, -1, -1)
    assert.ok(a.ride.airborne && b.ride.airborne)
    close(a.speed, b.speed)
    close(a.heading, b.heading)
    assert.equal(dust(base, a, dt).length, 0)
  }
  let particles = 0
  for (let i = 0; i < 120; i++) {
    a.step(dt, 0, 0)
    particles = Math.max(particles, dust(base, a, dt).length)
  }
  assert.ok(particles > 0)
  assert.equal(dust(null, a, dt).length, 0)
})

test('a midair checkpoint reproduces the landing and excludes the practice result', () => {
  const { race, trial, finishes, writes } = start()
  trial.step(3, 0, 0)
  const guide = createGuide(true)
  while (race.s < 6042 && race.time < 300) {
    const input = stageInputs(race, guide)
    for (let i = 0; i < 6; i++) trial.step(dt, ...input)
  }
  assert.ok(race.ride.airborne)
  const camera = { view: 0, heading: 1.1, seconds: 3 }
  assert.equal(trial.saveCheckpoint(camera), true)
  assert.equal(race.practice, false)
  const midair = rallySnapshot(race)
  function land() {
    for (let i = 0; i < 150 && race.ride.airborne; i++) trial.step(dt, 1, 0)
    assert.ok(!race.ride.airborne && race.ride.landing > 0)
    return rallySnapshot(race)
  }
  const expected = land()
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(trial.rewind(), camera)
    assert.deepEqual(rallySnapshot(race), midair)
    assert.deepEqual(land(), expected)
  }
  while (!race.finished && race.time < 350) {
    const input = stageInputs(race, guide)
    for (let i = 0; i < 6; i++) trial.step(dt, ...input)
  }
  assert.ok(race.finished)
  assert.equal(trial.timing.completed.sectors.length, 3)
  assert.ok(trial.timing.completed.practice)
  assert.equal(race.best, Infinity)
  assert.equal(finishes.length + writes.length, 0)
})

for (const sunny of [true, false]) {
  const weather = sunny ? 'sunny' : 'rain'
  test('clean ' + weather + ' stage, three sectors and a replay that follows the jump', () => {
    const { trial, race, finishes, writes } = start(sunny)
    const run = driveStage(sunny)
    assert.ok(run.clean && run.margin > 0 && run.peak > 47)
    assert.ok(run.jumps.filter(j => j.distance > 20).length >= 3)
    assert.ok(run.race.last > 210 && run.race.last < 280)
    assert.equal(afterFinish(race, null, dt), null)
    trial.step(3, 0, 0)
    let high
    for (const input of run.inputs) {
      // Exercise the fractional last tick the browser gets at 20 FPS.
      for (let t = 0; .05 - t > 1e-9; t += dt) {
        trial.step(Math.min(dt, .05 - t), ...input)
        if (!high || race.ride.height > high.height)
          high = { s: race.s, time: race.time, height: race.ride.height, heading: race.heading }
      }
    }
    close(race.last, run.race.last)
    assert.ok(race.ride.airborne)
    const crossing = rallySnapshot(race)
    for (const fps of [20, 60, 144]) {
      let car = afterFinish(race, null, 0)
      for (let i = 0; i < 2 * fps; i++) {
        car = afterFinish(race, car, 1 / fps)
        assert.equal(car.impact, 0)
        assert.ok(Math.abs(car.offset) + .94 < halfWidthAt(car.s))
      }
      assert.equal(car.elapsed, runoutTime)
      assert.ok(car.s > length && car.speed < race.speed && !car.ride.airborne)
      assert.deepEqual(rallySnapshot(race), crossing)
      assert.equal(race.s, length)
      assert.equal(race.time, race.last)
    }
    assert.equal(finishes.length, 1)
    assert.equal(writes.length, 1)
    assert.equal(trial.timing.completed.sectors.length, 3)
    close(trial.timing.completed.sectors.reduce((t, sector) => t + sector.time, 0), race.last)
    const ghost = finishes[0][1]
    assert.ok(JSON.stringify(ghost).length < 512 * 1024)
    const ms = Math.round(race.last * 1000)
    const frames = checkedTrail(ghost, ms)
    const time = high.time * 1000
    const [s, , yaw, height] = frameAt(frames, time)
    close(s, high.s, .05)
    close(yaw, high.heading, .01)
    close(height, high.height, .06)
    const scene = { setTranslucentCopies(parts) { this.parts = parts } }
    drawGhost(scene, vehicle(car), { time: high.time, s: s - 14, offset: 0 }, frames)
    assert.ok(scene.parts.length > 10 && scene.parts.every(p => p.matrix.elements.every(Number.isFinite)))
    for (const bad of [frames[1].slice(0, 3), frames[1].concat(0), frames[1].with(4, 99999), frames[1].with(8, -1)]) {
      assert.throws(() => checkedTrail({ version: 1, frames: [frames[0], bad, frames.at(-1)] }, ms))
    }
  })
}

test('host and guest agree on locked rear wheels, releases, and suspension after prediction', () => {
  selectCircuit(stage)
  const host = new Heat(true, car, true), guest = new Heat(false, car, true)
  const copy = packet => JSON.parse(JSON.stringify(packet))
  let slide = false
  for (let t = 6; t <= 480; t += 6) {
    const lever = t > 300 && t <= 342
    host.step(t, 1, 0)
    guest.step(t, 1, lever ? -1 : 0, lever)
    if (lever) {
      assert.equal(guest.key, 15)
      slide ||= Math.abs(guest.me.sideSpeed) > 1
    }
    host.accept(copy(guest.inputs()))
    assert.equal(guest.sync(copy(host.snapshot(t % 120 === 0))), true)
    assert.deepEqual(rallySnapshot(host.other), rallySnapshot(guest.me))
    assert.deepEqual(rallySnapshot(host.me), rallySnapshot(guest.other))
  }
  assert.ok(slide && host.other.handbrake < .01)
  const packet = host.snapshot(true)
  packet.leader.rally[0] = NaN
  assert.equal(guest.sync(packet), false)
  const last = rallySnapshot(host.other)
  host.step(490, 1, 0)
  assert.notEqual(host.opponent().s, host.other.s)
  assert.deepEqual(rallySnapshot(host.other), last)
})

test('both players can land after the flying finish without moving the timed result', () => {
  selectCircuit(stage)
  const host = new Heat(true, car, true), guest = new Heat(false, car, true)
  for (const race of [host.me, host.other, guest.me]) {
    race.s = length - 1
    race.started = true
    race.speed = 44
    race.ride.sample(race.s, race.offset, 0)
    race.ride.y += 1
    for (const w of race.ride.wheels) {
      w.y += .9
      w.load = 0
    }
  }
  host.step(6, 1, 0)
  guest.step(6, 1, 0)
  host.accept(guest.inputs())
  const snapshot = host.snapshot(true)
  assert.ok(guest.sync(snapshot))
  for (const race of [host.me, host.other, guest.me, guest.other]) {
    assert.ok(race.finished && race.ride.airborne && race.speed > 40)
    const pose = afterFinish(race, null, 0)
    const landed = afterFinish(race, pose, runoutTime)
    assert.ok(!landed.ride.airborne && landed.s > length)
    assert.equal(race.s, length)
  }
  assert.deepEqual(host.snapshot(true), snapshot)
})
