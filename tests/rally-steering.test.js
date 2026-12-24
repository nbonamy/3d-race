import assert from 'node:assert/strict'
import test from 'node:test'
import { Heat } from '../src/multiplayer/heat.js'
import { Race } from '../src/race.js'
import { rallyWheelAngle, slipAngle } from '../src/rally/physics.js'
import { steeringAt, steeringDirection } from '../src/steering-input.js'
import { halfWidthAt, selectCircuit } from '../src/track.js'
import { yaris, wheelbase } from '../src/vehicles.js'

const dt = 1 / 120, degrees = 180 / Math.PI

test('the front wheels share a turning centre at full lock and stay parallel on small corrections', () => {
  const [halfTrack] = yaris.tracks
  for (const side of [-1, 1]) {
    const lock = side * .55
    const inside = rallyWheelAngle(lock, side * halfTrack, wheelbase(yaris))
    const outside = rallyWheelAngle(lock, -side * halfTrack, wheelbase(yaris))
    assert.ok(Math.abs(inside) > .55 && Math.abs(outside) < .55)
    const radius = angle => wheelbase('yaris') / Math.tan(angle)
    assert.ok(Math.abs(radius(outside) - radius(inside) - 2 * side * halfTrack) < 1e-8)
    assert.equal(rallyWheelAngle(.09, side * halfTrack, wheelbase(yaris)), .09)
  }
})

test('a held steering key keeps its lock through a slow turn on gravel', () => {
  selectCircuit('ruuhimaki')
  for (const sunny of [true, false]) for (const side of [-1, 1]) {
    const r = new Race(Infinity, 'yaris', sunny)
    Object.assign(r, { started: true, s: 3867, offset: -1.6 * side, speed: 20 / 3.6 })
    r.ride.sample(r.s, r.offset, 0, sunny)
    // Keep near 20 km/h with ordinary throttle taps. Measure after turn-in.
    let gas, travel = 0, rotation = 0
    for (let tick = 0; tick < 120; tick++) {
      if (tick % 6 === 0) gas = Number(r.speed * 3.6 < 20)
      r.step(dt, gas, side)
      if (tick < 72) continue
      assert.ok(side * r.steer * r.steeringLock * degrees > 30)
      travel += Math.hypot(r.speed, r.sideSpeed) * dt
      rotation += r.turn * side * dt
    }
    assert.ok(Math.abs(r.speed * 3.6 - 20) < 1)
    const radius = travel / rotation
    assert.ok(radius > 4.5 && radius < 5.4, 'turn radius ' + radius)
  }
})

function sardinia(s, speed, sunny, car = 'yaris') {
  selectCircuit('argentiera')
  const r = new Race(Infinity, car, sunny)
  Object.assign(r, { started: true, s, speed: speed / 3.6 })
  r.ride.sample(s, 0, 0, sunny)
  return r
}

function checkRoad(r) {
  assert.equal(r.impact, 0)
  const sn = Math.sin(r.heading), cs = Math.cos(r.heading)
  for (const w of r.ride.wheels) {
    const s = r.s + w.z * cs - w.x * sn
    const x = r.offset + w.x * cs + w.z * sn
    assert.ok(Math.abs(x) + r.spec.tyres[0] / 2 < halfWidthAt(s), 'tyre off the road at ' + s)
  }
}

