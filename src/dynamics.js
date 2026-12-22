// See docs/cars.md for measured reference points and setup assumptions.
// The race weight includes the driver. p.mass is the car alone.
const driver = 75
const v200 = (200 / 3.6) ** 2
export const motorEngaged = (car, speed) => car.performance?.hybrid > 0 && speed > 190 / 3.6

export function driveGear(car, speed) {
  if (speed < -0.05) return 'R'
  const { shifts } = car.performance
  let gear = 1
  // Command the next ratio just before the limiter. Use the actual ratio
  // speeds for engine revs so each upshift drops to the coupled rpm.
  while (gear + 1 < shifts.length && speed >= shifts[gear] * 0.99) gear++
  return gear
}

export function engineRpm(car, speed, throttle = 0) {
  const p = car.performance
  const gear = driveGear(car, speed)
  const coupled = car.redline * Math.abs(speed) / p.shifts[gear === 'R' ? 1 : gear]
  return Math.min(car.redline, Math.max(throttle > 0 ? p.launch : p.idle, coupled))
}

function torqueAt(samples, rpm) {
  for (let i = 1; i < samples.length; i++) {
    const [high, to] = samples[i]
    if (rpm > high) continue
    const [low, from] = samples[i - 1]
    return from + (to - from) * Math.max(0, (rpm - low) / (high - low))
  }
  return samples.at(-1)[1]
}

// The upper flap flattens under full throttle with low lateral load. Negative
// travel stands it up under hard braking. Track curves never steer the car.
export function rsWing(speed, throttle, lateral) {
  if (speed < 100 / 3.6) return 0
  if (throttle < -0.8) return -0.54
  return throttle > 0.95 && Math.abs(lateral) < 2.4 ? 1 : 0
}

export function downforce(car, v2, aero = 0) {
  const p = car.performance, ratio = v2 / v200
  if (car.id !== 'gt3-rs') return p.downforce * ratio
  // The RS produces 409 kg at 200 km/h and 860 at 285 in high downforce.
  const blend = Math.min(1, Math.max(0, (v2 - v200) / ((285 / 3.6) ** 2 - v200)))
  const load = p.downforce * (1 - blend) + 860 * (200 / 285) ** 2 * blend
  return load * ratio * (1 - 0.34 * aero)
}

function contact(p, water, v2) {
  return 1 - Math.min(1, water) * p.wet * (0.74 + 0.53 * v2 / (v2 + 2200))
}

export function carGrip(car, v2, water, aero = 0) {
  const p = car.performance
  const load = downforce(car, v2, aero) / (p.mass + driver)
  return p.grip * Math.min(2.22, 1 + 0.9 * load) * contact(p, water, v2)
}

export function carBrakes(car, v2, water, aero = 0) {
  const p = car.performance
  const load = downforce(car, v2, aero) / (p.mass + driver)
  // Braking transfers load off the rear axle, especially on the prototype.
  const balance = p.hybrid ? 0.44 : 0.93
  const brakes = p.brakes * (1 + balance * load)
  // The Hypercar's peak includes drag, which the race adds separately.
  const limit = p.maxDecel ? p.maxDecel - carResistance(car, v2, aero, water) : Infinity
  return Math.min(brakes, limit) * contact(p, water, v2)
}

export function carThrust(car, speed, water = 0) {
  const p = car.performance
  const v = Math.max(0, speed), v2 = v * v
  const rpm = engineRpm(car, v, 1)
  const torque = torqueAt(p.torque, rpm)
  const omega = rpm * Math.PI / 30
  const ratio = car.redline * Math.PI / (30 * p.shifts[driveGear(car, v)])
  // Front electric drive deploys only above 190 km/h. It fills the V6's
  // power curve and shares the combined limit with the rear axle.
  const front = motorEngaged(car, v) ? p.hybrid : 0
  const power = Math.min(p.power * 1000, torque * omega + front * 1000)
  const force = p.efficiency * power / omega * ratio
  const traction = (p.traction + 0.00073 * v2) * contact(p, water, v2)
  return Math.min(traction, force / (p.mass + driver))
}

export function carResistance(car, v2, aero = 0, water = 0) {
  const p = car.performance
  const wing = aero >= 0 ? 1 - 0.114 * aero : 1 - 0.39 * aero
  return 0.18 + 0.6125 * p.dragArea * wing * v2 / (p.mass + driver) + 0.000035 * water * v2
}
