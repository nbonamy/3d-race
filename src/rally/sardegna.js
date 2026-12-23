import { BufferAttribute, DodecahedronGeometry, PlaneGeometry } from 'three'
import { vegetation } from '../circuits/alpine.js'
import { fan, limb } from '../grove.js'
import { grid, hardpack, hillside, sand, seaLevel } from '../circuits/argentiera.js'
import layout from '../circuits/layouts/argentiera.json' with { type: 'json' }
import { at, barrier, circuit, halfWidthAt, length } from '../track.js'
import { smooth } from './gravel.js'
import { junction, mix, noise, root } from './ground.js'
import { grazing, sardegnaSites } from './sardegna-sites.js'
import { ground } from './terrain.js'
import { endOf, start } from './limits.js'

function gravelTint(s, x, shade) {
  const soft = sand(s), hard = hardpack(s)
  return [shade * (1.51 + .17 * soft - .22 * hard), shade * (1.29 - .063 * soft + .012 * hard),
    shade * (.85 - soft * .17 + .297 * hard)]
}
function fieldTint(x, y, z) {
  const field = smooth(.43 + .364 * noise(x * .079, z * .091) + .17 * noise(x * .22, z * .28))
  const shore = 1 - smooth((y - seaLevel - 3) / 14)
  return [.51 + field * 1.53 + shore * .599, .623 + field * .456, .879 + field * 2.73 + shore * 2.98]
}
function vergeTint(s, x, r, g, b, p) {
  const shoulder = 1 - smooth((Math.abs(x) - halfWidthAt(s)) / 1.4)
  const dry = (grazing(s) ? .56 : .17) + .36 * noise(s * .124, x * .227)
  const straw = Math.max(.02, dry + .52 * shoulder)
  const near = [r * (1.17 + 2.03 * straw), g * (1.06 + .574 * straw + .92 * shoulder), b * (1.61 + 3.98 * straw)]
  const far = fieldTint(p.x, p.y, p.z)
  const t = smooth((Math.abs(x) - 6) / 14)
  return near.map((color, i) => mix(color, far[i], t))
}
const seaGrid = { x: -5570, z: -1170, cols: 128, rows: 172, dx: 29, dz: 30 }

// Keep the coastline and its normals. Only discard triangles completely
// covered by the water grid, below even the lowest wave.
function trimSeafloor(mesh) {
  const { position } = mesh.attributes
  const { x, z, cols, rows, dx, dz } = seaGrid
  const submerged = new Uint8Array(position.count)
  for (let i = 0; i < position.count; i++) {
    const px = position.getX(i), pz = position.getZ(i)
    if (px >= x && px <= x + cols * dx && pz >= z && pz <= z + rows * dz && position.getY(i) < seaLevel - .1)
      submerged[i] = 1
  }
  const indices = mesh.index.array
  let end = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i], b = indices[i + 1], c = indices[i + 2]
    if (submerged[a] && submerged[b] && submerged[c]) continue
    indices[end++] = a
    indices[end++] = b
    indices[end++] = c
  }
  mesh.setIndex(new BufferAttribute(indices.subarray(0, end), 1))
}

function field(b, mesh, coastal = false) {
  mesh.computeVertexNormals()
  if (coastal) trimSeafloor(mesh)
  b.emit(mesh, [1, 1, 1, 21])
  const { position, pigment } = mesh.attributes
  for (let i = 0; i < position.count; i++) {
    pigment.setXYZ(i, ...fieldTint(position.getX(i), position.getY(i), position.getZ(i)))
  }
}

// Farmland and the headlands across the bay come from a second, coarser
// elevation survey. Both grids have the same origin at the starting line.
function hills(b, banks) {
  const rows = layout.hills.length, cols = layout.hills[0].length
  const mesh = new PlaneGeometry(1, 1, cols - 1, rows - 1)
  const { position } = mesh.attributes
  // Keep the low-resolution triangles below the more detailed driveable
  // banks. At the outer edge the two surveys share the same elevation.
  const range = new Float32Array(position.count).fill(Infinity)
  for (let s = start; s <= endOf(circuit); s += 8) {
    const p = at(s)
    const u = grid.col + p.x / grid.step, v = grid.row + p.z / grid.step
    for (let j = Math.floor(v) - 22; j <= v + 22; j++) for (let i = Math.floor(u) - 22; i <= u + 22; i++) {
      range[j * cols + i] = Math.min(range[j * cols + i], (u - i) ** 2 + (v - j) ** 2)
    }
  }
  const brush = vegetation(b, false, [.786, .892, .738], true)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = (i - grid.col) * grid.step, z = (j - grid.row) * grid.step
    const d = Math.sqrt(range[j * cols + i]) * grid.step
    const height = layout.hills[j][i] + seaLevel - 16 * smooth((51 - d) / 34)
    position.setXYZ(j * cols + i, x, height, z)
    if (d > 159 && d < 403 && height > seaLevel + 4 && noise(x * .19, z * .146) > -.14) {
      for (let k = 0; k < 3; k++) {
        const tx = x + (b.random() - .5) * 21, tz = z + (b.random() - .5) * 21
        const h = 2.26 + b.random() * 3.75
        // The outer hills start more than 150 m from the stage. Keep one
        // clump per survey point on Low, preserving the seeded layout.
        if (b.reduced && k > 0) b.random()
        else brush.plant({ x: tx, y: hillside(tx, tz) - .314, z: tz }, 10 + k, 1.48 * h, h)
      }
    }
  }
  clearBanks(mesh, banks, cols)
  field(b, mesh, true)
  brush.finish()
  // Continue the grass past the mesh ends, under the start paddock and
  // beyond the stop control. No physical changes beyond the play area.
  for (const [s, sign] of [[start, -1], [endOf(circuit), 1]]) {
    const p = at(s)
    const apron = new PlaneGeometry(1, 1, 120, 26)
    const { position, uv } = apron.attributes
    for (let i = 0; i < position.count; i++) {
      const k = (uv.getX(i) * 2 - 1) * sign, t = uv.getY(i)
      const q = root(s, k * barrier(s, k < 0 ? -1 : 1))
      const x = q.x + sign * t * 79 * Math.sin(p.yaw) + k * t * 66 * Math.cos(p.yaw)
      const z = q.z - sign * t * 79 * Math.cos(p.yaw) + k * t * 66 * Math.sin(p.yaw)
      const y = mix(q.y - .03, hillside(x, z), smooth(3 * t + k * k))
      position.setXYZ(i, x, y - 5 * smooth((t - .63) / .37), z)
    }
    field(b, apron)
  }
}

