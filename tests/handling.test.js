import test from 'node:test'
import assert from 'node:assert/strict'
import { Race } from '../src/race.js'
import { circuit, selectCircuit } from '../src/track.js'
import { brakeNow, createGuide } from '../src/guide.js'
import { driveLap, tyreMargin } from './lap.js'

const cars = ['formula', 'amg-gt3', 'gt3-rs', 'tr010']
const dt = 1 / 120

// Use the same stretch of the Monza straight for each manoeuvre, away from
// banking and kerbs. Keep the actual speed, heading and suspension dynamics.
function approach(car, kph, sunny = true) {
  const race = new Race(Infinity, car, sunny)
  race.started = true
  race.s = 120
  race.speed = kph / 3.6
  return race
}

test('slowing from 200 to 80 km/h is car-specific and takes more distance in rain', () => {
  selectCircuit('monza')
  // 200–80 km/h at full pedal. These are game calibration bands in metres,
  // separate from the individual high-speed F1 braking zones in formula.test.js.
  for (const [car, min, max] of [
    ['formula', 54, 58],
    ['amg-gt3', 68, 74],
    ['gt3-rs', 76, 80],
    ['tr010', 57, 62],
  ]) {
    const distance = (sunny) => {
      const race = approach(car, 200, sunny)
      const start = race.s
      race.aero = race.open ? 1 : 0
      const target = 80 / 3.6
      for (let i = 0; i < 5 / dt; i++) {
        const { s, speed } = race
        race.step(dt, -1, 0)
        assert.equal(race.impact, 0, car)
        if (race.speed <= target) {
          const fraction = (speed - target) / (speed - race.speed)
          return s - start + fraction * (race.s - s)
        }
      }
      assert.fail(car + ' did not slow to 80 km/h in five seconds')
    }
    const dry = distance(true)
    assert.ok(dry >= min && dry <= max, car + ' used ' + dry + ' m')
    assert.ok(distance(false) > dry, car)
  }
})

test('the Toyota stays near the Hypercar 3 g peak, including air resistance', () => {
  selectCircuit('monza')
  const race = approach('tr010', 331)
  let peak = 0
  for (let i = 0; i < 60; i++) {
    const speed = race.speed
    race.step(dt, -1, 0)
    peak = Math.max(peak, (speed - race.speed) / dt / 9.81)
  }
  assert.ok(peak > 2.9 && peak < 3.1, peak)
})

test('a short steering input builds progressively and a correction reverses the turn promptly', () => {
  selectCircuit('monza')
  // Time for yaw to reverse after 200 ms of sustained right steering.
  for (const [car, minMs, maxMs] of [
    ['formula', 75, 100],
    ['amg-gt3', 92, 110],
    ['gt3-rs', 75, 90],
    ['tr010', 85, 105],
  ]) {
    const race = approach(car, 160)
    for (let i = 0; i < 12; i++) race.step(dt, 0, 1)
    const early = race.turn
    for (let i = 0; i < 12; i++) race.step(dt, 0, 1)
    assert.ok(early > 0.53 * race.turn && early < 0.8 * race.turn, car)
    let ticks = 0
    while (race.turn >= 0 && ticks < 24) {
      race.step(dt, 0, -1)
      ticks++
    }
    const delay = ticks * dt * 1000
    assert.ok(delay >= minMs && delay <= maxMs, car + ' reversed after ' + delay + ' ms')
    assert.equal(race.impact, 0)
  }
})

test('the RS responds to a short steering tap under braking and settles when released', () => {
  selectCircuit('monza')
  for (const direction of [-1, 1]) {
    const race = approach('gt3-rs', 140)
    for (let i = 0; i < 12; i++) race.step(dt, -1, direction)
    const lateral = direction * race.turn * race.speed
    assert.ok(lateral > 9 && lateral < 10.2, 'lateral acceleration ' + lateral)
    assert.ok(race.speed * 3.6 < 136)
    for (let i = 0; i < 48; i++) race.step(dt, 0, 0)
    assert.ok(Math.abs(race.turn * race.speed) < 0.15)
    assert.equal(race.impact, 0)
  }
})

