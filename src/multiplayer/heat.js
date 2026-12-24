import { Race } from '../race.js'
import { isRally, barrier, circuit, escapeAt, isOther, length } from '../track.js'
import { rallySnapshot, restoreRally, validRally } from '../rally/snapshot.js'
import { steeringAt } from '../steering-input.js'

export const rate = 120
const step = 1 / rate
const batch = 2 * rate
// One tick in the normal input stream. Only the host's simulation decides
// where a guest recovers, and resending a packet can't apply it twice.
const recoverKey = 18
const validKey = (key, rally) => Number.isInteger(key) && key >= 0 && key <= (rally ? 17 : 8)
const pedal = (key) => Math.floor((key % 9) / 3) - 1

function grid(left, open, sunny) {
  const race = new Race(Infinity, open, sunny)
  race.offset = left ? -1.5 : 1.5
  race.ride.sample(0, race.offset, 0, sunny)
  if (!race.spec.rally) race.ride.height = race.ride.contact.reduce((a, b) => a + b) / 4
  return race
}

// Keys 0–8 retain the paved input encoding. Rally cars can use 9–17
// for the same pedal/steering combinations with the handbrake engaged.
function advance(race, key) {
  if (race.finished) return
  if (key === recoverKey) {
    race.recover()
    race.time += step
    return
  }
  const gas = pedal(key)
  // The shared clock includes reaction time. Keep a stationary car on the grid.
  if (!race.started && gas <= 0) {
    race.time += step
    return
  }
  race.step(step, gas, (key % 3) - 1, key >= 9)
  if (race.last === null) return
  race.s = length
  race.time = race.last
  // A rally car may be airborne at the beam. Retain its crossing velocity
  // for the display-only landing on both clients.
  if (!isRally() || !race.spec.rally) race.speed = race.turn = 0
  race.finished = true
  race.newBest = false
}

export function result(me, other) {
  if (!me.finished || !other.finished) return null
  const gap = Math.round(other.time * 1000) - Math.round(me.time * 1000)
  return gap === 0 ? 'Tie' : gap > 0 ? 'You win' : 'Rival wins'
}

// The host sends only driving state. Rebuild suspension contact locally and
// never assign unknown fields, vehicle settings or methods from the network.
const fields = [
  's',
  'offset',
  'speed',
  'heading',
  'steer',
  'turn',
  'spin',
  'aero',
  'steeringLock',
  'reverseDelay',
  'impact',
  'acceleration',
  'brakeEntry',
  'time',
]
const flags = ['braking', 'started', 'finished']
function pose(race) {
  const data = {}
  for (const k of fields) data[k] = race[k]
  for (const k of flags) data[k] = race[k]
  if (race.recovered) data.recovered = true
  if (race.spec.rally) data.rally = rallySnapshot(race)
  return data
}
function validPosition({ s, offset, heading, impact }, rally) {
  const d = Math.abs(offset), yaw = Math.abs(heading), side = Math.sign(offset)
  if (circuit.stage && s < 0) return false
  if (isOther(circuit)) return d < 100 && yaw <= (rally ? Math.PI : 1)
  if (d > barrier(s, side)) return false
  if (rally || circuit.gravel) return yaw <= Math.PI
  // A straight escape rotates relative to the main circuit. The apparent
  // heading can exceed a radian even with the steering perfectly straight.
  if (escapeAt(s, side)) return yaw <= Math.PI
  return yaw <= (impact > 0 ? Math.PI / 2 + .12 : 1)
}
function valid(data, rally) {
  return (
    !!data &&
    fields.every((k) => Number.isFinite(data[k]) && Math.abs(data[k]) <= 1e7) &&
    flags.every((k) => typeof data[k] === 'boolean') &&
    (data.recovered === undefined || typeof data.recovered === 'boolean') &&
    data.time >= 0 &&
    data.s >= -1e5 &&
    data.s <= length &&
    validPosition(data, rally) &&
    (!rally || validRally(data.rally)) &&
    Math.abs(data.steer) <= 1 &&
    data.speed >= -9 &&
    data.speed <= 96 &&
    (!data.finished || data.s === length)
  )
}
function restore(race, data) {
  for (const k of fields) race[k] = data[k]
  for (const k of flags) race[k] = data[k]
  if (data.recovered && !race.recovered) race.resetMotion()
  race.recovered = data.recovered === true
  race.last = race.finished ? race.time : null
  if (race.spec.rally) restoreRally(race, data.rally)
  else race.ride.sample(race.s, race.offset, race.bodyHeading)
}

