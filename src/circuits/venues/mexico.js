import { spectators } from '../grandstand.js'
import { PlaneGeometry } from 'three'
import map from './mexico.json' with { type: 'json' }
import { edgeBands, event, scarlet, green, white, yellow, terrace, crane, videoWall } from '../gp.js'
import { place, panel, ink, ivory, red, steel, ice } from '../raceway.js'
import { towers } from '../city.js'
const verde = [0.009, 0.187, 0.134, 8],
  copper = [0.58, 0.116, 0.018, 8]
const lerp = (a, b, t) => a.map((n, k) => n + (b[k] - n) * t)

// Match the long sidelines to their rounded returns. The cut between the
// two shorter ends is the narrow run out of the stadium towards Turn 16.
function bowl(b, p) {
  const pts = []
  for (let i = 0; i < 9; i++) {
    const n = i === 0 ? 13 : i === 8 ? 5 : 1
    const inner = (j) => (j === 0 ? p[14] : j === 9 ? p[11] : lerp(p[13], p[12], (j - 1) / 7))
    for (let j = 0; j < n; j++) pts.push([lerp(inner(i), inner(i + 1), j / n), lerp(p[i], p[i + 1], j / n)])
  }
  pts.push([p[11], p[9]])
  for (let i = 1; i < pts.length; i++) {
    function pos(u, t, h) {
      const [x, z] = lerp(lerp(...pts[i - 1], t), lerp(...pts[i], t), u)
      return [x, h, z]
    }
    function edge(t, h, t2, h2, m) {
      b.patch(1, 1, (u, v) => pos(u, v ? t2 : t, v ? h2 : h), m)
    }
    edge(0, -2, 0, 3.8, ink)
    edge(-0.01, 2.7, -0.01, 3.7, copper)
    edge(1, -2, 1, 25, ink)
    edge(0.37, 10, 0.37, 11.9, ink)
    edge(0.368, 10, 0.368, 10.18, ice)
    for (const [a, end, h, H] of [
      [0, 0.37, 3.72, 10.1],
      [0.37, 0.68, 11.8, 18.48],
      [0.68, 1, 18.48, 25.25],
    ]) {
      if (b.trackside) spectators(b, (u, v, y) => pos(u, a + (end - a) * v, h + (H - h) * v + y), false)
      else {
        const g = new PlaneGeometry(1, 1)
        const { position, uv } = g.attributes
        for (let k = 0; k < 4; k++) {
          const u = uv.getX(k),
            v = uv.getY(k)
          position.setXYZ(k, ...pos(u, a + (end - a) * v, h + (H - h) * v))
          uv.setXY(k, 0.505 + 0.49 * u, 0.006 + 0.488 * v)
        }
        g.computeVertexNormals()
        b.emit(g, [1.87, 1.66, 1.43, 31])
      }
      b.rod(pos(0, a, h), pos(0, end, H), 0.22, steel, 0.22, 4)
      if (a === 0 && i % 4 === 0)
        for (let j = 0; j < 3; j++) {
          b.patch(1, 1, (u, v) => pos(0.24 + 0.179 * (j + u), -0.018, 1.14 + 2.6 * v), [verde, ivory, red][j])
        }
      if (i === 1 || i === pts.length - 1) {
        // Painted closing walls and vertical ribs along the stadium exits.
        const tip = i === 1 ? 0 : 1,
          off = tip ? 1.014 : -0.014
        b.patch(1, 1, (u, v) => pos(tip, u ? end : a, v ? (u ? H : h) : -2), ink)
        for (let r = 0; r < 3; r++) {
          const t = a + ((end - a) * r) / 3
          b.rod(pos(tip, t, 0), pos(tip, t, h + ((H - h) * r) / 3), 0.2, steel, 0.24, 5)
        }
        b.patch(
          1,
          1,
          (u, v) => pos(off, u ? end : a, (u ? H : h) - 1.85 + 1.79 * v),
          [verde, ivory, red][a === 0 ? 0 : a < 0.5 ? 1 : 2],
        )
        b.rod(pos(off, a, h + 0.06), pos(off, end, H + 0.06), 0.17, ivory)
      }
    }
    for (const u of [0, 0.5]) b.rod(pos(u, 0, 0), pos(u, 0, 3.1), 0.2, steel, 0.24, 6)
    // Laminated canopy with lit fascia supported on raking trusses.
    const span = (v) => 0.31 + 0.725 * v,
      roof = (v) => 27 + 2.42 * Math.sin(Math.PI * (v + 0.23))
    b.patch(1, 7, (u, v) => pos(u, span(v), roof(v)), [0.217, 0.103, 0.08, 8])
    edge(0.31, roof(0) - 0.59, 0.31, roof(0) + 0.35, copper)
    edge(0.306, roof(0) - 0.42, 0.306, roof(0) - 0.3, ice)
    b.rod(pos(0, 0.99, 24), pos(0, 0.99, 26), 0.23, steel)
    b.rod(pos(0, 1, 24.5), pos(0, 0.39, 28.27), 0.15, ink)
    if (i % 3 === 0) {
      b.rod(pos(0.45, 1, 24), pos(0.45, 1, 33), 0.116, ivory)
      for (const j of [0, 1, 2])
        b.patch(1, 1, (u, v) => pos(0.45 + 0.131 * (j + u), 1, 30.7 + 2.24 * v), [verde, ivory, red][j])
    }
  }
}

