import assert from 'node:assert/strict'
import { test } from 'node:test'
import { kerbAt, kerbPlans, kerbScale, limitLines, riseAt } from '../src/circuits/kerbs.js'
import { apronEdge, hasKerb, kerbContact, pavedReturn, wheelHeight } from '../src/pavement.js'
import { Race } from '../src/race.js'
import { angle, at, barrier, circuits, escapeAt, halfWidthAt, point, selectCircuit } from '../src/track.js'

const venues = circuits.filter((c) => c.survey || c.id === 'monaco' || c.id === 'monza')

test('each real circuit has a continuous width survey from grid to finish', () => {
  for (const { id, widths, length } of venues) {
    selectCircuit(id)
    assert.equal(widths[0][0], 0, id)
    assert.deepEqual(widths.at(-1), [length, widths[0][1]], id)
    for (let i = 1; i < widths.length; i++) {
      const [s, w] = widths[i]
      assert.ok(s > widths[i - 1][0] && w > 0, id + ' at ' + s)
    }
    assert.equal(halfWidthAt(-0.5), halfWidthAt(length - 0.5), id)
  }
  for (const [id, s, width] of [
    ['monaco', 1910, 10.1], ['monaco', 2016, 9.3], ['monaco', 2300, 8],
    ['monza', 0, 12], ['monza', 2310, 10], ['melbourne', 1850, 17],
    ['austin', 313, 26.8], ['austin', 2250, 22.4], ['austin', 3007, 14.5],
    ['madrid', 1621, 11.02], ['madrid', 4196, 25], ['chicago', 1140, 21.336],
    ['chicago', 2860, 8.2296], ['lemans', 0, 12],
  ]) {
    selectCircuit(id)
    const w = halfWidthAt(s)
    assert.equal(w * 2, width, id)
    const span = point(s, w).sub(point(s, -w))
    assert.ok(Math.abs(Math.hypot(span.x, span.z) - width) < 1e-6, id + ' mesh')
  }
})

test('tight corners spread the heading change over the measured approach and exit', () => {
  // Peak change in bearing over a 36 m section, in degrees. Search either
  // side of the apex so a small shift of the timing line is harmless.
  for (const [id, apex, side, low, high] of [
    ['monaco', 104, -1, 9, 18],
    ['monaco', 134, 1, 72, 81],
    ['montreal', 1658, 1, 3, 8],
    ['montreal', 2890, 1, 111, 123],
    ['silverstone', 2013, 1, 35, 42],
    ['silverstone', 5013, 1, 21, 26],
    ['suzuka', 873, -1, 26, 32],
    ['suzuka', 1316, 1, 21, 26],
    ['suzuka', 1556, -1, 23, 30],
    ['suzuka', 2678, -1, 93, 102],
    ['melbourne', 1761, -1, 3, 8],
    ['miami', 1592, 1, 9, 14],
    ['madrid', 2361, -1, 27, 34],
    ['madrid', 2729, 1, 15, 21],
  ]) {
    selectCircuit(id)
    let peak = 0
    for (let s = apex - 13; s <= apex + 13; s++) {
      const degrees = angle(at(s + 18).yaw - at(s - 18).yaw) * 180 / Math.PI
      peak = Math.max(peak, side * degrees)
    }
    assert.ok(peak >= low && peak <= high, id + ' at ' + apex + ' m, ' + peak + ' degrees')
  }
})

test('the kerb plans fit between the edge line and rail and match tyre contact on both rows', () => {
  for (const { id, length, kerbs } of venues) {
    selectCircuit(id)
    const plan = kerbPlans[id]
    if (kerbs === false) {
      assert.equal(plan, undefined)
      assert.ok(!hasKerb(123, 1) && !hasKerb(123, -1))
      continue
    }
    for (const side of [-1, 1]) {
      assert.ok(plan[side].length, id)
      let end = 0
      for (const run of plan[side]) {
        const { from, to, width, shape } = run
        const msg = id + ' ' + from + ' m, side ' + side
        assert.ok(end <= from && from < to && to <= length, msg)
        assert.equal(kerbAt(plan, from, side), run, msg)
        assert.notEqual(kerbAt(plan, to, side), run, msg)
        end = to
        for (let s = from; s <= to; s++) {
          assert.ok(barrier(s, side) - halfWidthAt(s) > width + 0.1, msg)
        }
        const s = (from + to) / 2
        assert.equal(kerbContact(s, side * (halfWidthAt(s) - 0.01)), 0, msg)
        for (const [x, h] of shape.slice(1, -1)) {
          assert.equal(riseAt(run, x), h, msg)
          const surface = wheelHeight(s, side * (halfWidthAt(s) + x))
          const height = h * kerbScale(run, s)
          assert.ok(Math.abs(surface - height) <= Math.abs(height) * 0.101 + 1e-8, msg)
        }
      }
    }
  }
})

test('Monza entry kerbs sit below the road, and bare Baku street corners stay bare', () => {
  selectCircuit('monza')
  assert.ok(wheelHeight(580, -halfWidthAt(580) - 0.8) < -0.02)
  assert.ok(wheelHeight(625, halfWidthAt(625) + 1.55) > 0.08)
  selectCircuit('baku')
  for (const s of [181, 520, 1390]) assert.ok(!hasKerb(s, -1))
})

