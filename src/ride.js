import { wheelHeight, kerbContact } from './pavement.js'
import { getCar } from './vehicles.js'

export const axleZ = (car) => getCar(car).axles
export const tyreWidth = (front) => (front ? 0.28 : 0.375)
export const tyreRadius = (front) => (front ? 0.3525 : 0.355)
export const halfTrack = (car, front = false) => getCar(car).tracks[front ? 0 : 1]

// The engine measures screen travel over the preceding frame. Keep the
// exposure in seconds consistent on faster displays and during frame drops.
export function shutterFraction(speed, dt) {
  if (!speed || dt <= 0) return 0
  const shutter = 0.0035 + 0.0075 * Math.min(Math.abs(speed) / 46, 1)
  return Math.min(0.95, shutter / dt)
}

// A separate damped mode for each chassis axis. The chase arm follows more
// slowly, so the driver sees the suspension compress before the camera settles.
export class Ride {
  constructor(open, s = 0, offset = 0, heading = 0) {
    this.axles = axleZ(open)
    this.width = halfTrack(open)
    this.frontWidth = halfTrack(open, true)
    this.contact = [0, 0, 0, 0]
    this.kerbs = [0, 0, 0, 0]
    this.pitch = this.roll = this.height = this.chase = this.sway = 0
    this.rates = { pitch: 0, roll: 0, height: 0, chase: 0, sway: 0 }
    this.sample(s, offset, heading)
    this.height = this.contact.reduce((a, b) => a + b) / 4
  }
  sample(s, offset, angle) {
    const sn = Math.sin(angle),
      cs = Math.cos(angle)
    for (let i = 0; i < 4; i++) {
      const z = this.axles[i % 2],
        x = (i < 2 ? -1 : 1) * (z < 0 ? this.frontWidth : this.width)
      const along = s - x * sn - z * cs,
        lateral = offset + x * cs - z * sn
      this.kerbs[i] = kerbContact(along, lateral)
      this.contact[i] = wheelHeight(along, lateral, this.kerbs[i])
    }
  }
  spring(key, target, w, damping, dt) {
    const rate = this.rates[key]
    this.rates[key] += dt * (w * w * (target - this[key]) - 2 * damping * w * rate)
    this[key] += this.rates[key] * dt
  }
  update(race, dt) {
    this.sample(race.s, race.offset, race.bodyHeading)
    const [lf, lr, rf, rr] = this.contact
    const load = race.turn * race.speed
    const suspension = race.spec?.performance
    const w = suspension?.spring ?? (race.open ? 22 : 14)
    const dive = (lf + rf - lr - rr) / (2 * (this.axles[1] - this.axles[0]))
    const bank = (rf + rr - lf - lr) / (2 * (this.frontWidth + this.width))
    const accel = Math.max(-17, Math.min(12, race.acceleration))
    this.spring(
      'height',
      (lf + lr + rf + rr) / 4 - (race.open ? 0.000004 : 0.000001) * race.speed ** 2,
      w,
      0.54,
      dt,
    )
    this.spring('pitch', dive + accel * (suspension?.dive ?? (race.open ? 0.00091 : 0.00215)), w, 0.57, dt)
    this.spring('roll', bank + load * (suspension?.roll ?? (race.open ? 0.00086 : 0.0026)), w * 0.96, 0.56, dt)
    this.spring('chase', accel * 0.024, 8, 0.78, dt)
    this.spring('sway', load * (race.open ? 0.011 : 0.019), race.open ? 10 : 7.5, 0.83, dt)
  }
}
