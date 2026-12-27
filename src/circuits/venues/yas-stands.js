import { spectators } from '../grandstand.js'
import { PlaneGeometry } from 'three'
import { at, barrier, point } from '../../track.js'
import { lettering, wrapLettering } from '../../lettering.js'
import { ice, ink, ivory, panel, place, red, sides, steel, warm } from '../raceway.js'

const canvas = [1.73, 1.76, 1.81, 8],
  stone = [0.74, 0.66, 0.53, 8],
  glass = [0.026, 0.081, 0.119, 9],
  teal = [0.013, 0.32, 0.39, 8],
  aqua = [0.042, 1.51, 1.88, 5],
  gold = [0.94, 0.46, 0.052, 8]

// Each bay has its own peaked fabric membrane. The leading edge is
// scalloped in plan as well as in elevation between the tips of the ribs.
function canopy(b, p, height, depth) {
  const cloth = (u, v, dy = 0) => {
    const scallop = 4 * u * (1 - u)
    const peak = Math.max(0, 1 - Math.hypot(u - 0.5, v - 0.5) * 2)
    return p(
      u,
      -4.4 + (depth + 6.8) * v + scallop * (2.9 - 4.1 * v),
      height - 1.3 * v - 0.86 * scallop + 6.4 * peak ** 2 + dy,
    )
  }
  b.patch(8, 8, cloth, canvas)
  b.patch(8, 1, (u, v) => cloth(u, 0, -0.19 * v), ivory)
  b.patch(8, 1, (u, v) => cloth(u * 0.75 + 0.125, 0, -0.21 - 0.095 * v), ice)
  const hub = p(0.5, depth * 0.62, height - 2.7)
  b.rod(hub, cloth(0.5, 0.5, 2.8), 0.18, ivory, 0.056, 6)
  for (const u of [0, 1]) {
    b.rod(hub, cloth(u, 0), 0.235, ivory, 0.162, 5)
    b.rod(hub, cloth(u, 1), 0.19, ivory, 0.124, 5)
  }
  b.rod(p(0, depth * 0.72, height - 2.6), cloth(0, 0), 0.21, ivory, 0.135, 5)
  b.rod(p(0.5, depth * 0.62, height - 11), hub, 0.37, stone, 0.29, 6)
  b.rod(p(0, depth * 0.72, height - 11), cloth(0, 0.72), 0.36, ivory, 0.22, 6)
}

// Cross sections run from the front row towards the back. The two edges
// of a bay may diverge around the North hairpin and West escape road.
function straight(s, d) {
  const { x, y, z } = point(s, d)
  const { yaw } = at(s)
  return [x, y, z, Math.sign(d) * Math.cos(yaw), Math.sign(d) * Math.sin(yaw)]
}

function arc(x, y, z, radius, from, to, n) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / n) * Math.PI) / 180
    const dx = Math.cos(angle),
      dz = Math.sin(angle)
    return [x + radius * dx, y, z + radius * dz, dx, dz]
  })
}

function line(a, end, n) {
  return Array.from({ length: n + 1 }, (_, i) => a.map((v, j) => v + ((end[j] - v) * i) / n))
}

// Keep the window and spectator atlas cells upright on the sloping tiers.
function tier(b, p, front, bottom, back, top, crowd) {
  if (b.trackside && crowd) {
    spectators(b, (u, v, h) => p(u, front + (back - front) * v, bottom + (top - bottom) * v + h), true)
    return
  }
  const g = new PlaneGeometry(1, 1)
  const { position, uv } = g.attributes
  const rows = crowd ? Math.min(12, Math.round((back - front) * 1.2)) : Math.round((top - bottom) / 4)
  const step = 0.5 / (crowd ? 12 : 8)
  const offset = Math.floor(b.random() * ((crowd ? 12 : 8) - rows + 1))
  for (let i = 0; i < 4; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    position.setXYZ(i, ...p(u, front + (back - front) * v, bottom + (top - bottom) * v))
    uv.setXY(i, (crowd ? 0.505 : 0.005) + 0.49 * u, 0.005 + step * offset + (step * rows - 0.01) * v)
  }
  g.computeVertexNormals()
  b.emit(g, crowd ? [1.67, 1.65, 1.53, 31] : [1.13, 1.04, 0.85, 31])
}