test('painted track limits follow one edge without adding an opposite kerb', () => {
  for (const [id, markings] of Object.entries(limitLines)) {
    const { length } = circuits.find((c) => c.id === id)
    for (const [side, from, to, kind] of markings) {
      assert.ok(Math.abs(side) === 1 && from >= 0 && from < to && to <= length, id)
      assert.ok([undefined, 'wide', 'both'].includes(kind), id)
    }
  }
  for (const [side, from, to] of limitLines.spielberg) {
    const run = kerbAt(kerbPlans.spielberg, (from + to) / 2, side)
    assert.equal(run.kind, 'exit')
    assert.ok(run.width + 0.2 < 2)
  }
  assert.equal(kerbAt(kerbPlans.hungaroring, 872, -1).kind, 'concrete')
  assert.equal(kerbAt(kerbPlans.hungaroring, 3550, -1).kind, 'concrete')
  assert.equal(kerbAt(kerbPlans.hungaroring, 3550, 1), null)
})

for (const [id, starts, until, side] of [
  ['monaco', [1980, 1990, 2005, 2016], 2140, 1],
  ['monza', [540, 568, 593], 763, -1],
  ['monza', [1750, 1794, 1806], 1895, 1],
]) {
  test(id + ' has an unobstructed straight escape from ' + starts[0] + ' m', () => {
    selectCircuit(id)
    for (const s of starts) {
      for (const offset of [-2, 0, 2.9]) {
        const r = new Race(Infinity, 'formula', true)
        Object.assign(r, { started: true, speed: 78, s, offset })
        const start = point(s, offset), yaw = at(s).yaw
        let peak = 0
        while (r.s < until && r.time < 4) {
          const p = point(r.s, r.offset), distance = r.speed / 120
          r.step(1 / 120, 0, 0)
          const q = point(r.s, r.offset)
          assert.equal(r.impact, 0)
          assert.ok(Math.abs(q.distanceTo(p) - distance) < 0.08, 'jump at ' + r.s)
          assert.ok(Math.abs(angle(at(r.s).yaw + r.heading - yaw)) < 0.001)
          const delta = q.sub(start)
          assert.ok(Math.abs(delta.x * Math.cos(yaw) + delta.z * Math.sin(yaw)) < 0.3)
          peak = Math.max(peak, side * r.offset)
        }
        assert.ok(r.s >= until && peak > 15, 'must pass the chicane outside the racing lane')
      }
    }
  })
}

test('the Monaco escape rejoins the harbour road under driver control', () => {
  selectCircuit('monaco')
  const r = new Race(Infinity, 'formula', true)
  Object.assign(r, { started: true, speed: 65, s: 1995 })
  const straight = at(r.s).yaw
  let usedLane = false
  while (r.time < 18 && r.s < 2230) {
    const p = point(r.s, r.offset)
    const aim = point(r.s + Math.max(28, r.speed * 0.78))
    const target = r.s < 2076 ? straight : Math.atan2(aim.x - p.x, p.z - aim.z)
    const error = angle(target - at(r.s).yaw - r.heading) - 0.17 * r.turn
    const input = Math.abs(error) > 0.02 ? Math.sign(error) : 0
    const gas = r.s < 2054 ? 0 : r.speed > 24 ? -1 : r.speed < 20 ? 1 : 0
    r.step(1 / 120, gas, input)
    if (r.offset > 15) usedLane = pavedReturn(r.s, r.offset)
    assert.equal(r.impact, 0)
  }
  assert.ok(usedLane && r.s >= 2230 && Math.abs(r.offset) < 2)
  assert.equal(escapeAt(r.s, 1), null)
})

test('the asphalt returns are distinct from the grass and gravel they cross', () => {
  selectCircuit('mexico')
  const lane = escapeAt(2070, 1)
  const [a, b] = lane.lane(2070, lane.edge(2070), lane.across(2070))
  assert.ok(pavedReturn(2070, (a + b) / 2))
  assert.ok(!pavedReturn(2070, a - 4))
  selectCircuit('zandvoort')
  for (const s of [430, 2100, 3178]) {
    const wall = barrier(s, -1)
    assert.ok(pavedReturn(s, 3 - wall))
    assert.ok(!pavedReturn(s, 8 - wall))
  }
})

test('paved pockets, painted shoulders and the gravel behind kerbs match the runoff material', () => {
  selectCircuit('monaco')
  assert.ok(pavedReturn(140, -12) && pavedReturn(1057, -13))
  assert.ok(hasKerb(101, -1))
  selectCircuit('montreal')
  assert.ok(pavedReturn(2890, -21))
  selectCircuit('monza')
  assert.ok(pavedReturn(1896, -12)) // Roggia, before the gravel
  assert.ok(!pavedReturn(1946, -12))
  assert.ok(pavedReturn(3742, -14)) // inside Ascari
  assert.ok(!pavedReturn(2275, -14)) // outside the first Lesmo
  selectCircuit('suzuka')
  assert.ok(!pavedReturn(485, -12))
  assert.ok(pavedReturn(2678, -11) && !pavedReturn(2678, 15))
  selectCircuit('spielberg')
  for (const s of [3690, 3956]) {
    const edge = apronEdge(s, -1)
    assert.ok(pavedReturn(s, -edge + 0.1))
    assert.ok(!pavedReturn(s, -edge - 0.05))
    assert.ok(!pavedReturn(s, -edge - 2.45))
    assert.ok(pavedReturn(s, -edge - 2.55))
  }
})

test('coasting across the Spielberg exit loses extra speed only in the gravel strip', () => {
  selectCircuit('spielberg')
  const s = 3690, edge = apronEdge(s, -1)
  function coast(offset) {
    const r = new Race(Infinity, 'formula', true)
    Object.assign(r, { started: true, speed: 50, s, offset })
    for (let i = 0; i < 6; i++) r.step(1 / 120, 0, 0)
    assert.equal(r.impact, 0)
    return r.speed
  }
  const road = coast(0), gravel = coast(-edge - 1), paved = coast(-edge - 4)
  assert.ok(Math.abs(road - paved) < 0.02)
  assert.ok(gravel < paved - 0.8)
})
