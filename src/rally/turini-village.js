import { BoxGeometry } from 'three'
import { at, barrier, circuit, point } from '../track.js'
import { sides, place } from '../circuits/raceway.js'
import { print, hotel } from './turini-event.js'

const timber = [0.11, 0.079, 0.047, 8],
  trim = [0.72, 0.668, 0.51, 9],
  slate = [0.079, 0.09, 0.11, 8]
const plaster = [
  [0.93, 0.89, 0.87],
  [0.94, 0.64, 0.5],
  [0.83, 0.72, 0.69],
  [0.87, 0.58, 0.31],
  [0.74, 0.76, 0.72],
]

// Each facade selects whole bays from the village sheet. Chimneys and
// overhanging pitched roofs carry the silhouette from across the gorge.
function house(b, w, d, storeys, near = false, inn = false) {
  const rand = b.random
  const shade = plaster[Math.floor(rand() * plaster.length)]
  const h = storeys * 2.83,
    attic = Math.min(3.4, 0.195 * w)
  const wall = new BoxGeometry(w, h, d)
  const { uv } = wall.attributes
  const panel = Math.floor(rand() * 4)
  for (let i = 0; i < uv.count; i++) {
    const bays = Math.min(3, Math.max(1, Math.round((i < 8 ? d : w) / 3.2)))
    uv.setXY(
      i,
      (panel + (0.013 + uv.getX(i) * (bays - 0.026)) / 3) / 4,
      0.5 - (1 - uv.getY(i)) * storeys * 0.0996,
    )
  }
  b.emit(wall.translate(0, h / 2, 0), [...shade, 20])
  const foundation = new BoxGeometry(w + 0.12, 18.05, d + 0.12)
  const base = foundation.attributes.uv
  for (let i = 0; i < base.count; i++) {
    base.setXY(i, (base.getX(i) * (i < 8 ? d : w)) / 4.6, (base.getY(i) * 18) / 4.6)
  }
  b.emit(foundation.translate(0, -9, 0), [0.48, 0.46, 0.41, 31])
  const color = inn ? slate : [0.19 + 0.2 * rand(), 0.08 + 0.063 * rand(), 0.045 + 0.03 * rand(), 8]
  const slope = Math.atan2(attic, w / 2)
  const roof = Math.hypot(w / 2, attic)
  for (const side of sides) {
    b.patch(2, 1, (u, v) => [w * (u - 0.5), h + v * (1 - 2 * Math.abs(u - 0.5)) * attic, (side * d) / 2], [
      shade[0] * 0.78,
      shade[1] * 0.65,
      shade[2] * 0.49,
      8,
    ])
    b.box(side * w * 0.25, h + attic * 0.5, 0, roof + 0.56, 0.19, d + 0.86, color, 0, [0, 0, -side * slope])
    if (near) {
      b.box(side * (w * 0.5 + 0.17), h - 0.15, 0, 0.24, 0.21, d + 0.82, timber)
      for (let j = 0; j < 5; j++)
        b.box(side * (w * 0.5 + 0.115), h - 0.31, d * (j / 4 - 0.5), 0.31, 0.28, 0.14, timber)
      for (let j = 1; j < storeys; j++) {
        b.box(0, j * 2.83 + 0.024, side * d * 0.5, w + 0.08, 0.125, 0.23, trim)
        if (inn) {
          b.box(0, j * 2.83 + 0.024, side * (d + 0.85) * 0.5, w + 0.14, 0.175, 0.94, timber)
          for (let k = 0; k < 32; k++)
            b.box(w * (k / 31 - 0.5), j * 2.83 + 0.56, side * (d * 0.5 + 0.91), 0.089, 1, 0.085, timber)
          b.box(0, j * 2.83 + 1.062, side * (d * 0.5 + 0.91), w + 0.18, 0.115, 0.145, timber)
        }
      }
    }
  }
  if (inn) print(b, hotel, 0, h - 0.68, d / 2 + 0.24, Math.min(w - 0.2, 9), 1.04)
  if (near || rand() < 0.4) {
    b.box(-w * 0.26, h + attic * 0.56, d * 0.22, 0.71, 2.38, 0.68, [0.46, 0.32, 0.205, 8])
    b.box(-w * 0.26, h + attic * 0.56 + 1.21, d * 0.22, 0.85, 0.16, 0.84, timber)
  }
}

