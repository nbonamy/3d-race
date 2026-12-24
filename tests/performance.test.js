import test from 'node:test'
import assert from 'node:assert/strict'
import { Race, gear, rpm, topSpeed } from '../src/race.js'
import { at, selectCircuit } from '../src/track.js'
import { ghostParts, vehicle } from '../src/car.js'
import { downforce } from '../src/dynamics.js'
import { steeringAt } from '../src/steering-input.js'
import { film } from '../src/tyres.js'
import { engineNote, engines } from '../src/engine-sound.js'
import { garage } from '../src/vehicles.js'

// Run the actual game step on one level, unbanked tangent. No grade,
// kerbs, run-up or drag-strip rollout in the measured interval.
selectCircuit('chicago')
const dt = 1 / 120, straight = 3506
assert.equal(at(straight).pitch, 0)
function step(race, throttle, steer = 0, { s = straight, offset = 0 } = {}) {
  race.s = s
  race.offset = offset
  race.heading = 0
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

function stop(id, kph, sunny = true, surface) {
  const race = new Race(Infinity, id, sunny)
  race.speed = kph / 3.6
  let distance = 0
  for (let i = 0; i < 10 / dt && race.speed > 0; i++) distance += step(race, -1, 0, surface)
  assert.equal(race.speed, 0)
  return distance
}

function near(value, expected, tolerance) {
  assert.ok(Math.abs(value - expected) < tolerance, `${value} outside ${expected} ± ${tolerance}`)
}

test('Alpine gearing, acceleration and braking on the same level straight', () => {
  for (const [id, sprint, top, braking] of [['a110', 3.93, 205, 28.9], ['a526', 2.18, 341, 22.4]]) {
    const { time, peak } = acceleration(id)
    near(time[100], sprint, .08)
    near(peak, top, 1)
    near(stop(id, 100), braking, .5)
    assert.ok(stop(id, 100, false) > braking + 1)
  }
})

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

test('GT3 RS matches warm Cup 2 R stops and limits peak braking with the wing deployed', () => {
  // Tyre Reviews and Sport Auto dry track results, in metres.
  near(stop('gt3-rs', 100), 27.2, 0.6)
  near(stop('gt3-rs', 200), 97, 2)
  const race = new Race(Infinity, 'gt3-rs', true)
  // Use a saturated patch off the drained line for the wet 80–0 test.
  const soaked = { s: 3478, offset: 2 }
  assert.equal(at(soaked.s).pitch, 0)
  assert.ok(film(soaked.s, soaked.offset, race.spec.tracks[0]) >= 1)
  near(stop('gt3-rs', 80, false, soaked), 29.8, 0.6)
  race.speed = 280 / 3.6
  race.aero = 1
  let peak = 0
  for (let i = 0; i < 120; i++) {
    const v = race.speed
    step(race, -1)
    peak = Math.max(peak, (v - race.speed) / dt / 9.81)
  }
  near(peak, 2, 0.05)
})

// Hold speed constant to isolate steering from the speed lost to tyre scrub.
function steeringTrace(id, kph, input, ticks = 120) {
  const race = new Race(Infinity, id, true)
  race.started = true
  const rates = []
  for (let i = 0; i < ticks; i++) {
    race.speed = kph / 3.6
    step(race, 0, input(i))
    rates.push(race.turn)
  }
  return rates
}

test('all three sports cars use the last third of steering travel and soften small inputs at speed', () => {
  for (const id of ['amg-gt3', 'gt3-rs', 'tr010']) {
    function share(kph, lock) {
      const steady = (input) => steeringTrace(id, kph, () => input).at(-1)
      return steady(lock) / steady(1)
    }
    for (const kph of [45, 100, 220]) {
      const mid = share(kph, 0.7), late = share(kph, 0.85)
      assert.ok(mid > 0.8 && mid < late && late < 1, id)
      assert.ok(late - mid > 1 - late, id + ' should ease into full grip')
      near(share(kph, -0.7), -mid, 1e-8)
      assert.equal(share(kph, 0), 0)
    }
    assert.ok(share(220, 0.1) < share(100, 0.1), id)
  }
})

test('a quick tap turns in promptly, settles without countersteer and can be repeated smoothly', () => {
  // Fraction of full yaw after 50 ms, time to settle after a 100 ms tap,
  // and maximum yaw variation during repeated 100 ms on/off corrections.
  for (const [id, bite, releaseMs, variation] of [
    ['amg-gt3', 0.30, 258, 0.28],
    ['gt3-rs', 0.39, 200, 0.44],
    ['tr010', 0.33, 233, 0.32],
  ]) {
    const full = steeringTrace(id, 100, () => 1).at(-1)
    const tap = steeringTrace(id, 100, (tick) => tick < 12 ? 1 : 0)
    near(tap[5] / full, bite, 0.02)
    const tail = tap.slice(12)
    assert.ok(tail.every((rate) => rate >= 0) && tail.at(-1) < 0.0001)
    near((tail.findIndex((rate) => rate < tap[11] * 0.1) + 1) * dt * 1000, releaseMs, 10)
    const wave = steeringTrace(id, 100, (tick) => tick % 24 < 12 ? 1 : 0).slice(-24)
    assert.ok((Math.max(...wave) - Math.min(...wave)) / full < variation, id)
    assert.ok(wave.reduce((sum, rate) => sum + rate, 0) / wave.length > 0.6 * full, id)
  }
})

test('a 75 ms steering tap produces the same turn from 10 to 120 FPS', () => {
  const changes = [{ time: 10, before: 0 }, { time: 85, before: 1 }]
  const expected = steeringTrace('amg-gt3', 100, (tick) => tick >= 1 && tick < 10 ? 1 : 0)
  for (const fps of [10, 20, 30, 60, 120]) {
    const ticks = 120 / fps
    const trace = steeringTrace('amg-gt3', 100, (tick) => {
      const start = Math.floor(tick / ticks) * ticks * dt * 1000
      const now = start + ticks * dt * 1000
      const events = changes.filter(({ time }) => time > start && time <= now)
      const current = Number(now >= 10 && now < 85)
      const input = events.length ? { now, current, changes: events } : current
      return steeringAt(input, (ticks - tick % ticks - 0.5) * dt)
    })
    assert.deepEqual(trace, expected, fps + ' FPS')
  }
})

test('turning circles follow the outside front wheel in both directions', () => {
  for (const [id, diameter] of [['gt3-rs', 10.5], ['amg-gt3', 11.5], ['tr010', 12.8]]) {
    for (const side of [-1, 1]) {
      const race = new Race(Infinity, id, true)
      race.started = true
      const speed = 10 / 3.6
      for (let i = 0; i < 120; i++) {
        race.speed = speed
        step(race, 0, side)
      }
      // Express the instantaneous turn centre in the chassis frame.
      // The outside front wheel is half a track farther out and ahead.
      const radius = side * speed / race.turn
      const yaw = side * (race.bodyHeading - race.heading)
      const across = radius * Math.cos(yaw) + race.spec.tracks[0]
      const along = radius * Math.sin(yaw) + race.spec.axles[0]
      near(2 * Math.hypot(across, along), diameter, 0.1)
    }
  }
})

test('slow full-lock turns tighten without amplifying a 100 ms tap or stalling under power', () => {
  for (const [id, radius, tapDegrees] of [
    ['amg-gt3', 4.74, 9.55],
    ['gt3-rs', 4.30, 10.27],
    ['tr010', 5.44, 7.97],
  ]) {
    const tap = steeringTrace(id, 25, tick => Number(tick < 12))
    near(tap.reduce((sum, rate) => sum + rate * dt, 0) * 180 / Math.PI, tapDegrees, 0.15)
    const steady = steeringTrace(id, 25, () => 1).at(-1)
    near(25 / 3.6 / steady, radius, 0.08)
    const race = new Race(Infinity, id, true)
    race.started = true
    race.speed = 35 / 3.6
    for (let i = 0; i < 120; i++) step(race, 1, 1)
    assert.ok(race.speed / race.turn < 7.65, id)
    assert.ok(race.speed * 3.6 > 36, id)
  }
})

test('throttle during turn-in leaves enough grip to tighten a 65 km/h bend', () => {
  for (const [id, radius] of [['amg-gt3', 22.1], ['gt3-rs', 23.0], ['tr010', 21.9]]) {
    for (const side of [-1, 1]) {
      const race = new Race(Infinity, id, true)
      race.speed = 65 / 3.6
      for (let i = 0; i < 120; i++) step(race, 1, side)
      near(side * race.speed / race.turn, radius, 0.35)
      assert.ok(race.speed * 3.6 > 66, id)
    }
  }
})

test('GT3 RS gains lateral grip with speed', () => {
  function steadyG(kph, steer) {
    return steeringTrace('gt3-rs', kph, () => steer).at(-1) * (kph / 3.6) / 9.81
  }
  // The keyboard setup uses the upper end of measured track grip. Check
  // the high-speed limit separately from the extra low-speed bite.
  near(steadyG(82, 1), 1.54, 0.04)
  near(steadyG(200, 1), 1.75, 0.05)
  near(steadyG(285, 1), 2, 0.06)
  // At partial lock rear steering helps rotate the car in a hairpin,
  // then damps the same correction at speed without changing full-lock grip.
  const share = (kph) => steadyG(kph, 0.4) / steadyG(kph, 1)
  assert.ok(share(45) > share(65) && share(65) > share(90))
})

test('the Porsche and AMG hold a tight arc after turn-in, coasting or on power', () => {
  // A fast steering tap alone can hide a wide turning circle. Check the
  // radius after a full second and guard against gaining it by slowing down.
  for (const [id, coasting, onPower] of [
    ['gt3-rs', 46.7, 53.3],
    ['amg-gt3', 42.5, 50.7],
  ]) {
    for (const direction of [-1, 1]) for (const gas of [0, 1]) {
      const race = new Race(Infinity, id, true)
      race.started = true
      race.speed = 100 / 3.6
      for (let i = 0; i < 120; i++) step(race, gas, direction)
      near(direction * race.speed / race.turn, gas ? onPower : coasting, 1.2)
      assert.ok(race.speed * 3.6 > (gas ? 100 : 95), id)
    }
  }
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
  for (const [id, firings] of [['amg-gt3', 4], ['gt3-rs', 3], ['tr010', 3], ['yaris', 2], ['a110', 2], ['a526', 3]]) {
    const race = new Race(Infinity, id, true)
    const setup = race.spec.performance
    const dominant = (gas) => {
      const { rates, gains } = engineNote(race, gas)
      const i = gains.indexOf(Math.max(...gains))
      return rates[i] * engines[id].roots[i]
    }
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
  for (const { id, performance } of garage) {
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
      const target = rpm(speed, id, gas) * (performance?.cylinders ?? 6) / 120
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
    assert.ok(stop(id, 100, false) > stop(id, 100) * 1.05)
    assert.ok(gear(topSpeed(id), id) > 1)
    assert.equal(gear(-4, id), 'R')
  })
}
