import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, rpm, topSpeed } from '../src/race.js'
import { at, selectCircuit } from '../src/track.js'
import { ghostParts, vehicle } from '../src/car.js'
import { downforce } from '../src/dynamics.js'
import { engineNote, engines } from '../src/engine-sound.js'

// Run the actual game step on one level, unbanked tangent. No grade,
// kerbs, run-up or drag-strip rollout in the measured interval.
selectCircuit('chicago')
const dt = 1 / 120, straight = 3506
assert.equal(at(straight).pitch, 0)
function step(race, throttle, steer = 0) {
  race.s = straight
  race.heading = race.offset = 0
  const v = race.speed
  race.step(dt, throttle, steer)
  return dt * (v + race.speed) * 0.5
}

function acceleration(id, sunny = true) {
  const race = new Race(Infinity, id, sunny)
  const time = {}
  for (let i = 0; i < 80 / dt; i++) {
    step(race, 1)
    for (const kph of [100, 160, 200])
      if (race.speed * 3.6 >= kph) time[kph] ??= race.time
  }
  return { time, peak: race.speed * 3.6 }
}

function stop(id, mph, sunny = true) {
  const race = new Race(Infinity, id, sunny)
  race.speed = mph * 0.44704
  let distance = 0
  for (let i = 0; i < 10 / dt && race.speed > 0; i++) distance += step(race, -1)
  assert.equal(race.speed, 0)
  return distance
}

