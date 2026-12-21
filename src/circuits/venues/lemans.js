import map from './lemans.json' with { type: 'json' }
import { event, terrace, yellow } from '../gp.js'
import { place, panel, ink, ivory, steel } from '../raceway.js'

const blue = [0.018, 0.12, 0.62, 29], roof = [0.28, 0.11, 0.06, 8]

function landmarks(b) {
  // The tyre-shaped footbridge after the Dunlop chicane.
  place(b, 850, 0, () => {
    b.box(0, 6.8, 0, 31, 1.1, 4.2, ivory)
    for (const x of [-15, 15]) b.box(x, 3.1, 0, 1, 7.5, 4.4, steel)
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 32, c = (i + 1) * Math.PI / 32
      for (const z of [-1.6, 1.6]) {
        b.rod([13 * Math.cos(a), 5 + 13 * Math.sin(a), z],
          [13 * Math.cos(c), 5 + 13 * Math.sin(c), z], 1.9, ink, 1.9, 6)
        b.rod([13 * Math.cos(a), 5 + 13 * Math.sin(a), z + Math.sign(z) * 1.83],
          [13 * Math.cos(c), 5 + 13 * Math.sin(c), z + Math.sign(z) * 1.83], 0.17, yellow, 0.17, 4)
      }
    }
  })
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
  map, kerbs: [blue, yellow], colors: ['#174bce', '#fff', '#e33233'],
  terrainStep: 26, spacing: 21, treeHeight: 16,
  ground: [0.59, 0.69, 0.43, 21], verge: [0.31, 0.42, 0.14, 21],
  sun: sunny => sunny ? [-0.5, 0.72, 0.36] : [-0.4, 0.18, 0.8],
  forest(s, side, distance, x, z) {
    if (s !== undefined && (s < 1200 || s > 12900)) return distance > 140 ? 0.2 : 0
    if (s > 2100 && s < 7650) return distance > 15 && distance < 95 ? 0.57 : 0.12
    if (s > 7900 && s < 12900) return distance > 9 ? 0.8 : 0
    return Math.sin(x * 0.003) + Math.cos(z * 0.002) > 0.5 ? 0.5 : 0.15
  },
  lanes: [[2070, 3740, [-2.7, 2.7]], [4220, 5730, [-2.7, 2.7]], [6200, 7330, [-2.7, 2.7]], [7980, 9410, [0]]],
  stands: [[670, -1, 8, false, 36], [1280, -1, 8, false, 35], [7520, -1, 8, false, 40],
    [9690, 1, 7, false, 40], [13010, -1, 10, true, 36]],
  bridges: [[8, true], [13200]],
  fences: [[-200, 1500], [1700, 1900], [7480, 7810], [9580, 10160], [11000, 13400]],
  signs: [[-150, 350, -1, blue], [650, 950, 1, ink], [13080, 13400, -1, blue]],
  landmarks,
})
