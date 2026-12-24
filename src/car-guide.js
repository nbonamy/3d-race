import { at, angle, isRally, bankForces, circuit, length, point } from './track.js'
import { racingHalfWidth } from './pavement.js'
import { carGrip, carBrakes, carThrust, carResistance, cornerDrag, rsWing } from './dynamics.js'
import { film, brakingTurnShare, straightMode } from './tyres.js'

export function racingPath(car, baseline, wrap) {
  const edge = Float32Array.from(baseline, (_, i) =>
    Math.max(0, (racingHalfWidth(i) - car.width / 2 - 0.86) * car.performance.lineWidth))
  const path = Float32Array.from(baseline, (x, i) => Math.max(-edge[i], Math.min(edge[i], x)))
  // Minimise changes of curvature along the usable tarmac. The stencil
  // averages the two neighbouring second derivatives, first over an entire
  // corner and then in progressively smaller steps through the apex.
  const road = Array.from(path, (_, i) => at(i))
  const nx = Float64Array.from(road, (p) => Math.cos(p.yaw))
  const nz = Float64Array.from(road, (p) => Math.sin(p.yaw))
  const x = Float64Array.from(path, (d, i) => road[i].x + d * nx[i])
  const z = Float64Array.from(path, (d, i) => road[i].z + d * nz[i])
  // Give the RS a longer run into the apex so it can turn in on one arc.
  const steps = car.id === 'gt3-rs' ? [42, 21, 11, 6, 3, 1] : [28, 14, 7, 3, 1]
  for (const step of steps) {
    // Alternate sweep direction to avoid favouring corner entry or exit.
    for (let pass = 0; pass < 6; pass++) {
      for (let n = 0; n < length; n++) {
        const i = pass % 2 ? length - 1 - n : n
        if (circuit.stage && (i < step * 2 || i >= length - step * 2)) continue
        const a = wrap(i - step * 2), b = wrap(i - step), c = wrap(i + step), d = wrap(i + 2 * step)
        const dx = (4 * (x[b] + x[c]) - x[a] - x[d]) / 6 - x[i]
        const dz = (4 * (z[b] + z[c]) - z[a] - z[d]) / 6 - z[i]
        const offset = path[i] + 0.6 * (nx[i] * dx + nz[i] * dz)
        path[i] = Math.max(-edge[i], Math.min(edge[i], offset))
        x[i] = road[i].x + path[i] * nx[i]
        z[i] = road[i].z + path[i] * nz[i]
      }
    }
  }
  return path
}