for (const [car, gain, exit] of [['yaris', 2, 38], ['a110', 1.3, 32]]) {
  test(car + ' rounds both Sardinian hairpins with one key press and no Shift', () => {
    for (const sunny of [true, false]) {
      for (const [apex, side, speed, release] of [[4413, 1, 32, 12], [5394, -1, 34, 10]]) {
        const r = sardinia(apex - 13, sunny ? speed : speed - 2, sunny, car)
        let rotation = 0
        while (r.s < apex + 20 && r.time < 5) {
          r.step(dt, Number(r.s >= apex - 10), r.s < apex + release ? side : 0)
          rotation += side * r.turn * dt
          checkRoad(r)
        }
        assert.ok(r.s >= apex + 20 && rotation * degrees > 100)
        assert.ok(Math.abs(r.heading * degrees) < 10)
      }
    }
  })

  test(car + ' regains speed after Shift release with throttle and steering still held', () => {
    for (const [sunny, side, start, pullTicks] of [[true, 1, 4404, 48], [false, -1, 5383, 84]]) {
      const r = sardinia(start, 32, sunny, car)
      let releaseSpeed, rotation = 0, peak = 0
      // Turn for 200 ms, pull Shift, then hold the turn for another 1.5 s.
      for (let tick = -24 - pullTicks; tick < 240; tick++) {
        if (tick === 0) releaseSpeed = r.speed
        r.step(dt, 1, tick < 180 ? side : 0, tick >= -pullTicks && tick < 0)
        checkRoad(r)
        rotation += side * r.turn * dt
        peak = Math.max(peak, side * slipAngle(r) * degrees)
        if (tick === 5) assert.ok(r.handbrake < .04)
        if (tick === 11) assert.equal(r.handbrake, 0)
        if (tick === 119) assert.ok((r.speed - releaseSpeed) * 3.6 > gain)
      }
      assert.ok(peak > 13 && peak < 22)
      assert.ok(rotation * degrees > 90 && r.speed * 3.6 > exit)
      assert.ok(Math.abs(r.heading * degrees) < 10)
    }
  })
}

test('the Yaris regains speed when throttle starts at Shift release in Sardinia', () => {
  const r = sardinia(4402, 36, true)
  // Coast into the turn for 200 ms, pull for 600 ms, then power out.
  let releaseSpeed
  for (let tick = -96; tick < 120; tick++) {
    if (tick === 0) releaseSpeed = r.speed * 3.6
    r.step(dt, Number(tick >= 0), 1, tick >= -72 && tick < 0)
    checkRoad(r)
  }
  const exitSpeed = r.speed * 3.6
  assert.ok(Math.abs(releaseSpeed - 24.6) < .5, 'speed at release ' + releaseSpeed)
  assert.ok(Math.abs(exitSpeed - 27.3) < .5, 'speed after one second ' + exitSpeed)
  assert.ok(exitSpeed - releaseSpeed > 2)
})

test('ordinary gravel bends settle when the turn key is released without Shift', () => {
  selectCircuit('ruuhimaki')
  for (const sunny of [true, false]) for (const side of [-1, 1]) for (const kph of [45, 55]) {
    const r = new Race(Infinity, 'yaris', sunny)
    Object.assign(r, { started: true, s: 3867, offset: -1.6 * side, speed: kph / 3.6 })
    r.ride.sample(r.s, r.offset, 0, sunny)
    // Power through the turn for half a second, then release both keys.
    let rotation = 0, carry = 0, slip = 0
    for (let tick = 0; tick < 96; tick++) {
      r.step(dt, Number(tick < 60), tick < 60 ? side : 0)
      if (tick < 60) rotation += side * r.turn * dt * degrees
      else carry += side * r.turn * dt * degrees
      slip = Math.max(slip, Math.abs(slipAngle(r)) * degrees)
      assert.equal(r.impact, 0)
    }
    assert.ok(rotation > 13 && rotation < 17)
    assert.ok(carry > 0 && carry < 8, 'extra rotation ' + carry)
    assert.ok(slip < (kph === 45 ? 3.3 : 4.5), 'slip ' + slip)
  }
})

test('a 100 ms steering tap gives 6–7% more rotation in medium and fast bends', () => {
  selectCircuit('ruuhimaki')
  for (const sunny of [true, false]) {
    function tap(kph, side) {
      const r = new Race(Infinity, 'yaris', sunny)
      while (r.speed * 3.6 < kph && r.time < 8) r.step(dt, 1, 0)
      assert.ok(r.speed * 3.6 >= kph)
      let rotation = 0
      for (let i = 0; i < 12; i++) {
        r.step(dt, 0, side)
        rotation += side * r.turn * dt * degrees
      }
      const lock = side * r.steer * r.steeringLock * degrees
      const yawRate = side * r.turn * degrees
      for (let i = 0; i < 12; i++) r.step(dt, 0, side)
      for (let i = 0; i < 5; i++) r.step(dt, 0, -side)
      assert.ok(side * r.steer < 0 && side * r.turn > 0)
      return { lock, yawRate, rotation }
    }
    // Degrees of rotation in the balanced Yaris before the quicker taps.
    // Average left and right to cancel the slope of the gravel road.
    const beforeIncrease = sunny ? [.64614, .44772] : [.51411, .42491]
    let mid = 0, fast = 0
    for (const side of [-1, 1]) {
      const corner = tap(55, side), bend = tap(90, side), straight = tap(120, side)
      assert.ok(corner.lock > 10 && corner.lock < 12)
      assert.ok(bend.lock > 6.2 && bend.lock < 6.35)
      assert.ok(straight.lock > 4.15 && straight.lock < 4.3)
      assert.ok(sunny ? bend.yawRate > 14 && bend.yawRate < 15.2 : bend.yawRate > 11.5 && bend.yawRate < 12.5)
      mid += bend.rotation / 2
      fast += straight.rotation / 2
    }
    for (const ratio of [mid / beforeIncrease[0], fast / beforeIncrease[1]])
      assert.ok(ratio >= 1.06 && ratio <= 1.07, 'tap rotation ratio ' + ratio)
  }
})

