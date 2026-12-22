import { guardrail } from './barriers.js'
import { resistance, film, lateralGrip, brakingGrip, brakingTurnShare, straightMode } from './tyres.js'
import { Ride } from './ride.js'
import { circuit, at, length, angle, halfWidthAt, bankAssist } from './track.js'
import { getCar, wheelbase } from './vehicles.js'
import { carGrip, carBrakes, carThrust, carResistance, driveGear, engineRpm, rsWing } from './dynamics.js'

export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))
export const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const gripFactor = (sunny) => (sunny ? 1.14 : 1)
export const gtBrakes = (sunny) => 13 * gripFactor(sunny)
export function topSpeed(car) {
  const spec = getCar(car)
  return spec.performance?.top ?? (spec.open ? 96 : 76)
}

// Solo time trial. Use the normal 2026 electrical power ceiling without overtake mode.
export function electricPower(v) {
  const kph = v * 3.6
  return clamp(kph < 340 ? 1800 - 5 * kph : 6900 - 20 * kph, 0, 350)
}
export function thrust(open, v) {
  const spec = getCar(open)
  if (spec.performance) return carThrust(spec, v)
  open = spec.open
  if (!open) return 9.6 / (1 + 0.012 * v)
  const power = (400 + electricPower(v)) * 1000
  return Math.min(13.5, (power * 0.92) / (770 * Math.max(1, v)))
}
export { resistance }
export const shifts = [0, 20, 32, 44, 55, 66, 79]
const formulaShifts = [0, 24, 34, 44, 55, 66, 76, 85, 97]
export function gear(v, open = false) {
  const spec = getCar(open)
  if (spec.performance) return driveGear(spec, v)
  open = spec.open
  return v < -0.05 ? 'R' : (open ? formulaShifts : shifts).findIndex((limit) => limit > Math.max(0, v))
}
export function rpm(v, open = false, throttle = 0) {
  const spec = getCar(open)
  if (spec.performance) return engineRpm(spec, v, throttle)
  open = spec.open
  const g = gear(v, open)
  if (open) {
    if (g === 'R' || g === 1) return 3800 + Math.abs(v) * 360
    return 9000 + (3500 * (v - formulaShifts[g - 1])) / (formulaShifts[g] - formulaShifts[g - 1])
  }
  if (g === 'R' || g === 1) return 1100 + Math.abs(v) * 345
  return 5100 + (2900 * (v - shifts[g - 1])) / (shifts[g] - shifts[g - 1])
}
export function formatTime(s) {
  if (!Number.isFinite(s)) return '–:––.–––'
  const ms = Math.round(s * 1000)
  return (
    Math.floor(ms / 60000) +
    ':' +
    String(Math.floor(ms / 1000) % 60).padStart(2, '0') +
    '.' +
    String(ms % 1000).padStart(3, '0')
  )
}

export class Race {
  constructor(best = Infinity, open = false, sunny = false) {
    this.spec = getCar(open)
    this.carId = this.spec.id
    this.open = this.spec.open
    this.sunny = sunny
    this.best = best
    this.reset()
  }
  reset() {
    this.s = this.offset = this.heading = this.steer = this.speed = this.turn = this.spin = 0
    this.aero = 0
    this.steeringLock = 0.28
    this.time = this.reverseDelay = this.impact = this.acceleration = this.brakeEntry = 0
    this.ride = new Ride(this.carId)
    this.lap = 1
    this.last = null
    this.newBest = false
    this.finished = this.started = this.braking = false
    this.rolling = false
    this.launch = null
  }

  beginRollingStart(plan) {
    this.reset()
    this.launch = plan
    this.rolling = true
    plan.begin(this)
  }

  get bodyHeading() {
    const setup = this.spec.performance
    return this.heading + this.turn * (setup ? 0.55 / setup.response : this.open ? 0.032 : 0.081)
  }

