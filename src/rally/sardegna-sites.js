import { at, barrier, halfWidthAt, length } from '../track.js'
import { place } from './event.js'
import { junction, root } from './ground.js'
import { eventArea, sardegnaEvent } from './sardegna-event.js'

const sides = [-1, 1]
const timber = [.206, .129, .064, 8], wire = [.246, .259, .268, 9]
const plaster = [.784, .639, .436, 8], tile = [.412, .112, .056, 8], shutter = [.027, .072, .069, 8]

function farm(site) {
  place(site, 1820, 22, -1.49, [10.93, 7.87, 5.25], b => {
    b.box(0, .791, 0, 10.93, 5.96, 7.87, plaster)
    for (const k of sides) {
      b.patch(2, 1, (u, v) => [5.465 * k, 3.74 + v * (1.3 - Math.abs(u - .5) * 2.6), 7.87 * (u - .5)], plaster)
      b.box(0, 4.38, k * 2.11, 11.46, .225, 4.55, tile, 0, [k * .317, 0, 0])
      b.box(3.55 * k, 2.2, 3.944, 1.53, 1.719, .1, shutter)
      b.box(3.55 * k, 1.343, 4.044, 1.75, .083, .241, plaster)
      for (const a of sides) b.box(3.55 * k + .391 * a, 2.2, 4.012, .69, 1.51, .07, [.047, .147, .127, 8])
    }
    b.box(0, 1.09, 3.972, 1.65, 2.912, .16, timber)
    b.box(-3.39, 5.08, .51, .72, 1.66, .694, plaster)
    b.box(-3.39, 5.97, .51, .86, .123, .819, tile)
  })
}

// Dry-stone field divisions cross the opening pasture, with gated breaks
// near the road. Trace their tops over the same bank mesh as the wheels.
function stoneWall({ b, solids }, s, side, metres) {
  const end = Math.min(metres, barrier(s, side) - 1)
  let a = root(s, side * 5.78)
  for (let d = 7; d <= end; d += 1.22) {
    const p = root(s, side * d), mid = p.clone().lerp(a, .5)
    const h = .756 + Math.sin(s * .391 + d * .81) * .063
    if (solids) solids.box(mid, at(s).yaw, 1.22, .58, h)
    if (b) {
      b.group(mid.x, mid.y, mid.z, -at(s).yaw, () => {
        const slope = side * Math.atan2(p.y - a.y, 1.22)
        b.box(0, .165, 0, Math.hypot(1.26, p.y - a.y), h + .18, .54, [1.32, 1.28, 1.12, 23], 0, [0, 0, slope])
        for (const k of sides) {
          const tint = .91 + .71 * b.random()
          b.box(.287 * k, h - .09 + .24 * slope * k, 0, .58, .204 + .083 * b.random(), .49,
            [tint * 1.16, tint, tint, 23], 0, [.086, .13 * k, slope + .125 * k])
        }
      })
    }
    a = p
  }
}

function pastureFence({ b, solids }, from, to, side) {
  let prev
  for (let s = from; s <= to; s += 4.52) {
    const p = root(s, side * (halfWidthAt(s) + 1.91 + .167 * Math.sin(s * .068)), .85)
    if (b) b.box(p.x, p.y - .463, p.z, .097, 1.656, .096, timber, 0, [0, s, .056 * Math.sin(s)])
    if (prev && solids) solids.fence(prev, p)
    if (prev && b) for (const h of [-.51, -.18, .153]) {
      b.patch(3, 1, (u, v) => {
        const t = prev.clone().lerp(p, u)
        return [t.x, t.y + h + .022 * v - .246 * u * (1 - u), t.z]
      }, wire)
    }
    prev = p
  }
}

function fields(site) {
  farm(site)
  for (const [s, side, d] of [[530, 1, 59], [530, -1, 83], [660, -1, 62], [745, 1, 45],
    [815, -1, 58], [1114, -1, 47], [1307, -1, 44], [1390, 1, 52], [1550, -1, 49],
    [1790, -1, 68], [2270, -1, 42], [2600, 1, 71], [2750, -1, 43], [3270, 1, 33]]) {
    stoneWall(site, s, side, d)
  }
  for (const [a, z, k] of [[44, 325, -1], [423, 524, 1], [548, 651, -1], [826, 989, -1],
    [1116, 1241, -1], [1320, 1486, 1], [1563, 1742, -1], [1793, 1862, 1], [2576, 2681, 1]]) {
    pastureFence(site, a, z, k)
  }
}

export const grazing = s => s < 1876 || s > 3170 && s < 3710
const forest = (s, side) => (side > 0 && s > 990 && s < 1475) || (s > 1920 && s < 3115) ||
  (s > 3710 && s < 4210) || (s > 4480 && s < 5180)

// One seeded walk places everything solid. The independent detail stream
// can change the look and density of ground cover without moving a tree.
function woodlands({ solids, tree, rock, bush }) {
  let seed = 919
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const side of sides) {
    for (let s = -36; s < length + 111; s += 1.95 + 2.39 * rand()) {
      const room = barrier(s, side), w = halfWidthAt(s)
      const dense = forest(s, side), coast = s > 5770 && side > 0
      const clearing = eventArea(s, side) || junction(s, side, 11)
      const sun = Math.cos(s * .026 + side) + Math.sin(s * .063)
      for (const near of [2.26, 6, 12, 23, 45, 80]) {
        const d = w + near * (1 + .745 * rand())
        if (d + 2 >= room || (clearing && d < 28) || (s > 1804 && s < 1837 && side > 0 && d < 31)) continue
        if (!coast && rand() < (dense ? .14 + .07 * sun : grazing(s) ? .029 : .012)) {
          const h = 3.71 + 3.53 * rand() + (dense ? 1.16 : 0)
          const p = root(s, side * d), radius = .131 + h * .017
          if (solids) solids.post(p, radius, h)
          else tree(p, h, radius, d)
        } else if (rand() < (coast ? .151 : near < 23 ? .043 : .026)) {
          const radius = (.245 + rand() ** 2 * 1.25) * (d > 17 ? 1.69 : .896)
          const p = root(s, side * d), height = radius * (.522 + rand() * .568)
          if (solids) solids.post(p, radius, height)
          else rock(p, radius, height)
        } else if (bush) {
          bush(s, d * side, dense, coast, sun)
        }
      }
    }
  }
}

export function sardegnaSites(site) {
  fields(site)
  woodlands(site)
  sardegnaEvent(site)
}

export function sardegnaObstacles(solids) {
  sardegnaSites({ solids })
}
