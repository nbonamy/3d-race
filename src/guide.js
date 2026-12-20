import { Euler, Matrix4 } from 'three'
import { at, length, point, angle } from './track.js'
import { racingLine, roadHeight } from './pavement.js'
import { brakeForce, thrust, topSpeed, gripFactor, resistance } from './race.js'

export const cue = { go: 0, prepare: 1, brake: 2 }
const horizon = 160
export const brakeNow = (speed, distance) => speed > 4 && distance <= speed * 0.24

export function createGuide(sunny = false) {
  const wrap = (s) => ((s % length) + length) % length
  const radius = 22
  const rubber = Float32Array.from({ length }, (_, i) => racingLine(i))
  // Ease the abrupt changes of direction in the rubber map across chicanes.
  const offsets = Float32Array.from({ length }, (_, i) => {
    let x = 0
    for (let j = 1 - radius; j < radius; j++) x += rubber[wrap(i + j)] * (radius - Math.abs(j))
    return x / (radius * radius)
  })
  function offset(s) {
    const i = Math.floor(s)
    return offsets[wrap(i)] * (1 - (s - i)) + offsets[wrap(i + 1)] * (s - i)
  }
  const grade = Float32Array.from({ length }, (_, i) => 9.81 * Math.sin(at(i).pitch))
  // Keep the corner speed through the apex, including the last few metres
  // of turn-in where the car is already coming off the brakes.
  const curvature = Float32Array.from({ length }, (_, i) => {
    let k = 0
    for (let j = 0; j <= 6; j++) k = Math.max(k, Math.abs(at(i + j).curve))
    return k
  })
  // Squared speed makes the braking calculation linear in distance.
  // Carry the next lap's limits backwards across the line. Leave grip
  // for steering under braking and settle the car before turn-in.
  function profile(open) {
    const limit = new Float32Array(length)
    const lateral = (open ? 16 : 13) * gripFactor(sunny)
    const brake = brakeForce(open, sunny) * 0.8
    let next = topSpeed(open) ** 2
    for (let s = length + 400; s >= 0; s--) {
      const i = s % length
      // Resolve broad bends over the distance travelled during turn-in.
      // Short GPS kinks would otherwise erase the Formula car's downforce advantage.
      const k = curvature[i]
      const sweep = open && k < 0.01 ? Math.abs(angle(at(i + 41).yaw - at(i - 35).yaw)) / 76 : k
      const lift = open ? 0.00255 * gripFactor(sunny) : 0
      const turn = lateral / Math.max(0.0001, Math.min(k, Math.max(k * 0.54, sweep)) - lift)
      const decel = open ? brake + 0.00075 * next : brake
      next = Math.min(topSpeed(open) ** 2, turn, next + 2 * (decel + grade[i]))
      limit[i] = next
    }
    return limit
  }
  const limits = [profile(false), profile(true)]
  const maxFilter = 5
  const marks = new Uint8Array(horizon + maxFilter)
  function predict(s, v, open) {
    const limit = limits[Number(open)]
    let v2 = Math.max(0, v) ** 2
    let i = wrap(Math.floor(s))
    for (let d = 0; d < marks.length; d++) {
      const next = (i + 1) % length
      // Gentle deceleration can be handled by lifting off the throttle.
      const slowing = limit[i] - limit[next] > 6
      const brake = v2 > limit[i] + 30 || (slowing && v2 >= limit[i] - 1)
      marks[d] = brake ? cue.brake : cue.go
      const acceleration =
        thrust(open, Math.sqrt(v2)) -
        resistance(v2, open && v2 > 42 ** 2 && curvature[i] < 0.0025 ? 1 : 0) -
        grade[i]
      v2 = Math.max(
        v2 - 2 * (brakeForce(open, sunny) + grade[i]),
        Math.min(limit[next], v2 + 2 * acceleration),
      )
      i = next
    }
    const warning = Math.max(10, v * 0.65)
    // Filter sub-tenth-second warnings at speed. Even a single metre
    // matters when braking for the second half of a slow chicane.
    const minZone = Math.min(maxFilter, Math.floor(v * 0.1))
    let first = Infinity
    for (let d = 0; d <= horizon; d++) {
      if (marks[d] !== cue.brake) continue
      const start = d
      while (marks[d] === cue.brake) d++
      if (d - start < minZone) {
        marks.fill(cue.go, start, d)
        continue
      }
      first = Math.min(first, start)
      for (let j = start - 1; j >= 0 && start - j <= warning && marks[j] === cue.go; j--)
        marks[j] = cue.prepare
    }
    return first
  }
  return { offset, predict, state: (d) => marks[Math.round(d)] }
}

// Share a small pool of road markings between all the corners. Only move a
// chevron when it changes colour or passes out of view behind the car.
const palette = [
  [0.022, 1.21, 0.48, 5],
  [2.2, 0.95, 0.018, 5],
  [2.45, 0.048, 0.025, 5],
]
const spacing = 3.6
const start = 2.6
const slots = Math.floor((horizon - start) / spacing)
export function racingGuide() {
  const markers = Array.from({ length: slots }, () => ({
    shapes: palette.map(() => ({})),
    station: null,
    colour: null,
  }))
  let line,
    visible = false
  const parked = new Matrix4()
  const pose = new Matrix4(),
    lift = new Matrix4().makeTranslation(0, 100, 0)
  const rotation = new Euler(0, 0, 0, 'YXZ')
  function build(b) {
    for (const marker of markers)
      palette.forEach((mat, i) => {
        b.movable(marker.shapes[i], () => {
          // Park below the circuit, including during the environment capture.
          b.patch(2, 1, (u, v) => [(u - 0.5) * 1.12, -100, Math.abs(u - 0.5) * 2.12 - 0.85 + v * 0.78], mat)
          if (i === cue.brake) b.patch(1, 1, (u, v) => [(u - 0.5) * 1.12, -100, 1.25 + v * 0.36], mat)
        })
      })
  }
  function show(model, marker, s, colour) {
    if (marker.station === s && marker.colour === colour) return
    if (marker.colour !== null && marker.colour !== colour)
      model.updateTransform(marker.shapes[marker.colour], parked)
    marker.station = s
    marker.colour = colour
    if (colour === null) return
    const x = line.offset(s)
    const p = point(s, x, roadHeight(s, x) + 0.063)
    const tangent = point(s + 1, line.offset(s + 1))
      .sub(point(s - 1, line.offset(s - 1)))
      .normalize()
    rotation.set(Math.asin(tangent.y), -Math.atan2(tangent.x, -tangent.z), 0)
    pose.makeRotationFromEuler(rotation).setPosition(p).multiply(lift)
    model.updateTransform(marker.shapes[colour], pose)
  }
  function update(model, race, enabled) {
    if (!enabled) {
      if (visible) for (const marker of markers) show(model, marker, null, null)
      visible = false
      return Infinity
    }
    visible = true
    line ??= createGuide(race.sunny)
    const brakeIn = line.predict(race.s, race.speed, race.open)
    const step = length / Math.round(length / spacing)
    const first = Math.ceil((race.s + start) / step)
    for (let i = first; i < first + slots; i++) {
      const s = i * step
      show(model, markers[((i % slots) + slots) % slots], s, line.state(s - race.s))
    }
    return brakeIn
  }
  return { build, update }
}