export class Heat {
  tick = 0
  peerTick = 0
  ack = 0
  pending = []
  key = 4
  peerKey = 4
  constructor(host, open, sunny) {
    this.host = host
    this.me = grid(host, open, sunny)
    this.other = grid(!host, open, sunny)
    this.preview = grid(!host, open, sunny)
  }

  get peerGas() {
    return this.other.finished ? 0 : pedal(this.peerKey)
  }

  recover() {
    if (!this.me.canRecover) return false
    this.recoverPending = true
    return true
  }

  step(target, gas, steer, handbrake = 0) {
    const baseKey = (gas + 1) * 3 + 1
    const lever = typeof handbrake === 'boolean' ? Number(handbrake) : handbrake
    const keyAt = age => baseKey + steeringAt(steer, age) + (this.me.spec.rally && steeringAt(lever, age) ? 9 : 0)
    this.key = keyAt(0)
    // Keep recovery work and the resend buffer bounded even on a suspended tab.
    const until = Math.min(target, this.tick + rate, this.host ? Infinity : this.ack + 2 * batch)
    while (this.tick < until) {
      const input = this.recoverPending ? recoverKey : keyAt((target - this.tick - 0.5) * step)
      this.recoverPending = false
      this.key = input === recoverKey ? 4 : input
      if (!this.host) this.pending.push(input)
      advance(this.me, input)
      this.tick++
    }
  }

  inputs() {
    return { from: this.ack, keys: this.pending.slice(0, batch) }
  }
  accept(packet) {
    if (!this.host || !packet) return
    const { from, keys } = packet
    if (
      !Number.isSafeInteger(from) ||
      from < 0 ||
      from > this.peerTick ||
      !Array.isArray(keys) ||
      keys.length > batch ||
      !keys.every(key => key === recoverKey || validKey(key, this.me.spec.rally))
    )
      return
    const end = Math.min(this.tick, from + keys.length)
    while (this.peerTick < end) {
      const input = keys[this.peerTick++ - from]
      this.peerKey = input === recoverKey ? 4 : input
      advance(this.other, input)
    }
  }
  snapshot(checkpoint) {
    return {
      tick: this.tick,
      leader: pose(this.me),
      key: this.key,
      ack: this.peerTick,
      guest: checkpoint ? pose(this.other) : undefined,
    }
  }
  sync(packet) {
    if (this.host || !packet) return false
    const { tick, key, ack, leader, guest } = packet
    if (
      !Number.isSafeInteger(tick) ||
      tick < this.peerTick ||
      !validKey(key, this.me.spec.rally) ||
      !Number.isSafeInteger(ack) ||
      ack < this.ack ||
      ack > tick ||
      ack > this.tick ||
      !valid(leader, this.me.spec.rally) ||
      (guest !== undefined && !valid(guest, this.me.spec.rally))
    )
      return false
    const elapsed = Math.min(tick - this.peerTick, 12)
    restore(this.other, leader)
    if (!this.other.spec.rally) {
      for (let i = 0; i < elapsed; i++) this.other.ride.update(this.other, step)
    }
    this.peerTick = tick
    this.peerKey = key
    this.pending.splice(0, ack - this.ack)
    this.ack = ack
    if (guest) {
      restore(this.me, guest)
      for (const k of this.pending) advance(this.me, k)
    }
    return true
  }

  // Predict only the rival's display pose between packets. Never feed an
  // extrapolated position into the host's race clock or finishing order.
  opponent() {
    const n = Math.min(this.tick - this.peerTick, 22)
    if (n <= 0 || this.other.finished) return this.other
    const r = this.preview,
      source = this.other
    restore(r, source.spec.rally ? pose(source) : source)
    for (const k of Object.keys(source.ride.rates)) {
      r.ride[k] = source.ride[k]
      r.ride.rates[k] = source.ride.rates[k]
    }
    for (let i = 0; i < n; i++) advance(r, this.peerKey)
    return r
  }
}
