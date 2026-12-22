import test from 'node:test'
import assert from 'node:assert/strict'
import { selectCircuit } from '../src/track.js'
import { recordKey } from '../src/selection.js'

function storage() {
  const data = new Map()
  return { data, getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) }
}

test('unsigned runs stay private even with remembered initials or an old auto-save preference', async () => {
  await withBoards(async ({ store, get, scoreboards }) => {
    for (const remembered of [false, true]) {
      if (remembered) {
        store.setItem('3d-games.name.v1', 'ACE')
        store.setItem('rainline:auto-save', JSON.stringify({ enabled: true, name: 'YOU' }))
      }
      const boards = scoreboards()
      boards.select('amg-gt3', 'sunny')
      boards.show(() => {})
      assert.equal(get('saveRuns').textContent, 'Save runs')
      get('initials').value = 'X'
      get('publish').onsubmit({ preventDefault() {} })
      boards.finish(81, {}, false)
      boards.finish(80, {}, true)
      boards.reset()
      assert.equal(store.getItem(recordKey('monza', 'amg-gt3', 'sunny')), null)
      assert.equal(get('saveState').textContent, '')
    }
  })
})

test('Save runs applies only to the selected board until stopped or reloaded', async () => {
  await withBoards(async ({ store, get, scoreboards }) => {
    const boards = scoreboards()
    const select = (car = 'gt3-rs', weather = 'sunny') => {
      boards.select(car, weather)
      boards.show(() => {})
      return get('saveRuns').textContent
    }
    const toggle = () => get('publish').onsubmit({ preventDefault() {} })
    const key = recordKey('monza', 'gt3-rs', 'sunny')
    assert.equal(select(), 'Save runs')
    get('initials').value = 'RT7'
    toggle()
    assert.equal(get('saveRuns').textContent, 'Stop saving')
    boards.finish(80, {}, false)
    assert.deepEqual(JSON.parse(store.getItem(key)), { name: 'RT7', time: 80 })
    boards.finish(79, {}, true)
    boards.reset()
    assert.deepEqual(JSON.parse(store.getItem(key)), { name: 'RT7', time: 79 })
    assert.equal(select('gt3-rs', 'rain'), 'Save runs')
    assert.equal(select('tr010'), 'Save runs')
    selectCircuit('monaco')
    assert.equal(select(), 'Save runs')
    selectCircuit('monza')
    assert.equal(select(), 'Stop saving')
    toggle()
    boards.finish(78, {}, false)
    assert.equal(JSON.parse(store.getItem(key)).time, 79)
    toggle()
    assert.equal(get('saveRuns').textContent, 'Stop saving')
    const reloaded = scoreboards()
    reloaded.select('gt3-rs', 'sunny')
    reloaded.show(() => {})
    assert.equal(get('saveRuns').textContent, 'Save runs')
  })
})

async function withBoards(run) {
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
    const { scoreboards } = await import('../src/arcade.js')
    selectCircuit('monza')
    await run({ store, get, scoreboards })
  } finally {
    // Let failed offline uploads and leaderboard reads settle before restoring the DOM.
    await new Promise((resolve) => setImmediate(resolve))
    if (priorStorage) Object.defineProperty(globalThis, 'localStorage', priorStorage)
    else delete globalThis.localStorage
    if (priorDocument) Object.defineProperty(globalThis, 'document', priorDocument)
    else delete globalThis.document
  }
}
