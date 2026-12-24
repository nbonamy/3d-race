import { at, angle, circuit, length, point } from '../track.js'
import { carThrust } from '../dynamics.js'
import { racingPath } from '../car-guide.js'
import { gravelAt } from './gravel.js'
import { brakingRatio } from './physics.js'

// On the ridge and on the approach to the upper junction the next
// steering input comes before the car has settled from the previous one.
function linkedBends(s) {
  return Math.max(0, Math.min(1, (s - 950) / 85, (1640 - s) / 85),
    Math.min(1, (s - 4620) / 80, (4800 - s) / 55))
}

// Nominal swept path for arrows and for the offline test driver only.
// Leave two wheels' worth of recovery space on the loose shoulder.
export function stageGuide(car, sunny, cue, horizon) {
  const setup = car.performance
  const index = i => Math.max(0, Math.min(length, i))
  const path = racingPath(car, new Float32Array(length + 1), index)
  const coastal = circuit.id === 'argentiera'
  if (coastal) {
    for (let i = 0; i <= length; i++) path[i] *= .88 - .52 * linkedBends(i)
  } else if (circuit.id === 'ruuhimaki') {
    // The second takeoff and the arena ramp turn slightly left. Set up
    // on the inside so the ballistic path clears the right shoulder.
    for (let i = 0; i <= length; i++) {
      const hold = 1 - Math.max(0, Math.min(1, (i - 5670) / 110, (6380 - i) / 110))
      const jump = 1.25 * Math.exp(-(((i - 6040) / 50) ** 2))
      const arena = 0.9 * Math.exp(-(((i - 7715) / 78) ** 2))
      path[i] = path[i] * 0.85 * hold - jump - arena
    }
  }
  const points = Array.from(path, (x, i) => point(i, x))
  const limit = new Float32Array(length + 1)
  const drive = new Float32Array(length + 1)
  const grade = new Float32Array(length + 1)
  const grip = new Float32Array(length + 1)
  const bend = new Float32Array(length + 1)
  const step = new Float32Array(length + 1)
  const wheel = {}
  for (let i = 0; i < length; i++) {
    const p = points[i]
    step[i] = p.distanceTo(points[i + 1])
    const span = 8
    const a = points[index(i - span)], b = points[index(i + span)]
    const entry = Math.atan2(p.x - a.x, a.z - p.z)
    const exit = Math.atan2(b.x - p.x, p.z - b.z)
    if (i > 0) bend[i] = Math.abs(angle(exit - entry)) * 2 / (a.distanceTo(p) + b.distanceTo(p))
    grade[i] = 9.81 * Math.sin(at(i).pitch)
    grip[i] = 4.905 * (gravelAt(i, path[i] - car.tracks[0], sunny, wheel).grip +
      gravelAt(i, path[i] + car.tracks[0], sunny, wheel).grip)
  }
  limit[length] = setup.top ** 2
  const brakeGrip = brakingRatio(car) * (sunny ? 0.875 : 0.89)
  // Carry braking energy back up the slope. The last approach to a crest
  // needs earlier braking if the next turn comes just after touchdown.
  for (let i = length - 1; i >= 0; i--) {
    let curve = 0
    for (let j = -2; j < 9; j++) curve = Math.max(curve, bend[index(i + j)])
    const v2 = limit[i + 1]
    const vertical = (at(i + 8).pitch - at(i - 8).pitch) / 16
    const load = Math.max(0, Math.min(1.05, 1 + vertical * v2 / 9.81))
    const cornering = grip[i] * ((sunny ? 0.84 : 0.895) - Math.min(0.13, 4 * curve))
    // On the Sardinian bends over crests, unloading also reduces lateral
    // grip. Solve v² k = μ (g + v² k_vertical) before the brake pass.
    const unload = coastal ? -Math.min(0, vertical) * cornering / 9.81 : 0
    const reserve = coastal ? 1 - .1 * linkedBends(i) : 1
    const apex = reserve * cornering / Math.max(curve + unload, 0.0001)
    const braking = brakeGrip * grip[i] * load * Math.sqrt(1 - Math.min(0.8, (v2 * curve / grip[i]) ** 2))
    const next = v2 + 2 * step[i] * (braking + grade[i])
    limit[i] = Math.min(apex, next, limit[length])
  }
  const dragRate = setup.gravelDrag ?? 0.6125 * setup.dragArea / (setup.mass + setup.crew)
  function throttle(v2, i) {
    // On rear drive only the loaded rear tyres can put power down.
    const thrust = Math.min(carThrust(car, Math.sqrt(v2)), grip[i] * (setup.frontDrive ? 0.76 : 0.47))
    const drag = 0.36 + dragRate * v2
    return Math.max(0, v2 + 2 * step[i] * (thrust - drag - grade[i]))
  }
  for (let i = 0; i < length; i++) drive[i + 1] = Math.min(limit[i + 1], throttle(drive[i], i))
  const marks = new Uint8Array(horizon + 1)
  return {
    offset(s) {
      const i = index(Math.floor(s)), f = s - Math.floor(s)
      return path[i] * (1 - f) + path[index(i + 1)] * f
    },
    speed: s => Math.sqrt(drive[index(Math.round(s))]),
    target: s => Math.sqrt(limit[index(Math.round(s))]),
    predict(s, v) {
      let v2 = Math.max(0, v) ** 2, first = Infinity
      for (let d = 0; d <= horizon; d++) {
        const i = index(Math.floor(s + d))
        const next = index(i + 1)
        const brake = v2 > limit[i] + 15 || (limit[i] - limit[next] > 4 && v2 > limit[i] - 1)
        if (brake) first = Math.min(d, first)
        marks[d] = brake ? cue.brake : cue.go
        v2 = Math.min(limit[next], throttle(v2, i))
      }
      for (let i = first - 1; i >= 0 && first - i < v * 0.73; i--) marks[i] = cue.prepare
      return first
    },
    state: d => marks[Math.round(d)],
  }
}
