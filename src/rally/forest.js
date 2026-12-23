import { DodecahedronGeometry } from 'three'
import { at, length, halfWidthAt } from '../track.js'
import { vegetation } from '../circuits/alpine.js'
import { root } from './ground.js'
import { forestSites } from './sites.js'

const sides = [-1, 1]
const bark = [.107, .061, .031, 8], birch = [.39, .361, .325, 8], timber = [.516, .331, .146, 8]
const wood = [.338, .042, .022, 8], trim = [.895, .855, .77, 9], slate = [.052, .058, .061, 8]
function rock(b, p, radius, scale, angle) {
  const shape = new DodecahedronGeometry(radius)
  shape.scale(1.09, scale, 1.53)
    .rotateY(angle).translate(p.x, p.y, p.z)
  const tint = .45 + b.random() * .37
  b.emit(shape, [tint * 1.22, tint * 1.17, tint, 23])
}
function stack(b, s, x) {
  const rand = b.random
  const p = root(s, x)
  b.group(p.x, p.y, p.z, -at(s).yaw, () => {
    for (let k = 0; k < 4; k++) for (let j = 0; j < 5 - k; j++) {
      const px = .265 * (j - 2 + k * .5), py = k * .217 + .104
      const r = .119 + .021 * rand(), cut = 2.4 + rand() * .42
      b.cyl(px, py, 0, r, 2 * cut, bark, r, [Math.PI / 2, 0, 0], 7)
      for (const sign of sides) b.cyl(px, py, sign * cut, r * .88, .024, timber, r * .88, [Math.PI / 2, 0, 0], 7)
    }
  })
}
function cabin(b, s, x, shade) {
  const p = root(s, x)
  b.group(p.x, p.y, p.z, -at(s).yaw - Math.sign(x) * 1.51, () => {
    b.box(0, .86, 0, 8.86, 4.38, 6.77, shade)
    b.box(1.78, 4.72, .72, .73, 2.27, .73, wood)
    for (const side of sides) {
      // Triangular gables meet the pitched roof without breaking through it.
      b.patch(2, 1, (u, v) => [8.86 * (u - .5), 3.03 + v * (2.065 - Math.abs(u - .5) * 4.13), side * 3.38], shade)
      b.box(side * 2.5, 3.889, 0, 5.616, .226, 7.61, slate, 0, [0, 0, -side * .465])
      b.box(side * 4.352, .94, 3.381, .164, 4.2, .125, trim)
      b.box(side * 2.81, 1.65, 3.402, 1.656, 1.633, .061, trim)
      for (const j of sides) b.box(side * 2.81 + .362 * j, 1.65, 3.446, .641, 1.4, .041, [.044, .079, .139, 9])
    }
    b.box(0, 1.072, 3.391, 1.4, 2.45, .114, trim)
    b.box(0, 1.042, 3.495, 1.24, 2.25, .156, bark)
  })
}
function wires(b, a, end, side) {
  let prev
  for (let s = a; s <= end; s += 42) {
    const p = root(s, (halfWidthAt(s) + 4.68) * side)
    b.cyl(p.x, p.y + 3.42, p.z, .126, 8.06, bark, .086, null, 6)
    b.box(p.x, p.y + 7.04, p.z, 1.73, .146, .12, slate, 0, [0, -at(s).yaw, 0])
    for (const x of [-.67, .67]) {
      const tip = (i) => root(i, side * (halfWidthAt(i) + 4.68) + x, 7.26)
      const t = tip(s)
      b.cyl(t.x, t.y - .13, t.z, .059, .31, slate, .059, null, 6)
      if (prev) {
        const first = tip(prev)
        const pts = Array.from({length: 9}, (_, k) => {
          const v = k / 8, p = first.clone().lerp(t, v)
          return [p.x, p.y - 2.86 * v * (1 - v), p.z]
        })
        b.tube(pts, .015, [.023, .019, .016, 8], false, 8)
      }
    }
    prev = s
  }
}

export function forest(b) {
  const rand = b.random
  const spruce = vegetation(b, true, [.81, .942, .845])
  const pine = vegetation(b, true, [.54, .631, .631])
  const green = vegetation(b, false, [.628, .921, .658])
  const light = vegetation(b, false, [.93, 1.275, .806])
  forestSites({
    rock: (...args) => rock(b, ...args),
    stack: (s, x) => stack(b, s, x),
    cabin: (s, x) => cabin(b, s, x, s === 1912 ? timber : wood),
    wires: (...args) => wires(b, ...args),
    plant: (pale, ...args) => (pale ? light : green).plant(...args),
    fir: (p, h, type, bright, w) => (bright ? spruce : pine).plant(p, type, w, h),
    birch(p, r, s, h, pale, row, bright) {
      const leaf = bright ? green : light
      const lean = Math.sin(s * 5.91) * .041
      const stem = y => [p.x + lean * y, p.y + y, p.z + y * .026 * Math.cos(s)]
      b.rod(stem(-.61), stem(.72 * h), r, pale ? birch : bark, .034, 5)
      if (pale && row === 0) {
        b.rod(stem(-.48), stem(.86 + 3 * r), r * 1.05, bark, r * .98, 5)
        for (let j = 0; j < 3; j++) {
          const y = 1.4 + j * 1.06 + .47 * Math.sin(s + j)
          const radius = r - (r - .034) * y / (.72 * h)
          b.rod(stem(y), stem(y + .034 + .028 * j), radius, bark, radius, 5)
        }
      }
      for (let i = 0; i < 4; i++) {
        const a = i * 2.4, w = h * (.35 - .034 * i)
        const x = p.x + Math.sin(a) * w * .165, z = p.z + Math.cos(a) * w * .165
        leaf.plant({x, z, y: p.y + (.33 + i * .109) * h}, 3, w, w * (1.22 + rand() * .45))
      }
    },
  })
  // Keep the horizon wooded beyond the flying finish and start paddock.
  for (const end of [-1, 1]) for (let row = 0; row < 2; row++) {
    for (let x = -105; x < 105; x += 2.11 + 2.72 * rand()) {
      const s = end > 0 ? length + 107 + 9 * row : -43 - 7 * row
      const p = root(s + end * 6 * rand(), x, -1.35)
      const h = 12 + 13 * rand() + row * 8
      const trees = rand() < .72 ? spruce : pine
      trees.plant(p, Math.floor(rand() * 3), h * .55, h)
    }
  }
  for (const batch of [spruce, pine, green, light]) batch.finish()
}
