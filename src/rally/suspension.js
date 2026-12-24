import { at, circuit, halfWidthAt, point, project } from '../track.js'
import { carGrip, carResistance, downforce } from '../dynamics.js'
import { kerbContact, pavedReturn, surfaceWater, wheelHeight } from '../pavement.js'
import { gravelAt, smooth } from './gravel.js'

const g = 9.81
const tyreRate = 189000

// Wheel order matches car.js. The spring and tyre have separate vertical
// degrees of freedom. A crest can unload one end before the other, and a
// wheel in droop only transmits force once it actually touches the ground.
function corner({ spec, wheelbase, sprung }, i) {
  const axle = i % 2, z = -spec.axles[axle]
  const x = (i < 2 ? -1 : 1) * spec.tracks[axle]
  const share = Math.abs(spec.axles[1 - axle]) / (2 * wheelbase)
  const preload = sprung * share * g
  const rest = preload + spec.performance.wheelMass * g
  return { x, z, preload, rest, load: rest, speed: 0, stroke: 0 }
}

export class RallyRide {
  constructor(spec, s = 0, offset = 0, heading = 0, sunny = true) {
    const setup = spec.performance
    this.spec = spec
    this.axles = spec.axles
    this.width = spec.tracks[1]
    this.wheelbase = spec.axles[1] - spec.axles[0]
    this.mass = setup.mass + setup.crew
    this.sprung = this.mass - 4 * setup.wheelMass
    this.bump = setup.travel - setup.droop
    this.wheels = [0, 1, 2, 3].map(i => corner(this, i))
    this.contact = [0, 0, 0, 0]
    this.kerbs = [0, 0, 0, 0]
    this.rates = { pitch: 0, roll: 0, height: 0, chase: 0, sway: 0 }
    this.chase = this.sway = this.air = this.landing = this.flight = 0
    this.sample(s, offset, heading, sunny)
  }

  surface(s, offset, heading, sunny) {
    const road = at(s), sn = Math.sin(heading), cs = Math.cos(heading)
    const stretch = Math.max(0.5, 1 - road.curve * offset)
    const field = circuit.gravel && smooth((Math.abs(offset) - halfWidthAt(s) - .5) / 2)
    const centre = field && point(s, offset)
    for (let i = 0; i < this.wheels.length; i++) {
      const w = this.wheels[i]
      const along = (w.z * cs - w.x * sn) / stretch
      let x = offset + w.x * cs + w.z * sn - 0.5 * road.curve * along * along
      let station = s + along
      if (field) {
        // The small-angle road approximation stretches a wheelbase when
        // the car travels far from the centre of a tight bend.
        const yaw = road.yaw + heading
        const patch = project(s, centre.x + w.x * Math.cos(yaw) + w.z * Math.sin(yaw),
          centre.z + w.x * Math.sin(yaw) - w.z * Math.cos(yaw))
        station += field * (patch.s - station)
        x += field * (patch.offset - x)
      }
      const kerb = this.kerbs[i] = circuit.gravel ? 0 : kerbContact(station, x)
      w.ground = at(station).y + wheelHeight(station, x, kerb)
      w.gravel = circuit.gravel || (!kerb && Math.abs(x) > halfWidthAt(station) && !pavedReturn(station, x))
      if (w.gravel) {
        gravelAt(station, x, sunny, w)
      } else {
        // The spring loads already include the car's downforce. Only use
        // the base tyre coefficient here, including rain at this wheel.
        w.grip = carGrip(this.spec, 0, sunny ? 0 : surfaceWater(station, x)) / g
        w.drag = carResistance(this.spec, 0)
        w.loose = w.verge = 0
      }
    }
    return road
  }

  // Settle all four tyres on the local plane on a reset or a grid placement.
  sample(s, offset, heading, sunny = true) {
    const road = this.surface(s, offset, heading, sunny)
    const [lf, lr, rf, rr] = this.wheels.map(w => w.ground)
    this.pitch = (lf + rf - lr - rr) / (2 * this.wheelbase)
    this.roll = (rf + rr - lf - lr) / (2 * (this.wheels[2].x + this.wheels[3].x))
    this.y = (lf + rf) / 2 - this.wheels[0].z * this.pitch
    this.height = this.y - road.y
    for (const [i, w] of this.wheels.entries()) {
      w.y = w.lastGround = w.ground
      w.speed = 0
      w.load = w.rest
      this.contact[i] = w.y - road.y
    }
  }

  get airborne() {
    return this.wheels.every(w => w.load < 10)
  }