// Fit the hidden parts of the low-resolution mesh under the survey strips.
// At a steep cut or a long cross-section a 20 m triangle can otherwise
// intersect the ground that the wheels are following.
function clearBanks(mesh, banks, cols) {
  const pos = mesh.attributes.position
  function lower(x, y, z) {
    const u = x / grid.step + grid.col, v = z / grid.step + grid.row
    const i = Math.floor(u), j = Math.floor(v)
    let a = u - i, b = v - j, k = j * cols + i, step = 1
    if (a + b > 1) {
      k += cols + 1
      step = -1
      a = 1 - a
      b = 1 - b
    }
    const l = k + step, m = k + step * cols, c = 1 - a - b
    const dy = pos.getY(k) * c + pos.getY(l) * a + pos.getY(m) * b - y
    if (dy < -.72) return
    const scale = (dy + .72) / (a * a + b * b + c * c)
    pos.setY(k, pos.getY(k) - scale * c)
    pos.setY(l, pos.getY(l) - scale * a)
    pos.setY(m, pos.getY(m) - scale * b)
  }
  for (const bank of banks) {
    const { position } = bank.attributes
    const width = bank.parameters.widthSegments + 1
    // Ignore the final vertical skirt, which is already below the surface.
    for (let i = 0; i < position.count; i += width) {
      for (let k = i; k < i + width - 2; k++) {
        const x = position.getX(k), y = position.getY(k), z = position.getZ(k)
        const dx = position.getX(k + 1) - x, dy = position.getY(k + 1) - y, dz = position.getZ(k + 1) - z
        const n = Math.ceil(Math.hypot(dx, dz) / 2.5)
        if (n === 0) continue
        for (let j = 0; j <= n; j++) lower(x + dx * j / n, y + dy * j / n, z + dz * j / n)
      }
    }
  }
}

function rock(b, p, radius, height) {
  const a = b.random() * Math.PI
  const shape = new DodecahedronGeometry(radius)
  shape.scale(1.086, height / radius, .947).rotateY(a).translate(p.x, p.y, p.z)
  const light = .721 + .83 * b.random()
  b.emit(shape, [light * 1.12, light, light * .93, 23])
}

function yacht(b, x, z, heading) {
  b.group(x, seaLevel, z, heading, () => {
    const white = [.94, .943, .93, 8], blue = [.046, .146, .256, 8]
    b.oval(0, .057, 0, 1.53, .88, 5.84, white)
    b.oval(0, .692, -.41, 1.27, .33, 2.73, blue)
    b.cyl(0, 7.6, 0, .076, 15, white, .039, null, 6)
    for (const side of [-1, 1]) b.patch(8, 2, (u, v) => [
      .683 * Math.sin(Math.PI * u) * (1 - v), 1.41 + 13.42 * v, side * (.14 + u * (1 - v) * 4.37),
    ], side < 0 ? white : [.732, .791, .866, 8])
  })
}

