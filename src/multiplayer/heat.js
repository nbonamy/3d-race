import { Race } from '../race.js'
import { length } from '../track.js'
import { Ride } from '../ride.js'

export const rate = 120
const step = 1 / rate
const batch = 2 * rate
const validKey = (key) => Number.isInteger(key) && key >= 0 && key <= 8
const pedal = (key) => Math.floor(key / 3) - 1

function grid(left, open, sunny) {
  const race = new Race(Infinity, open, sunny)
  race.offset = left ? -1.5 : 1.5
  race.ride = new Ride(open, 0, race.offset)
  return race
}

// Each tick is one of nine possible pedal and steering combinations.
function advance(race, key) {
  if (race.finished) return
  const gas = pedal(key)
  // The shared clock includes reaction time. Keep a stationary car on the grid.
  if (!race.started && gas <= 0) {
    race.time += step
    return
  }
  race.step(step, gas, (key % 3) - 1)
  if (race.last === null) return
  race.s = length
  race.time = race.last
  race.speed = race.turn = 0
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
  return data
}
function valid(data) {
  return (
    !!data &&
    fields.every((k) => Number.isFinite(data[k]) && Math.abs(data[k]) <= 1e7) &&
    flags.every((k) => typeof data[k] === 'boolean') &&
    data.time >= 0 &&
    data.s >= -1e5 &&
    data.s <= length &&
    Math.abs(data.offset) < 100 &&
    Math.abs(data.heading) <= 1 &&
    Math.abs(data.steer) <= 1 &&
    data.speed >= -9 &&
    data.speed <= 96 &&
    (!data.finished || data.s === length)
  )
}
function restore(race, data) {
  for (const k of fields) race[k] = data[k]
  for (const k of flags) race[k] = data[k]
  race.last = race.finished ? race.time : null
  race.ride.sample(race.s, race.offset, race.bodyHeading)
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

  step(target, gas, steer) {
    this.key = (gas + 1) * 3 + steer + 1
    // Keep recovery work and the resend buffer bounded even on a suspended tab.
    const until = Math.min(target, this.tick + rate, this.host ? Infinity : this.ack + 2 * batch)
    while (this.tick < until) {
      if (!this.host) this.pending.push(this.key)
      advance(this.me, this.key)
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
      !keys.every(validKey)
    )
      return
    const end = Math.min(this.tick, from + keys.length)
    while (this.peerTick < end) {
      this.peerKey = keys[this.peerTick++ - from]
      advance(this.other, this.peerKey)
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
      !validKey(key) ||
      !Number.isSafeInteger(ack) ||
      ack < this.ack ||
      ack > tick ||
      ack > this.tick ||
      !valid(leader) ||
      (guest !== undefined && !valid(guest))
    )
      return false
    const elapsed = Math.min(tick - this.peerTick, 12)
    restore(this.other, leader)
    for (let i = 0; i < elapsed; i++) this.other.ride.update(this.other, step)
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
    restore(r, source)
    for (const k of Object.keys(source.ride.rates)) {
      r.ride[k] = source.ride[k]
      r.ride.rates[k] = source.ride.rates[k]
    }
    for (let i = 0; i < n; i++) advance(r, this.peerKey)
    return r
  }
}
