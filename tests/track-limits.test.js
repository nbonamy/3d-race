import assert from 'node:assert/strict'
import test from 'node:test'
import { Race } from '../src/race.js'
import { Vector3 } from 'three'
import { vehicle } from '../src/car.js'
import { drawGhost } from '../src/ghost.js'
import { Heat } from '../src/multiplayer/heat.js'
import { guardrail } from '../src/barriers.js'
import { isOffTrack } from '../src/track-limits.js'
import { kerb, pavedReturn } from '../src/pavement.js'
import { vehicles } from '../src/vehicles.js'
import { at, barrier, circuits, halfWidthAt, isOther, rallyStages, selectCircuit } from '../src/track.js'

const f1 = circuits.filter(c => !isOther(c))

test('the five Others keep the original centre rule, even at an angle on a kerb', () => {
  const others = circuits.filter(isOther)
  assert.deepEqual(others.map(c => c.id).sort(), ['alpine', 'brume', 'chicago', 'lemans', 'nordschleife'])
  for (const track of others) {
    selectCircuit(track.id)
    for (const car of vehicles) {
      const r = new Race(Infinity, car.id, true)
      r.heading = .61
      for (let s = 0; s < track.length; s += 173) for (const side of [-1, 1]) {
        r.s = s
        r.offset = side * (halfWidthAt(s) + .55)
        assert.equal(isOffTrack(r), false)
        r.offset += side * .001
        assert.equal(isOffTrack(r), true)
      }
    }
  }
})

test('all F1 and rally tracks keep the car on while either inside tread still overlaps', () => {
  for (const track of [...f1, ...rallyStages]) {
    selectCircuit(track.id)
    for (const id of track.gravel ? ['yaris'] : vehicles.map(c => c.id)) {
      const r = new Race(Infinity, id, true)
      const reach = Math.max(...r.spec.tracks.map((x, i) => x + r.spec.tyres[i] / 2))
      for (const side of [-1, 1]) {
        // Find a straight with the same width at both axles and no kerbs.
        let s = 10
        while (s < track.length && (Math.abs(at(s).curve) > .001 ||
            Math.abs(halfWidthAt(s + 2) - halfWidthAt(s - 2)) > .01 ||
            [-2, -1, 0, 1, 2].some(d => kerb(s + d, side)))) s++
        assert.ok(s < track.length, track.id)
        r.s = s
        r.offset = side * (halfWidthAt(s) + reach - .013)
        assert.equal(isOffTrack(r), false, track.id + ' ' + id)
        r.offset += side * (track.gravel ? .34 : .027)
        assert.equal(isOffTrack(r), true, track.id + ' ' + id)
      }
    }
  }
})

test('one angled rear or front tyre is enough, even when both tyre centres are outside', () => {
  selectCircuit('monza')
  for (const car of vehicles) {
    const r = new Race(Infinity, car.id, true)
    r.s = 300
    for (const side of [-1, 1]) for (const axle of [0, 1]) {
      r.heading = (axle ? 1 : -1) * side * .49
      const centre = Math.abs(car.axles[axle]) * Math.sin(.49) + car.tracks[axle] * Math.cos(.49)
      const edge = centre + car.tyres[axle] * .5 * Math.cos(.49)
      r.offset = side * (halfWidthAt(r.s) + edge - .003)
      assert.equal(isOffTrack(r), false, car.id)
      r.offset += side * .006
      assert.equal(isOffTrack(r), true, car.id)
    }
  }
})

test('kerbs contribute their actual width and a bare shoulder gives no extra allowance', () => {
  selectCircuit('monza')
  const r = new Race(Infinity, 'gt', true)
  r.s = 1945
  assert.equal(kerb(r.s, -1).width, 1.42)
  assert.equal(kerb(r.s, 1), null)
  r.offset = halfWidthAt(r.s) + 2.4
  assert.ok(isOffTrack(r))
  r.offset *= -1
  assert.equal(isOffTrack(r), false)
  r.offset -= .13
  assert.ok(isOffTrack(r))
})

test('the dirt penalty waits for the last tyre, independently of the paved return lane', () => {
  selectCircuit('monza')
  function coast(x) {
    const r = new Race(Infinity, 'gt', true)
    Object.assign(r, { started: true, offset: x, s: 300, speed: 28 })
    assert.equal(pavedReturn(r.s, x), false)
    r.step(1 / 120, 0, 0)
    return r.speed
  }
  assert.equal(coast(7), coast(0))
  assert.ok(coast(7.05) < coast(7) - .1)
})

test('each F1 circuit has a driveable outer runoff, right up to its rendered rail', () => {
  for (const track of f1) {
    selectCircuit(track.id)
    // Pick a section of the real outer wall away from the mouth of a
    // narrowing lane, where the nose would meet the side before the door.
    let best = 0, s, side
    for (let i = 4; i < track.length - 4; i += 2) for (const sign of [-1, 1]) {
      const x = barrier(i, sign), margin = x - halfWidthAt(i)
      if (margin > best && Math.abs(at(i).curve) < .02 &&
          Math.abs(x - barrier(i - 3, sign)) < .1 && Math.abs(x - barrier(i + 3, sign)) < .1) {
        best = margin
        s = i
        side = sign
      }
    }
    assert.ok(best > 4, track.id)
    const r = new Race(Infinity, 'formula', true)
    r.s = s
    r.offset = side * (barrier(s, side) - 2)
    const offset = r.offset
    guardrail(r)
    assert.equal(r.offset, offset, track.id + ' open ground')
    r.heading = side * .18
    r.speed = 21
    r.offset = side * (barrier(s, side) - .4)
    guardrail(r)
    assert.ok(r.impact > 0 && Math.abs(r.offset) < barrier(s, side) - .9, track.id + ' wall')
  }
})

test('a straight escape can exceed one radian of road-relative yaw on both clients and in the ghost', () => {
  for (const [id, start, end] of [['monaco', 2006, 2129], ['monza', 540, 760], ['mexico', 1996, 2086]]) {
    selectCircuit(id)
    const host = new Heat(true, 'formula', true), guest = new Heat(false, 'formula', true)
    const r = host.me, yaw = at(start).yaw
    Object.assign(r, { started: true, speed: 75, offset: 0, s: start })
    const frames = []
    let peak = 0, time, station
    while (r.s < end && r.time < 5) {
      r.step(1 / 120, 0, 0)
      assert.ok(guest.sync(host.snapshot(false)), id + ' rejected at ' + r.s)
      assert.equal(guest.other.heading, r.heading)
      frames.push([r.time * 1000, r.s, r.offset])
      if (Math.abs(r.heading) > peak) {
        peak = Math.abs(r.heading)
        time = r.time
        station = r.s
      }
    }
    assert.ok(peak > 1)
    const car = vehicle('formula')
    let pose
    const scene = { setTranslucentCopies(parts) { pose = parts.find(p => p.item === car.body)?.matrix } }
    drawGhost(scene, car, { time, s: station - 14, offset: 0 }, frames)
    const nose = new Vector3(0, 0, -1).transformDirection(pose)
    assert.ok(nose.dot(new Vector3(Math.sin(yaw), 0, -Math.cos(yaw))) > .995, id)
    const invalid = host.snapshot(false)
    invalid.leader.heading = Math.PI + .01
    assert.equal(guest.sync(invalid), false)
  }
})
