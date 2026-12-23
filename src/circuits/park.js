import { at, length, point, barrier, escapeAt } from '../track.js'
import { runoffs } from './monza.js'
import { apronEdge, apronWidth } from '../pavement.js'
import {
  boards,
  ink,
  steel,
  ivory,
  red,
  markers,
  gantry,
  stand,
  pits,
  place,
  sides,
  fence,
} from './raceway.js'
import { fan } from '../grove.js'
import { lettering } from '../lettering.js'

// Tribune 6/8 at Rettifilo, 9/10 at Roggia, 34 outside Lesmo,
// 12–18 at Ascari and 21–26 from the back straight to the pit complex.
// The last field is the setback of the bottom row from the centreline.
const terraces = [
  [-338, -1, 21, true, 14],
  [-82, -1, 13, true, 14],
  [87, -1, 10, false, 14],
  [304, -1, 8, false, 15],
  [427, -1, 10, false, 15],
  [572, -1, 4, false, 24],
  [320, 1, 17, false, 15],
  [525, 1, 6, false, 18],
  [687, 1, 6, false, 30],
  [797, -1, 5, false, 20],
  [1610, 1, 11, false, 16],
  [1772, 1, 6, false, 27],
  [1984, 1, 9, false, 26],
  [2120, -1, 4, false, 37],
  [2190, 1, 7, false, 17],
  [3080, 1, 8, false, 18],
  [3470, 1, 8, false, 17],
  [3590, 1, 6, false, 30],
  [3890, -1, 14, false, 16],
  [3980, 1, 9, false, 28],
  [4380, -1, 19, false, 15],
  [4620, -1, 7, false, 14],
  [4730, -1, 9, false, 45],
  [4590, 1, 13, false, 16],
  [5120, 1, 19, false, 16],
  [5250, -1, 16, false, 16],
]
function forest(b) {
  const samples = Array.from({ length: Math.ceil(length / 10) }, (_, i) => ({
    ...at(i * 10),
    limit: Math.max(barrier(i * 10, 1), barrier(i * 10, -1)),
  }))
  for (const side of sides)
    for (let s = 295; s < 5480; s += 4.5) {
      // The tree line comes right down to the rails on the run to Serraglio.
      const avenue = s > 2800 && s < 3500
      const h = (avenue ? 17 : 10) + 13 * b.random()
      const shade = 0.62 + 0.68 * b.random()
      const stand = terraces.find(([a, sign, n]) => side === sign && s > a - 18 && s < a + 12 * n + 12)
      const edge = stand ? stand[4] + 13 : barrier(s, side)
      const d = edge + 0.48 * h + (avenue ? 8 : 26) * b.random()
      const { x, y, z } = point(s, side * d, -1.1)
      if (samples.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (p.limit + 2 + h * 0.54) ** 2)) continue
      b.cyl(x, y + 0.28 * h, z, 0.29, h * 0.76, [0.088, 0.062, 0.047, 8], 0.125, null, 5)
      for (let j = 0; j < 5; j++) {
        const shrub = j === 4
        const w = h * (0.54 + 0.43 * b.random())
        const id = shrub ? 12 : Math.floor(b.random() * 10)
        fan(
          b,
          id,
          x + Math.cos(j * 2.4) * 1.4,
          y + (shrub ? 0 : h * 0.14 * b.random()),
          z + Math.sin(j * 2.4) * 1.4,
          w,
          h * (shrub ? 0.39 : 0.94),
          -at(s).yaw + j * 2.39,
          0,
          shade,
        )
      }
    }
}

// The farther tree line closes the gaps below the crowns behind the gravel.
function understory(b) {
  for (const [side, a, , , z, width] of runoffs)
    for (let s = a; s < z; s += 5) {
      if (s < 665 || (s > 1770 && s < 1870) || Math.abs(at(s).curve) > 0.012) continue
      const p = point(s, side * (width + 19 + b.random() * 9), -3)
      for (let j = 0; j < 2; j++)
        fan(
          b,
          12 + j,
          p.x,
          p.y,
          p.z,
          21,
          15 + b.random() * 9,
          -at(s).yaw + 1.4 + j * 0.91,
          0,
          0.73 + b.random() * 0.49,
        )
    }
}

