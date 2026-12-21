import map from './nordschleife.json' with { type: 'json' }
import layout from '../layouts/nordschleife.json' with { type: 'json' }
import { event, scarlet, white } from '../gp.js'
import { place, ink, ivory, steel } from '../raceway.js'
import { circuit, point, halfWidthAt } from '../../track.js'
import { roadHeight } from '../../pavement.js'

const s = name => layout.sections.find(p => p.name === name).s
const stone = [0.31, 0.29, 0.25, 8]
function landmarks(b, land) {
  // Pale concrete bowls sit in the banked inside of both Karussell bends.
  for (const [a, entry, exit, end] of circuit.banks) {
    b.patch(4, Math.ceil((end-a)/2), (u, v) => {
      const station = a + v * (end-a), x = -halfWidthAt(station) + 0.12 + u * (halfWidthAt(station) + 0.5)
      return point(station, x, roadHeight(station, x) + 0.008).toArray()
    }, [0.43, 0.42, 0.38, 29])
    for (let station = entry; station < exit; station += 4) {
      b.patch(1, 1, (u, v) => {
        const x = -halfWidthAt(station) + u * (halfWidthAt(station) + 0.6)
        return point(station + v * 0.06, x, roadHeight(station, x) + 0.012).toArray()
      }, [0.16, 0.16, 0.15, 29])
    }
  }
  // Sparse paddock buildings at T13 and the low houses at Breidscheid.
  for (const [station, offset] of [[-45, -27], [s('Breidscheid') + 55, 42], [s('Breidscheid') + 110, 53]])
    place(b, station, offset, () => {
      b.box(0, 3.4, 0, 18, 7.2, 11, ivory)
      b.box(0, 7.3, 0, 19, 0.5, 12, ink)
      for (let j = -2; j <= 2; j++) b.box(j * 3.3, 4.5, 5.6, 2.1, 1.9, 0.15, ink)
    })
  // Nürburg castle: a simple keep and broken outer walls on the real hill.
  const [lon, lat] = layout.origin
  const x = (6.9528-lon)*111195*Math.cos(lat*Math.PI/180), z = (lat-50.3478)*111195
  const y = land.height(x, z)
  b.group(x, y, z, 0, () => {
    b.cyl(0, 14, 0, 6, 29, stone, 5.5, [0, 0, 0], 10)
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4
      b.box(Math.cos(a) * 5.7, 29, Math.sin(a) * 5.7, 1.5, 2.3, 1.5, stone)
    }
    b.box(0, 4, 17, 32, 9, 2, stone)
    b.box(-15, 4, 5, 2, 9, 26, stone)
    b.box(15, 3.5, 8, 2, 8, 20, stone)
  })
  // Camping clearings at Brünnchen and Pflanzgarten.
  for (const start of [s('Brünnchen'), s('Pflanzgarten')]) for (let i = 0; i < 12; i++)
    place(b, start + i * 14, 31 + (i % 3) * 9, () => {
      b.box(0, 1.5, 0, 3, 3, 6.5, i % 3 ? ivory : steel)
      b.box(0, 3.1, 0, 3.2, 0.16, 6.7, ink)
      b.box(0, 2, 3.3, 2.3, 0.8, 0.1, ink)
    })
}

export default event({
  map, firs: true, kerbs: [scarlet, white], colors: ['#171c24', '#e23131', '#f4c52f'],
  terrainStep: 12, spacing: 19, treeHeight: 22,
  ground: [0.37, 0.51, 0.29, 21], verge: [0.23, 0.35, 0.12, 21],
  sun: sunny => sunny ? [-0.44, 0.72, 0.6] : [-0.5, 0.16, 0.8],
  forest(station, side, distance, x, z) {
    if (station !== undefined && (station < 220 || station > 20650)) return distance > 70 ? 0.7 : 0
    if (station > s('Breidscheid') && station < s('Exmühle') + 150) return distance > 85 ? 0.7 : 0
    if (side > 0 && ((station > s('Brünnchen') && station < s('Brünnchen') + 310) ||
      (station > s('Pflanzgarten') && station < s('Pflanzgarten') + 200))) return distance > 90 ? 0.7 : 0
    if (distance > 160) return Math.sin(x * 0.004) + Math.cos(z * 0.004) > -0.4 ? 0.56 : 0.16
    return distance > 8 ? 0.9 : 0
  },
  stands: [[-50, -1, 8, false, 18]], bridges: [[10, true], [s('Antoniusbuche') + 40]],
  fences: [[-200, 300], [s('Brünnchen')-40, s('Brünnchen')+340], [s('Pflanzgarten'), s('Pflanzgarten')+350]],
  signs: [[-100, 130, -1, ink], [s('Galgenkopf'), s('Galgenkopf')+120, -1, scarlet]],
  landmarks,
})