function belfry(b) {
  b.group(8, 0, 8, 0, () => {
    b.box(0, 12, 0, 5.6, 28, 5.6, [0.85, 0.704, 0.47, 8])
    for (const y of [2, 17.92, 23.61, 26.08]) b.box(0, y, 0, 6.1, 0.39, 6.1, trim)
    for (let i = 0; i < 4; i++)
      b.group(0, 0, 0, Math.PI * 0.5 * i, () => {
        b.box(0, 20.84, 2.825, 2.18, 3.8, 0.12, slate)
        b.cyl(0, 14.7, 2.84, 1.14, 0.085, timber, 1.14, [Math.PI / 2, 0, 0], 18)
        b.cyl(0, 14.7, 2.91, 1.01, 0.082, trim, 1.01, [Math.PI / 2, 0, 0], 18)
        b.box(-0.27, 14.7, 2.98, 0.65, 0.14, 0.08, slate)
        b.box(0, 15.1, 2.98, 0.13, 0.8, 0.08, slate)
      })
    b.cyl(0, 27.23, 0, 3.64, 2.01, [0.32, 0.19, 0.075, 9], 1.38, null, 8)
    b.cyl(0, 28.93, 0, 1.5, 1.6, [0.39, 0.31, 0.095, 9], 0.01, null, 8)
    b.box(0, 30, 0, 0.09, 3.6, 0.09, slate)
    b.box(0, 30.65, 0, 1.8, 0.093, 0.092, slate)
  })
}

function wires(b, start, end, side) {
  let prev
  for (let s = start; s < end; s += 34) {
    const p = point(s, side * (barrier(s, side) + 0.22), 7.6)
    b.cyl(p.x, p.y - 4, p.z, 0.131, 9, timber, 0.088, null, 6)
    b.box(p.x, p.y, p.z, 1.2, 0.102, 0.127, timber, 0, [0, -at(s).yaw, 0])
    if (prev)
      for (const j of sides) {
        let last
        for (let k = 0; k <= 4; k++) {
          const f = k / 4
          const v = prev.clone().lerp(p, f)
          const yaw = at(s - 34 + k * 8.5).yaw
          v.x += j * 0.48 * Math.cos(yaw)
          v.z += j * 0.48 * Math.sin(yaw)
          v.y += 0.083 - 0.58 * Math.sin(Math.PI * f)
          if (last) b.rod(last.toArray(), v.toArray(), 0.018, slate, 0.018, 3)
          last = v
        }
      }
    prev = p
  }
}

export function village(b, map) {
  for (const [x, z, height, w, d, yaw, church] of map.buildings) {
    const near = x > 4900 || (x > 296 && x < 684 && z > -40 && z < 320)
    const floors = church ? 5 : 2 + Math.floor(2.32 * b.random())
    b.group(x, height - circuit.altitude - 1, z, yaw, () => {
      house(b, w, d, floors, near)
      if (church) belfry(b)
    })
  }
  for (const [s, side, n] of [
    [3116, -1, 2],
    [3251, -1, 3],
    [3342, 1, 4],
    [3496, -1, 2],
    [3575, -1, 3],
    [3620, 1, 3],
    [3692, 1, 3],
    [3766, -1, 2],
    [3811, -1, 3],
    [3900, -1, 2],
    [14712, -1, 3],
    [14821, -1, 4],
    [14845, 1, 3],
  ]) {
    const inn = s > 14000
    place(
      b,
      s,
      side * (inn ? 13 : 10.2),
      () => house(b, inn ? 15.6 : 10.4, inn ? 11 : 8, n, true, inn),
      inn ? -0.3 : -0.7,
      -side * Math.PI * 0.5,
    )
  }
  wires(b, 110, 599, -1)
  wires(b, 2979, 3320, 1)
  wires(b, 3500, 3878, -1)
  wires(b, 14661, 14814, 1)
}
