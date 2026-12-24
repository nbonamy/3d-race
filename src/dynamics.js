import { brakingGrip, formulaDownforce, lateralGrip, resistance } from './tyres.js'

// See docs/cars.md for measured reference points and setup assumptions.
// The race weight includes the driver and any co-driver.
const raceMass = p => p.mass + (p.crew ?? 75)
const aeroMass = p => p.aeroMass ?? raceMass(p)
const v200 = (200 / 3.6) ** 2
export const motorEngaged = (car, speed) => car.performance?.hybrid > 0 && speed > 190 / 3.6

// 2026 Formula electrical power ceiling without overtake mode, in kW.
export function electricPower(v) {
  const kph = v * 3.6
  return Math.max(0, Math.min(350, kph < 340 ? 1800 - 5 * kph : 6900 - 20 * kph))
}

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

// Approximate the GT3's rear steering map. Opposite lock helps rotate the
// car in a hairpin, then the wheels steer together for stability above 80 km/h.
const rearLock = 2 * Math.PI / 180
export function rsRearSteer(speed, frontAngle) {
  const t = Math.max(0, Math.min(1, (Math.abs(speed) * 3.6 - 50) / 30))
  const ratio = -0.10 + 0.14 * t * t * (3 - 2 * t)
  return Math.max(-rearLock, Math.min(rearLock, frontAngle * ratio))
}

// Wheelbase times curvature at low speed. Preserve the range for a tap,
// then use the car's full steering travel over the last fifth of the rack.
export function steeringSlope(car, speed, steer) {
  const normal = 0.47
  const t = Math.max(0, 5 * Math.abs(steer) - 4)
  if (!t) return normal
  const front = car.performance.frontLock
  const rear = car.id === 'gt3-rs' ? rsRearSteer(speed, front) : 0
  const full = Math.tan(front) - Math.tan(rear)
  return normal + (full - normal) * t * t * (3 - 2 * t)
}

// Keyboard and touch use full left/right. Ease out of a loaded turn, then
// finish centring promptly so little corrections don't linger. Rates in 1/s.
export function steeringRate(setup, steer, input) {
  if (!input) return setup.unwind + 2 * setup.response * (1 - Math.abs(steer)) ** 2
  // Going straight from one lock to the other doubles the input step.
  return setup.response * (1 - 0.15 * Math.max(0, -input * steer))
}

// Fraction of available yaw rate. Interpolate the sensitivity at centre
// between 90 and 216 km/h. The cubic has that slope at centre and rolls
// smoothly into the grip limit with zero slope at full lock.
export function steeringDemand(setup, speed, steer, rear) {
  const [slow, fast] = setup.steeringGain
  const blend = Math.max(0, Math.min(1, (Math.abs(speed) - 25) / 35))
  const gain = slow + (fast - slow) * blend
  // Rear steering affects turn-in, fading as both axles reach the grip limit.
  const angle = steer - rear * (1 - steer * steer)
  const remaining = 1 - Math.abs(angle)
  return angle * (1 + remaining + (gain - 2) * remaining ** 2)
}

export function downforce(car, v2, aero = 0) {
  const p = car.performance, ratio = v2 / v200
  if (car.open) return formulaDownforce(p, v2, aero)
  if (car.id !== 'gt3-rs') return p.downforce * ratio
  // The RS produces 409 kg at 200 km/h and 860 at 285 in high downforce.
  const blend = Math.min(1, Math.max(0, (v2 - v200) / ((285 / 3.6) ** 2 - v200)))
  const load = p.downforce * (1 - blend) + 860 * (200 / 285) ** 2 * blend
  return load * ratio * (1 - 0.34 * aero)
}

function contact(wet, water, v2) {
  return 1 - Math.min(1, water) * wet * (0.74 + 0.53 * v2 / (v2 + 2200))
}

export function carGrip(car, v2, water, aero = 0) {
  const p = car.performance
  if (car.open) return lateralGrip(v2, water, aero, p)
  const load = downforce(car, v2, aero) / aeroMass(p)
  return p.grip * Math.min(2.22, 1 + (p.aeroGrip ?? 0.9) * load) * contact(p.wet, water, v2)
}

// Tyre slip dissipates speed in a sustained turn. Both lateral force and
// slip angle grow with tyre load, so small corrections cost very little.
export function cornerDrag(car, grip, load) {
  return (car.performance.cornerDrag ?? 0) * Math.min(1, load * load) * grip
}

export function carBrakes(car, v2, water, aero = 0, speedLost = 0) {
  const p = car.performance
  if (car.open) return brakingGrip(v2, water, aero, speedLost, p)
  const load = downforce(car, v2, aero) / aeroMass(p)
  // Braking transfers load off the rear axle, especially on the prototype.
  const balance = p.hybrid ? 0.44 : 0.93
  const brakes = p.brakes * (1 + balance * load)
  // Peak deceleration includes drag, which the race adds separately.
  const limit = p.maxDecel ? p.maxDecel - carResistance(car, v2, aero, water) : Infinity
  // The RS has a measured wet stop. Apply that loss to braking alone.
  return Math.min(brakes, limit) * contact(p.wetBrakes ?? p.wet, water, v2)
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
  // The A526's MGU-K shares the crankshaft. Deployment tapers at speed
  // without allowing the combustion engine to replace the lost power.
  const power = p.mguK
    ? Math.min((p.power - p.mguK) * 1000, torque * omega) + Math.min(p.mguK, electricPower(v)) * 1000
    : Math.min(p.power * 1000, torque * omega + front * 1000)
  const force = p.efficiency * power / omega * ratio
  const traction = (p.traction + 0.00073 * v2) * contact(p.wet, water, v2)
  return Math.min(traction, force / raceMass(p))
}

export function carResistance(car, v2, aero = 0, water = 0) {
  const p = car.performance
  if (car.open) return resistance(v2, aero, p)
  const wing = aero >= 0 ? 1 - 0.114 * aero : 1 - 0.39 * aero
  return 0.18 + 0.6125 * p.dragArea * wing * v2 / aeroMass(p) + 0.000035 * water * v2
}
