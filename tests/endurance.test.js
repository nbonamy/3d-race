import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { circuits, selectCircuit, at, length, halfWidthAt, barrier, bank, point } from '../src/track.js'

for (const [id, metres] of [['lemans', 13626], ['nordschleife', 20832]]) {
  test(`${id}: full official lap length, variable measured widths and packaged assets`, async () => {
    selectCircuit(id)
    const c = circuits.find(c => c.id === id)
    assert.equal(c.category, 'other')
    assert.equal(length, metres)
    assert.ok(Math.abs(c.route.getLength() - metres) < 0.001)
    assert.deepEqual(at(length), at(0))
    assert.equal(c.widths.at(-1)[0], metres)
    assert.equal(c.widths[0][1], c.widths.at(-1)[1])
    let low = Infinity, high = 0
    for (let s = 0; s < length; s++) {
      const width = halfWidthAt(s)
      low = Math.min(low, width)
      high = Math.max(high, width)
      assert.ok(width >= 3.4 && width <= 11)
      assert.ok(Math.abs(width - halfWidthAt(s - 1)) < 0.18)
      for (const side of [-1, 1]) assert.ok(barrier(s, side) > width + 1)
    }
    assert.ok(high - low > 2, 'width must vary rather than use a widened constant road')
    assert.ok((await readFile(`public/${id}.png`)).length > 10000)
    const poster = await readFile(`public/setup/${id}.webp`)
    assert.equal(poster.toString('ascii', 8, 12), 'WEBP')
    assert.equal((await c.load()).default.map.gridSize, 32)
  })
}

test('Le Mans preserves both Mulsanne chicanes and the slow Mulsanne and Arnage corners', () => {
  selectCircuit('lemans')
  // Lane/edge detection at the pit junction must not turn a straight into
  // artificial 50 m-radius bends and trigger spurious braking prompts.
  for (let s = 0; s < 400; s++) assert.ok(Math.abs(at(s).curve) < 0.0035)
  for (const [from, to, signs] of [[3880, 4090, [-1, 1]], [5850, 6100, [-1, 1]]]) {
    const bends = []
    for (let s = from; s < to; s++) bends.push(at(s).curve)
    for (const sign of signs) assert.ok(bends.some(k => k * sign > 0.015))
  }
  for (const s of [7628, 10048]) assert.ok(at(s).curve > 0.035)
  // The pit lane and signalling strip are not part of the 12 m start line.
  assert.equal(halfWidthAt(0) * 2, 12)
  assert.ok(halfWidthAt(6500) > halfWidthAt(0))
  assert.ok(halfWidthAt(9250) < halfWidthAt(0) - 2)
})

test('Nordschleife includes T13, the deep valley, the long straight and both concrete banks', () => {
  selectCircuit('nordschleife')
  const c = circuits.find(c => c.id === 'nordschleife')
  assert.equal(c.survey.sections[0].name, 'T13')
  assert.ok(c.survey.sections.some(s => s.name === 'Hohenrain'))
  const heights = Array.from({ length: 2084 }, (_, i) => at(i * 10).y)
  assert.ok(Math.max(...heights) - Math.min(...heights) > 270)
  for (const [start, entry, exit, end] of c.banks) {
    const s = (entry + exit) / 2
    assert.ok(at(s).curve < -0.015)
    assert.ok(bank(s).roll > 0.2)
    assert.ok(point(s, 3).y > point(s, -3).y + 1)
    assert.equal(bank(start - 1), null)
    assert.equal(bank(end + 1), null)
  }
  for (let s = 18000; s < 19000; s += 25) assert.ok(Math.abs(at(s).curve) < 0.002)
})