// Interpolate the shelf along the western shoreline. Water stays at its
// surveyed level even where the car crests the pass 80 metres above it.
function sea(b) {
  const shelf = [2560, 2561, 2632, 2770, 2788, 2802, 2889, 2959, 2958, 2985, 2971, 2970, 2982, 2900]
  const { cols, rows, dx, dz } = seaGrid
  const water = new PlaneGeometry(1, 1, cols, rows)
  const { position } = water.attributes
  const depth = []
  for (let i = 0; i < position.count; i++) {
    const x = seaGrid.x + (i % (cols + 1)) * dx, z = seaGrid.z + Math.floor(i / (cols + 1)) * dz
    const t = Math.min(shelf.length - 1, Math.max(0, (z - 700) / 100))
    const j = Math.floor(t)
    const d = -x - mix(shelf[j], shelf[j + 1] ?? shelf[j], t - j)
    depth.push(smooth((d - 4 + 56 * noise(x * .18, z * .26)) / 219))
    position.setXYZ(i, x, seaLevel + .067 * noise(x, z), z)
  }
  water.computeVertexNormals()
  b.emit(water, [1, 1, 1, 31])
  for (const [i, d] of depth.entries()) {
    water.attributes.pigment.setXYZ(i, .019 - d * .012, .526 - d * .364, .573 - d * .165)
  }
  for (const [x, z] of [[-2729, 958], [-2989, 1527], [-3023, 1652], [-3065, 1811], [-3048, 1858]]) {
    for (let k = 0; k < 18; k++) {
      const px = x - 14 * b.random(), pz = z + 24 * b.random()
      const r = 1.21 + 4.3 * b.random()
      rock(b, { x: px, y: seaLevel - .276, z: pz }, r, r * (.387 + .577 * b.random()))
      b.oval(px, seaLevel + .054, pz, r * 1.45, .076, r * 1.26, [.407, .648, .655, 31], null, 9)
    }
  }
  yacht(b, -3103, 1337, 1.187)
  yacht(b, -3206, 1703, -.883)
  yacht(b, -3146, 1870, .649)
}

function scrub(b) {
  const rand = b.random
  const straw = vegetation(b, false, [1.19, .98, .83], true)
  const olive = vegetation(b, false, [1.23, 1.07, .82], true)
  const green = vegetation(b, false, [.723, .934, .781], true)
  const sage = vegetation(b, false, [1.375, 1.493, 1.62], true)
  sardegnaSites({
    b,
    rock: (...args) => rock(b, ...args),
    tree(p, h, r, d) {
      // Low, spreading cork oaks with a crooked trunk and an open crown.
      const shade = .557 + .602 * rand(), angle = rand() * 6.28
      const fork = [p.x + .059 * h * Math.cos(angle), p.y + h * (.21 + .138 * rand()), p.z + .049 * h * Math.sin(angle)]
      limb(b, [[p.x, p.y - .54, p.z, r], [p.x, p.y + .135 * h, p.z, .743 * r], [...fork, .687 * r]])
      const count = d < 23 ? 7 : 4
      for (let i = 0; i < count; i++) {
        const a = angle + i * 2.399
        const reach = i === 0 ? .032 : .184 + .23 * rand()
        const x = fork[0] + Math.cos(a) * h * reach, z = fork[2] + Math.sin(a) * h * reach
        const y = p.y + h * (.513 + .116 * rand() - reach * .487)
        limb(b, [[...fork, .433 * r], [mix(fork[0], x, .66), mix(fork[1], y, .49), mix(fork[2], z, .66), .277 * r],
          [x, y + .061 * h, z, .14 * r]])
        const w = h * (.453 + rand() * .312), size = h * (.325 + .146 * rand())
        const tint = shade * (.85 + .34 * rand())
        fan(b, Math.floor(rand() * 10), x, y, z, w, size, a, .184 + .343 * rand(), tint)
        fan(b, Math.floor(rand() * 10), x, y, z, w * .79, size, a + 1.57, rand() * .536 - .268, tint)
      }
    },
    bush(s, x, dense, coast, sun) {
      const far = Math.abs(x) > 31
      if (rand() > (dense ? .97 : grazing(s) ? .44 : .84) - .1 * sun) return
      const h = (coast ? .38 : dense ? 1.2 : .73) * (.44 + 1.21 * rand()) * (far ? 1.84 : 1)
      const leaf = rand() < .39 ? green : rand() < .84 ? olive : sage
      leaf.plant(root(s, x), 10 + Math.floor(4 * rand()), h * (1.42 + rand()), h)
    },
  })
  for (const side of [-1, 1]) for (let s = -42; s < length + 110; s += .601 + .629 * rand()) {
    if (junction(s, side, 4.7) || s < 26 || s > 6940) continue
    const w = halfWidthAt(s)
    const pale = rand() < (grazing(s) ? .84 : .37)
    const h = .217 + .418 * rand() + (pale ? .071 : 0)
    const p = root(s, side * (w + .547 + .851 * rand()))
    const type = 14 + Math.floor(rand() * 2)
    const leaves = pale ? straw : olive
    leaves.plant(p, type, 1.57 * h, h)
    if (rand() < .38) {
      const size = .43 + .714 * rand()
      const leaf = rand() < .5 ? sage : green
      leaf.plant(root(s, side * (w + 1.34 + rand() * 2.16)), rand() > .5 ? 12 : 13, 1.78 * size, size)
    }
  }
  for (const v of [straw, olive, green, sage]) v.finish()
}

export function sardegna(b, sunny) {
  const terrain = ground(b, sunny, { gravelTint, vergeTint })
  hills(b, terrain.banks)
  sea(b)
  scrub(b)
  return terrain
}
