import { length, point, barrier, circuit } from './track.js'

export const eventFor = (id, open, weather) => ({
  board: [id, open ? 'formula' : 'gt', weather].join('-'),
  metric: 'time',
})

// Frame layout is elapsed milliseconds, distance along the road and lateral
// offset, both in metres. Only the driving simulation writes these samples.
const cm = (n) => Math.round(n * 100) / 100
export function recorder() {
  let frames = [[0, 0, 0]],
    interval = 100
  return {
    sample({ time, s, offset }) {
      const ms = Math.round(time * 1000)
      if (ms < frames.at(-1)[0] + interval) return
      if (frames.length >= 4999) {
        frames = frames.filter((_, i) => !(i % 2))
        interval *= 2
      }
      frames.push([ms, cm(s), cm(offset)])
    },
    finish(seconds, offset) {
      const ms = Math.round(seconds * 1000)
      if (frames.length > 1 && frames.at(-1)[0] >= ms) frames.pop()
      frames.push([ms, length, cm(offset)])
      const ghost = { version: 1, frames }
      frames = [[0, 0, cm(offset)]]
      interval = 100
      return ghost
    },
  }
}

export function checkedTrail(ghost, ms) {
  const frames = ghost?.frames
  const invalid = () => {
    throw Error('Invalid ghost')
  }
  if (ghost?.version !== 1 || !Array.isArray(frames) || frames.length < 2 || frames.length > 5000) invalid()
  let prev = -1
  for (const frame of frames) {
    if (!Array.isArray(frame) || frame.length !== 3 || !frame.every(Number.isFinite)) invalid()
    const [t, s, x] = frame
    if (
      !Number.isInteger(t) ||
      t <= prev ||
      t > 3600000 ||
      s < (circuit.stage ? 0 : -9 * 3600) ||
      s > length ||
      Math.abs(x) > barrier(s, Math.sign(x))
    )
      invalid()
    prev = t
  }
  if (frames[0][0] !== 0 || frames[0][1] !== 0 || prev !== ms || frames.at(-1)[1] !== length) invalid()
  return frames
}

export function frameAt(frames, t) {
  if (t < 0 || t > frames.at(-1)[0]) return null
  let lo = 0,
    hi = frames.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (frames[mid][0] <= t) lo = mid
    else hi = mid
  }
  const a = frames[lo],
    b = frames[hi],
    u = (t - a[0]) / (b[0] - a[0])
  return [a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2])]
}

// Two luminous tyre tracks follow a recorded run without touching physics.
export const trailCapacity = 82
export function ghostTrail(frames, race) {
  const sprites = []
  if (!frames) return sprites
  const time = race.time * 1000
  for (let i = 0; i < trailCapacity / 2; i++) {
    const pose = frameAt(frames, time - i * 11)
    if (!pose) break
    const [s, x] = pose
    const gap = Math.abs(s - race.s)
    if (gap > 220 || gap < 2) continue
    for (const side of [-1, 1]) {
      const head = i === 0
      const p = point(s, x + side * 0.8, head ? 0.24 : 0.13)
      sprites.push({
        ...p,
        size: head ? 0.23 : 0.165,
        aspect: head ? 2.45 : 1,
        color: [0.04, 1.34, 2.3],
        opacity: (head ? 1 : 0.5) * (1 - i / 41) * Math.min(1, (gap - 2) / 4),
        textured: false,
      })
    }
  }
  return sprites
}
