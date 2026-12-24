import { isRally, angle, length, barrier, circuit } from './track.js'
import { carId, getCar } from './vehicles.js'
import { landHeight } from './rally/ground.js'

export const eventFor = (id, open, weather) => ({
  board: [id, carId(open), weather].join('-'),
  metric: 'time',
})

// Frame layout is elapsed milliseconds, distance along the road and lateral
// offset, both in metres. Only the driving simulation writes these samples.
const cm = (n) => Math.round(n * 100) / 100
// Same version-1 arcade envelope, fixed frame width per event. Store the
// rally car's true attitude and suspension, since its nose need not point
// along the velocity vector. Extra fields are mm, mrad and thousandths.
const rallyLimits = [3142, 15000, 2000, 2000, 550, 1000, 60000, 15000, 15000, 15000, 15000]
const milli = n => Math.round(n * 1000)

export function recorder(offset = 0, race) {
  const snapshot = (ms, s, x) => {
    const frame = [ms, cm(s), cm(x)]
    if (race?.spec.rally) {
      const { ride } = race
      frame.push(milli(race.heading), milli(ride.height), milli(ride.pitch), milli(ride.roll),
        milli(race.steer * race.steeringLock), milli(race.handbrake), milli(race.speed), ...ride.contact.map(milli))
    }
    return frame
  }
  let frames = [snapshot(0, 0, offset)],
    interval = 100
  return {
    sample({ time, s, offset }, exactMs) {
      const ms = exactMs ?? Math.round(time * 1000)
      const last = frames.at(-1)[0]
      if (exactMs === undefined && ms < last + interval) return
      // Recovery can coincide with a periodic sample. Make room for the
      // pre-reset pose one millisecond earlier, preserving the start frame.
      if (ms <= 0 || ms < last - 1) return
      while (frames.at(-1)[0] >= ms) frames.pop()
      if (frames.length >= 4999) {
        frames = frames.filter((_, i) => !(i % 2))
        interval *= 2
      }
      frames.push(snapshot(ms, s, offset))
    },
    finish(seconds, offset) {
      const ms = Math.round(seconds * 1000)
      if (frames.length > 1 && frames.at(-1)[0] >= ms) frames.pop()
      frames.push(snapshot(ms, length, offset))
      const ghost = { version: 1, frames }
      frames = [snapshot(0, 0, offset)]
      interval = 100
      return ghost
    },
  }
}

export function checkedTrail(ghost, ms, car = isRally() ? 'yaris' : 'gt') {
  const frames = ghost?.frames
  const invalid = () => {
    throw Error('Invalid ghost')
  }
  if (ghost?.version !== 1 || !Array.isArray(frames) || frames.length < 2 || frames.length > 5000) invalid()
  const rally = getCar(car).rally
  const width = rally ? 3 + rallyLimits.length : 3
  let prev = -1
  for (const frame of frames) {
    if (!Array.isArray(frame) || frame.length !== width || !frame.every(Number.isFinite)) invalid()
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
    if (rally) {
      // Chassis and hub heights are stored relative to the centreline.
      // Keep the 15 m travel envelope relative to the actual local ground.
      const ground = circuit.gravel ? milli(landHeight(s, x)) : 0
      for (let k = 3; k < width; k++) {
        const datum = k === 4 || k >= 10 ? ground : 0
        if (!Number.isInteger(frame[k]) || Math.abs(frame[k] - datum) > rallyLimits[k - 3]) invalid()
      }
      if (frame[8] < 0) invalid()
    }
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
  const position = [a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2])]
  if (a.length > 3) {
    position.push(a[3] / 1000 + u * angle((b[3] - a[3]) / 1000))
    for (let k = 4; k < a.length; k++) position.push((a[k] + u * (b[k] - a[k])) / 1000)
  }
  return position
}