  // Integrate in the road's tangent frame. Distance remains unwrapped when reversing.
  step(dt, gas, input) {
    if (this.rolling) {
      dt = this.launch.advance(this, dt)
      if (dt <= 0) return
    }
    if (this.finished || (!this.started && !gas)) return
    if (circuit.stage && this.s === 0 && this.speed <= 0 && gas <= 0) {
      if (this.started) this.time += dt
      return
    }
    this.started = true
    const road = at(this.s),
      v = this.speed
    const dirt = Math.abs(this.offset) > halfWidthAt(this.s) + 0.55
    this.braking = gas < 0 && v > 0
    // A one-frame release should not restore full braking pressure.
    this.brakeEntry = this.braking ? Math.max(this.brakeEntry, v) : ease(this.brakeEntry, 0, 6, dt)
    if (this.braking) this.reverseDelay = 0.45
    else this.reverseDelay = gas < 0 ? Math.max(0, this.reverseDelay - dt) : 0
    const formula = this.open && !dirt
    const custom = this.spec.performance
    const v2 = v * v
    const water = (formula || custom) && !this.sunny ? film(this.s, this.offset, this.spec.tracks[0]) : 0
    const straight =
      formula &&
      gas > 0 &&
      !input &&
      Math.abs(this.steer) < 0.08 &&
      straightMode(v2, road.curve, at(this.s + 25).curve)
    const wing = this.carId === 'gt3-rs' && !dirt ? rsWing(v, gas, this.turn * v) : Number(straight)
    this.aero = ease(this.aero, wing, wing > 0 ? 10 : 22, dt)
    // Give full lock a wider usable speed range. Fade the extra response
    // out by 86 km/h and keep the original small turning circle at a crawl.
    const lowSpeed = dirt ? 0 : clamp((24 - v) / 6, 0, 1) * clamp(v / 10, 0, 1)
    // A short tap should change the steering angle promptly, while the
    // chassis builds yaw and settles independently of the input.
    const yawResponse = formula ? 21 : custom?.yawResponse ?? 9
    const turnIn = formula ? 13.5 : custom?.response ?? 7
    const release = formula ? (this.sunny ? 27 : 21) : yawResponse + 2
    const response = input ? turnIn : release
    this.steer = ease(this.steer, input, response + 3 * lowSpeed, dt)
    let grip
    if (dirt) grip = 8
    else if (formula) grip = lateralGrip(v2, water, this.aero)
    else if (custom) grip = carGrip(this.spec, v2, water, this.aero)
    else grip = 16.5 * gripFactor(this.sunny)
    const bankLoad = dirt ? 0 : bankAssist(this.s, this.offset, 1)
    const assist = bankLoad * Math.sign(Math.abs(this.steer) > 0.08 ? this.steer : road.curve)
    const cornerGrip = (grip + assist) * (custom ? 1 : 1 + lowSpeed * (formula ? 0.21 : 0.24))
    const lateral = cornerGrip * (this.braking ? brakingTurnShare(formula) : 1)
    const base = wheelbase(this.carId)
    const maxCurve = custom ? 0.47 / base : 0.14 - 0.04 * lowSpeed
    const curveLimit = Math.min(maxCurve, lateral / Math.max(1, v2))
    const limit = Math.abs(v) * curveLimit
    // Front tyre angle follows the achievable turn radius, plus slip.
    const tyreAngle = Math.atan(base * curveLimit) + 0.052
    this.steeringLock = Math.min(custom ? 0.48 : 0.28 + 0.14 * lowSpeed, tyreAngle)

    // Only the driver's steering requests a turn. Input smoothing and yaw
    // response remain, but the road's curve and heading never steer the car.
    const target = this.steer * Math.sign(v) * limit * (formula ? 1.28 : 1.45)
    this.turn = ease(
      this.turn,
      clamp(target, -limit, limit),
      dirt ? 4 : yawResponse + 5 * lowSpeed,
      dt,
    )
    let drive = 0
    if (gas > 0) {
      if (v < 0) drive = 13
      else drive = custom ? carThrust(this.spec, v, water) : thrust(this.carId, v)
    } else if (this.braking) {
      if (this.open) drive = -brakingGrip(v2, water, this.aero, this.brakeEntry - v)
      else drive = custom ? -carBrakes(this.spec, v2, water, this.aero) : -gtBrakes(this.sunny)
    } else if (gas < 0 && !this.reverseDelay) drive = -4
    // On banked corners gravity carries part of the lateral acceleration.
    // Charging it against the tyres as well would remove all braking reserve.
    // Formula steering also has a low-speed allowance. Use that same
    // limit on the brakes so full lock still leaves some braking force.
    const budget = this.braking && formula ? cornerGrip : grip
    const load = Math.abs(this.turn * v - (custom ? bankLoad : 0)) / budget
    if (v > 0 && (formula || custom || (lowSpeed > 0 && gas > 0))) {
      // Keep the normal traction budget. At low speed the GT also eases
      // power as the tyres load up, so holding gas won't straighten the car.
      const remaining = Math.sqrt(Math.max(0, 1 - load * load))
      if (this.braking) drive *= remaining
      else if (gas > 0) {
        const available = Math.min(drive, grip * remaining)
        drive = formula || custom ? available : drive + (available - drive) * lowSpeed
      }
    }
    // Tyre scrub bleeds excess speed when holding full lock into a tight bend.
    const scrub = lowSpeed * clamp((load - 1) * 5, 0, 1)
    const rolling = custom ? carResistance(this.spec, v2, this.aero, water) : resistance(v2, this.aero)
    const drag = 1.65 * scrub + rolling + (dirt ? Math.abs(v) * 0.52 : 0)
    let next = v + dt * (drive - Math.sign(v) * drag - 9.81 * Math.sin(road.pitch))
    if ((!gas || this.braking || this.reverseDelay) && (v * next <= 0 || Math.abs(next) < 0.04)) next = 0
    this.speed = clamp(next, -9, topSpeed(this.carId))
    this.acceleration = ease(this.acceleration, (this.speed - v) / dt, 6, dt)

    const ds = (v * Math.cos(this.heading) * dt) / (1 - road.curve * this.offset)
    this.heading = clamp(this.heading + this.turn * dt - angle(at(this.s + ds).yaw - road.yaw), -0.95, 0.95)
    this.offset += v * Math.sin(this.heading) * dt
    this.spin += (v * dt) / 0.352
    this.impact = Math.max(0, this.impact - 3 * dt)
    this.s += ds
    guardrail(this)
    if (circuit.stage && this.s < 0) this.s = this.speed = 0
    this.ride.update(this, dt)
    this.time += dt
    if (this.s >= length) {
      const remainder = ((this.s - length) / ds) * dt
      this.last = this.time - remainder
      this.newBest = Math.round(this.last * 1000) < Math.round(this.best * 1000)
      this.best = Math.min(this.best, this.last)
      if (circuit.stage) {
        this.finished = true
        this.s = length
        this.time = this.last
        return
      }
      this.s -= length
      this.time = remainder
      this.lap++
    }
  }
}
