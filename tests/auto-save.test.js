import test from 'node:test'
import assert from 'node:assert/strict'
import { readAutoSave, saveAutoSave } from '../src/auto-save.js'
import { selectCircuit } from '../src/track.js'
import { recordKey } from '../src/selection.js'

function storage() {
  const data = new Map()
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
}

test('auto-save defaults on, reuses existing initials, and preserves an explicit opt-out', () => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const store = storage()
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  try {
    assert.deepEqual(readAutoSave(), { enabled: true, name: 'YOU' })
    store.setItem('3d-games.name.v1', 'ACE')
    assert.deepEqual(readAutoSave(), { enabled: true, name: 'ACE' })
    saveAutoSave({ enabled: false, name: 'RT7' })
    assert.deepEqual(readAutoSave(), { enabled: false, name: 'RT7' })
    store.setItem('rainline:auto-save', '{invalid')
    assert.deepEqual(readAutoSave(), { enabled: true, name: 'ACE' })
    store.setItem('rainline:auto-save', JSON.stringify({ enabled: false, name: '!' }))
    assert.deepEqual(readAutoSave(), { enabled: false, name: 'ACE' })
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('Unavailable') } })
    assert.deepEqual(readAutoSave(), { enabled: true, name: 'YOU' })
    assert.doesNotThrow(() => saveAutoSave({ enabled: false, name: 'ACE' }))
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
  }
})

test('default saving records laps offline and the toggle survives board changes and a new session', async () => {
  const priorStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const priorDocument = Object.getOwnPropertyDescriptor(globalThis, 'document')
  const store = storage(), nodes = new Map()
  const element = () => ({
    value: '', textContent: '', hidden: false, disabled: false, open: false,
    classList: { add() {}, remove() {} }, setAttribute() {}, append() {},
    querySelectorAll: () => [], replaceChildren() {},
    showModal() { this.open = true }, close() { this.open = false },
  })
  const get = (id) => {
    if (!nodes.has(id)) nodes.set(id, element())
    return nodes.get(id)
  }
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: store })
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {
    getElementById: get, createElementNS: element, createElement: element, body: element(),
  } })
  try {
    store.setItem('3d-games.name.v1', 'ACE')
    const { scoreboards } = await import('../src/arcade.js')
    selectCircuit('monza')
    const boards = scoreboards()
    boards.select('formula', 'sunny')
    boards.show(() => {})
    assert.equal(get('saveRuns').textContent, 'Stop saving')
    assert.equal(get('initials').value, 'ACE')
    const key = recordKey('monza', 'formula', 'sunny')
    boards.finish(80, { version: 1, frames: [] }, false)
    assert.deepEqual(JSON.parse(store.getItem(key)), { name: 'ACE', time: 80 })
    boards.finish(79, { version: 1, frames: [] }, true)
    boards.reset() // The new-record banner's existing edit window has elapsed.
    assert.deepEqual(JSON.parse(store.getItem(key)), { name: 'ACE', time: 79 })
    get('publish').onsubmit({ preventDefault() {} })
    assert.equal(get('saveRuns').textContent, 'Save runs')
    boards.finish(78, {}, false)
    assert.equal(JSON.parse(store.getItem(key)).time, 79)
    boards.select('gt3-rs', 'rain')
    boards.show(() => {})
    assert.equal(get('saveRuns').textContent, 'Save runs')
    const reloaded = scoreboards()
    reloaded.select('formula', 'sunny')
    reloaded.show(() => {})
    assert.equal(get('saveRuns').textContent, 'Save runs')
    get('initials').value = 'RT7'
    get('publish').onsubmit({ preventDefault() {} })
    const resumed = scoreboards()
    resumed.select('formula', 'sunny')
    resumed.show(() => {})
    assert.equal(get('saveRuns').textContent, 'Stop saving')
    assert.equal(get('initials').value, 'RT7')
    // Let failed offline uploads and leaderboard reads settle before restoring the DOM.
    await new Promise((resolve) => setImmediate(resolve))
  } finally {
    if (priorStorage) Object.defineProperty(globalThis, 'localStorage', priorStorage)
    else delete globalThis.localStorage
    if (priorDocument) Object.defineProperty(globalThis, 'document', priorDocument)
    else delete globalThis.document
  }
})