function grandstand(b, edges, kind) {
  const main = kind === 'main',
    support = kind === 'marina'
  const base = support ? 8.6 : 4.2
  for (let i = 0; i < edges.length - 1; i++) {
    const a = edges[i],
      end = edges[i + 1]
    const p = (u, d, h) => [
      (a[0] + d * a[3]) * (1 - u) + (end[0] + d * end[3]) * u,
      a[1] + (end[1] - a[1]) * u + h,
      (a[2] + d * a[4]) * (1 - u) + (end[2] + d * end[4]) * u,
    ]
    const wall = (d, lo, hi, mat) => b.patch(1, 1, (u, v) => p(u, d, lo + (hi - lo) * v), mat)
    const seats = (d, y, depth, rise) => {
      tier(b, p, d, y, d + depth, y + rise, true)
      b.rod(p(0, d, y + 0.1), p(0, d + depth, y + rise + 0.1), 0.24, stone, 0.24, 4)
      wall(d - 0.09, y + 0.43, y + 0.52, steel)
    }
    // At Turn 6 the escape road passes through the lower floor.
    const tunnel = kind === 'west' && i === 3
    if (tunnel) {
      b.patch(1, 1, (u, v) => p(u, v * 23, 0), ink)
      b.patch(1, 1, (u, v) => p(u, v * 23, 5.3), steel)
      for (const side of [0, 1]) {
        b.patch(1, 1, (u, v) => p(side, u * 23, 5.3 * v), steel)
        b.rod(p(side, 0, 4.8), p(side, 23, 4.8), 0.115, warm, 0.115, 4)
      }
      wall(0, 5.3, 6.4, stone)
      wall(-0.02, 5.35, 5.47, aqua)
      tier(b, p, 0, 6.4, 0, 9.5, false)
      wall(0, 9.5, 10.1, stone)
      b.patch(1, 1, (u, v) => p(u, v * 10, 10.1), stone)
    } else if (support) {
      wall(0, -4, 4.9, stone)
      const width = Math.hypot(end[0] - a[0], end[2] - a[2]) / 3
      const yaw = Math.atan2(a[2] - end[2], end[0] - a[0])
      for (let j = 0; j < 3; j++)
        b.group(...p((j + 0.5) / 3, -0.07, 0), yaw, () => garage(b, width, j ? teal : ink, j === 0))
      tier(b, p, 0, 4.9, -0.5, base, false)
      wall(-0.57, base - 0.51, base + 0.1, ivory)
      seats(0, base, 10, 5.6)
      seats(10, base + 5.6, 10, 5.6)
    } else {
      wall(0, -5, base, stone)
      seats(0, base, 10, 5.9)
    }
    if (main) {
      // Cantilevered hospitality boxes overlook the lower seats on the grid.
      tier(b, p, 10, 10.1, 10, 19.8, false)
      b.patch(1, 1, (u, v) => p(u, 10 + v * 10, 19.8), ivory)
      for (const h of [11.4, 15.6]) {
        wall(6.7, h - 0.77, h, ivory)
        b.patch(1, 1, (u, v) => p(u, 6.7 + 3.3 * v, h - 0.77), stone)
        seats(6.7, h, 3.3, 1.67)
        wall(6.65, h - 0.86, h - 0.77, warm)
      }
    } else if (!support) {
      wall(8.7, 9.3, 12.02, ink)
      seats(8.7, 12.02, 11.3, 7.78)
    }
    if (!support && i % 3 === 1) {
      const d = main ? 6.63 : 8.63
      const y = main ? 15.1 : 11.05
      wall(d, y - 0.63, y + 0.63, teal)
      wrapLettering(
        b,
        i % 2 ? 'RAINLINE' : 'KESTREL',
        (u, v) => p(0.27 + u * 0.46, d - 0.04, y + v - 0.5),
        ice,
        1,
        1,
      )
    }
    wall(20, tunnel ? 5.3 : -5, 20, steel)
    wall(20, 19.8, 21, stone)
    wall(20, 21, 21.12, aqua)
    for (const u of [0, 1]) {
      if (u ? i !== edges.length - 2 : i !== 0) continue
      if (support) b.patch(1, 1, (t, v) => p(u, t * 20, -5 + v * (13.6 + t * 11.2)), stone)
      else {
        b.patch(1, 1, (t, v) => p(u, t * 10, -5 + v * (9.2 + t * 5.9)), stone)
        b.patch(1, 1, (t, v) => p(u, 10 + 10 * t, -5 + v * (main ? 24.8 : 17.92 + t * 6.88)), stone)
        if (!main) b.patch(1, 1, (t, v) => p(u, 8.7 + 1.3 * t, 9.3 + v * (2.72 + 0.9 * t)), stone)
      }
    }
    canopy(b, p, 25.3, 22)
  }
}

function apron(b, start, end, width) {
  for (const [d, size, h, mat] of [
    [0, width, 0, [0.21, 0.213, 0.223, 8]],
    [1.2, 0.15, 0.012, ivory],
    [4.1, 0.15, 0.012, ivory],
  ]) {
    b.patch(
      1,
      Math.ceil((end - start) / 4),
      (u, v) => {
        const s = start + (end - start) * v
        return point(s, d ? barrier(s, 1) + d + u * size : u ? width : barrier(s, 1), h).toArray()
      },
      mat,
    )
  }
}