function near(value, expected, tolerance) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} outside ${expected} ± ${tolerance}`)
}

test('911 GT3 RS standing start, PDK and maximum speed match the factory data', () => {
  const id = 'gt3-rs'
  const { time, peak } = acceleration(id)
  near(time[100], 3.2, 0.11)
  near(time[160], 6.9, 0.23)
  near(time[200], 10.6, 0.28)
  near(peak, 296, 1.5)
  // 4.27 final drive. Speed in a gear is proportional to the engine speed.
  assert.equal(gear(100 / 3.6, id), 2)
  assert.equal(gear(140 / 3.6, id), 3)
  near(rpm(100 / 3.6, id) / rpm(140 / 3.6, id), 100 * 2.38 / (140 * 1.72), 0.0001)
})

test('GT3 RS ceramics and steady-state grip are close to the instrumented road test', () => {
  near(stop('gt3-rs', 70), 133 * 0.3048, 1.3)
  near(stop('gt3-rs', 100), 251 * 0.3048, 2.2)
  const race = new Race(Infinity, 'gt3-rs', true)
  race.started = true
  const speed = Math.sqrt(1.16 * 9.81 * 150 * 0.3048)
  for (let i = 0; i < 180; i++) {
    race.speed = speed
    step(race, 0, 1)
  }
  near(race.turn * speed / 9.81, 1.16, 0.04)
})

test('RS rear wing changes angle under load, then becomes an airbrake', () => {
  const car = vehicle('gt3-rs'), race = new Race(Infinity, car.carId, true)
  near(downforce(car.spec, (200 / 3.6) ** 2), 409, 0.1)
  near(downforce(car.spec, (285 / 3.6) ** 2), 860, 0.1)
  const wing = () => {
    const parts = new Map(ghostParts(car, race).map(({ item, matrix }) => [item, matrix]))
    return parts.get(car.body).clone().invert().multiply(parts.get(car.rearFlap))
  }
  const parked = wing()
  for (let i = 0; i < 100; i++) step(race, 1)
  near(race.aero, 0, 0.001)
  race.speed = 200 / 3.6
  for (let i = 0; i < 72; i++) step(race, 1)
  const drs = wing()
  assert.ok(race.aero > 0.95)
  assert.ok(downforce(car.spec, (200 / 3.6) ** 2, race.aero) < 409)
  for (let i = 0; i < 48; i++) step(race, -1)
  assert.ok(race.aero < -0.45)
  assert.ok(downforce(car.spec, (200 / 3.6) ** 2, race.aero) > 409)
  const braking = wing()
  assert.ok(drs.elements[6] > parked.elements[6] && braking.elements[6] < parked.elements[6])
  for (const i of [12, 13, 14]) near(braking.elements[i], parked.elements[i], 1e-6)
})

test('engine pitch follows firing rate, launch revs and upshifts', () => {
  for (const id of ['amg-gt3', 'gt3-rs', 'tr010']) {
    const race = new Race(Infinity, id, true)
    const setup = race.spec.performance
    const dominant = (gas) => {
      const { rates, gains } = engineNote(race, gas)
      const i = gains.indexOf(Math.max(...gains))
      return rates[i] * engines[id].roots[i]
    }
    const firings = id === 'amg-gt3' ? 4 : 3
    near(dominant(0), setup.idle * firings / 60, 0.01)
    near(dominant(1), setup.launch * firings / 60, 0.01)
    race.speed = setup.shifts[1] * 0.98
    const before = dominant(1)
    race.speed = setup.shifts[1]
    assert.ok(dominant(1) < before * 0.8)
  }
})

test('front motor whine follows road speed across a Toyota upshift and fades on lift', () => {
  const race = new Race(Infinity, 'tr010', true)
  race.speed = 189 / 3.6
  assert.equal(engineNote(race, 1).gains[5], 0)
  race.speed = 197 / 3.6
  const before = engineNote(race, 1)
  race.speed = 202 / 3.6
  const after = engineNote(race, 1)
  assert.ok(after.gains[5] > 0)
  assert.ok(after.rates[5] > before.rates[5])
  assert.ok(after.rates[3] < before.rates[3])
  assert.equal(engineNote(race, 0).gains[5], 0)
})

test('engine loops track the tachometer, blend through the gears and change timbre on lift', () => {
  for (const id of ['gt', 'formula', 'amg-gt3', 'gt3-rs', 'tr010']) {
    const race = new Race(Infinity, id, true)
    const { roots } = engines[id]
    for (let speed = -9; speed <= topSpeed(id); speed += 0.1) {
      race.speed = speed
      const gas = speed < 0 ? -1 : 1
      const { rates, gains } = engineNote(race, gas)
      assert.equal(rates.length, roots.length)
      assert.equal(gains.length, roots.length)
      assert.ok(rates.every((r, i) => Number.isFinite(r) && r > 0 && r <= (i === 5 ? 2.2 : 2)))
      assert.ok(gains.every((g) => Number.isFinite(g) && g >= 0))
      assert.ok(gains[4] === 0)
      assert.ok(Math.hypot(...gains) > 0.2 && Math.hypot(...gains) < 1.2)
      const target = rpm(speed, id, gas) * (id === 'amg-gt3' ? 4 : 3) / 60
      for (let i = 0; i < 4; i++) if (gains[i] > 0.05) near(roots[i] * rates[i], target, 0.01)
    }
    race.speed = 48
    const lift = engineNote(race, 0), full = engineNote(race, 1)
    assert.ok(lift.gains[4] > 0)
    assert.ok(Math.hypot(...lift.gains) < Math.hypot(...full.gains))
    race.speed = 0
    assert.equal(engineNote(race, 0).gains[4], 0)
  }
})

test('GT3 and Hypercar reach representative Le Mans speeds with the correct transmissions', () => {
  const amg = acceleration('amg-gt3')
  near(amg.time[100], 3.0, 0.11)
  near(amg.peak, 292, 3)
  assert.equal(gear(100 / 3.6, 'amg-gt3'), 1)
  assert.equal(gear(291 / 3.6, 'amg-gt3'), 6)
  const toyota = acceleration('tr010')
  near(toyota.peak, 344, 3.5)
  assert.equal(gear(340 / 3.6, 'tr010'), 7)
  const race = new Race(Infinity, 'tr010', true)
  const initial = race.speed = 331 / 3.6
  step(race, -1)
  near((initial - race.speed) / dt / 9.81, 3, 0.16)
})

for (const id of ['gt3-rs', 'amg-gt3', 'tr010']) {
  test(id + ' has reduced wet traction on launch and under braking', () => {
    const dry = acceleration(id), wet = acceleration(id, false)
    assert.ok(wet.time[100] > dry.time[100] + 0.12)
    assert.ok(stop(id, 70, false) > stop(id, 70) * 1.05)
    assert.ok(gear(topSpeed(id), id) > 1)
    assert.equal(gear(-4, id), 'R')
  })
}
