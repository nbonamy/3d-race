import { isOffTrack } from './track-limits.js'
import { resetRally, stepRally } from './rally/physics.js'
import { collide, prepareObstacles } from './rally/collision.js'
import { guardrail } from './barriers.js'
import { pavedReturn } from './pavement.js'
import { resistance, film, lateralGrip, brakingGrip, brakingTurnShare, straightMode } from './tyres.js'
import { Ride } from './ride.js'
import { circuit, at, length, angle, bankForces, escapeAt } from './track.js'
import { getCar, wheelbase } from './vehicles.js'
import {
  carGrip, carBrakes, carThrust, carResistance, cornerDrag, driveGear, engineRpm,
  rsRearSteer, rsWing, steeringDemand, steeringRate, steeringSlope,
} from './dynamics.js'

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
    this.s = this.time = 0
    prepareObstacles()
    this.resetMotion()
    this.lap = 1
    this.last = null
    this.newBest = false
    this.practice = false
    this.finished = this.started = this.recovered = false
    this.rolling = false
    this.launch = null
  }

  // Keep the distance along this stretch of road, even at a hairpin,
  // in an escape lane or when reversing across the start line.
  resetMotion() {
    this.offset = this.heading = this.steer = this.speed = this.turn = this.spin = 0
    this.aero = 0
    this.steeringLock = 0.28
    this.reverseDelay = this.impact = this.acceleration = this.brakeEntry = 0
    this.braking = false
    if (this.spec.rally) resetRally(this)
    else this.ride = new Ride(this.carId, this.s)
  }

  get canRecover() {
    return this.started && !this.rolling && !this.finished
  }

  recover() {
    if (!this.canRecover) return false
    this.resetMotion()
    this.recovered = true
    return true
  }

  beginRollingStart(plan) {
    this.reset()
    this.launch = plan
    this.rolling = true
    plan.begin(this)
  }

  get bodyHeading() {
    if (this.spec.rally) return this.heading
    const setup = this.spec.performance
    return this.heading + this.turn * (setup ? 0.55 / setup.response : this.open ? 0.032 : 0.081)
  }

  // Integrate in the road's tangent frame. Distance remains unwrapped when reversing.
  step(dt, gas, input, handbrake = false) {
    if (this.rolling) {
      dt = this.launch.advance(this, dt)
      if (dt <= 0) return
    }
    if (this.finished || (!this.started && !gas)) return
    // Hold the car still on a slope until the driver uses a pedal.
    if (this.recovered) {
      if (!gas) {
        this.time += dt
        return
      }
      this.recovered = false
    }
    if (circuit.stage && this.s === 0 && this.speed <= 0 && gas <= 0) {
      if (this.started) this.time += dt
      return
    }
    this.started = true
    const previous = this.s
    if (this.spec.rally) stepRally(this, dt, gas, input, handbrake)
    else this.stepPaved(dt, gas, input)
    this.advanceClock(previous, dt)
  }

  stepPaved(dt, gas, input) {
    const road = at(this.s),
      v = this.speed
    const escape = escapeAt(this.s, Math.sign(this.offset))
    const dirt = isOffTrack(this) && !pavedReturn(this.s, this.offset)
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
    const rs = this.carId === 'gt3-rs'
    const wing = rs && !dirt ? rsWing(v, gas, this.turn * v) : Number(straight)
    this.aero = ease(this.aero, wing, wing > 0 ? 10 : 22, dt)
    // Fade the extra steering response out by 86 km/h.
    const lowSpeed = dirt ? 0 : clamp((24 - v) / 6, 0, 1) * clamp(v / 10, 0, 1)
    // A short tap should change the steering angle promptly, while the
    // chassis builds yaw and settles independently of the input.
    const yawResponse = formula ? 21 : custom?.yawResponse ?? 9
    let response
    if (custom) response = steeringRate(custom, this.steer, input)
    else if (input) response = formula ? 13.5 : 7
    else response = formula ? (this.sunny ? 27 : 21) : yawResponse + 2
    this.steer = ease(this.steer, input, response + 3 * lowSpeed, dt)
    let grip
    if (dirt) grip = 8
    else if (formula) grip = lateralGrip(v2, water, this.aero)
    else if (custom) grip = carGrip(this.spec, v2, water, this.aero)
    else grip = 16.5 * gripFactor(this.sunny)
    const bank = dirt ? null : bankForces(this.s, this.offset)
    const bankLoad = bank?.gravity ?? 0
    const projection = custom && bank ? bank.projection : 1
    const assist = bankLoad * Math.sign(Math.abs(this.steer) > 0.08 ? this.steer : road.curve)
    const cornerGrip = (grip + assist) * (custom ? 1 / projection : 1 + lowSpeed * (formula ? 0.21 : 0.24))
    const lateral = cornerGrip * (this.braking ? brakingTurnShare(formula) : 1)
    const base = wheelbase(this.carId)
    const maxCurve = custom ? steeringSlope(this.spec, v, this.steer) / base : 0.14 - 0.04 * lowSpeed
    const curveLimit = Math.min(maxCurve, lateral / Math.max(1, v2))
    const limit = Math.abs(v) * curveLimit
    // Front tyre angle follows the achievable turn radius, plus slip.
    const tyreAngle = Math.atan(base * curveLimit) + 0.052
    this.steeringLock = Math.min(custom ? custom.frontLock : 0.28 + 0.14 * lowSpeed, tyreAngle)

    // Only the driver's steering requests a turn. Input smoothing and yaw
    // response remain, but the road's curve and heading never steer the car.
    // Rear steering changes the angle between the axles, within the same grip limit.
    const rear = rs ? rsRearSteer(v, this.steer * this.steeringLock) / this.steeringLock : 0
    const target = custom
      ? steeringDemand(custom, v, this.steer, rear) * Math.sign(v) * limit
      : this.steer * Math.sign(v) * limit * (formula ? 1.28 : 1.45)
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
    const load = Math.abs(this.turn * v * projection - (custom ? bankLoad : 0)) / budget
    if (v > 0 && (formula || custom || (lowSpeed > 0 && gas > 0))) {
      // In a powered hairpin the wheels turn before the chassis catches
      // up. Reserve grip for that turn so the initial surge of acceleration
      // doesn't widen the arc. Return drive as soon as the steering unwinds.
      let used = load
      if (custom && !dirt && gas > 0 && v < 30) {
        const slow = clamp((30 - v) / 12, 0, 1)
        const requested = Math.abs(target * v * projection - bankLoad) / grip
        used += 0.7 * slow * slow * (3 - 2 * slow) * Math.max(0, requested - load)
      }
      const remaining = Math.sqrt(Math.max(0, 1 - used * used))
      if (this.braking) drive *= remaining
      else if (gas > 0) {
        const available = Math.min(drive, grip * remaining)
        drive = formula || custom ? available : drive + (available - drive) * lowSpeed
      }
    }
    // Tyre scrub bleeds excess speed when holding full lock into a tight bend.
    const scrub = lowSpeed * clamp((load - 1) * 5, 0, 1)
    const rolling = custom ? carResistance(this.spec, v2, this.aero, water) : resistance(v2, this.aero)
    const tyreDrag = custom && !dirt ? cornerDrag(this.spec, grip, load) : 0
    const drag = 1.65 * scrub + tyreDrag + rolling + (dirt ? Math.abs(v) * 0.52 : 0)
    let next = v + dt * (drive - Math.sign(v) * drag - 9.81 * Math.sin(road.pitch))
    if ((!gas || this.braking || this.reverseDelay) && (v * next <= 0 || Math.abs(next) < 0.04)) next = 0
    this.speed = clamp(next, -9, topSpeed(this.carId))
    this.acceleration = ease(this.acceleration, (this.speed - v) / dt, 6, dt)

    if (!escape || !escape.advance(this, v * dt, this.turn * dt)) {
      const stretch = 1 - road.curve * this.offset
      const step = (v * Math.cos(this.heading) * dt) / (circuit.gravel ? Math.max(0.42, stretch) : stretch)
      const heading = this.heading + this.turn * dt - angle(at(this.s + step).yaw - road.yaw)
      // The escape is straight even while the track turns away underneath the car.
      this.heading = clamp(heading, escape?.side === -1 ? -1.56 : -0.95, escape?.side === 1 ? 1.56 : 0.95)
      this.offset += v * Math.sin(this.heading) * dt
      this.s += step
    }
    this.spin += (v * dt) / 0.352
    this.impact = Math.max(0, this.impact - 3 * dt)
    if (circuit.gravel) collide(this, dt)
    else guardrail(this)
    if (circuit.stage && this.s < 0) this.s = this.speed = 0
    this.ride.update(this, dt)
  }

  advanceClock(previous, dt) {
    this.time += dt
    if (this.s >= length) {
      const remainder = ((this.s - length) / (this.s - previous)) * dt
      this.last = this.time - remainder
      this.newBest = !this.practice && Math.round(this.last * 1000) < Math.round(this.best * 1000)
      if (!this.practice) this.best = Math.min(this.best, this.last)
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
