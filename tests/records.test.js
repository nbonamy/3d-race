import { test } from 'node:test'
import assert from 'node:assert/strict'
import { recorder, frameAt, checkedTrail, eventFor, ghostTrail, trailCapacity } from '../src/records.js'
import { selectCircuit, length } from '../src/track.js'
import { bestLap, recordKey, saveBest } from '../src/selection.js'

selectCircuit('alpine')
test('one frame at the line closes each run and the next rolling lap starts at zero', () => {
  const trail = recorder()
  for (let i = 0; i < 200; i++) trail.sample({ time: i * 0.01, s: i * 0.3, offset: -1 })
  const ghost = trail.finish(2, -0.5)
  assert.equal(ghost.frames.length, 21)
  assert.deepEqual(checkedTrail(ghost, 2000), ghost.frames)
  assert.deepEqual(ghost.frames.at(-1), [2000, length, -0.5])
  assert.deepEqual(trail.finish(3, 0.8).frames[0], [0, 0, -0.5])
  assert.deepEqual(
    frameAt(
      [
        [0, 0, 1],
        [200, 10, -1],
      ],
      100,
    ),
    [5, 0],
  )
  assert.equal(frameAt(ghost.frames, 2001), null)
})
test('untrusted ghost frames stay within the course and match the score', () => {
  const good = {
    version: 1,
    frames: [
      [0, 0, 0],
      [100, length, 0],
    ],
  }
  assert.deepEqual(checkedTrail(good, 100), good.frames)
  for (const ghost of [
    null,
    {},
    { ...good, version: 2 },
    { ...good, frames: [] },
    ...[
      [0, 0, 1],
      [1, 1, 1, 1],
      [1, NaN, 1],
      [1, 1, 19],
      [1, length + 1, 0],
      [1, 0, null],
    ].map((row) => ({ ...good, frames: [good.frames[0], row, good.frames[1]] })),
  ]) {
    assert.throws(() => checkedTrail(ghost, 100))
  }
  assert.throws(() => checkedTrail(good, 200))
})
test('long runs adapt sampling while staying within the storage budget', () => {
  const r = recorder()
  for (let i = 0; i < 35000; i++) r.sample({ s: i / 10, time: i / 10, offset: 0.12 })
  const ghost = r.finish(3500, 0)
  assert.ok(checkedTrail(ghost, 3500000).length <= 5000)
  assert.ok(JSON.stringify(ghost).length < 500000)
  assert.deepEqual(eventFor('alpine', true, 'sunny'), { board: 'alpine-formula-sunny', metric: 'time' })
})

test('ghost follows the lap clock and leaves the road and race untouched', () => {
  const frames = [
    [0, 0, 0],
    [1500, 50, 1],
    [5000, 180, 0],
  ]
  const race = { s: 40, time: 1.5 }
  const trail = ghostTrail(frames, race)
  assert.ok(trail.length > 2 && trail.length <= trailCapacity)
  assert.ok(
    trail.every(({ x, y, z, opacity }) => [x, y, z].every(Number.isFinite) && opacity >= 0 && opacity <= 1),
  )
  assert.deepEqual(race, { s: 40, time: 1.5 })
  assert.deepEqual(ghostTrail(frames, { s: 180, time: 6 }), [])
  assert.deepEqual(ghostTrail(null, race), [])
})

test('only named bests persist and existing local times remain readable', () => {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = new Map()
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (key) => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) },
  })
  try {
    const key = recordKey('alpine', false)
    for (const name of ['', ' ', 'AA', 'A!B', 'LONG']) saveBest(key, 76, name)
    assert.equal(store.size, 0)
    store.set(key, '91.245')
    assert.equal(bestLap('alpine', false), 91.245)
    saveBest(key, 81.512, 'ACE')
    saveBest(key, 89.2, 'RT7')
    assert.deepEqual(JSON.parse(store.get(key)), { name: 'ACE', time: 81.512 })
    assert.equal(bestLap('alpine', false), 81.512)
  } finally {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior)
    else delete globalThis.localStorage
  }
})