export function createCarGuide(car, sunny, baseline) {
  const wrap = (s) => circuit.stage ? Math.max(0, Math.min(length - 1, s)) : ((s % length) + length) % length
  const path = racingPath(car, baseline, wrap)
  function sample(array, s) {
    const i = Math.floor(s), f = s - i
    return array[wrap(i)] * (1 - f) + array[wrap(i + 1)] * f
  }
  const points = Array.from(path, (x, i) => point(i, x))
  const distances = Float32Array.from(points, (p, i) => Math.max(0.1, p.distanceTo(points[wrap(i + 1)])))
  // The RS can change direction quickly. Average out short kinks in its
  // path and leave less unused grip at low-speed apexes.
  const rs = car.id === 'gt3-rs'
  const span = rs ? 14 : 6
  const tightTurnReserve = rs ? 0.06 : 0.18
  const curves = Float32Array.from(points, (p, i) => {
    const a = points[wrap(i - span)], b = points[wrap(i + span)]
    // A clamped endpoint has no incoming or outgoing segment. Treating
    // atan2(0, 0) as a bearing would call for a stop at the flying finish.
    if (p === a || p === b) return 0
    const incoming = Math.atan2(p.x - a.x, a.z - p.z)
    const outgoing = Math.atan2(b.x - p.x, p.z - b.z)
    return 2 * angle(outgoing - incoming) / Math.max(0.1, p.distanceTo(a) + p.distanceTo(b))
  })
  // Use the direction of the driven line, which can differ from the
  // centreline as the car crosses the banking on entry and exit.
  const banks = circuit.banks && Array.from(path, (x, i) => bankForces(i, x))
  function tyreDemand(i, lateral) {
    const bank = banks?.[i]
    return Math.abs(bank ? lateral * bank.projection - bank.gravity : lateral)
  }
  const grade = Float32Array.from({ length }, (_, i) => 9.81 * Math.sin(at(i).pitch))
  const water = Float32Array.from(path, (x, i) => sunny ? 0 : film(i, x, car.tracks[0]))
  const maxTurnShare = brakingTurnShare(car.open)
  function braking(v2, i) {
    const wing = rs ? rsWing(Math.sqrt(v2), -1, 0) : 0
    // Turning consumes tyre grip, while drag still acts at full lock.
    const grip = carGrip(car, v2, water[i], wing)
    const load = Math.min(maxTurnShare, tyreDemand(i, curves[i] * v2) / grip)
    const shed = car.open ? 0.6 * (car.performance.top - Math.sqrt(v2)) : 0
    const brakes = carBrakes(car, v2, water[i], wing, shed) * Math.sqrt(1 - load ** 2)
    return cornerDrag(car, grip, load) + brakes + carResistance(car, v2, wing, water[i])
  }
  // Back-propagate the speed permitted at the apex. Downforce depends on
  // speed, so solve for the intersection of lateral demand and available grip.
  const limit = new Float32Array(length), max = car.performance.top ** 2
  let next = max
  for (let s = circuit.stage ? length - 1 : length + 500; s >= 0; s--) {
    const i = s % length
    let k = 0
    for (let j = 0; j < 8; j++) {
      const curve = curves[wrap(i + j)]
      if (Math.abs(curve) > Math.abs(k)) k = curve
    }
    const bank = banks?.[i]
    const assist = bank ? bank.gravity * Math.sign(k) : 0
    const reserve = 0.935 - tightTurnReserve * Math.min(1, Math.abs(k) * 52)
    const demand = Math.abs(k) * (bank?.projection ?? 1)
    let lo = 0, hi = max
    for (let j = 0; j < 13; j++) {
      const v2 = (lo + hi) / 2
      if (demand * v2 > reserve * (carGrip(car, v2, water[i]) + assist)) hi = v2
      else lo = v2
    }
    const decel = braking(next, i) * 0.92
    next = Math.max(0, Math.min(max, lo, next + 2 * distances[i] * (decel + grade[i])))
    limit[i] = next
  }
  const speeds = new Float32Array(length), runup = new Float32Array(49)
  function accelerate(v2, i, ds) {
    const v = Math.sqrt(v2), demand = curves[i] * v2
    const wing = rs ? rsWing(v, 1, demand)
      : Number(car.open && straightMode(v2, at(i).curve, at(i + 25).curve))
    const grip = carGrip(car, v2, water[i], wing), load = Math.min(1, tyreDemand(i, demand) / grip)
    const power = Math.min(carThrust(car, v, water[i]), grip * Math.sqrt(1 - load ** 2))
    const drive = power - cornerDrag(car, grip, load)
    return Math.max(0, v2 + 2 * ds * (drive - carResistance(car, v2, wing, water[i]) - grade[i]))
  }
  let start = 0
  for (let i = 1; i < length; i++) if (limit[i] < limit[start]) start = i
  let speed2 = limit[start]
  if (circuit.stage) {
    for (let i = 1; i < runup.length; i++) runup[i] = Math.min(limit[0], accelerate(runup[i - 1], 0, 1))
    start = 0
    speed2 = isRally() ? 0 : runup[48]
  }
  for (let n = 0; n < length * (circuit.stage ? 1 : 2); n++) {
    const i = (start + n) % length
    speeds[i] = Math.min(limit[i], speed2)
    speed2 = accelerate(speeds[i], i, distances[i])
  }
  return {
    offset: (s) => sample(path, s),
    speed(s) {
      if (circuit.stage && s < 0) {
        const j = Math.max(0, Math.min(48, s + 48)), i = Math.floor(j), f = j - i
        return Math.sqrt(runup[i] * (1 - f) + runup[Math.min(48, i + 1)] * f)
      }
      return Math.sqrt(sample(speeds, s))
    },
    markApproach(s, v, brakeEntry, marks, cue) {
      let v2 = Math.max(0, v) ** 2
      // The brake prompt gives a quarter-second lead. Once the driver responds,
      // allow that distance when checking whether the same zone still applies.
      const lead = brakeEntry >= v - 0.1 ? Math.round(brakeEntry * 0.24) : 0
      for (let d = 0; d < marks.length; d++) {
        const i = wrap(Math.floor(s) + d), next = wrap(i + 1)
        const closing = limit[i] - limit[next] > 6
        const target = lead ? Math.min(limit[i], limit[wrap(i + lead)]) : limit[i]
        const brake = v2 > limit[i] + 30 || (closing && v2 >= target - 1)
        marks[d] = brake ? cue.brake : cue.go
        const slowed = v2 - 2 * distances[i] * (braking(v2, i) + grade[i])
        v2 = Math.max(slowed, Math.min(limit[next], accelerate(v2, i, distances[i])))
      }
    },
  }
}