const gravel = [0.63, 0.536, 0.42, 0]
const tarmac = [0.137, 0.134, 0.13, 26]
const green = [0.013, 0.36, 0.151, 29]
const yellow = [1, 0.65, 0.012, 29]

// Clip paint to the back of the local kerb and the front of the rail.
function band(b, side, from, to, bounds, height, surface) {
  b.patch(1, to - from, (u, v) => {
    const s = from + (to - from) * v
    const l = apronEdge(s, side), r = barrier(s, side)
    const x = Math.max(l, Math.min(r, bounds(s, l, r)[u]))
    return point(s, side * x, height).toArray()
  }, surface)
}

function traps(b) {
  for (const [side, a, , , z, , kind, pavedUntil = a] of runoffs) {
    const full = (s, l, r) => [l, r]
    if (pavedUntil > a) band(b, side, a, pavedUntil, full, 0.003, tarmac)
    band(b, side, pavedUntil, z, full, 0.003, kind ? gravel : tarmac)
    if (kind === 'gravel-edge') continue
    const width = apronWidth(a)
    band(b, side, a + 8, z - 8, (s, l) => [l, l + 0.39], 0.012, ivory)
    band(b, side, a + 8, z - 8, (s, l) => [l + 0.39, l + width], 0.012, green)
    if (a === 4690)
      band(b, side, 4740, 5170, (s, l) => [l + width, l + 5.64], 0.013, [0.78, 0.075, 0.036, 29])
    if (!kind)
      for (let s = a + 35; s < z - 29; s += 6)
        b.patch(1, 2, (u, v) => {
          const t = s + u * 5 + v * 1.1
          return point(t, side * (apronEdge(t, side) + 1.64 + u * 5), 0.016).toArray()
        }, ivory)
  }
}

function chicanes(b) {
  for (const [side, start, end] of [[-1, 568, 806], [1, 1770, 1990]]) {
    const escape = escapeAt(start, side)
    const lane = (s) => escape.lane(s, escape.edge(s), escape.across(s))
    // Rettifilo has a grass island, Roggia has a gravel bed between the
    // racing surface and the escape road. Both rejoin past the second apex.
    if (side > 0) band(b, side, 1844, 1916, (s, l) => [l, lane(s)[0]], 0.003, gravel)
    band(b, side, start, end, lane, 0.004, tarmac)
    band(b, side, start, end, (s) => [lane(s)[1] - 0.18, lane(s)[1]], 0.014, ivory)
    const line = (s) => [lane(s)[0] + 0.32, lane(s)[0] + 0.58]
    if (side > 0) {
      band(b, side, 1847, 1952, line, 0.015, yellow)
      // Painted yellow roundel at the change of direction.
      place(b, 1878, line(1878)[1], () => b.cyl(0, 0.034, 0, 0.56, 0.06, yellow, 0.46, null, 18))
    } else {
      band(b, side, 632, 759, line, 0.015, ivory)
      // Four staggered rows of low, soft markers leave a slalom route.
      for (const [i, s] of [666, 685, 703, 721].entries()) {
        const edge = lane(s)[i % 2]
        const sign = i % 2 ? -1 : 1
        place(b, s, -edge, () => {
          for (let j = 0; j < 8; j++)
            b.box(-sign * (j + 0.5) * 0.84, 0.064, 0, 0.83, 0.12, 0.85,
              i % 2 ? (j % 2 ? red : ivory) : (j % 2 ? yellow : ink))
        }, 0, at(s).yaw - escape.direction(s))
      }
    }
  }
}