function garage(b, width, livery, shutter) {
  b.box(0, 2.07, 0.15, width - 0.48, 4.2, 0.3, glass)
  b.box(0, 4.49, 0.49, width, 0.92, 0.94, livery)
  b.box(0, 3.97, 0.61, width - 0.87, 0.149, 0.25, ice)
  const strip = (y, h, mat) => b.patch(1, 1, (u, v) => [(width - 1.06) * (u - 0.5), y + h * v, 0.35], mat)
  if (shutter) {
    strip(0, 2.1, steel)
    strip(2.64, 1.2, steel)
    strip(2.58, 0.06, ivory)
  } else {
    strip(2.88, 0.41, livery)
    strip(3.3, 0.09, warm)
  }
  for (const sign of sides) {
    b.box(sign * (width / 2 - 0.18), 2, 0.38, 0.33, 4.12, 0.64, ivory)
    b.box(sign * (width / 2 - 0.52), 2.3, 0.32, 0.11, 3.27, 0.12, livery)
  }
}

function pits(b) {
  apron(b, -174, 218, 28)
  for (let i = 0; i < 23; i++) {
    const paint = [teal, ink, red, gold, glass][Math.floor(i / 2) % 5]
    place(
      b,
      -142.5 + 15 * i,
      25,
      () => {
        b.box(0, 6.5, -12.6, 15.09, 17.6, 25.2, stone)
        for (const x of [-3.75, 3.75]) b.group(x, 0, 0, 0, () => garage(b, 7.5, paint, i % 4 === 3 && x > 0))
        lettering(b, i % 2 ? 'RAINLINE' : 'KESTREL', 0, 4.48, 1.01, 0.58, ice)
        for (const h of [5.1, 9.04, 12.98]) {
          const d = h === 9.04 ? 3.14 : 2.6
          b.box(0, h, d * 0.5, 15, 0.33, d, ivory)
          b.box(0, h - 0.14, d, 14.93, 0.125, 0.16, h === 9.04 ? aqua : warm)
          panel(b, 2, 0, h + 1.98, 0.11, 15, 3.6, 6, 1, [1.33, 1.26, 1.12])
          b.box(0, h + 1.04, d, 15, 0.081, 0.089, steel)
          for (const x of [-7.36, -2.45, 2.45, 7.36]) b.box(x, h + 2.01, d - 0.22, 0.14, 3.94, 0.17, ivory)
        }
        b.box(0, 16.9, -11.2, 15.04, 0.43, 28.1, ivory)
        b.box(0, 16.69, 2.85, 15, 0.165, 0.15, ice)
        if (i % 5 === 2) {
          b.box(0, 11.13, 3.57, 8.6, 4.89, 0.48, ink)
          panel(b, 3, 0, 11.13, 3.83, 8.24, 4.57, 8, 6, [0.57, 0.7, 0.83])
          b.patch(1, 1, (u, v) => [8.14 * (u - 0.5), 10.61 + v, 3.9], [2.4, 2.4, 2.4, 20])
          b.box(0, 8.76, 3.81, 8.54, 0.13, 0.15, aqua)
        }
        canopy(b, (u, d, h) => [15 * (u - 0.5), h, -d], 20.8, 23.5)
      },
      0,
      -Math.PI / 2,
    )
  }
  // Race control and the timing room at pit exit.
  place(b, 204, 35, () => {
    b.box(0, 8.5, 0, 19.97, 22, 18, stone)
    for (const h of [5.1, 9.04, 12.98, 16.92, 20.86]) {
      b.box(-1.5, h - 1.82, 0, 23.2, 3.61, 18.4, glass)
      b.box(-1.5, h, 0, 24.7, 0.35, 18.9, ivory)
      b.box(-13.88, h - 0.14, 0, 0.09, 0.13, 18.9, aqua)
      b.group(-13.12, h - 1.98, 0, -Math.PI / 2, () => panel(b, 2, 0, 0, 0, 18.32, 3.54, 7, 1))
    }
    for (const z of [-8, 0, 8]) b.cyl(0, 24.55, z, 0.087, 7.48, steel, 0.058, null, 6)
    b.box(0, 28.25, 0, 0.24, 0.26, 0.24, [3, 0.013, 0.003, 5])
  })
}

export function stands(b) {
  pits(b)
  grandstand(b, line(straight(-150, -18), straight(210, -19), 18), 'main')

  const north = arc(-8, 0.8, -972, 74, 180, 360, 10)
  grandstand(
    b,
    [
      ...line(straight(1441, 32), north[0], 5).slice(0, -1),
      ...north,
      ...line(north.at(-1), straight(1192, 34), 6).slice(1),
    ],
    'north',
  )

  const west = arc(-412, 1, 174, 22, 120, 198, 2)
  grandstand(
    b,
    [
      ...line([-346, 1.2, 241, -0.5, 0.866], west[0], 4).slice(0, -1),
      ...west,
      ...line(west.at(-1), straight(2373, 42), 9).slice(1),
    ],
    'west',
  )

  apron(b, 2876, 3160, 32)
  grandstand(b, line(straight(3146, 29), straight(2890, 29), 13), 'marina')

  // The straight South stand continues past the turn-in for the banked
  // corner. A constant track offset would bend the building into the runoff.
  grandstand(b, line([380, 1.6, 821, -0.41, 0.912], [175, 2.6, 728, -0.41, 0.912], 11), 'south')
}
