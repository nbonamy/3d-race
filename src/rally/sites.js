import { at, barrier, length, halfWidthAt } from '../track.js'
import { arena, junction, root } from './ground.js'
import { rallyEvent } from './event.js'

const meadows = [
  [-40, 56, 0], [457, 571, 1], [739, 845, -1], [1169, 1241, 1], [1461, 1524, -1],
  [1875, 2006, -1], [2037, 2176, -1], [2431, 2528, 1], [2687, 2861, 1],
  [3230, 3314, -1], [3486, 3554, 1], [3651, 3689, -1], [3800, 3912, 0],
  [4175, 4281, 1], [4670, 4785, 1], [5198, 5348, -1], [5540, 5627, -1],
  [5824, 5936, -1], [5960, 6178, 1], [6423, 6617, -1], [6768, 6844, 0],
  [6840, 7211, -1], [7200, 7370, 0], [7412, 7588, 1], [7638, 7890, 0],
]
function open(s, side) {
  return meadows.some(([a, b, k]) => (k === 0 || side === k) && a < s && s < b)
}
// A patchwork of spruce stands, silver birch, logging clearings and small
// farms. Preserve sightlines across the inside of the tighter junctions.
// A private seed keeps positions independent of render detail and weather.
// Drawing and simulation both walk this layout, including in headless races.
export function forestSites(site) {
  let seed = 67
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const stone = (p, radius) => site.rock(p, radius, .65 + .3 * rand(), rand() * Math.PI)
  for (const side of [-1, 1]) {
    for (let s = -42; s < length + 111; s += 2.17 + rand() * 2.8) {
      const clearing = open(s, side), w = halfWidthAt(s)
      const room = barrier(s, side)
      const tall = Math.sin(s * .036 + side * 4) + Math.cos(s * .014)
      for (const row of [0, 1, 2, 3, 4]) {
        const far = row >= 3
        const d = w + [3.77, 9, 17, 33, 65][row] + rand() * [4, 6, 14, 24, 34][row]
        if (d >= room || (clearing && d < (arena(s) || s >= 7650 ? 56 : 33)) || junction(s, side, 11) && d < 29) continue
        if (row === 0 && (rand() < .12 || room < 13 || (s > 6780 && s < 7410))) continue
        const p = root(s, d * side, -.12)
        const h = (far ? 16 : 12) + rand() * (far ? 19 : 10) + 1.6 * tall
        const type = Math.floor(rand() * 3)
        if (!far && row < 2 && rand() < .27 + tall * .088) {
          const green = rand() > .34, radius = .064 + rand() * .079
          site.birch(p, radius, s, h, rand() > .22, row, green)
        } else {
          const spruce = rand() > .43 || !far
          site.fir(p, h, type, spruce, h * (far ? .61 : .307 + rand() * .168))
        }
      }
    }
    for (let s = -45; s < length + 100; s += .94 + .84 * rand()) {
      if (junction(s, side, 5.4) || s > 7660 || arena(s)) continue
      const w = halfWidthAt(s)
      const clearing = open(s, side)
      const h = .217 + rand() ** 2 * .64
      const x = (w + .47 + rand() * .94) * side
      const light = rand() > .64
      const grass = Math.floor(3 * rand())
      site.plant?.(light, root(s, x), grass, h * 2.14, h)
      if (rand() > (clearing ? .27 : .71)) continue
      const d = w + 1.46 + rand() * 3.6
      const bush = rand() < .11 ? 5 : rand() < .64 ? 3 : 4
      const height = bush === 3 ? (clearing ? .58 : .87) + rand() * 1.48 : .45 + rand() * .64
      site.plant?.(light, root(s, d * side), bush, height * 1.77, height)
      if (rand() < .068 && !clearing) stone(root(s, side * (d + .9)), .34 + rand() * .84)
    }
  }
  for (const [s, x] of [[88, -7.2], [2678, 8], [2684, 8.2], [2702, 7.47], [3183, -6.68],
    [3570, 7], [5065, -8.13], [6407, -8.6], [6414, -8.1], [6502, -9], [6523, -8], [6790, 10.1]]) site.stack(s, x)
  for (const [s, x] of [[53, 22], [512, 38], [1216, 17], [1912, -31], [1942, -22], [3824, -38], [5277, -46]])
    site.cabin(s, x)
  for (let s = 1194; s < 1236; s += 1.06) if (s < 1209 || s > 1217) stone(root(s, 5.28, .254), .563)
  site.wires(1912, 2345, -1)
  site.wires(3844, 4160, 1)
  site.wires(5336, 5577, -1)
}

export function finlandObstacles(solids) {
  const { post, box } = solids
  forestSites({
    fir: (p, h) => post(p, h * .011, h),
    birch: (p, radius, s, h) => post(p, radius, h),
    stack: (s, x) => box(root(s, x), at(s).yaw, 1.32, 5.42, .89),
    cabin: (s, x) => box(root(s, x), at(s).yaw + Math.sign(x) * 1.51, 8.86, 6.77, 5.1),
    rock(p, r, scale, angle) {
      // Rounded ends follow the stretched dodecahedron's long axis.
      post(p, r, r * scale)
      for (const a of [-.66 * r, .66 * r])
        post({ x: p.x + a * Math.sin(angle), z: p.z + a * Math.cos(angle), y: p.y }, .76 * r, .81 * r * scale)
    },
    wires(a, end, side) {
      for (let s = a; s <= end; s += 42) post(root(s, side * (halfWidthAt(s) + 4.68)), .126, 7.45)
    },
  })
  rallyEvent(null, solids)
}
