import { at, length, point } from '../track.js'
import {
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
  ribbon,
} from './raceway.js'
import { PlaneGeometry } from 'three'
import { lettering } from '../lettering.js'

function forest(b) {
  // Broadleaf canopies on the edges of the park. Keep the two nearby
  // straights clear of one another and leave sightlines at the pits.
  const samples = Array.from({ length: Math.ceil(length / 10) }, (_, i) => at(i * 10))
  for (const side of sides)
    for (let s = 0; s < length; s += 5.5) {
      if (s < 345 || s > 5435) continue
      const h = 10 + 16 * b.random(),
        shade = 0.49 + 0.46 * b.random()
      const stands =
        s < 685 || Math.abs(s - 1810) < 68 || Math.abs(s - 3590) < 130 || Math.abs(s - 4830) < 96 || s > 5300
      const d = side * ((stands ? 28 : 15) + h * 0.52 + 27 * b.random())
      const { x, y, z } = point(s, d, -1.44)
      if (samples.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < (14 + h * 0.52) ** 2)) continue
      b.cyl(x, y + 0.28 * h, z, 0.29, h * 0.76, [0.088, 0.062, 0.047, 8], 0.125, null, 5)
      for (let j = 0; j < 5; j++) {
        const g = new PlaneGeometry(h * (0.5 + 0.54 * b.random()), h * (j === 4 ? 0.42 : 0.87))
        const uv = g.attributes.uv,
          id = j === 4 ? 12 : j === 0 ? 13 : Math.floor(b.random() * 10)
        for (let n = 0; n < 4; n++) uv.setXY(n, ((id % 8) + uv.getX(n)) / 8, 0.25 + 0.375 * uv.getY(n))
        g.rotateY(at(s).yaw + j * 2.39).translate(
          x + Math.cos(j * 2.4) * 2,
          y + h * (j === 4 ? 0.2 : 0.48 + 0.21 * b.random()),
          z + Math.sin(j * 2.4) * 2,
        )
        b.emit(g, [shade * 0.73, shade * 0.95, shade * 0.63, 25])
      }
    }
}
export function monza(b) {
  b.box(400, -5, -315, 3380, 1, 3450, [0.1, 0.139, 0.043, 8])
  forest(b)
  pits(b, -281, 47, 1)
  stand(b, -333, -1, 50)
  stand(b, 416, -1, 17, false)
  stand(b, 528, 1, 6)
  stand(b, 1780, 1, 6, false)
  stand(b, 3572, 1, 9)
  stand(b, 4776, -1, 9)
  stand(b, 5360, -1, 12, false)
  for (const side of sides)
    for (const [a, z] of [
      [-400, 682],
      [1740, 1911],
      [3510, 3689],
      [4725, 4901],
    ])
      fence(b, a, z, side)
  for (const s of [72, 419, 1580, 2040, 2780, 3420, 4370, 4630, 5320])
    gantry(b, s, s === 72 ? 'MONZA' : s % 3 ? 'KESTREL' : 'RAINLINE', s === 72)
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
    3504,
    0,
    () => {
      b.box(0, 7, 0, 95, 1.79, 11, [0.42, 0.39, 0.33, 8])
      for (const side of sides) b.box(0, 8.35, 5.51 * side, 95, 0.95, 0.27, steel)
      for (const x of [-36, -18, 18, 36]) b.box(x, 2, 0, 2.4, 9, 10, ivory)
      b.box(0, 7.23, 5.6, 24, 2.17, 0.23, ink)
      lettering(b, 'MONZA', 0, 7.16, 5.74, 1.62, ivory)
    },
    0,
    0.35,
  )
  for (const [a, z, side] of [
    [570, 768, -1],
    [1770, 1925, 1],
    [2200, 2310, -1],
    [2530, 2643, -1],
    [3590, 3700, 1],
    [3790, 3930, 1],
    [4790, 5010, -1],
  ]) {
    ribbon(
      b,
      [
        [7.69 * side, 0.019],
        [10.49 * side, 0.019],
      ],
      [0.083, 0.39, 0.22, 29],
      a,
      z,
      1,
    )
    ribbon(
      b,
      [
        [7.71 * side, 0.024],
        [7.97 * side, 0.024],
      ],
      [0.91, 0.86, 0.81, 29],
      a,
      z,
      1,
    )
  }
}
