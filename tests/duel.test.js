import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4 } from 'three'
import { positionRival, vehicle } from '../src/car.js'
import { circuits, halfWidthAt, selectCircuit, length } from '../src/track.js'
import { Heat, result, rate } from '../src/multiplayer/heat.js'

test('both cars fit on the start line at every venue', () => {
  for (const circuit of circuits) {
    selectCircuit(circuit.id)
    for (const open of [false, true]) {
      const heat = new Heat(true, open, true)
      const width = open ? 1.09 : 1.26
      assert.ok(heat.other.offset - heat.me.offset > 2 * width, circuit.name)
      for (const car of [heat.other, heat.me]) {
        assert.ok(Math.abs(car.offset) + width < halfWidthAt(0), circuit.name)
        car.step(1 / rate, 1, 0)
        assert.equal(car.impact, 0, circuit.name)
        assert.ok(car.speed > 0, circuit.name)
      }
    }
  }
})

test('both lanes start together, including reaction time, and face the same way on each machine', () => {
  selectCircuit('monaco')
  const host = new Heat(true, true, true)
  const guest = new Heat(false, true, true)
  assert.ok(guest.me.offset - host.me.offset > 2.4)
  assert.equal(guest.other.offset, host.me.offset)
  assert.equal(host.other.offset, guest.me.offset)
  host.step(rate, 0, 0)
  assert.equal(host.me.s, 0)
  assert.ok(Math.abs(host.me.time - 1) < 1e-8)
  host.step(rate * 2, 1, 0)
  assert.ok(host.me.s > 5)
  assert.ok(Math.abs(host.me.time - 2) < 1e-8)
})

test('a steering tap between frames is replayed on the same ticks by both drivers', () => {
  selectCircuit('monza')
  const host = new Heat(true, 'amg-gt3', true)
  const guest = new Heat(false, 'amg-gt3', true)
  const reference = new Heat(false, 'amg-gt3', true)
  // A 100 ms frame contains a 50 ms right tap, then a short left correction.
  guest.step(12, 1, {
    now: 1100, current: 0,
    changes: [
      { time: 1016, before: 0 },
      { time: 1066, before: 1 },
      { time: 1084, before: -1 },
    ],
  })
  reference.step(2, 1, 0)
  reference.step(8, 1, 1)
  reference.step(10, 1, -1)
  reference.step(12, 1, 0)
  assert.deepEqual(guest.inputs(), reference.inputs())
  host.step(12, 1, 0)
  host.accept(guest.inputs())
  assert.equal(host.other.turn, reference.me.turn)
  assert.equal(host.other.offset, reference.me.offset)
})

test('rival sound follows the last received pedal input even while the car is still accelerating', () => {
  selectCircuit('monza')
  const host = new Heat(true, 'tr010', true)
  const guest = new Heat(false, 'tr010', true)
  assert.equal(guest.peerGas, 0)
  host.step(60, 1, -1)
  guest.step(60, 1, 1)
  host.accept(guest.inputs())
  guest.sync(host.snapshot(false))
  assert.equal(host.peerGas, 1)
  assert.equal(guest.peerGas, 1)
  host.step(61, 0, 1)
  guest.step(61, -1, 0)
  host.accept(guest.inputs())
  guest.sync(host.snapshot(false))
  assert.ok(guest.other.acceleration > 0)
  assert.equal(guest.peerGas, 0)
  assert.equal(host.peerGas, -1)
})

for (const car of ['yaris', 'a110']) test(car + ' handbrake does not change the throttle heard by either player', () => {
  selectCircuit('argentiera')
  const host = new Heat(true, car, true)
  const guest = new Heat(false, car, true)
  for (const [tick, gas] of [[1, 1], [2, 0], [3, -1]]) {
    host.step(tick, gas, -1, true)
    guest.step(tick, gas, 1, true)
    host.accept(guest.inputs())
    guest.sync(host.snapshot(false))
    assert.equal(host.peerGas, gas)
    assert.equal(guest.peerGas, gas)
  }
})

test('the host consumes only valid, contiguous driver inputs once and never drives into the future', () => {
  selectCircuit('brume')
  const host = new Heat(true, false, false)
  const guest = new Heat(false, false, false)
  guest.step(36, 1, 1)
  host.step(21, 1, -1)
  const packet = guest.inputs()
  assert.equal(packet.keys.length, 36)
  for (const bad of [
    null,
    {},
    { ...packet, from: -1 },
    { ...packet, from: 6 },
    { from: 0, keys: [1, 20] },
    { from: 0, keys: [1, 1.5] },
    { from: 0, keys: Array(500).fill(3) },
  ])
    host.accept(bad)
  assert.equal(host.peerTick, 0)
  host.accept(packet)
  assert.equal(host.peerTick, 21)
  const before = host.other.s
  host.accept(packet)
  assert.equal(host.other.s, before)
  host.step(36, 1, 0)
  host.accept(packet)
  assert.equal(host.other.s, guest.me.s)
  assert.equal(host.other.offset, guest.me.offset)
  assert.ok(guest.sync(host.snapshot(true)))
  assert.equal(guest.inputs().keys.length, 0)
  assert.equal(guest.other.s, host.me.s)
})