test('quicker steering near centre leaves slow turns, braking and slides alone', () => {
  selectCircuit('ruuhimaki')
  function tap(kph, gas = 0, handbrake = false, slip = 0) {
    const r = new Race(Infinity, 'yaris', true)
    Object.assign(r, { started: true, s: 3867, speed: kph / 3.6 })
    r.sideSpeed = slip * r.speed
    r.ride.sample(r.s, 0, 0, true)
    for (let i = 0; i < 12; i++) r.step(dt, gas, 1, handbrake)
    return r.steer
  }
  // Compare travel after 100 ms independently of speed-sensitive wheel lock.
  assert.equal(tap(35), tap(52))
  assert.equal(tap(52), tap(52, -1))
  const normal = tap(90)
  assert.ok(normal > .70 && normal < .71)
  assert.ok(tap(90, -1) < .685)
  assert.ok(tap(90, 0, true) < .64)
  assert.ok(tap(90, 0, false, -.2) < .68)
})

test('opposite lock between frames overrides a held rally turn until released', () => {
  selectCircuit('ruuhimaki')
  for (const [held, tap, side] of [['ArrowLeft', 'ArrowRight', -1], ['ArrowRight', 'ArrowLeft', 1]]) {
    const keys = new Set([held, 'ShiftLeft'])
    const changes = [{ time: 17, before: steeringDirection(keys, true) }]
    keys.add(tap)
    keys.add(held) // Key repeat cannot take back the turn.
    assert.equal(steeringDirection(keys, false), 0)
    changes.push({ time: 67, before: steeringDirection(keys, true) })
    keys.delete(tap)
    const steer = { now: 100, current: steeringDirection(keys, true), changes }
    for (const car of ['yaris', 'a110']) {
      const guest = new Heat(false, car, true)
      guest.step(12, 1, steer, true)
      for (let i = 0; i < 12; i++) {
        const expected = i >= 2 && i < 8 ? -side : side
        assert.equal(steeringAt(steer, (11.5 - i) * dt), expected)
        assert.equal(guest.inputs().keys[i], 16 + expected)
      }
    }
  }
})

for (const car of ['yaris', 'a110']) test(car + ' allows 200 ms to catch a slide at the first square right', () => {
  selectCircuit('ruuhimaki')
  for (const sunny of [true, false]) for (const delay of [0, 12, 24]) {
    const r = new Race(Infinity, car, sunny)
    Object.assign(r, { started: true, s: 715, speed: 52 / 3.6 })
    r.ride.sample(r.s, 0, 0, sunny)
    const keys = new Set(['ArrowRight'])
    let peak = 0, opposite = 0, lastSlide = 0
    // Turn for 200 ms, pull for 400 ms and catch with a 300 ms tap.
    for (let tick = -72; tick < 96; tick++) {
      if (tick === delay) keys.add('ArrowLeft')
      if (tick === delay + 36) keys.delete('ArrowLeft')
      r.step(dt, Number(tick >= 0), steeringDirection(keys, true), tick >= -48 && tick < 0)
      const slide = slipAngle(r) * degrees
      peak = Math.max(peak, slide)
      opposite = Math.max(opposite, -slide)
      if (slide > 5) lastSlide = tick - delay
      assert.equal(r.impact, 0)
    }
    assert.ok(peak > 14 && peak < 17)
    assert.ok(lastSlide * dt < .4, 'slide persists after countersteer')
    assert.ok(opposite < 3 && Math.abs(slipAngle(r) * degrees) < 3)
  }
})
