import assert from 'node:assert/strict'
import test from 'node:test'
import { linkNotes, paceNotes, paceWindow } from '../src/rally/notes.js'
import { rallyStages, selectCircuit } from '../src/track.js'

test('Sardinia advances through linked pairs and calls separated hairpins individually', () => {
  selectCircuit('argentiera')
  const book = paceNotes()
  const read = ({ first, last }) => book.slice(first, last + 1).map(n => n.name)
  const line = paceWindow(0, 0, book)
  assert.deepEqual(read(line), ['right 3', 'left 4'])
  assert.equal(linkNotes(book[0], book[1]), '→')
  const second = paceWindow(25, 30, book, line)
  assert.deepEqual(read(second), ['left 4', 'right 4'])
  const third = paceWindow(67, 45, book, second)
  assert.deepEqual(read(third), ['right 4', 'left 5'])
  assert.deepEqual(read(paceWindow(120, 55, book, third)), ['left 5'])

  const approach = paceWindow(4180, 44, book)
  assert.deepEqual(read(approach), ['Hairpin right'])
  assert.equal(linkNotes(book[approach.first], book[approach.first + 1]), '')
  assert.equal(paceWindow(4210, 15, book, approach), approach)
  const mid = paceWindow(4270, 10, book, approach)
  assert.deepEqual(read(mid), ['Hairpin left'])
  assert.deepEqual(read(paceWindow(4346, 10, book, mid)), ['Hairpin right', 'left 3'])
  assert.deepEqual(paceWindow(0, 0, book, mid), line)
  assert.equal(linkNotes(book.find(n => n.detail === 'Tightens')), '>')
  assert.equal(linkNotes(book.find(n => n.detail === 'Opens')), '<')
})

test('a second call must be in range and less than 55 metres away, then stays through braking', () => {
  const book = [200, 254, 309].map((s, i) => ({ s, type: i === 1 ? 'left' : 'right', grade: 4 }))
  const first = paceWindow(0, 40, book)
  assert.deepEqual(first, { first: 0, last: 0, distance: 0 })
  const pair = paceWindow(11, 48, book, first)
  assert.deepEqual(pair, { first: 0, last: 1, distance: 0 })
  assert.equal(paceWindow(12, 5, book, pair), pair)
  assert.deepEqual(paceWindow(208, 55, book, pair), { first: 1, last: 1, distance: 0 })
})

test('Finland uses distance calls on long straights and pairs the flying finish with the last jump', () => {
  selectCircuit('ruuhimaki')
  const book = paceNotes()
  const straight = paceWindow(220, 40, book)
  assert.equal(straight.distance, 500)
  assert.ok(straight.last < straight.first)
  assert.equal(paceWindow(230, 41, book, straight), straight)
  const braking = paceWindow(500, 48, book, straight)
  assert.equal(braking.distance, 0)
  assert.equal(book[braking.first].call, 'Square right')
  const last = paceWindow(7670, 28, book)
  assert.equal(book[last.first].type, 'jump')
  assert.equal(book[last.last].type, 'finish')
  assert.equal(paceWindow(7780, 31, book, last), null)
})

test('all stage notes appear in order for both slow and fast approaches', () => {
  for (const stage of rallyStages) {
    selectCircuit(stage.id)
    const book = paceNotes()
    for (const speed of [10, 54, 91]) {
      let active
      const seen = new Set()
      for (let s = 0; s <= book.at(-1).s; s++) {
        active = paceWindow(s, speed, book, active)
        const { first, last, distance } = active
        assert.ok(last < book.length && last <= first + 1)
        if (distance) {
          assert.equal(last, first - 1)
          assert.equal(distance % 50, 0)
        } else {
          assert.ok(first <= last)
          if (last > first) assert.ok(book[last].s - book[first].s < 55)
          seen.add(first)
        }
      }
      assert.deepEqual([...seen], book.map((_, i) => i))
    }
  }
})
