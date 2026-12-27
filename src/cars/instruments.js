import { Matrix4 } from 'three'
import { gear, rpm } from '../race.js'

// Seven-segment instrument, clockwise from the top bar with the centre bar last.
const digits = {
  0: 'abcdef',
  1: 'bc',
  2: 'abdeg',
  3: 'abcdg',
  4: 'bcfg',
  5: 'acdfg',
  6: 'acdefg',
  7: 'abc',
  8: 'abcdefg',
  9: 'abcdfg',
  R: 'eg',
}
export const below = new Matrix4().makeTranslation(0, -100, 0)
export function gearDisplay(b, segments, kph, aeroLamp, analogue = false) {
  const centres = [
    [0, 1],
    [1, 0.5],
    [1, -0.5],
    [0, -1],
    [-1, -0.5],
    [-1, 0.5],
    [0, 0],
  ]
  function bar(segment, i, x, y, h, tint) {
    const [dx, dy] = centres[i],
      w = h * 0.55
    b.movable(segment, () =>
      b.box(x + w * dx, y + h * dy, 0.0353, dx ? 0.26 * h : 1.03 * h, dx ? 0.91 * h : 0.245 * h, 0.0006, tint),
    )
  }
  const white = [0.93, 1.21, 1.35, 5]
  if (analogue) {
    segments.forEach((part, i) => bar(part, i, 0, 0.005, 0.009, white))
    kph.forEach((part, i) => bar(part, i % 7, -0.009 + 0.009 * Math.floor(i / 7), -0.012, 0.0057, white))
    return
  }
  segments.forEach((part, i) => bar(part, i, 0, 0.017, 0.019, white))
  kph.forEach((part, i) => bar(part, i % 7, -0.06 + 0.012 * Math.floor(i / 7), 0.0235, 0.008, [0.86, 1.17, 1.28, 5]))
  if (aeroLamp) b.movable(aeroLamp, () => b.box(0.06, 0.001, 0.0354, 0.006, 0.007, 0.0008, [0.09, 1.65, 0.42, 5]))
}

// A recessed row of shift lights along the top of the instrument panel.
export function shiftLights(b, lights) {
  lights.forEach((light, i) => {
    const colour = i < 5 ? [0.02, 1.35, 0.51, 5] : i < 10 ? [2, 0.038, 0.013, 5] : [0.2, 0.64, 2.1, 5]
    b.movable(light, () => {
      b.oval((i - 6) * 0.0108, 0.058, 0.0365, 0.0036, 0.0036, 0.0018, colour, null, 8)
      b.box(0.0286 + 0.003 * i, 0.0246, 0.0353, 0.0023, 0.012, 0.0006, colour)
    })
  })
}

export function updateDisplay(panel, race, frame, update) {
  const { spec, segments, kph, lights, aeroLamp, needle } = panel
  const digit = digits[gear(race.speed, spec)]
  for (let i = 0; i < segments.length; i++) update(segments[i], digit?.includes('abcdefg'[i]) ? frame : below)
  const speed = String(Math.round(Math.abs(race.speed) * 3.6)).padStart(3)
  for (let i = 0; i < kph.length; i++) {
    const lit = digits[speed[Math.floor(i / 7)]]?.includes('abcdefg'[i % 7])
    update(kph[i], lit ? frame : below)
  }
  if (aeroLamp) update(aeroLamp, race.aero > 0.55 ? frame : below)
  const revs = rpm(race.speed, spec)
  const count = spec.open ? (revs - 8700) / 285 : (13 * (revs / spec.redline - 0.53)) / 0.45
  for (let i = 0; i < lights.length; i++) update(lights[i], i < Math.floor(count) ? frame : below)
  if (needle) {
    const turn = (value) => new Matrix4().makeRotationZ(-2 * Math.PI * (0.38 + 0.74 * value))
    update(needle, turn(revs / 10000).premultiply(frame))
    update(
      panel.speedNeedle,
      turn((Math.abs(race.speed) * 3.6) / 320)
        .setPosition(-0.095, 0, -0.006)
        .premultiply(frame),
    )
  }
}
