import { angle, at, circuit, escapeAt } from '../track.js'
import { guardrail } from '../barriers.js'
import { collide } from './collision.js'
import { carThrust } from '../dynamics.js'
import { RallyRide } from './suspension.js'
import { saturate, smooth } from './gravel.js'

const g = 9.81
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x))
const approach = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt))

export function resetRally(r) {
  r.ride = new RallyRide(r.spec, r.s, 0, 0, r.sunny)
  r.sideSpeed = r.handbrake = r.rearSpin = r.skid = r.sideForce = 0
}

export function slipAngle(r) {
  return Math.atan2(-r.sideSpeed, Math.max(2, Math.abs(r.speed)))
}

// Blend in Ackermann geometry as the rack approaches full lock. The inside
// tyre follows a tighter circle, while small corrections stay parallel.
// The simulation, visible wheels and ghost all use the same rack angle.
export function rallyWheelAngle(steer, x, axleSpan) {
  const blend = smooth((Math.abs(steer) - .25) / .15)
  if (!blend) return steer
  const sn = Math.sin(steer)
  const angle = Math.atan2(sn, Math.cos(steer) - x * sn / axleSpan)
  return steer + (angle - steer) * blend
}

// The stage guide and tyres use the same ratio of longitudinal braking
// grip to lateral grip. Surface, load and steering still limit each wheel.
export function brakingRatio(spec) {
  return spec.performance.brakes / spec.performance.grip
}

function rallyControls(r, input, lever, dt) {
  const speed = Math.abs(r.speed)
  // At speed the rear axle starts sliding before the centre of mass.
  // At hairpin speeds allow for the normal rotation of a tight turn.
  const rotationSpeed = r.turn * r.spec.axles[1]
  const rearSlip = Math.atan2(Math.abs(r.sideSpeed - rotationSpeed * smooth((speed - 10) / 10)), Math.max(3, speed))

  // Modulate a held pull as the rear steps out. Letting go of Shift is
  // faster than that modulation, releasing 95% of the pressure in 42 ms.
  if (lever) {
    const pressure = 1 - .94 * smooth((rearSlip - .05) / .16)
    r.handbrake = approach(r.handbrake, pressure, pressure < r.handbrake ? 30 : 14, dt)
  } else if (r.handbrake) {
    r.handbrake *= Math.exp(-72 * dt)
    if (r.handbrake < .001) r.handbrake = 0
  }

  // Give short taps a quicker response in bends. Ease the gain at high
  // speed and while the rear wheels are locked.
  const boost = (1 - smooth((speed - 16) / 25)) * (1 - r.handbrake)
  let rate = 8.7 + 3.7 * boost
  if (!input) rate = 14 + 7 * (1 - Math.abs(r.steer))
  else if (input * r.steer < 0) rate = 20
  else if (speed > 15 && !r.braking && !lever && !r.handbrake) {
    // Blend in quicker taps from 54 to 68 km/h. The same rate increase
    // rotates the car more at high speed, so taper it with steering boost.
    const planted = 1 - smooth((rearSlip - .06) / .08)
    const sensitivity = .107 + .046 * boost
    rate *= 1 + sensitivity * smooth((speed - 15) / 4) * planted * (1 - Math.abs(r.steer))
  }
  r.steer = approach(r.steer, input, rate, dt)
  // Save the extra lock for a sustained turn below 41 km/h. A short
  // correction uses the normal steering range even in first gear.
  const lock = .072 + .45 / (1 + (speed / 14.4) ** 2.7)
  const slow = 1 - smooth((speed - 5) / 6.5)
  const hairpin = slow * smooth((Math.abs(r.steer) - .7) / .25)
  r.steeringLock = lock + (.55 - lock) * hairpin
  // With rear drive there is no tractive force at the front to overcome
  // the drag of a tyre sliding sideways. Ease sustained lock past the
  // useful slip angle, particularly while powering out of a slide.
  const setup = r.spec.performance
  if (!setup.frontDrive && !lever && !r.braking && r.speed > 0) {
    const sign = Math.sign(r.steer)
    const velocity = r.sideSpeed - r.turn * r.spec.axles[0]
    const rolling = Math.atan2(sign * velocity, Math.max(3, speed))
    const excess = smooth((sign * (rotationSpeed - r.sideSpeed) / Math.max(3, speed) - .17) / .12)
    const slip = setup.maxSlip - excess * (setup.maxSlip - setup.exitSlip)
    const useful = Math.max(.025, rolling + slip)
    r.steeringLock -= Math.max(0, r.steeringLock - useful) * smooth((Math.abs(r.steer) - .52) / .45)
      * smooth((speed - 3) / 2)
  }
  if (r.steer * r.sideSpeed > 0) {
    // At low speed the centre moves sideways as the car pivots around
    // the rear axle. Only taper countersteer if the rear is sliding too.
    const across = Math.sign(r.steer) * (r.sideSpeed - rotationSpeed * slow)
    const slip = Math.atan2(Math.min(Math.abs(r.sideSpeed), across), Math.max(2, speed))
    const slide = smooth((slip - .065) / .15) * smooth((speed - 4) / 6)
    const correction = Math.min(.54, rearSlip + .05)
    r.steeringLock += (correction - r.steeringLock) * slide
  }
  return hairpin
}