test('delays, missed packets and drift correction leave both clients on the same road', () => {
  selectCircuit('monza')
  const host = new Heat(true, true, false),
    guest = new Heat(false, true, false)
  let delayed
  for (let t = 6; t <= 900; t += 6) {
    host.step(t, 1, 0)
    guest.step(t, t < 755 ? 1 : -1, t > 600 && t <= 636 ? -1 : 0)
    if (t === 300) guest.me.s += 10
    if (delayed && t % 48) host.accept(delayed)
    delayed = guest.inputs()
    if (t % 36) assert.ok(guest.sync(host.snapshot(t % 60 === 0)))
    const s = host.other.s
    assert.ok(Number.isFinite(host.opponent().s))
    assert.equal(host.other.s, s, 'visual prediction cannot influence results')
  }
  host.accept(guest.inputs())
  const final = host.snapshot(true)
  assert.ok(guest.sync(final))
  assert.equal(guest.me.s, host.other.s)
  assert.equal(guest.me.speed, host.other.speed)
  assert.equal(guest.other.s, host.me.s)
  assert.ok(JSON.stringify(final).length < 4000)
  for (const invalid of [
    { tick: 1 },
    { ack: 901 },
    { leader: { ...final.leader, speed: Infinity } },
    { leader: { ...final.leader, offset: 1e10 } },
    { guest: { ...final.guest, finished: 'no' } },
  ])
    assert.equal(guest.sync({ ...final, ...invalid }), false)
  assert.equal(guest.other.s, host.me.s)
})

test('the first crossing ends each driver’s lap or descent with millisecond ties', () => {
  for (const track of ['brume', 'alpine']) {
    selectCircuit(track)
    const heat = new Heat(true, false, true)
    for (const r of [heat.me, heat.other])
      Object.assign(r, { s: length - 0.1, speed: 30, time: 75, started: true })
    heat.step(6, 1, 0)
    assert.equal(heat.me.finished, true)
    assert.equal(heat.me.s, length)
    const time = heat.me.time
    assert.ok(time > 75 && time < 75.008)
    assert.equal(result(heat.me, heat.other), null)
    heat.step(120, 1, 1)
    assert.equal(heat.me.time, time)
    heat.accept({ from: 0, keys: Array(6).fill(4) })
    assert.equal(result(heat.me, heat.other), 'Tie')
    heat.other.time += 0.006
    assert.equal(result(heat.me, heat.other), 'You win')
    assert.equal(result(heat.other, heat.me), 'Rival wins')
  }
})

test('braking at the start of the descent cannot postpone the shared clock', () => {
  selectCircuit('alpine')
  const heat = new Heat(true, true, true)
  heat.step(rate, -1, 0)
  assert.equal(heat.me.s, 0)
  heat.step(2 * rate, 1, 0)
  assert.ok(Math.abs(heat.me.time - 2) < 1e-8)
})

test('the replay path converges even when the network is stalled for several seconds', () => {
  selectCircuit('brume')
  const host = new Heat(true, true, false),
    guest = new Heat(false, true, false)
  for (let second = 1; second <= 6; second++) {
    guest.step(rate * second, 1, 0)
    host.step(rate * second, 1, 0)
  }
  assert.ok(guest.pending.length <= rate * 4)
  for (let i = 0; i < 5; i++) {
    host.accept(guest.inputs())
    guest.sync(host.snapshot(true))
    guest.step(rate * 6, 1, 0)
  }
  assert.equal(host.peerTick, rate * 6)
  assert.equal(guest.pending.length, 0)
  assert.equal(guest.me.s, host.other.s)
})

test('rivals cast their own shadow and clear their overlap effect when out of view', () => {
  selectCircuit('monza')
  for (const open of [false, true]) {
    const { me, other } = new Heat(true, open, false)
    const car = vehicle(open, { alternate: true, remote: true })
    let copies
    const ground = new Matrix4()
    const scene = {
      uniforms: {
        groundTransforms: { value: [ground] },
        ledIntensities: { value: [0] },
        ledIntensity: { value: 6.2 },
      },
      model: { updateTransform() {} },
      setTranslucentCopies(parts, { opacity = 1 } = {}) {
        assert.ok(opacity >= 0 && opacity <= 1)
        copies = parts
      },
    }
    other.braking = true
    const grid = positionRival(scene, car, other, me)
    assert.ok(ground.equals(grid))
    assert.equal(scene.uniforms.ledIntensities.value[0], 19)
    assert.equal(scene.uniforms.ledIntensity.value, 6.2)
    other.offset = me.offset
    assert.equal(positionRival(scene, car, other, me), null)
    assert.ok(copies.some((part) => part.item === car.body))
    me.s = 50
    other.offset = 8
    positionRival(scene, car, other, me)
    assert.deepEqual(copies, [])
    // A following car must remain in the live mirrors even when it leaves
    // the chase frustum or follows directly in our slipstream.
    other.offset = me.offset
    for (const gap of [8, 41, 126]) {
      other.s = me.s - gap
      assert.equal(positionRival(scene, car, other, me), null)
      assert.ok(positionRival(scene, car, other, me, true))
      assert.deepEqual(copies, [])
    }
    other.s = me.s - 2
    assert.equal(positionRival(scene, car, other, me, true), null)
    assert.ok(copies.some((part) => part.item === car.body))
    other.s = 900
    positionRival(scene, car, other, me)
    assert.deepEqual(copies, [])
    other.s = 70
    assert.ok(positionRival(scene, car, other, me))
    assert.deepEqual(copies, [])
  }
})
