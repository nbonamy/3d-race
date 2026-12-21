import { barrier, circuit, length, point } from '../track.js'
import { steel, ink, ivory, place } from './raceway.js'

const slots = 7
const mastHeight = 10.6
const fixtures = Array.from({ length: slots }, () => ({
  spot: { direction: [0, -1, 0], inner: 28, outer: 55, range: [15, 27] },
}))

const mastCount = () => Math.round(length / (circuit.streetlights ? 22 : 12.3))

// Fit whole bays to the closed circuit. The model and the active pool of
// spotlights share the same fixed locations, including across the lap line.
function rig(index, count) {
  const i = ((index % count) + count) % count
  const s = (length * i) / count
  let side = i % 2 ? 1 : -1
  if (barrier(s, side) > 13 && barrier(s, side) > barrier(s, -side)) side = -side
  const shoulder = barrier(s, side) + 0.69
  return { s, side, wall: side * shoulder, offset: side * (shoulder - 2.53) }
}

function masts(b) {
  const count = mastCount()
  for (let i = 0; i < count; i++) {
    const { s, side, wall } = rig(i, count)
    place(b, s, wall, () => {
      b.cyl(0, 4.6, 0, 0.142, 12.4, steel, 0.091, null, 6)
      if (circuit.streetlights) {
        b.rod([0, 9.5, 0], [-side * 1.24, 10.6, 0], 0.07, steel)
        b.box(-side * 1.22, 10.6, 0, 2.45, 0.12, 0.14, steel)
        b.box(-side * 2.53, 10.58, 0, 1.09, 0.21, 0.53, ink)
        b.box(-side * 2.53, 10.42, 0, 0.99, 0.13, 0.46, [9, 5.3, 2.56, 5])
        return
      }
      b.box(0, 0.82, 0, 0.57, 1.81, 0.68, ink)
      b.box(-side * 1.35, mastHeight, 0, 3.04, 0.159, 0.18, steel)
      b.rod([0, mastHeight - 1.91, 0], [-side * 1.99, mastHeight, 0], 0.065, steel, 0.05, 5)
      b.group(-side * 2.53, mastHeight, 0, 0, () => {
        b.box(0, 0.09, 0, 1.03, 0.22, 2.52, ink, 0, [0, 0, -side * 0.48])
        b.box(0, 0.28, 0, 0.42, 0.24, 2.46, ivory)
        for (const z of [-0.82, 0, 0.82]) {
          b.box(-side * 0.108, -0.13, z, 0.91, 0.14, 0.746, [6.8, 7.44, 8.65, 5], 0, [0, 0, -side * 0.48])
        }
      })
    })
  }
}

export function floodlights(scene, s) {
  const { lamps, fixtureColor, fixtureDirection } = scene.uniforms
  if (!lamps || !fixtureColor || !fixtureDirection) return
  const count = mastCount()
  const bay = length / count
  const first = Math.ceil((s - 25) / bay)
  for (let j = 0; j < slots; j++) {
    const slot = 4 + j
    const i = first + j
    const from = i * bay - s
    const gain = Math.max(0, Math.min(1, (from + 25) / 9, (slots * bay - 25 - from) / 16))
    const { s: d, offset } = rig(i, count)
    const position = lamps.value[slot].copy(point(d, offset, mastHeight - 0.32))
    fixtureDirection.value[slot]
      .copy(point(d, -offset * 0.14))
      .sub(position)
      .normalize()
    if (circuit.streetlights) fixtureColor.value[slot].set(93 * gain, 61 * gain, 35 * gain, 0)
    else fixtureColor.value[slot].set(79 * gain, 84 * gain, 92 * gain, 0)
  }
}
export { fixtures, masts }
