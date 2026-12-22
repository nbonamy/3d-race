import { at, angle, bankAssist, circuit, halfWidthAt, length, point } from './track.js'
import { carGrip, carBrakes, carThrust, carResistance } from './vehicles.js'

// The added cars have independent paths and speed/braking envelopes. Keep the
// previously replay-calibrated GT/Formula profiles untouched.
export function createCarGuide(car, sunny, baseline) {
  const wrap = (s) => circuit.stage ? Math.max(0, Math.min(length - 1, s)) : (s % length + length) % length
  const path = Float32Array.from(baseline, (x, i) => {
    const edge = Math.max(0, halfWidthAt(i) - car.width / 2 - 0.6)
    return Math.max(-edge, Math.min(edge, x * car.performance.lineWidth))
  })
  const offset = (s) => { const i = Math.floor(s), f = s - i; return path[wrap(i)] * (1 - f) + path[wrap(i + 1)] * f }
  const points = Array.from(path, (x, i) => point(i, x))
  const distances = Float32Array.from(points, (p, i) => Math.max(0.1, p.distanceTo(points[wrap(i + 1)])))
  const curves = Float32Array.from(points, (p, i) => {
    const a = points[wrap(i - 6)], b = points[wrap(i + 6)]
    return Math.abs(angle(Math.atan2(b.x - p.x, p.z - b.z) - Math.atan2(p.x - a.x, a.z - p.z))) * 2 / Math.max(0.1, p.distanceTo(a) + p.distanceTo(b))
  })
  const grade = Float32Array.from({ length }, (_, i) => 9.81 * Math.sin(at(i).pitch))
  const limit = new Float32Array(length), max = car.performance.top ** 2
  let next = max
  for (let s = circuit.stage ? length - 1 : length + 500; s >= 0; s--) {
    const i = s % length
    let k = 0
    for (let j = 0; j < 8; j++) k = Math.max(k, curves[wrap(i + j)])
    const assist = bankAssist(i, path[i], at(i).curve)
    let lo = 0, hi = max
    for (let j = 0; j < 13; j++) {
      const v2 = (lo + hi) / 2
      if (k * v2 > 0.76 * (carGrip(car, v2, sunny) + assist)) hi = v2
      else lo = v2
    }
    next = Math.max(0, Math.min(max, lo, next + 2 * distances[i] * (carBrakes(car, next, sunny) * 0.75 + grade[i])))
    limit[i] = next
  }
  const speeds = new Float32Array(length), runup = new Float32Array(49)
  function accelerate(v2, i, ds) {
    const grip = carGrip(car, v2, sunny), load = Math.min(1, curves[i] * v2 / grip)
    const power = Math.min(carThrust(car, Math.sqrt(v2)), grip * Math.sqrt(1 - load ** 2))
    return Math.max(0, v2 + 2 * ds * (power - carResistance(car, v2) - grade[i]))
  }
  let start = 0
  for (let i = 1; i < length; i++) if (limit[i] < limit[start]) start = i
  let speed = limit[start]
  if (circuit.stage) {
    for (let i = 1; i < 49; i++) runup[i] = Math.min(limit[0], accelerate(runup[i - 1], 0, 1))
    start = 0
    speed = runup[48]
  }
  for (let n = 0; n < length * (circuit.stage ? 1 : 2); n++) {
    const i = (start + n) % length
    speeds[i] = Math.min(limit[i], speed)
    speed = accelerate(speeds[i], i, distances[i])
  }
  const marks = new Uint8Array(166)
  return {
    offset,
    speed(s) {
      if (circuit.stage && s < 0) {
        const j = Math.max(0, Math.min(48, s + 48)), i = Math.floor(j), f = j - i
        return Math.sqrt(runup[i] * (1 - f) + runup[Math.min(48, i + 1)] * f)
      }
      const i = Math.floor(s), f = s - i
      return Math.sqrt(speeds[wrap(i)] * (1 - f) + speeds[wrap(i + 1)] * f)
    },
    predict(s, v) {
      let v2 = Math.max(0, v) ** 2, first = Infinity
      for (let d = 0; d < marks.length; d++) {
        const i = wrap(Math.floor(s) + d), next = wrap(i + 1)
        const brake = v2 > limit[i] + 20 || (limit[i] - limit[next] > 4 && v2 >= limit[i] - 1)
        marks[d] = brake ? 2 : 0
        if (brake) first = Math.min(first, d)
        v2 = brake
          ? Math.max(0, v2 - 2 * distances[i] * (carBrakes(car, v2, sunny) + grade[i]))
          : Math.min(limit[next], accelerate(v2, i, distances[i]))
      }
      const warning = Math.max(10, v * 0.65)
      for (let d = marks.length - 1; d >= 0; d--) if (marks[d] === 2)
        for (let j = d - 1; j >= 0 && d - j <= warning && marks[j] !== 2; j--) marks[j] = 1
      return first
    },
    state: (d) => marks[Math.max(0, Math.min(marks.length - 1, Math.round(d)))],
  }
}
