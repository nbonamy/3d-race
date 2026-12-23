import map from './nordschleife.json' with { type: 'json' }
import layout from '../layouts/nordschleife.json' with { type: 'json' }
import { event, pads, scarlet, white } from '../gp.js'
import { place, ink, ivory, steel } from '../raceway.js'
import { circuit, point, halfWidthAt } from '../../track.js'
import { roadHeight } from '../../pavement.js'
import { lettering, wrapLettering } from '../../lettering.js'

const s = name => layout.sections.find(p => p.name === name).s
const stone = [0.31, 0.29, 0.25, 8]
// Narrow service bridges at the drop into Fuchsröhre and the end of
// Döttinger Höhe. The advertising gantry at 18,126 m is a separate span.
function crossing(b, station, billboard) {
  place(b, station, 0, () => {
    b.box(0, 5.94, 0, 30, 1.14, 4.5, steel)
    for (const sign of [-1, 1]) {
      b.box(sign * 11.6, 2.3, 0, 2.4, 7, 5, stone)
      b.box(sign * 14, 2.2, 0, 3.8, 8, 5.2, stone)
      b.box(0, 7.59, sign * 2.19, 30, 0.095, 0.1, steel)
      for (let x = -14; x <= 14; x += 2)
        b.box(x, 6.99, sign * 2.19, 0.085, 1.16, 0.09, steel)
    }
    if (billboard) {
      b.box(0, 6.34, 2.37, 24.7, 2.05, 0.2, [0.009, 0.118, 0.36, 8])
      for (const x of [-10.8, -5.1, 5.1, 10.8])
        b.cyl(x, 6.34, 2.49, 0.72, 0.07, [1.2, 0.75, 0.04, 8], 0.72, [Math.PI / 2, 0, 0], 16)
      lettering(b, 'RAINLINE', 0, 6.36, 2.52, 1.21, ivory)
    }
  })
}

// Small clusters of faded fan paint, following the crown of the road.
function fanPaint(b) {
  const colors = [[0.49, 0.48, 0.42], [0.49, 0.32, 0.068], [0.32, 0.34, 0.36]]
  const names = ['53', 'GT', '27', 'RAINLINE']
  for (const [i, start] of [247, 1267, 3956, 5238, 6190, 7456, 7935, 8950, 11631, 12027,
    12233, 13453, 14177, 14257, 14465, 15397, 16841, 17583, 20599].entries()) {
    for (let j = 0; j < 3; j++) {
      const centre = start + j * 9 + (i % 3) * j
      const name = names[(i + 3 * j) % names.length]
      const w = name === 'RAINLINE' ? 5.1 : 2.45
      const x0 = name === 'RAINLINE' ? 0 : (j === 1 ? 1 : -1) * (1.3 + i % 4 * 0.22)
      wrapLettering(b, name, (u, v) => {
        const d = centre + 2.4 * (v - 0.5) + (u - 0.5) * (i % 4 - 1.6)
        const x = x0 + (u - 0.5) * w + (v - 0.5) * 0.34
        return point(d, x, roadHeight(d, x) + 0.011).toArray()
      }, colors[(i + j) % colors.length], 8, 5)
    }
  }
}

function landmarks(b, land) {
  crossing(b, 4064, false)
  crossing(b, 19855, true)
  fanPaint(b)
  for (const [a, end, side] of [
    [2299, 2413, -1], [3490, 3600, 1], [3845, 3978, -1], [5112, 5178, -1],
    [6350, 6558, -1], [7428, 7512, 1], [8920, 9061, -1], [11588, 11748, -1],
    [13595, 13703, -1], [14233, 14334, -1], [14484, 14600, -1], [20596, 20662, -1],
  ]) pads(b, a, end, side, [white, scarlet], 8)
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
  terrainStep: 12, spacing: 25, roadsideSpacing: 3.8, treeHeight: 25,
  ground: [0.37, 0.51, 0.29, 21], verge: [0.23, 0.35, 0.12, 21],
  sun: sunny => sunny ? [-0.44, 0.72, 0.6] : [-0.5, 0.16, 0.8],
  forest(station, side, distance, x, z) {
    if (station !== undefined && (station < 220 || station > 20650)) return distance > 70 ? 0.7 : 0
    if ((station > 2060 && station < 3200) || (station > 5080 && station < 5600))
      return distance > 52 ? 0.49 : 0.16
    if (station > 18330 && station < 19450 && side > 0) return distance > 90 ? 0.52 : 0.03
    if (station > 4000 && station < 4110 && distance < 16) return 0
    if (station > s('Breidscheid') && station < s('Exmühle') + 150) return distance > 85 ? 0.7 : 0
    if (side > 0 && ((station > s('Brünnchen') && station < s('Brünnchen') + 310) ||
      (station > s('Pflanzgarten') && station < s('Pflanzgarten') + 200))) return distance > 90 ? 0.7 : 0
    if (distance > 160) return Math.sin(x * 0.004) + Math.cos(z * 0.004) > -0.4 ? 0.56 : 0.16
    return distance > 8 ? 0.9 : 0
  },
  stands: [[-50, -1, 8, false, 18]], bridges: [[10, true]],
  gantries: [[18126, 'KESTREL']],
  fences: [[-200, 300], [2200, 2580, -1], [3740, 4050, -1], [6600, 6900],
    [s('Brünnchen')-40, s('Brünnchen')+340], [s('Pflanzgarten'), s('Pflanzgarten')+350], [17920, 19852]],
  signs: [[-100, 130, -1, ink], [s('Galgenkopf'), s('Galgenkopf')+120, -1, scarlet]],
  landmarks,
})
