import map from './lemans.json' with { type: 'json' }
import { edgeBands, event, terrace, pads, green, yellow } from '../gp.js'
import { wrapLettering } from '../../lettering.js'
import { place, panel, ink, ivory, steel } from '../raceway.js'

const blue = [0.018, 0.12, 0.62, 29], roof = [0.28, 0.11, 0.06, 8]

// The crossing is 926 m from the timing line, on the crest beyond the
// chicane. A shallow tyre arch sits over the enclosed pedestrian span.
function footbridge(b) {
  place(b, 926, 0, () => {
    b.box(0, 6.7, 0, 36, 2.4, 4.2, ink)
    b.box(0, 5.51, 0, 35, 0.14, 4.31, steel)
    for (const sign of [-1, 1]) {
      b.box(sign * 13.5, 2.8, 0, 1.7, 7.5, 4.4, steel)
      b.box(sign * 16.9, 3.6, 0, 2.3, 8.3, 4.4, ink)
      b.box(sign * 14, 6.5, 2.19, 7.9, 1.95, 0.15, blue)
      b.box(sign * 14, 5.64, 2.3, 7.91, 0.14, 0.15, yellow)
      for (let i = 0; i < 4; i++)
        b.box(sign * (12.7 + 0.85 * i), 6.55, 2.31, 0.5, 1.06, 0.12, yellow, 0, [0, 0, -0.38])
    }
    const arch = (u, radius, z) => {
      const t = (u - 0.5) * 1.87
      return [radius * Math.sin(t), radius * Math.cos(t) - 11.6, z]
    }
    b.patch(44, 1, (u, v) => arch(u, 22.9, 4.96 * v - 2.48), ink)
    b.patch(44, 1, (u, v) => arch(u, 18.9, 4.96 * v - 2.48), steel)
    for (const sign of [-1, 1]) {
      b.patch(44, 1, (u, v) => arch(u, 18.9 + v * 4, sign * 2.49), ink)
      b.patch(44, 1, (u, v) => arch(u, 19.2 + v * 3.19, sign * 2.52), [0.019, 0.056, 0.17, 8])
      wrapLettering(b, 'RAINLINE', (u, v) => arch(0.5 + sign * (u - 0.5) * 0.45,
        19.21 + v * 3.18, sign * 2.56), [1.32, 0.83, 0.025], 26, 2)
    }
  })
}

function landmarks(b) {
  footbridge(b)
  for (const [a, end, side] of [
    [511, 694, -1], [673, 919, 1], [806, 1160, -1], [1234, 1508, -1],
    [1718, 1862, -1], [7490, 7694, -1], [9648, 9822, 1], [9984, 10164, -1],
    [11423, 11579, 1], [11920, 12130, -1], [13023, 13255, 1],
  ]) pads(b, a, end, side, [blue, yellow], 5.5)
  edgeBands(b, 790, 957, -1, [green], 3.8)
  edgeBands(b, 739, 816, 1, [blue, yellow], 1.65)
  // Painted shoulders on the Mulsanne chicanes and the two Ford turns.
  for (const [a, end, side] of [
    [3930, 4058, -1], [5878, 6024, 1], [13126, 13182, -1], [13293, 13357, 1],
  ]) edgeBands(b, a, end, side, [blue, yellow], 0.55)
  // Long pit/hospitality ribbon and the timing tower beside the start.
  for (let i = 0; i < 28; i++) place(b, -135 + i * 12, 28, () => {
    b.box(0, 4, 0, 12.1, 8.5, 15, ivory)
    b.box(0, 8.6, 0, 12.6, 0.55, 17, blue)
    panel(b, 2, 0, 5.5, 7.55, 11.6, 3.1, 6, 2)
    for (const x of [-4, 0, 4]) b.box(x, 1.7, 7.6, 3.6, 3.2, 0.12, ink)
  }, 0, -Math.PI / 2)
  place(b, 58, 31, () => {
    b.box(0, 13, 0, 9, 28, 9, ivory)
    for (let i = 0; i < 6; i++) b.box(0, 4 + 3.8 * i, 4.6, 7.5, 1.5, 0.12, ink)
    b.box(0, 28, 0, 13, 1, 12, blue)
  })
  terrace(b, -150, 285, -1, 27, { depth: 20, rise: 12, roof: ivory, trim: blue })
  // Low roadside buildings break up the tree-lined public-road straights.
  for (const [s, x, yaw] of [[2250, 45, 0.2], [2780, -38, -0.3], [4520, 43, 0.1],
    [6520, -37, 0.15], [7890, -47, -0.2], [10190, 48, 0.4]]) {
    place(b, s, x, () => {
      b.box(0, 2.8, 0, 15, 6, 10, ivory)
      for (const side of [-1, 1]) {
        b.box(0, 6.65, side * 2.8, 16, 0.4, 6.2, roof, 0, [side * 0.38, 0, 0])
        for (const px of [-4.8, 0, 4.8]) b.box(px, 3.2, side * 5.1, 1.8, 1.8, 0.12, ink)
      }
    }, 0, yaw)
  }
}

export default event({
  map, kerbs: [blue, yellow], paint: blue, colors: ['#174bce', '#fff', '#e33233'],
  terrainStep: 26, spacing: 29, roadsideSpacing: 4.9, treeHeight: 19,
  ground: [0.59, 0.69, 0.43, 21], verge: [0.31, 0.42, 0.14, 21],
  sun: sunny => sunny ? [-0.5, 0.72, 0.36] : [-0.4, 0.18, 0.8],
  forest(s, side, distance, x, z) {
    if (s !== undefined && (s < 1200 || s > 12900)) return distance > 140 ? 0.2 : 0
    if (s > 2100 && s < 7650) {
      // Gaps in the tree line for the businesses and marshal posts.
      if ((s > 2740 && s < 3070) || (s > 3860 && s < 4170) || (s > 6440 && s < 6570))
        return distance > 45 ? 0.54 : 0.04
      return distance > 8 && distance < 95 ? 0.74 : 0.13
    }
    if (s > 7900 && s < 12900) return distance > 9 ? 0.8 : 0
    return Math.sin(x * 0.003) + Math.cos(z * 0.002) > 0.5 ? 0.5 : 0.15
  },
  lanes: [[2070, 3740, [-2.7, 2.7]], [4220, 5730, [-2.7, 2.7]], [6200, 7330, [-2.7, 2.7]], [7980, 9410, [0]]],
  stands: [[670, -1, 8, false, 36], [1280, -1, 8, false, 35], [7520, -1, 8, false, 40],
    [9690, 1, 7, false, 40], [13010, -1, 10, true, 36]],
  bridges: [[8, true], [13200]],
  fences: [[-200, 1500], [1700, 1900], [7480, 7810], [9580, 10160], [11000, 13400]],
  signs: [[-150, 350, -1, blue], [13080, 13400, -1, blue]],
  landmarks,
})
