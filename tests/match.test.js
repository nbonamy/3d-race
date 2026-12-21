import test from 'node:test'
import assert from 'node:assert/strict'
import { Match, validSetup } from '../src/multiplayer/match.js'
import { selectCircuit, length } from '../src/track.js'

const settings = { car: 'formula', circuit: 'brume', weather: 'random' }
function pair() {
  let clock = 1234000000
  selectCircuit('brume')
  const players = [
    { id: 'p1', connected: true },
    { id: 'p2', connected: true },
  ]
  const make = (i) =>
    Object.assign(new EventTarget(), {
      players,
      now: () => clock,
      connected: true,
      hostId: 'p1',
      id: players[i].id,
      isHost: !i,
      fire(type, detail) {
        this.dispatchEvent(new CustomEvent(type, { detail }))
      },
    })
  const a = make(0),
    b = make(1)
  a.lock = (locked) => {
    a.locked = b.locked = locked
  }
  a.publish = (data) => {
    const packet = structuredClone({ data, from: 'p1' })
    b.snapshot = packet
    a.fire('snapshot', packet)
    if (b.connected) b.fire('snapshot', packet)
  }
  b.send = (data, to) => {
    assert.equal(to, a.id)
    a.fire('message', { from: b.id, data })
  }
  const host = new Match(a, settings, () => {})
  const guest = new Match(b, {}, () => {})
  host.open()
  guest.open()
  return {
    host,
    guest,
    a,
    b,
    advance: (ms) => {
      clock += ms
    },
  }
}

test('the host picks one valid event and waits for both grids before releasing the clock', () => {
  const { host, guest, a, b, advance } = pair()
  for (const bad of [
    null,
    {},
    { ...settings, weather: 'fog' },
    { ...settings, circuit: 'no' },
    { ...settings, car: 'jet' },
  ])
    assert.equal(validSetup(bad), false)
  assert.deepEqual(guest.settings, settings)
  guest.choose({ ...settings, car: 'gt' })
  guest.start()
  assert.equal(guest.phase, 'lobby')
  host.choose({ ...settings, car: 'gt' })
  assert.equal(guest.settings.car, 'gt')
  host.start()
  assert.equal(a.locked, true)
  assert.equal(guest.phase, 'loading')
  assert.ok(['sunny', 'rain'].includes(guest.weather))
  assert.equal(guest.weather, host.weather)
  host.loaded()
  advance(4000)
  host.frame(1, 0)
  assert.equal(host.heat.tick, 0)
  guest.loaded()
  assert.equal(guest.countdown, 3)
  assert.equal(host.at, guest.at)
  advance(2900)
  guest.frame(1, 0)
  assert.equal(guest.heat.me.s, 0)
  advance(200)
  host.frame(1, 0)
  guest.frame(1, 0)
  assert.equal(host.heat.tick, 12)
  assert.equal(host.heat.peerTick, 12)
  assert.ok(guest.heat.other.s > 0)
  assert.equal(b.locked, true)
})

test('pause, reconnect and restart never advance a disconnected seat or reuse old inputs', () => {
  const { host, guest, a, b, advance } = pair()
  host.start()
  guest.loaded()
  host.loaded()
  advance(3500)
  host.frame(1, 0)
  guest.frame(1, 1)
  guest.pause()
  assert.equal(host.phase, 'paused')
  assert.equal(guest.phase, 'paused')
  const s = guest.heat.me.s
  advance(9200)
  host.frame(1, 0)
  guest.frame(1, 0)
  assert.equal(guest.heat.me.s, s)
  host.resume()
  assert.equal(guest.countdown, 3)
  b.players[1].connected = b.connected = false
  b.fire('reconnecting')
  a.fire('players')
  assert.equal(host.phase, 'paused')
  host.resume()
  assert.equal(host.phase, 'paused')
  b.players[1].connected = b.connected = true
  a.fire('players')
  b.fire('reconnected')
  assert.equal(guest.phase, 'paused')
  host.resume()
  advance(3100)
  host.frame(1, 0)
  guest.frame(1, 0)
  assert.equal(guest.heat.tick, 72)
  const stale = b.snapshot
  host.lobby()
  assert.equal(a.locked, false)
  assert.equal(guest.phase, 'lobby')
  host.start()
  host.loaded()
  a.fire('message', { from: 'p2', data: { action: 'ready', round: 1 } })
  a.fire('message', { from: 'other', data: { action: 'ready', round: 2 } })
  assert.equal(host.phase, 'loading')
  guest.loaded()
  b.fire('snapshot', stale)
  assert.equal(guest.heat.tick, 0)
  assert.equal(guest.round, 2)
  b.players.pop()
  a.fire('players')
  assert.equal(host.phase, 'lobby')
  assert.equal(host.connected, false)
})

test('only the host declares a finish and rematches keep the same event', () => {
  const { host, guest, advance } = pair()
  host.start()
  host.loaded()
  guest.loaded()
  const weather = guest.weather
  for (const r of [host.heat.me, host.heat.other, guest.heat.me])
    Object.assign(r, { s: length - 0.2, speed: 30, time: 78, started: true })
  host.heat.other.time = 79
  advance(3100)
  host.frame(1, 0)
  assert.equal(host.phase, 'running')
  guest.frame(1, 0)
  advance(60)
  host.frame(1, 0)
  assert.equal(host.phase, 'finished')
  assert.equal(guest.phase, 'finished')
  assert.equal(guest.heat.me.time, host.heat.other.time)
  host.start()
  assert.equal(guest.round, 2)
  assert.equal(guest.weather, weather)
  assert.equal(guest.phase, 'loading')
})

test('a guest at the pending-input limit still retransmits after congestion', () => {
  const { host, guest, b, advance } = pair()
  host.start()
  host.loaded()
  guest.loaded()
  advance(3000)
  const send = b.send
  b.send = () => {
    throw new Error('backpressure')
  }
  for (let i = 0; i < 5; i++) {
    advance(1000)
    host.frame(1, 0)
    guest.frame(1, 0)
  }
  assert.equal(host.heat.peerTick, 0)
  b.send = send
  for (let i = 0; i < 12; i++) {
    advance(60)
    host.frame(1, 0)
    guest.frame(1, 0)
  }
  assert.ok(host.heat.peerTick >= 600)
  assert.equal(guest.heat.me.s, host.heat.other.s)
})

test('a congested start or pause is retried using only the latest room state', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { host, guest, a, b } = pair()
  const publish = a.publish
  a.publish = () => {
    throw new Error('backpressure')
  }
  host.start()
  host.loaded()
  a.publish = publish
  t.mock.timers.tick(500)
  assert.equal(guest.phase, 'loading')
  const send = b.send
  b.send = () => {
    throw new Error('backpressure')
  }
  guest.loaded()
  b.send = send
  t.mock.timers.tick(500)
  assert.equal(host.phase, 'running')
  a.publish = () => {
    throw new Error('backpressure')
  }
  host.pause()
  host.lobby()
  a.publish = publish
  t.mock.timers.tick(500)
  assert.equal(guest.phase, 'lobby')
})
