import test from 'node:test'
import assert from 'node:assert/strict'
import {
  at,
  barrier,
  circuit,
  halfWidthAt,
  length,
  rallyStages,
  selectCircuit,
  shelter,
} from '../src/track.js'
import { stageStart } from '../src/rolling-start.js'
import { createGuide } from '../src/guide.js'
import { Race } from '../src/race.js'
import { paceNotes } from '../src/rally/notes.js'
import { driveStage } from '../tools/rally-driver.js'

test('Turini is a standing-start rally on tarmac, from the Vésubie valley to the col', () => {
  selectCircuit('turini')
  assert.ok(rallyStages.includes(circuit))
  assert.equal(circuit.stage, true)
  assert.ok(!circuit.gravel)
  assert.equal(length, 14800)
  assert.ok(Math.abs(at(length).y - 1050) < 3)
  assert.equal(shelter(4950), 1)
  assert.equal(shelter(5000), 0)
  assert.equal(stageStart().start, 0)
  const guide = createGuide(true)
  assert.equal(guide.speed(0, 'yaris'), 0)
  assert.ok(guide.speed(length, 'yaris') > 15)
  for (let s = 0; s < length; s++) {
    assert.ok(Math.abs(at(s).pitch) < 0.15)
    assert.ok(Math.abs(at(s).curve) < 0.095)
    assert.ok(barrier(s, 1) > halfWidthAt(s) && halfWidthAt(s) >= 2.45)
  }
  const grip = (sunny) => {
    const race = new Race(Infinity, 'yaris', sunny)
    race.ride.sample(1100, 0, 0, sunny)
    assert.ok(race.ride.wheels.every((w) => !w.loose && !w.verge))
    return race.ride.wheels[0].grip
  }
  assert.ok(grip(true) > grip(false))
})

test('the co-driver announces the direction before each switchback and calls the summit finish', () => {
  selectCircuit('turini')
  const book = paceNotes()
  assert.equal(book.at(-1).s, length)
  assert.equal(book.at(-1).type, 'finish')
  assert.ok(book.every((n, i) => !i || n.s > book[i - 1].s))
  const hairpins = book.filter((n) => n.detail === 'Hairpin')
  assert.ok(hairpins.length >= 12)
  for (const n of hairpins) {
    const bend = at(n.s + 23).curve
    assert.ok(Math.abs(bend) > 0.036, n.s)
    assert.equal(n.type, bend > 0 ? 'right' : 'left')
  }
})

for (const sunny of [true, false])
  test('keyboard climb to Turini in ' + (sunny ? 'sun' : 'rain'), () => {
    const { race, margin, impact, clean } = driveStage(sunny, 6, 'turini')
    assert.ok(clean, JSON.stringify({ s: race.s, time: race.time, margin, impact }))
  })
