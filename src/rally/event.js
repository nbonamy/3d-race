import { PlaneGeometry } from 'three'
import { at, halfWidthAt, length } from '../track.js'
import { root } from './ground.js'
import { signs } from './signs.js'

const sides = [-1, 1]
const blue = [.012, .073, .433, 8], white = [.97, .983, 1, 8], dark = [.012, .019, .042, 8]
const red = [.795, .018, .035, 8], steel = [.28, .295, .314, 9], timber = [.229, .131, .072, 8]
const orange = [1, .128, .008, 8], yellow = [.98, .75, .016, 8]

export { board, place, feather, fence, fans }

function board(b, source, x, y, z, w, h, flip = false, rotation = 0) {
  const [a, t, width, height] = source
  const mesh = new PlaneGeometry(w, h)
  const { uv } = mesh.attributes
  for (let k = 0; k < uv.count; k++) {
    const u = flip ? 1 - uv.getX(k) : uv.getX(k)
    uv.setXY(k, (a + 3 + u * (width - 6)) / 2048, 1 - (t + 3 + (1 - uv.getY(k)) * (height - 6)) / 1024)
  }
  b.emit(mesh.rotateZ(rotation).translate(x, y, z), [1, 1, 1, 22])
}
// Both passes use identical world transforms. Headless runs visit the
// solids without allocating the meshes, signs, or decorative details.
function place({ b, solids }, s, x, yaw, size, build) {
  const p = root(s, x), axis = at(s).yaw - yaw
  if (b) b.group(p.x, p.y, p.z, -axis, () => build(b))
  else if (size) solids.box(p, axis, ...size)
}
function feather(site, s, side, finish = false, setback = 1.24) {
  place(site, s, side * (halfWidthAt(s) + setback), -side * .39, [.066, .066, 4.1], b => {
    b.cyl(0, 1.95, 0, .033, 4.3, steel, .014, null, 6)
    b.rod([0, 4.08, 0], [side * .613, 3.981, .01], .018, dark)
    board(b, finish ? signs.fin : signs.flag, side * .297, 2.393, .024, 3.197, .596, false, Math.PI * .5)
  })
}
function banner(site, s, x) {
  place(site, s, x, 0, [.096, .096, 5.63], b => {
    b.cyl(0, 2.738, 0, .048, 5.79, steel, .028, null, 6)
    const cloth = (u, v) => [u * 2.86, 5.61 - 1.731 * v - .11 * u, .236 * Math.sin(u * 7.9 + v * .627)]
    for (const [a, end, mat] of [[0, .364, white], [.364, .64, blue], [.64, 1, white]]) {
      for (const [l, r] of [[0, .278], [.278, .442], [.442, 1]]) {
        b.patch(5, 2, (u, v) => cloth(l + u * (r - l), a + v * (end - a)), l === .278 ? blue : mat)
      }
    }
  })
}
function fence({ b, solids }, a, end, x) {
  const n = Math.ceil((end - a) / 4.4)
  let prev
  for (let i = 0; i <= n; i++) {
    const s = a + (end - a) * i / n
    const p = root(s, x + Math.sin(s * .53) * .104, .795)
    b?.box(p.x, p.y - .48, p.z, .065, 1.25, .055, timber)
    if (prev && solids) solids.fence(prev, p)
    if (prev && b) {
      for (const h of [0, -.39]) {
        b.patch(6, 1, (u, v) => {
          const t = prev.clone().lerp(p, u)
          return [t.x, t.y + h + .078 * v - .148 * u * (1 - u), t.z]
        }, h === 0 ? orange : red)
      }
    }
    prev = p
  }
}
function fans({ b, solids, ground = root }, s, x, count) {
  let seed = s
  const position = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const rand = b?.random
  const colors = [blue, white, dark, red, yellow, [.067, .198, .471, 8], [.16, .37, .168, 8]]
  for (let i = 0; i < count; i++) {
    const p = ground(s + i * .79 + position() * .28, x + Math.sign(x) * (position() * 1.58 + (i % 2)))
    if (solids) {
      solids.post(p, .22, 1.82)
      continue
    }
    const h = 1.58 + rand() * .34
    const shirt = colors[Math.floor(rand() * colors.length)]
    const skin = rand() > .31 ? [.62, .391, .241, 8] : [.322, .161, .09, 8]
    // Give small groups different poses, colours and sightlines. Local +Z
    // faces oncoming cars, so legs and raised arms follow the road heading.
    const facing = -at(s + i * .79).yaw - Math.sign(x) * (.61 + rand() * .82)
    b.group(p.x, p.y, p.z, facing, () => {
      const hat = i % 4 ? dark : red
      b.patch(7, 4, (u, v) => {
        const radius = [.17, .157, .182, .212, .099][Math.round(4 * v)]
        return [Math.sin(u * 6.283) * radius, (.394 + .42 * v) * h, Math.cos(u * 6.283) * radius * .77]
      }, shirt)
      b.oval(0, .878 * h, 0, .106, .153, .119, skin, null, 6)
      b.cyl(0, .927 * h, 0, .129, .108, hat, .088, null, 7)
      if (i % 3) b.box(0, .905 * h, .108, .179, .018, .133, hat)
      for (const k of sides) {
        b.rod([k * .133, -.156, k * .086], [k * .082, .437 * h, 0], .065, dark, .094, 5)
        const raised = i % 6 === 2 || rand() < .133
        const elbow = [k * (raised ? .331 : .236), (raised ? .896 : .593) * h, .047]
        b.rod([k * .154, .742 * h, .002], elbow, .083, shirt, .055, 5)
        b.rod(elbow, [k * (raised ? .392 : .18), (raised ? 1.074 : .451) * h, .114], .051, skin, .038, 5)
      }
    })
  }
}

