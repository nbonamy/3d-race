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

const downforce = (v2, aero) => (0.006 - 0.0024 * aero) * v2
export function lateralGrip(v2, water, aero = 0) {
  return Math.min(52, 19.6 + downforce(v2, aero)) * contact(v2, water)
}

const aeroDrag = (v2, aero) => (0.00085 - 0.00018 * aero) * v2
export const resistance = (v2, aero = 0) => 0.32 + aeroDrag(v2, aero)
// Maximum share of lateral grip while braking, also used to predict brake cues.
export const brakingTurnShare = (formula) => formula ? 0.81 : 0.83

export function brakingGrip(v2, water, aero = 0, speedLost = 0) {
  // The 2026 qualifying traces hold high deceleration through 275–200 km/h.
  // Downforce already falls with speed. Keep the pedal firm early and
  // taper late in a long stop, when the driver would start to trail off.
  const pressure = Math.max(0.58, 1 - (speedLost / 84) ** 3)
  const altitude = circuit.id === 'mexico'
  const air = altitude ? 0.75 : 1
  // Friction brakes and rear energy recovery share one tyre limit.
  // Include drag in the level-ground peak but leave it outside the tyres'
  // cornering budget. Race and the guide add resistance separately.
  const drag = aeroDrag(v2, aero)
  const load = 15.45 + air * 0.65 * downforce(v2, aero) - (1 - air) * drag
  const peak = (altitude ? 3.6 : 3.9) * 9.81
  return Math.min(peak - resistance(v2, aero), load) * pressure * contact(v2, water)
}

export function straightMode(v2, curve, ahead) {
  return circuit.id !== 'monaco' && v2 > 42 ** 2 && Math.abs(curve) < 0.0025 && Math.abs(ahead) < 0.004
}
