import { BufferGeometry, Float32BufferAttribute, PlaneGeometry } from 'three'
import { length, point } from './track.js'

// Open tapered limbs share rings at the elbows.
export function limb(b, path) {
  const pos = [],
    idx = []
  for (const [x, y, z, r] of path) {
    const start = pos.length / 3
    for (let j = 0; j < 5; j++) {
      const a = (j * 2 * Math.PI) / 5
      pos.push(x + r * Math.cos(a), y, z + r * Math.sin(a))
      const u = start + j,
        v = start + ((j + 1) % 5)
      if (start) idx.push(u - 5, u, v, v, v - 5, u - 5)
    }
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(pos, 3))
  geo.setIndex(idx)
  const emit = () => b.emit(geo, [0.087, 0.059, 0.041, 8])
  if (path[0][3] < .16 && b.section) b.section(1, emit)
  else emit()
}

export function fan(b, id, x, y, z, w, h, rot, pitch, shade) {
  const g = new PlaneGeometry(w, h)
  const uv = g.attributes.uv
  for (let n = 0; n < 4; n++)
    uv.setXY(n, ((id % 8) + uv.getX(n)) / 8, 1 - 0.375 * (Math.floor(id / 8) + 1 - uv.getY(n)))
  g.translate(0, h / 2, 0)
    .rotateX(pitch)
    .rotateY(rot)
    .translate(x, y, z)
  b.emit(g, [shade, shade, shade * 0.95, 25])
}

export function grove(b) {
  const rand = b.random
  function plant(i, d, h, type) {
    const { x, y, z } = point(i, d, -0.002 * d * d - 0.36)
    const shade = 0.5 + rand() * 0.63,
      rot = rand() * Math.PI
    if (type === 'pine') {
      if (i < 110 && d < 0) h *= 0.76
      const lean = (rand() - 0.5) * 0.17,
        fork = 0.3 + rand() * 0.27
      const cx = x + h * lean,
        cy = y + fork * h,
        cz = z + h * 0.04
      limb(b, [
        [x, y - 0.35, z, h * 0.026],
        [x + h * lean * 0.32, y + h * 0.24, z, h * 0.019],
        [cx, cy, cz, h * 0.015],
        [cx + 0.04 * h, y + 0.74 * h, z, h * 0.007],
      ])
      const spread = 0.18 + 0.235 * rand(),
        count = 6 + Math.floor(rand() * 5)
      for (let k = 0; k < count; k++) {
        const a = k * 2.4 + rot,
          dx = Math.sin(a) * h,
          dz = Math.cos(a) * h
        const reach = k === 0 ? 0.025 : spread * (0.47 + rand() * 0.53)
        const endY = y + h * (0.604 + 0.143 * rand() - 0.34 * reach)
        const ex = cx + reach * dx,
          ez = cz + reach * dz
        const elbow = reach * (0.45 + 0.32 * rand())
        limb(b, [
          [cx, cy, cz, h * 0.011],
          [cx + elbow * dx, cy + (endY - cy) * 0.58, cz + elbow * dz, h * 0.007],
          [ex, endY + 0.088 * h, ez, h * 0.003],
        ])
        const w = h * (0.255 + 0.31 * rand()),
          height = h * (0.22 + 0.16 * rand())
        const tint = shade * (0.77 + 0.37 * rand())
        fan(b, Math.floor(rand() * 10), ex, endY, ez, w, height, a, 0.12 + rand() * 0.48, tint)
        fan(
          b,
          Math.floor(rand() * 10),
          ex,
          endY,
          ez,
          w * 0.91,
          height * 0.96,
          a + 1.57,
          rand() * 0.72 - 0.36,
          tint * 0.85,
        )
      }
    } else {
      const cypress = type === 'cypress'
      if (cypress && d < 0 && i < 155) h *= 0.44
      const w = cypress ? h * (0.12 + rand() * 0.092) : h * 1.64
      for (let k = 0; k < 3; k++)
        fan(
          b,
          (cypress ? 10 : 12) + (k % 2),
          x,
          y,
          z,
          w,
          h,
          rot + (k * Math.PI) / 3,
          (rand() - 0.5) * (cypress ? 0.09 : 0.49),
          shade,
        )
    }
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < length; i += 19) {
      if (rand() < 0.38 + 0.35 * Math.sin(i * 0.027 + side)) continue
      const type = rand() < 0.26 ? 'cypress' : 'pine',
        d = 20 + rand() * 24
      const count = 1 + Math.floor(rand() * 5)
      for (let j = 0; j < count; j++)
        plant(i + j * (type === 'pine' ? 9 : 3.7), side * (d + rand() * 9), 7 + rand() * 10, type)
    }
    for (let i = 0; i < length; i += 4) {
      if (rand() < 0.29 + 0.28 * Math.sin(0.066 * i + side)) continue
      plant(i, side * (15 + rand() * 28), 1.3 + rand() * 5.4, 'scrub')
    }
    for (let i = 0; i < length; i += 0.75) {
      const d = side * (8.3 + rand() * 2.2)
      const { x, y, z } = point(i, d, -0.064)
      fan(
        b,
        14 + Math.floor(rand() * 2),
        x,
        y,
        z,
        0.35 + 0.6 * rand(),
        0.11 + 0.18 * rand(),
        rand() * Math.PI,
        0,
        0.62 + rand() * 0.56,
      )
    }
  }
}