function directions(site, s, turn) {
  const outside = -turn
  for (const side of sides) {
    // Orange panel before a road junction, double arrow on the outside.
    const d = s - 87
    place(site, d, side * (halfWidthAt(d) + .923), 0, [.49, .064, 1.17], b => {
      b.box(0, .463, 0, .048, 1.126, .044, timber)
      board(b, signs.turn, 0, .956, .032, .49, .424, turn < 0)
    })
  }
  const x = outside * (halfWidthAt(s) + 2.196)
  place(site, s, x, outside * -.11, [4.873, .115, 1.47], b => {
    for (const k of sides) {
      b.box(k * 1.39, .648, 0, .106, 1.631, .106, timber)
      board(b, signs.turn, k * .624, 1.02, .087, 1.247, .899, turn < 0)
    }
    b.box(0, .532, 0, 4.873, .16, .115, orange)
    b.box(0, .845, 0, 4.873, .113, .115, white)
  })
  fence(site, s - 25, s - 4, outside * 5.972)
  fence(site, s + 5, s + 32, outside * 6.535)
  feather(site, s - 16, outside, false, 2.98)
}

export function rallyEvent(b, solids) {
  const site = { b, solids }
  if (solids) for (const side of sides) solids.box(root(5.5, side * 4.09), at(5.5).yaw, 1.214, 1.16, 5)
  place(site, 5.5, 0, 0, null, b => {
    for (const side of sides) {
      b.cyl(side * 4.095, 1.965, 0, .478, 5.85, dark, .478, null, 12)
      b.cyl(side * 4.095, 1.724, 0, .487, 2.646, blue, .487, null, 12)
      b.cyl(side * 4.095, 3.55, 0, .491, .147, white, .49, null, 12)
      b.box(side * 4.09, -.113, 0, 1.214, .967, 1.16, dark)
      b.oval(side * 4.095, 4.875, 0, .481, .474, .481, dark)
      board(b, signs.clock, side * 4.07, 1.545, .51, .816, .782)
    }
    b.box(0, 4.821, 0, 8.216, 1.052, .975, dark)
    board(b, signs.start, 0, 4.83, .494, 8.086, 1.037)
  })
  for (const side of sides) {
    for (const s of [13, 23, 36]) feather(site, s, side)
    for (const s of [7702, 7720, 7749, 7760, 7773]) feather(site, s, side, true, 2.1)
    fence(site, -6.6, 46, side * 6.44)
    fence(site, 7684, 7816, side * 8.41)
    place(site, length, side * 5.357, 0, [.971, .621, 3.31], b => {
      b.box(0, 1.424, 0, .971, 3.776, .621, blue)
      board(b, signs.stop, 0, 2.749, .32, .91, .923)
    })
    for (const s of [5856, 6012, 6093, 7704]) {
      place(site, s, side * (halfWidthAt(s) + 1.234), 0, [.634, .065, 1.35], b => {
        b.box(0, .438, 0, .064, 1.166, .058, timber)
        board(b, signs.crest, 0, 1.061, .041, .634, .578)
      })
    }
    for (let i = 0; i < 12; i++) {
      const s = 7720 + (i + 1) * 5
      place(site, s, side * (halfWidthAt(s) + .685), -side * .294, [.917, .081, 1.18], b => {
        b.box(0, .462, 0, .064, 1.158, .058, timber)
        board(b, [(i % 6) * 256, 574 + Math.floor(i / 6) * 224, 256, 224], 0, .767, .055, .917, .823)
      })
    }
  }
  for (const [s, turn] of [[730, 1], [1550, 1], [2390, -1], [3830, 1], [6510, 1], [6800, 1]]) directions(site, s, turn)
  for (const [s, x, n] of [[2, -8, 16], [19, 8, 19], [713, -9, 13], [1542, -9, 18],
    [2395, 10, 11], [3835, -12, 16], [5836, -8, 34], [5895, -10, 16], [6012, 10, 37],
    [6090, 12, 28], [6507, -13, 18], [6831, -11, 12], [7255, 12, 26], [7315, 10, 26],
    [7700, -11, 39], [7727, 12, 45], [7752, -11, 33]]) {
    if (s > 84 && s < 7650) fence(site, s - 3.6, s + n * .8 + 4, x - Math.sign(x) * 1.618)
    fans(site, s, x, n)
    banner(site, s, x + .976 * Math.sign(x))
    for (let j = 0; j < Math.floor(n / 5); j++)
      place(site, s + j * 4.104, x - Math.sign(x) * 2.067, -Math.sign(x) * 1.45, [4.106, .09, .946], b => {
        b.box(0, .475, 0, 4.106, .941, .082, dark)
        board(b, j % 3 === 1 ? signs.stage : signs.rail, 0, .481, .045, 4.093, .918)
      })
  }
}