  // Forces in newtons, moments about the sprung mass. Positive pitch lifts
  // the nose and positive roll unloads the right wheels. No road following
  // constraint on the chassis or the hubs once a wheel leaves the surface.
  update(race, dt, ax, ay) {
    const { rates, wheels, spec, sprung, mass, bump } = this
    const { wheelMass, droop, springs, pitchInertia, rollInertia } = spec.performance
    const road = this.surface(race.s, race.offset, race.heading, race.sunny)
    const aero = g * downforce(spec, race.speed ** 2)
    let up = -sprung * g - aero
    let pitch = sprung * 0.39 * ax + 0.12 * aero
    let roll = sprung * 0.34 * ay
    let loaded = false
    for (let i = 0; i < 4; i++) {
      const w = wheels[i]
      const body = this.y + this.pitch * w.z + this.roll * w.x
      const velocity = rates.height + rates.pitch * w.z + rates.roll * w.x
      const stroke = w.y - body
      const rate = w.speed - velocity
      const compression = Math.max(0, stroke - Math.min(0.081, bump * 0.6))
      const extension = Math.max(0, -stroke - Math.min(0.095, droop * 0.82))
      // Fast compression valving, progressive hydraulic bump and top-out stops.
      const damper = rate > 0 ? 2360 + 3400 * smooth(rate / 3) : 4100
      const spring = w.preload + springs[i % 2] * stroke + damper * rate + 4200 * smooth(compression / 0.054) * rate
        + 2.4e6 * compression ** 2 - 1.8e6 * extension ** 2
      w.roadRate = w.lastGround === undefined ? 0 : (w.ground - w.lastGround) / dt
      w.lastGround = w.ground
      const deflection = w.ground - w.y + w.rest / tyreRate
      w.load = deflection > 0 ? Math.max(0, tyreRate * deflection - 880 * (w.speed - w.roadRate)) : 0
      loaded ||= w.load >= 10
      w.speed += ((w.load - spring) / wheelMass - g) * dt
      w.y += w.speed * dt
      w.stroke = Math.max(-droop, Math.min(bump, w.y - body))
      if (w.y - body !== w.stroke) {
        w.y = body + w.stroke
        w.speed = velocity
      }
      up += spring
      pitch += spring * w.z
      roll += spring * w.x
      this.contact[i] = w.y - road.y
    }
    const vz = rates.height
    rates.height += (up / sprung) * dt
    rates.pitch += (pitch / pitchInertia) * dt
    rates.roll += (roll / rollInertia) * dt
    // Once the tyre and the bump stop have both used their travel, absorb
    // the remaining closing velocity at the contact patch. Clipping hub
    // displacement alone would store the entire impact in the tyre spring.
    const speed = Math.max(1, Math.hypot(race.speed, race.sideSpeed ?? 0))
    let remaining = 1
    for (const w of wheels) {
      const axle = this.y + this.pitch * w.z + this.roll * w.x
      if (axle > w.ground - bump - 0.027) continue
      // Bottoming out on a rising bank also slows the car. Along the
      // direction of travel the normal is (-grade, 1). The tyre digs
      // into the soil, adding friction down the bank along (-1, -grade).
      const rise = w.verge === 1 ? Math.max(0, w.roadRate) : 0
      const grade = rise / speed
      const scrub = w.grip * smooth(grade)
      const lift = Math.max(0, 1 - grade * scrub)
      const drag = (grade + scrub) / (mass * speed)
      // Each previous contact has already taken some momentum away.
      const closing = w.roadRate - rise * (1 - remaining) - (rates.height + rates.pitch * w.z + rates.roll * w.x)
      if (closing <= 0) continue
      const hit = closing / ((1 / sprung + w.z ** 2 / pitchInertia + w.x ** 2 / rollInertia) * lift + rise * drag)
      remaining = Math.max(0, remaining - hit * drag)
      const impulse = hit * lift
      rates.height += impulse / sprung
      rates.pitch += impulse * w.z / pitchInertia
      rates.roll += impulse * w.x / rollInertia
    }
    if (remaining < 1) {
      race.speed *= remaining
      race.sideSpeed = (race.sideSpeed ?? 0) * remaining
    }
    // The suspension is a small-angle model. Absorb outward rotation on
    // extreme bank strikes before the chassis would rotate through a hub.
    // Ordinary crests, slides, jumps and the return stroke remain free.
    for (const axis of ['pitch', 'roll']) {
      if (this[axis] * rates[axis] <= 0) continue
      const damping = smooth((Math.abs(this[axis]) - .34) / .31)
      rates[axis] *= Math.exp(-34 * damping * dt)
    }
    this.y += rates.height * dt
    this.pitch += rates.pitch * dt
    this.roll += rates.roll * dt
    this.height = this.y - road.y
    this.landing = Math.max(0, this.landing - dt * 3.8)
    if (!loaded) {
      this.air += dt
      this.flight += Math.abs(race.speed) * dt
    } else {
      if (this.air > 0.06) this.landing = Math.min(1, Math.max(0.13, (race.speed * road.pitch - vz) / 6))
      this.air = this.flight = 0
    }
    for (const key of ['chase', 'sway']) {
      const target = key === 'chase' ? ax * 0.026 : ay * 0.02
      rates[key] += ((target - this[key]) * 64 - rates[key] * 13) * dt
      this[key] += rates[key] * dt
    }
  }
}
