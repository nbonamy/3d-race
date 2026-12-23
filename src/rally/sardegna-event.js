import { at, halfWidthAt, length } from '../track.js'
import { board, fans, feather, fence, place } from './event.js'
import { signs } from './signs.js'

const sides = [-1, 1]
const navy = [.009, .019, .042, 8], steel = [.28, .32, .36, 9], blue = [.008, .107, .283, 8]
const white = [.95, .96, .98, 8], green = [.007, .372, .081, 8], red = [.847, .017, .042, 8]

// Spectator zone 11 occupies the strip of land between the last hairpin
// in the descent to Porto Palmas and the timing beam on the return road.
const spectators = [
  [1, -8, 24], [17, 8, 12], [757, 8, 12], [1523, 10, 14], [1881, 9, 11],
  [1974, -10, 18], [2254, 8, 12], [3742, 9, 16], [4230, -9, 17], [4333, 9, 14],
  [4398, -9, 31], [4425, -10, 19], [4781, 9, 12], [5379, 9, 19], [5652, -9, 11],
  [5894, 8, 17], [5955, 9, 16], [6918, -9, 27], [6947, -9, 39], [6987, -9, 17],
]
export const eventArea = (s, side) => s < 45 || s > 6910 || spectators.some(([a, x, n]) =>
  Math.sign(x) === side && s > a - 7 && s < a + n * .8 + 7)

function flag(site, s, x) {
  place(site, s, x, 0, [.094, .094, 5.85], b => {
    b.cyl(0, 2.71, 0, .047, 6.26, steel, .027, null, 7)
    for (const [k, color] of [green, white, red].entries()) {
      b.patch(5, 2, (u, v) => {
        const d = (u + k) / 3
        return [d * 2.96, 3.92 + v * 1.91 - .13 * d, .326 * Math.sin(d * 7.79 + v * .821)]
      }, color)
    }
  })
}

function timing(site) {
  for (const side of sides) {
    // Freestanding timing towers support the start gate. The open span
    // stays clear at the finish so the second pass remains in sight.
    const color = side < 0 ? green : red
    place(site, 5.8, 4.45 * side, 0, [1.32, 1.54, 5.08], b => {
      b.box(0, .147, 0, 1.32, .794, 1.54, navy)
      b.box(0, 2.72, 0, 1.03, 4.92, 1.15, white)
      b.box(0, 2.15, 0, 1.058, 2.96, 1.173, color)
      board(b, signs.clock, 0, 1.29, .6, .854, .785)
      for (let i = 0; i < 4; i++) b.box(0, 3.75 + i * .153, 0, 1.058, .085, 1.176, color)
    })
    for (const s of [13, 23, 33]) feather(site, s, side)
    for (const s of [6920, 6938, 6952, 6971, 6988]) feather(site, s, side, true, 1.68)
    place(site, length, side * 5.21, 0, [1.18, .77, 3.29], b => {
      b.box(0, 1.31, 0, 1.18, 3.96, .77, navy)
      b.box(0, 1.24, 0, 1.2, 1.264, .788, color)
      board(b, signs.stop, 0, 2.54, .397, 1.06, 1.01)
    })
  }
  place(site, 5.8, 0, 0, null, b => {
    b.box(0, 4.746, 0, 10.1, 1.193, 1.27, navy)
    board(b, signs.start, 0, 4.746, .644, 10.074, 1.171)
  })
}

function hairpin(site, s, turn) {
  const x = -turn * (halfWidthAt(s) + 2.58)
  const yaw = at(s).yaw - at(s - 9).yaw
  place(site, s, x, yaw, [2.67, .126, 1.32], b => {
    for (const k of sides) {
      b.box(k * .77, .44, 0, .098, 1.33, .124, steel)
      board(b, signs.turn, k * .659, .881, .072, 1.31, .895, turn < 0)
    }
  })
}

export function sardegnaEvent(site) {
  timing(site)
  for (const [apex, turn] of [[1898, 1], [1986, 1], [2095, -1], [3755, -1], [4257, 1],
    [4340, -1], [4414, 1], [4782, -1], [4868, 1], [5394, -1], [5656, 1], [5901, -1], [5962, -1]]) {
    hairpin(site, apex, turn)
  }
  for (const [s, x, n] of spectators) {
    const side = Math.sign(x)
    fence(site, s - 3.4, s + n * .8 + 3.2, x - side * 1.64)
    fans(site, s, x, n)
    flag(site, s, x + 1.05 * side)
    if (n >= 15) {
      for (let j = 0; j < Math.floor(n / 5); j++) {
        const d = s + j * 4.07
        // Do not block the corner arrows at the access roads.
        if (d < 6900 && Math.abs(at(d).curve) > .035) continue
        place(site, d, x - side * 2.03, -side * 1.42, [4.08, .104, .941], b => {
          b.box(0, .428, 0, 4.074, 1.018, .101, navy)
          board(b, j % 3 === 1 ? signs.stage : signs.rail, 0, .455, .056, 4.068, .91)
        })
      }
    }
  }
}
