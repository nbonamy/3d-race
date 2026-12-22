import { surfaceWater } from './pavement.js'
import { halfTrack } from './ride.js'
import { circuit } from './track.js'

// The tread runs in the same drainage channels that feed the spray. Use the
// front contact patches for turn-in and average across the axle for stability.
const formulaWidth = halfTrack(true, true)
export function film(s, x, width = formulaWidth) {
  return (surfaceWater(s, x - width) + surfaceWater(s, x + width)) * 0.5
}

// Effective accelerations in m/s². Water pressure builds with speed squared.
// Limit the penalty for grooved tyres in ordinary rain on a draining circuit.
function contact(v2, water) {
  return 1 - Math.min(1, water) * (0.12 + (0.14 * v2) / (v2 + 3600))
}

export function lateralGrip(v2, water, aero = 0) {
  const downforce = (0.006 - 0.0024 * aero) * v2
  return Math.min(52, 19.6 + downforce) * contact(v2, water)
}

export function brakingGrip(v2, water, aero = 0, speedLost = 0) {
  // A held button models the driver's initial squeeze and progressive
  // release. Retain the full initial bite for a fresh low-speed stop.
  const pressure = Math.max(0.63, 1 - 0.0067 * speedLost)
  const air = circuit.id === 'mexico' ? 0.75 : 1
  const load = 14.95 + air * (0.00254 - 0.00092 * aero) * v2
  // Cap total deceleration near 4 g, including the drag added by Race.
  return Math.min(39.1 - 0.00085 * v2, load) * pressure * contact(v2, water)
}

export function straightMode(v2, curve, ahead) {
  return circuit.id !== 'monaco' && v2 > 42 ** 2 && Math.abs(curve) < 0.0025 && Math.abs(ahead) < 0.004
}
