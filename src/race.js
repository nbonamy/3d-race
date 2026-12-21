import { film, lateralGrip, brakingGrip, straightMode } from './tyres.js'
import { Ride } from './ride.js'
import { at, length, angle, halfWidth, barrier } from './track.js'

export const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi))
export const ease = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))
export const gripFactor = (sunny) => (sunny ? 1.14 : 1)
export const gtBrakes = (sunny) => 13 * gripFactor(sunny)
export const topSpeed = (open) => (open ? 96 : 76)

// Solo time trial. Use the normal 2026 electrical power ceiling without overtake mode.
export function electricPower(v) {
  const kph = v * 3.6
  return clamp(kph < 340 ? 1800 - 5 * kph : 6900 - 20 * kph, 0, 350)
}
export function thrust(open, v) {
  if (!open) return 9.6 / (1 + 0.012 * v)
  const power = (400 + electricPower(v)) * 1000
  return Math.min(13.5, (power * 0.92) / (770 * Math.max(1, v)))
}
export const resistance = (v2, aero = 0) => 0.32 + (0.00085 - 0.00018 * aero) * v2
export const shifts = [0, 20, 32, 44, 55, 66, 79]
const formulaShifts = [0, 24, 34, 44, 55, 66, 76, 85, 97]
export function gear(v, open = false) {
  return v < -0.05 ? 'R' : (open ? formulaShifts : shifts).findIndex((limit) => limit > Math.max(0, v))
}
export function rpm(v, open = false) {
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
    this.open = open
    this.sunny = sunny
    this.best = best
    this.reset()
  }
  reset() {
    this.s = this.offset = this.heading = this.steer = this.speed = this.turn = this.spin = 0
    this.aero = 0
    this.steeringLock = 0.28
    this.time = this.reverseDelay = this.impact = this.acceleration = 0
    this.ride = new Ride(this.open)
    this.lap = 1
    this.last = null
    this.started = this.braking = false
  }

  get bodyHeading() {
    return this.heading + this.turn * (this.open ? 0.032 : 0.081)
  }

  // Integrate in the road's tangent frame. Distance remains unwrapped when reversing.
  step(dt, gas, input) {
    if (!this.started && !gas) return
    this.started = true
    const road = at(this.s),
      v = this.speed
    const dirt = Math.abs(this.offset) > halfWidth + 0.55
    this.braking = gas < 0 && v > 0
    if (this.braking) this.reverseDelay = 0.45
    else this.reverseDelay = gas < 0 ? Math.max(0, this.reverseDelay - dt) : 0
    const formula = this.open && !dirt
    const v2 = v * v
    const water = formula && !this.sunny ? film(this.s, this.offset) : 0
    const straight =
      formula &&
      gas > 0 &&
      !input &&
      Math.abs(this.steer) < 0.08 &&
      straightMode(v2, road.curve, at(this.s + 25).curve)
    this.aero = ease(this.aero, straight ? 1 : 0, straight ? 10 : 22, dt)
    this.steer = ease(this.steer, input, formula ? (input ? 11 : 19) : input ? 7 : 11, dt)
    const grip = dirt ? 8 : formula ? lateralGrip(v2, water, this.aero) : 16.5 * gripFactor(this.sunny)
    const lateral = grip * (this.braking ? (formula ? 0.81 : 0.83) : 1)
    const limit = Math.min(Math.abs(v) * 0.14, lateral / Math.max(1, Math.abs(v)))
    // Keep steering taps precise and unwind the yaw quickly on release.
    // Bicycle steering angle at the current cornering limit, plus tyre slip.
    if (this.open) this.steeringLock = Math.min(0.28, Math.atan((3.4 * lateral) / Math.max(1, v2)) + 0.052)

    const target =
      this.steer * Math.sign(v) * limit * (formula ? 1.28 : 1.45) +
      road.curve * v * 0.34 -
      this.heading * 1.28
    this.turn = ease(this.turn, clamp(target, -limit, limit), dirt ? 4 : formula ? 18 : 9, dt)
    let drive = 0
    if (gas > 0) drive = v < 0 ? 13 : thrust(this.open, v)
    else if (this.braking) drive = -(this.open ? brakingGrip(v2, water, this.aero) : gtBrakes(this.sunny))
    else if (gas < 0 && !this.reverseDelay) drive = -4
    if (formula && v > 0) {
      // Friction ellipse. Ease pedal force as the tyres take cornering load.
      const share = Math.min(1, Math.abs(this.turn * v) / grip)
      const remaining = Math.sqrt(1 - share * share)
      if (this.braking) drive *= remaining
      else if (gas > 0) drive = Math.min(drive, grip * remaining)
    }
    const drag = resistance(v2, this.aero) + (dirt ? Math.abs(v) * 0.52 : 0)
    let next = v + dt * (drive - Math.sign(v) * drag - 9.81 * Math.sin(road.pitch))
    if ((!gas || this.braking || this.reverseDelay) && (v * next <= 0 || Math.abs(next) < 0.04)) next = 0
    this.speed = clamp(next, -9, topSpeed(this.open))
    this.acceleration = ease(this.acceleration, (this.speed - v) / dt, 6, dt)

    const ds = (v * Math.cos(this.heading) * dt) / (1 - road.curve * this.offset)
    this.heading = clamp(this.heading + this.turn * dt - angle(at(this.s + ds).yaw - road.yaw), -0.95, 0.95)
    this.offset += v * Math.sin(this.heading) * dt
    this.spin += (v * dt) / 0.352
    this.impact = Math.max(0, this.impact - 3 * dt)
    const wall = barrier(this.s + ds, Math.sign(this.offset))
    if (Math.abs(this.offset) > wall - 1.17) {
      const side = Math.sign(this.offset)
      this.offset = side * (wall - 1.25)
      this.impact = Math.min(1, Math.abs(v * this.heading) / 8)
      this.speed *= 1 - 0.38 * this.impact
      this.heading = -side * Math.sign(v) * 0.12
      this.turn = 0
    }
    this.s += ds
    this.ride.update(this, dt)
    this.time += dt
    if (this.s >= length) {
      this.s -= length
      const remainder = (this.s / ds) * dt
      this.last = this.time - remainder
      this.best = Math.min(this.best, this.last)
      this.time = remainder
      this.lap++
    }
  }
}