function landmarks(b, land, sunny, rotors, water, geography) {
  edgeBands(b, 2756, 2791, -1, [[1, 0.66, 0.018, 29]], 0.19)
  for (const { points } of geography.buildings) bowl(b, points)
  // The podium and screen occupy the former stage end, beside the inlet.
  place(b, 3716, 27, () => {
    b.box(0, 4.88, 0, 9.3, 11.7, 51, ink)
    b.group(-4.76, 6.1, 0, -Math.PI / 2, () => panel(b, 1, 0, 0, 0, 49, 6.5, 8, 2))
    for (let i = 0; i < 3; i++) b.box(-5.1, 10.47, (i - 1) * 17, 1.3, 1.14, 17, [red, ivory, verde][i])
    for (let i = -3; i <= 3; i++) b.box(-5.68, 4, i * 8, 0.58, 9, 0.46, steel)
  })
  videoWall(b, 3716, 19, -Math.PI / 2)
  videoWall(b, 3743, 18.5, -0.52)
  for (const [s, d] of [
    [1177, -48],
    [1586, 52],
    [2046, -68],
    [2258, -75],
    [2958, -47],
    [3542, -54],
    [3774, 78],
    [3848, -130],
    [4107, -52],
  ])
    crane(b, s, d)
  terrace(b, -102, 252, -1, 18, { depth: 22, rise: 14.5, trim: verde, roof: ivory })
  towers(b, land, 385, -175, 1450, 94, 83, 29)
  towers(b, land, -470, 128, 115, 690, 45, 34)
  for (const [a, end, side] of [
    [1075, 1201, -1],
    [1916, 2022, 1],
    [2209, 2308, -1],
    [2872, 2984, -1],
    [3509, 3626, -1],
    [4004, 4122, -1],
  ]) {
    edgeBands(b, a, end, side, [green, white, scarlet], 0.96, 1.72)
  }
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: verde,
  colors: ['#006845', '#fff', '#cd1831'],
  kerbs: [scarlet, white],
  paint: green,
  escapeLine: yellow,
  ground: [1.32, 0.94, 0.46, 21],
  relief: 0.04,
  sky: 'brume',
  sun: (sunny) => [-0.41, sunny ? 0.72 : 0.104, -0.87],
  spacing: 11,
  treeHeight: 18,
  forest(s, side, d, x, z) {
    if ((x < 85 && z < 334) || s < 312 || s > 3350) return 0
    if (d > 90) return 0.43
    if ((s > 970 && s < 1420) || (s > 1740 && s < 2390)) return d > 75 ? 0.49 : 0
    if (s > 2400 && s < 3350) return d > 12 ? 0.94 : 0.3
    return d > 39 ? 0.67 : 0.018
  },
  garages: [[-36, 28, 1]],
  stands: [
    [281, -1, 11, true, 18],
    [466, -1, 7, false, 19],
    [1090, -1, 11, false, 46],
    [1210, 1, 6, false, 34],
    [1302, -1, 8, false, 34],
    [1924, 1, 7, false, 44],
    [2052, -1, 8, false, 48],
    [2169, -1, 9, false, 57],
    [2538, 1, 9, false, 51],
    [2906, -1, 9, false, 43],
    [3525, -1, 8, false, 39],
    [3989, -1, 11, false, 29],
  ],
  bridges: [[23, true], [327], [682], [1024], [1548], [1812], [2332], [2812], [3253], [4093]],
  gantries: [
    [915, 'KESTREL'],
    [1378, 'RAINLINE'],
    [1923, 'RAINLINE'],
    [2469, 'KESTREL'],
    [3166, 'RAINLINE'],
    [3483, 'KESTREL'],
  ],
  fences: [
    [-242, 1354],
    [1380, 2066, 1],
    [2116, 2371],
    [2443, 3246],
    [3357, 3728],
    [3730, 3816, 1],
    [3911, 4042],
  ],
  signs: [
    [-170, 164, -1, verde],
    [-36, 240, 1, ink, 'KESTREL'],
    [218, 557, -1, red],
    [685, 1079, 1, verde],
    [1111, 1202, -1, ink, 'KESTREL'],
    [1284, 1551, -1, verde],
    [1651, 2022, 1, red],
    [2116, 2316, -1, verde],
    [2467, 2672, 1, ink, 'KESTREL'],
    [2781, 2989, -1, verde],
    [3041, 3313, 1, red],
    [3489, 3610, -1, ink, 'KESTREL'],
    [3631, 3760, -1, verde],
    [3774, 3824, 1, red],
    [3852, 3934, 1, ink, 'KESTREL'],
    [3841, 3914, -1, verde],
    [3941, 4099, -1, red],
  ],
  landmarks,
})