test('the RS clears the Spielberg hairpin with a 200 ms reaction to the brake call', () => {
  selectCircuit('spielberg')
  const turn = circuit.stops[1], guide = createGuide(true)
  let call, brakeAt
  const run = driveLap('gt3-rs', {
    ...guide,
    predict(s, v, car, entry) {
      const cue = guide.predict(s, v, car, entry)
      if (s > turn - 250 && s < turn && call === undefined && brakeNow(v, cue)) {
        call = s
        brakeAt = s + v * 0.2
      }
      return brakeAt !== undefined && s < brakeAt ? Infinity : cue
    },
  }, true, true, true)
  assert.ok(turn - call > 125 && turn - call < 145, turn - call)
  const zone = run.brakes.find(([s]) => s >= call && s < turn)
  assert.ok(zone && zone[0] >= brakeAt && zone[0] < brakeAt + 4)
  assert.ok(run.clean, 'tyre margin ' + run.minTyreMargin)
})

test('a held hairpin turn retains braking authority without allowing full straight-line braking', () => {
  selectCircuit('monza')
  for (const car of cars) for (const sunny of [true, false]) {
    const turn = (steer, pedal) => {
      const race = approach(car, 60, sunny)
      for (let i = 0; i < 36; i++) race.step(dt, 0, steer)
      const entry = race.speed
      for (let i = 0; i < 30; i++) race.step(dt, pedal, steer)
      assert.equal(race.impact, 0)
      return { loss: entry - race.speed, lateral: steer * race.turn * race.speed }
    }
    const straight = turn(0, -1)
    for (const steer of [-1, 1]) {
      // Compare against the same car and surface. The road car on wet
      // tyres has much less lateral grip than the dry single-seater.
      const braking = turn(steer, -1), coasting = turn(steer, 0)
      const share = braking.lateral / coasting.lateral
      assert.ok(coasting.lateral > 8 && share > 0.74 && share < 0.87, car + ' lateral share ' + share)
      const fraction = braking.loss / straight.loss
      assert.ok(fraction > 0.4 && fraction < 0.8, car + ' braking fraction ' + fraction)
    }
  }
})

test('banking changes available grip without steering the car towards the inside', () => {
  selectCircuit('nordschleife')
  for (const id of ['amg-gt3', 'gt3-rs', 'tr010']) {
    function yaw(s, steer) {
      const race = approach(id, 85)
      race.s = s
      for (let i = 0; i < 30; i++) race.step(dt, 0, steer)
      return race.turn
    }
    assert.equal(yaw(12125, 0), 0, id)
    assert.ok(yaw(12125, -1) < yaw(12225, -1), id)
    assert.ok(yaw(12125, 1) < yaw(12225, 1), id)
  }
})

test('a held left key clears the Karussell exit under power and while coasting', () => {
  selectCircuit('nordschleife')
  // Start partway through the bowl, drifting slightly outwards after easing
  // off the steering. Replay a timed key press without following the guide.
  // Each row gives km/h, powered and coasting holds in ms, and a minimum
  // powered exit speed so slowing the car cannot substitute for turning.
  for (const [car, dry, wet] of [
    ['amg-gt3', [90, 1600, 1400, 123], [85, 1700, 1450, 117]],
    ['gt3-rs', [88, 1700, 1500, 113], [82, 1850, 1600, 108]],
    ['tr010', [92, 1550, 1400, 137], [87, 1650, 1400, 127]],
  ]) {
    for (const sunny of [true, false]) for (const gas of [0, 1]) {
      const [kph, power, coast, exit] = sunny ? dry : wet
      const race = new Race(Infinity, car, sunny)
      race.s = 12145
      race.resetMotion()
      race.started = true
      race.speed = kph / 3.6
      race.offset = -2
      race.heading = 0.06
      race.steer = -0.5
      race.turn = -12 / race.speed
      const ticks = Math.round((gas ? power : coast) / (1000 * dt))
      const label = car + (sunny ? ' dry' : ' wet') + (gas ? ' powered' : ' coast')
      let margin = Infinity
      for (let i = 0; i < 5 / dt && race.s < 12222; i++) {
        race.step(dt, gas, i < ticks ? -1 : 0)
        margin = Math.min(margin, tyreMargin(race))
      }
      assert.ok(race.s >= 12222 && margin > 1, label + ' tyre margin ' + margin)
      if (gas) assert.ok(race.speed * 3.6 >= exit, label + ' exit speed ' + race.speed * 3.6)
    }
  }
})