function signage(b) {
  const yellow = [1, 0.72, 0.01, 8],
    blue = [0.012, 0.086, 0.37, 8],
    green = [0.012, 0.32, 0.19, 8],
    wine = [0.25, 0.018, 0.065, 8]
  for (const side of sides) {
    for (const [a, z] of [
      [-566, 2690],
      [3030, 3290],
      [3460, 5210],
    ])
      fence(b, a, z, side, 4.1)
    for (const [a, z, color, name] of [
      [-255, 597, yellow, 'MONZA'],
      [620, 765, ink, 'KESTREL'],
      [820, 1200, blue, 'RAINLINE'],
      [1250, 1620, green, 'MONZA'],
      [1710, 1908, ink, 'KESTREL'],
      [1970, 2350, wine, 'RAINLINE'],
      [2450, 2610, blue, 'MONZA'],
      [3600, 3835, ink, 'KESTREL'],
      [4780, 5110, ink, 'MONZA'],
      [5240, 5510, wine, 'RAINLINE'],
    ])
      boards(b, a, z, side, color, name, color === yellow ? red : ivory)
  }
  boards(b, 3010, 3290, -1, blue, 'RAINLINE')
  for (const s of [72, 419, 1580, 2040, 2780, 3460, 4170, 4630, 5320])
    gantry(b, s, s === 72 ? 'MONZA' : s % 3 ? 'KESTREL' : 'RAINLINE', s === 72)
  // Timing tower on the left beyond the central grandstand.
  place(b, 241, -16, () => {
    b.box(0, 10, 0, 3.8, 20, 3.8, ink)
    for (let i = 0; i < 12; i++) {
      b.box(0, 7 + i, 1.92, 3.7, 0.08, 0.04, steel)
      b.box(-1.18, 7.44 + i, 1.93, 0.84, 0.35, 0.035, i % 3 ? ivory : red)
      b.box(0.53, 7.44 + i, 1.93, 1.77, 0.24, 0.035, ivory)
    }
    b.box(0, 20, 0, 4.8, 2, 4.8, red)
    lettering(b, 'MONZA', 0, 20, 2.42, 0.78, ivory)
  })
}
export function monza(b) {
  b.box(400, -5, -315, 3380, 1, 3450, [0.1, 0.139, 0.043, 8])
  forest(b)
  understory(b)
  traps(b)
  chicanes(b)
  pits(b, -281, 47, 1)
  for (const row of terraces) stand(b, ...row)
  signage(b)
  // Tricolours draped over the pit balconies.
  for (let s = -278; s < 260; s += 24)
    place(
      b,
      s,
      13.15,
      () => {
        b.box(0, 8.48, 0, 8.85, 0.13, 0.14, steel)
        const colours = [[0.018, 0.43, 0.15, 8], ivory, red]
        for (let i = 0; i < 3; i++)
          b.patch(
            9,
            4,
            (u, v) => {
              const x = (i + u - 1.5) * 2.65
              return [x, 8.42 - v * (1.9 + 0.3 * Math.cos(0.51 * x)), 0.15 + v * 0.17 * Math.cos(3.84 * x)]
            },
            colours[i],
          )
      },
      0,
      -Math.PI / 2,
    )
  markers(b)
  // The preserved high-speed oval crosses the straight before Ascari.
  place(
    b,
    3294,
    0,
    () => {
      // The old banking sits on grass embankments either side of the underpass.
      for (const side of sides) {
        b.box(side * 32, 2.3, 0, 39, 7, 30, [0.16, 0.22, 0.07, 0])
        b.box(side * 12.2, 2, 0, 1.25, 8, 24, steel)
        b.box(side * 12, 2.5, 0, 0.86, 6, 23, [0.03, 0.185, 0.09, 8])
        b.box(0, 7.7, 11.9 * side, 98, 0.92, 0.3, steel)
      }
      b.box(0, 6.42, 0, 98, 1.8, 24, [0.42, 0.39, 0.33, 8])
      b.box(0, 6.84, 12.2, 38, 2.42, 0.55, [0.015, 0.099, 0.41, 8])
      for (const x of [-11, 0, 11]) lettering(b, 'MONZA', x, 6.84, 12.5, 1.63, ivory)
    },
    0,
    0.08,
  )
}
