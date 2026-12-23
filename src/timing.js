import { checkedTrail, eventFor } from './records.js'
import { circuit, length } from './track.js'

export function formatDelta(seconds) {
  if (!Number.isFinite(seconds)) return '—'
  const hundredths = Math.round(Math.abs(seconds) * 100)
  return (hundredths === 0 ? '±' : seconds < 0 ? '−' : '+') + (hundredths / 100).toFixed(2) + ' s'
}

// First forward crossing of each position. Keep the actual preceding sample:
// interpolating across a reversal would erase the time spent backing up.
export function referenceClock(frames) {
  const forward = []
  let high = 0
  for (let i = 1; i < frames.length; i++) {
    const [t, s] = frames[i]
    if (s > high) {
      forward.push({ t, s, fromT: frames[i - 1][0], fromS: frames[i - 1][1] })
      high = s
    }
  }
  return (s) => {
    if (s < 0 || s > high) return null
    if (s === 0) return 0
    let lo = 0, hi = forward.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (forward[mid].s < s) lo = mid + 1
      else hi = mid
    }
    const p = forward[lo]
    return (p.fromT + ((s - p.fromS) / (p.s - p.fromS)) * (p.t - p.fromT)) / 1000
  }
}

export class LapTiming {
  constructor(open, weather, storage) {
    this.key = 'rainline:timing:' + eventFor(circuit.id, open, weather).board
    this.boundaries = [length / 3, (length * 2) / 3, length]
    this.reference = null
    try {
      this.storage = storage ?? globalThis.localStorage
      const saved = JSON.parse(this.storage?.getItem(this.key) ?? 'null')
      if (saved) this.setReference(checkedTrail(saved, saved.frames.at(-1)[0], open))
    } catch { /* Missing, corrupt or unavailable storage starts without a reference. */ }
    this.reset()
  }

  setReference(frames) {
    this.reference = referenceClock(frames)
    this.best = frames.at(-1)[0] / 1000
    const crossings = this.boundaries.map(this.reference)
    this.referenceSectors = crossings.map((t, i) => t - (crossings[i - 1] ?? 0))
  }

  reset() {
    this.crossings = []
    this.sectors = []
    this.completed = null
  }

  update(before, race) {
    if (race.rolling || !race.started) return
    const ended = race.lap !== before.lap || race.finished
    const start = before.rolling ? { s: 0, time: 0 } : before
    const end = ended ? { s: length, time: race.last } : race
    while (this.crossings.length < 3) {
      const i = this.crossings.length, boundary = this.boundaries[i]
      if (end.s < boundary || end.s <= start.s) break
      const crossing = start.time + ((boundary - start.s) / (end.s - start.s)) * (end.time - start.time)
      const time = crossing - (this.crossings[i - 1] ?? 0)
      this.crossings.push(crossing)
      this.sectors.push({ time, delta: this.reference ? time - this.referenceSectors[i] : null })
    }
    if (ended) {
      this.completed = {
        sectors: this.sectors,
        delta: this.reference ? race.last - this.best : null,
      }
      this.crossings = []
      this.sectors = []
    }
  }

  finish(ghost) {
    const seconds = ghost.frames.at(-1)[0] / 1000
    if (this.reference && seconds >= this.best) return
    this.setReference(ghost.frames)
    try { this.storage?.setItem(this.key, JSON.stringify(ghost)) } catch { /* Session timing still works. */ }
  }

  view(race) {
    const lastLap = !!this.completed && (race.finished || (race.time < 8 && !this.sectors.length))
    const referenceTime = this.reference && !race.rolling ? this.reference(race.s) : null
    return {
      delta: race.finished ? this.completed?.delta ?? null : referenceTime === null ? null : race.time - referenceTime,
      sectors: lastLap ? this.completed.sectors : this.sectors,
      completed: this.completed,
      lastLap,
      active: race.rolling || race.finished || lastLap ? -1 : this.sectors.length,
      label: !this.reference ? 'Complete a lap to compare' : race.rolling ? 'Delta starts at the line' :
        Math.round(this.best * 1000) > Math.round(race.best * 1000) ? 'vs recorded best' : 'vs best lap',
    }
  }
}