// Resolve local wheel velocities and combined tyre forces. Positive yaw and
// lateral velocity are to the right. A locked rear tyre loses cornering
// stiffness and slides against its velocity. No injected yaw or speed boost.
function forces(r, gas, steer, hairpin, dt) {
  const { wheels, mass, wheelbase } = r.ride
  const { frontDrive, brakeBias, yawInertia, drivePriority, slideDamping } = r.spec.performance
  const u = r.speed, v = r.sideSpeed
  const reverse = gas < 0 && !r.braking && !r.reverseDelay
  const engine = gas > 0 ? carThrust(r.spec, u) * mass : reverse ? -4.4 * mass : 0
  const pedalGrip = r.braking ? brakingRatio(r.spec) : 1
  // On a slow power exit the driven fronts can pull the car out of the
  // slide. Trade some lateral force for drive within the same tyre budget.
  // Keep more lateral grip at the rear so it can catch the slide.
  const rearSlip = Math.abs(v - r.turn * r.spec.axles[1]) / Math.max(Math.abs(u), 3)
  const settling = smooth((rearSlip - .15) / .18) * (1 - smooth(10 * r.handbrake))
  // Turning can load the rear tyres before the body moves sideways.
  // Keep the front tyres steering until the whole car is sliding.
  const pull = frontDrive && gas > 0 && u >= 0 && settling > 0
    ? settling * smooth((Math.abs(slipAngle(r)) - .045) / .15) * (1 - smooth((u - 9) / 7))
    : 0
  // Allow different inside and outside wheel speeds in a slow, gripped
  // turn. Restore resistance as the rear breaks away or Shift is pulled.
  const tightTurn = hairpin * (1 - smooth((rearSlip - .06) / .12)) * (1 - r.handbrake)
  const scrubRate = .165 - .08 * tightTurn + settling * (slideDamping + .20 * (1 - Math.abs(r.steer)))
  // At low speed a rear-drive car can use power to rotate. Trade a small
  // share of lateral force for drive within the same combined tyre limit.
  const rearDrive = !frontDrive && gas > 0 ? drivePriority * (1 - smooth((u - 11) / 5)) : 0
  let fx = 0, fy = 0, moment = 0, attached = 0, scrub = 0
  for (let i = 0; i < 4; i++) {
    const w = wheels[i]
    if (w.load <= 0) continue
    const front = i % 2 === 0
    const lock = front ? 0 : r.handbrake
    const delta = front ? rallyWheelAngle(steer, w.x, wheelbase) : 0
    const sn = Math.sin(delta), cs = Math.cos(delta)
    const forward = u - w.x * r.turn, right = v + w.z * r.turn
    const longitudinal = forward * cs + right * sn
    const transverse = right * cs - forward * sn
    // Peak force grows sublinearly with normal load, including the first
    // tyre to bite after a jump. Regularise the slip angle near a standstill.
    const load = Math.min(2.4, w.load / w.rest)
    const capacity = w.rest * w.grip * load ** 0.84
    const slip = Math.atan2(-transverse, Math.max(3, Math.abs(longitudinal)))
    const priority = front ? pull * .56 : pull * .07 + rearDrive
    const cornering = Math.tanh(slip * (front ? 10.2 : 12.8)) * (1 - priority)
    const sign = clamp(longitudinal * 2, -1, 1)
    const brake = r.braking || (gas > 0 && u < 0)
    const bias = (front ? brakeBias : 1 - brakeBias) / 2
    const pedal = brake ? -sign * mass * 12.7 * bias : engine * ((front ? frontDrive : 1 - frontDrive) / 2)
    // The rear drive disconnect opens as handbrake pressure builds. Both
    // axles share the available contact patch under normal drive/braking.
    const traction = Math.sqrt(Math.max(0, 1 - (brake ? 0.8 : 0.93) * cornering ** 2))
    // Gravel shears under driven wheels. The loose launch gives less
    // forward bite than a straight stop in the compacted wheel paths.
    const bite = w.gravel ? 0.79 - 0.04 * w.loose : (r.spec.performance.tarmacDrive ?? 0.79)
    const limit = capacity * traction * (brake ? 1 : bite)
    const drive = clamp(pedal, -limit, limit) * pedalGrip
    const sliding = Math.hypot(longitudinal, transverse) || 1
    const tx = drive * (1 - lock) - lock * capacity * 0.88 * longitudinal / Math.max(0.5, sliding)
    const ty = capacity * cornering * (brake ? 0.87 : 1) * (1 - lock)
      - lock * capacity * 0.88 * transverse / Math.max(0.5, sliding)
    const drag = sign * w.drag * w.rest / g * Math.min(load, 1.3)
    const longitudinalForce = (tx - drag) * cs - ty * sn
    const sideForce = ty * cs + (tx - drag) * sn
    fx += longitudinalForce
    fy += sideForce
    moment += w.z * sideForce - w.x * longitudinalForce
    // Longitudinal scrub across the axle opposes differential wheel speed.
    // It disappears as the axle unloads or the handbrake disconnects it.
    moment -= r.turn * w.x ** 2 * capacity * (1 - lock) * scrubRate
    attached += w.load
    scrub += (Math.abs(slip) + lock * 0.26) * Math.min(load, 1)
  }
  r.skid = approach(r.skid, saturate(scrub * 1.28) * smooth(Math.abs(u) / 8), 13, dt)
  return { ax: fx / mass, ay: fy / mass, yaw: moment / yawInertia, normal: attached / mass }
}

