import { courses } from '../track.js'
import { resolveWeather } from '../selection.js'
import { Heat, rate } from './heat.js'
import { isCar } from '../vehicles.js'

const cadence = rate / 20
const forecasts = ['sunny', 'rain']
const settingsOf = ({ car, circuit, weather }) => ({ car, circuit, weather })

export function validSetup(s) {
  return (
    !!s &&
    isCar(s.car) &&
    courses.some((c) => c.id === s.circuit) &&
    (s.weather === 'random' || forecasts.includes(s.weather))
  )
}

let attempt = 0
export async function connect(code, name) {
  const url = '/api/multiplayer.js' + (attempt ? '?retry=' + attempt : '')
  attempt++
  const { multiplayer } = await import(/* @vite-ignore */ url)
  attempt = 0
  const sessions = multiplayer('rainline', { direct: false })
  return code ? sessions.join(code, { name }) : sessions.create({ name, maxPlayers: 2 })
}

// A host owns each start, race clock and verdict. Guests drive locally and
// send fixed-tick inputs, including any that the host has not confirmed yet.
export class Match {
  round = 0
  phase = 'lobby'
  heat = null
  constructor(room, setup, changed) {
    this.room = room
    this.host = room.isHost
    this.settings = settingsOf(setup)
    this.changed = changed
  }
  open() {
    const room = this.room
    room.addEventListener('message', ({ detail }) => this.message(detail))
    room.addEventListener('snapshot', ({ detail }) => this.receive(detail))
    room.addEventListener('players', () => this.roster())
    room.addEventListener('reconnecting', () => this.roster())
    room.addEventListener('reconnected', () => {
      if (this.host) {
        this.lock(this.phase !== 'lobby')
        this.publish()
      } else this.receive(room.snapshot)
      this.roster()
    })
    room.addEventListener('close', ({ detail }) => {
      clearTimeout(this.retry)
      this.phase = 'closed'
      this.reason = detail
      this.changed()
    })
    if (this.host) this.publish()
    else this.receive(room.snapshot)
    this.changed()
  }
  get peer() {
    return this.room.players.find((p) => p.id !== this.room.id)
  }
  get connected() {
    return this.room.connected && !!this.peer?.connected
  }
  get countdown() {
    return this.phase === 'running' ? Math.max(0, Math.ceil((this.at - this.room.now()) / 1000)) : 0
  }
  roster() {
    if (this.host) {
      if (!this.peer && this.phase !== 'lobby') return this.lobby()
      if (!this.connected && this.phase === 'running') return this.pause()
      if (this.phase === 'loading') this.checkReady()
    } else if (this.connected && this.phase === 'loading' && this.heat) this.send('ready')
    this.changed()
  }
  choose(settings) {
    if (!this.host || this.phase !== 'lobby' || !validSetup(settings)) return
    this.settings = settingsOf(settings)
    this.publish()
  }
  lobby() {
    if (!this.host || this.phase === 'closed') return
    this.phase = 'lobby'
    this.heat = null
    this.lock(false)
    this.publish()
    this.changed()
  }
  start() {
    if (!this.host || !this.connected || !['lobby', 'finished'].includes(this.phase)) return
    if (this.phase === 'lobby') this.weather = resolveWeather(this.settings.weather)
    this.round++
    this.heat = null
    this.ready = false
    this.phase = 'loading'
    this.lock(true)
    this.publish()
    this.changed()
  }
  prepare() {
    return new Heat(this.host, this.settings.car, this.weather === 'sunny')
  }
  loaded(heat = this.prepare()) {
    if (this.phase !== 'loading' || this.heat) return
    this.heat = heat
    if (this.host) this.checkReady()
    else this.send('ready')
  }
  checkReady() {
    if (this.ready && this.heat && this.connected) this.resume()
  }
  resume() {
    if (
      !this.host ||
      !this.connected ||
      !(this.phase === 'paused' || (this.phase === 'loading' && this.heat && this.ready))
    )
      return
    this.at = this.room.now() + 3000
    this.base = this.last = this.checkpoint = this.heat.tick
    this.phase = 'running'
    this.publish()
    this.changed()
  }
  pause() {
    if (this.phase !== 'running') return
    if (!this.host) return this.send('pause')
    this.phase = 'paused'
    this.publish()
    this.changed()
  }
  transmit(write, important = true) {
    if (!this.room.connected) return
    try {
      write()
    } catch (error) {
      if (!['backpressure', 'unavailable', 'disconnected'].includes(error.message)) throw error
      // Skip congested motion frames. For a missed transition, send the
      // current state once the socket drains, never a queue of old events.
      if (!important || error.message !== 'backpressure' || this.retry) return
      const { round, at } = this
      this.retry = setTimeout(() => {
        this.retry = null
        if (!this.room.connected || this.phase === 'closed') return
        if (this.host) {
          this.lock(this.phase !== 'lobby')
          this.publish()
        } else if (this.phase === 'loading' && this.heat) this.send('ready')
        else if (this.phase === 'running' && this.round === round && this.at === at) this.pause()
      }, 200)
    }
  }
  lock(value) {
    this.transmit(() => this.room.lock(value))
  }
  send(action, extra) {
    if (this.connected)
      this.transmit(
        () => this.room.send({ action, round: this.round, ...extra }, this.room.hostId),
        action !== 'input',
      )
  }
  publish(checkpoint = true) {
    const data = { phase: this.phase, round: this.round }
    if (this.phase === 'lobby' || this.phase === 'loading')
      Object.assign(data, { settings: this.settings, weather: this.weather })
    else Object.assign(data, { at: this.at, base: this.base, ...this.heat.snapshot(checkpoint) })
    this.transmit(() => this.room.publish(data), this.phase !== 'running' || this.heat.tick === this.base)
  }
  message({ from, data }) {
    if (!this.host || !this.connected || from !== this.peer.id || data?.round !== this.round) return
    if (data.action === 'ready' && this.phase === 'loading') {
      this.ready = true
      this.checkReady()
    }
    if (this.phase !== 'running') return
    if (data.action === 'input') this.heat.accept(data)
    if (data.action === 'pause') this.pause()
  }
  receive(packet) {
    const d = packet?.data
    if (
      this.host ||
      this.phase === 'closed' ||
      packet?.from !== this.room.hostId ||
      !d ||
      !Number.isSafeInteger(d.round) ||
      d.round < this.round
    )
      return
    if (d.phase === 'lobby' || d.phase === 'loading') {
      if (!validSetup(d.settings) || (d.phase === 'loading' && !forecasts.includes(d.weather))) return
      if (d.phase === 'lobby' || d.round !== this.round) this.heat = null
      this.settings = settingsOf(d.settings)
      this.weather = d.weather
      this.round = d.round
    } else {
      if (
        !this.heat ||
        d.round !== this.round ||
        !['running', 'paused', 'finished'].includes(d.phase) ||
        !Number.isFinite(d.at) ||
        !Number.isSafeInteger(d.base) ||
        d.base < 0 ||
        d.base > d.tick
      )
        return
      if (d.phase === 'finished' && (!d.leader?.finished || !d.guest?.finished)) return
      if (!this.heat.sync(d)) return
      this.at = d.at
      this.base = d.base
      if (this.phase === d.phase) return
      this.last = this.heat.tick
    }
    this.phase = d.phase
    this.changed()
  }
  frame(gas, steer, handbrake = 0) {
    if (this.phase !== 'running' || !this.connected || this.countdown) return
    const h = this.heat
    const target = this.base + Math.floor(((this.room.now() - this.at) * rate) / 1000)
    h.step(target, gas, steer, handbrake)
    if (this.host && h.me.finished && h.other.finished) {
      this.phase = 'finished'
      this.publish()
      this.changed()
      return
    }
    // Keep retrying pending inputs even if prediction has reached its limit.
    if (target - this.last < cadence) return
    this.last = target - (target % cadence)
    if (this.host) {
      const full = h.tick - this.checkpoint >= rate
      if (full) this.checkpoint = h.tick
      this.publish(full)
    } else this.send('input', h.inputs())
  }
}