function integrate(r, dt, gas, input, lever) {
  const road = at(r.s)
  const u = r.speed
  r.braking = gas < 0 && u > 0
  r.reverseDelay = r.braking ? 0.4 : gas < 0 ? Math.max(0, r.reverseDelay - dt) : 0
  r.brakeEntry = r.braking ? Math.max(r.brakeEntry, u) : approach(r.brakeEntry, 0, 6, dt)
  const hairpin = rallyControls(r, input, lever, dt)
  const { ax, ay, yaw, normal } = forces(r, gas, r.steer * r.steeringLock, hairpin, dt)
  const sn = Math.sin(r.heading), cs = Math.cos(r.heading)
  const grade = normal * Math.sin(road.pitch)
  const bank = normal * r.ride.roll * 0.38
  const drag = 0.6125 * r.spec.performance.dragArea * u * Math.abs(u) / r.ride.mass
  let hill = grade * cs + bank * sn, cross = bank * cs - grade * sn
  const [lf, lr, rf, rr] = r.ride.wheels
  const field = Math.min(lf.verge, lr.verge, rf.verge, rr.verge)
  if (field) {
    // Away from the road the car can face uphill across the road's grade.
    // Use the actual slopes under its two axles and each side.
    const pitch = (lf.ground + rf.ground - lr.ground - rr.ground) / (2 * (lf.z - lr.z))
    const roll = (rf.ground + rr.ground - lf.ground - lr.ground) / (2 * (rf.x - lf.x))
    hill += field * (normal * Math.sin(Math.atan(pitch)) - hill)
    cross += field * (normal * Math.sin(Math.atan(roll)) - cross)
  }
  const forward = u + (ax - drag - hill) * dt
  const lateral = r.sideSpeed + (ay - cross) * dt
  r.turn += yaw * dt
  const rotation = r.turn * dt
  // Rotate velocity into the new body frame, conserving momentum in flight.
  r.speed = clamp(forward * Math.cos(rotation) + lateral * Math.sin(rotation), -9, r.spec.performance.top)
  r.sideSpeed = lateral * Math.cos(rotation) - forward * Math.sin(rotation)
  if (r.braking && r.speed < 0.03) r.speed = 0
  if ((gas === 0 || r.reverseDelay || lever) && Math.hypot(r.speed, r.sideSpeed) < 0.09) {
    r.speed = r.turn = r.sideSpeed = 0
  }
  r.acceleration = approach(r.acceleration, ax - drag, 9, dt)
  r.sideForce = approach(r.sideForce, ay, 12, dt)
  const escape = !circuit.gravel && escapeAt(r.s, Math.sign(r.offset))
  if (!escape || !escape.advance(r, forward * dt, rotation, lateral * dt)) {
    const along = forward * cs - lateral * sn
    r.s += (along * dt) / Math.max(0.42, 1 - road.curve * r.offset)
    r.offset += (forward * sn + lateral * cs) * dt
    r.heading = angle(r.heading + rotation - angle(at(r.s).yaw - road.yaw))
  }
  r.spin += u * dt / 0.352
  r.rearSpin += (u * (1 - r.handbrake) * dt) / 0.352
  r.impact = Math.max(0, r.impact - 3 * dt)
  if (circuit.gravel) collide(r, dt)
  else guardrail(r)
  if (circuit.stage && r.s < 0) r.s = r.speed = r.sideSpeed = r.turn = 0
  r.ride.update(r, dt, ax, ay)
}

// The unsprung masses run at 360 Hz or better, including at a low display FPS.
export function stepRally(r, dt, gas, input, lever) {
  // Subtracting elapsed steps from a frame can leave a fraction of a
  // picosecond. Do not accidentally run four substeps for a 120 Hz tick.
  const ticks = dt * 360
  const exact = Math.round(ticks)
  const aligned = Math.abs(ticks - exact) < 1e-8
  const steps = aligned ? exact : Math.ceil(ticks)
  const h = aligned ? 1 / 360 : dt / steps
  for (let i = 0; i < steps; i++) integrate(r, h, gas, input, lever)
}
