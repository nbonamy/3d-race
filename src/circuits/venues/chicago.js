import { event, videoWall } from '../gp.js'
import { ice, ink, ivory, place, red, sides, steel, warm } from '../raceway.js'
import { dinghy, lakes, waterMaterials } from '../water.js'
import { chicagoSkyline, sign } from './chicago-city.js'
import { fan } from '../../grove.js'
import { barrier, halfWidthAt, point } from '../../track.js'
import { roadHeight } from '../../pavement.js'

const blue = [0.018, 0.21, 0.56, 8]
const navy = [0.012, 0.037, 0.11, 8]
const yellow = [0.85, 0.47, 0.021, 29]
const paint = [0.63, 0.61, 0.54, 29]
const concrete = [0.36, 0.34, 0.337, 8]
const water = [0.51, 0.98, 1.65, 5]
const bronze = [0.061, 0.115, 0.093, 9]
const castIron = [0.048, 0.062, 0.07, 9]
const amber = [1.73, 0.53, 0.047, 5]
const granite = [0.44, 0.368, 0.306, 8]

// Keep street markings on the local road crown, including the two
// approaches to the Columbus / Balbo intersection.
const onRoad = (s, x) => point(s, x, roadHeight(s, x) + 0.009).toArray()
function stripe(b, s, end, x, width, material) {
  b.patch(Math.ceil(width), Math.ceil(end - s),
    (u, v) => onRoad(s + v * (end - s), x + (u - 0.5) * width), material)
}

function intersection(b, s, street, side) {
  const across = halfWidthAt(s) - 0.34
  const pole = side * (barrier(s, side) + 0.94)
  const width = street === 3 ? 5.51 : street === 9 ? 4.88 : 4.09
  place(b, s, 0, () => {
    b.cyl(pole, 3.19, 0, 0.164, 9.4, castIron, 0.101, null, 8)
    b.box(pole, 1.12, 0, 0.43, 2.67, 0.47, castIron)
    b.rod([pole, 6.05, 0], [-side * 3.89, 6.29, 0], 0.13, castIron, 0.06, 8)
    b.rod([pole, 7.68, 0], [side * 2.1, 6.19, 0], 0.053, castIron, 0.038, 6)
    b.box(0, 6.19, 0.16, width + 0.09, 1.07, 0.16, ink)
    sign(b, street, 0, 6.19, 0.261, width, 1.01)
    // Keep signal heads dark during a closed-road event.
    for (const dir of sides) {
      const x = dir * (width / 2 + 0.69)
      b.box(x, 6.14, 0.16, 0.58, 1.55, 0.27, [0.53, 0.31, 0.01, 8])
      b.box(x, 6.14, 0.32, 0.49, 1.45, 0.22, castIron)
      for (let k = -1; k <= 1; k++) {
        b.cyl(x, 6.15 + k * 0.45, 0.49, 0.172, 0.21, ink, 0.172, [Math.PI / 2, 0, 0], 8)
        b.box(x, 6.33 + k * 0.45, 0.56, 0.37, 0.045, 0.33, castIron)
      }
    }
    b.box(pole, 3.18, 0.26, 0.53, 0.58, 0.21, ink)
    b.box(pole, 3.18, 0.39, 0.17, 0.23, 0.04, amber)
  })
  stripe(b, s - 5.4, s - 5.08, 0, across * 2, paint)
  const n = Math.floor(across / 0.55)
  for (let j = 0; j < n; j++) {
    stripe(b, s - 3.47, s + 0.18, across * ((2 * j + 1) / n - 1), 0.44, paint)
  }
}

function streets(b) {
  for (const [s, id, side] of [
    [266, 2, 1], [543, 3, 1], [1222, 4, -1], [1364, 5, 1], [1995, 2, 1], [2302, 6, 1],
    [2454, 9, -1], [2622, 8, 1], [2782, 6, -1], [2938, 7, 1], [3228, 5, -1],
  ]) intersection(b, s, id, side)
  for (const [start, end] of [[333, 531], [2066, 2292], [2990, 3218]]) {
    for (const x of [-0.143, 0.143]) stripe(b, start, end, x, 0.119, yellow)
    for (let s = start + 3; s < end; s += 12)
      b.box(...onRoad(s, 0), 0.092, 0.011, 0.106, [0.93, 0.64, 0.042, 9])
  }
  for (const s of [232, 510, 1186, 1964, 2264, 2419, 2902, 3191]) {
    const side = s === 232 || s === 1964 ? -1 : 1
    const x = side * (halfWidthAt(s) - 1.76)
    stripe(b, s - 1.55, s + 1.32, x, 0.29, paint)
    stripe(b, s + 1.26, s + 1.78, x + 0.25 * side, 0.79, paint)
    b.patch(1, 2, (u, v) => onRoad(s + 1.52 + (2 * v - 1) * (1 - u) * 1.07,
      x + side * (0.62 + 0.79 * u)), paint)
  }
  for (const s of [2164, 2225, 3043, 3105]) {
    const w = 2 * halfWidthAt(s) - 0.42
    stripe(b, s - 0.13, s + 0.13, 0, w, castIron)
    for (const side of sides) stripe(b, s + 0.15 * side, s + 0.15 * side + 0.036, 0, w, steel)
  }
  for (let s = 60; s < 3520; s += 91) {
    const x = (b.random() - 0.5) * 7.65
    const [px, py, pz] = onRoad(s, x)
    b.cyl(px, py - 0.019, pz, 0.375, 0.04, castIron, 0.375, null, 16)
    b.cyl(px, py + 0.002, pz, 0.314, 0.004, [0.13, 0.12, 0.11, 9], 0.314, null, 16)
    for (let i = -2; i <= 2; i++) b.box(px, py + 0.005, pz + 0.079 * i, 0.39, 0.006, 0.032, castIron)
  }
}

// Buckingham Fountain. Three raised bowls feed the scalloped lower pool.
// Keep the 46 m central plume separate from its fixed illuminated base.
function buckingham(b, [x, z, width], rotors) {
  const rim = width / 2
  b.group(x, 0, z, 0, () => {
    b.cyl(0, -2.35, 0, rim + 21, 4.3, concrete, rim + 21, null, 64)
    for (let i = 0; i < 8; i++) {
      b.group(0, 0, 0, Math.PI * i / 4, () => {
        b.box(0, -1.23, 86, 7.5, 1.94, 43, concrete)
        for (const side of sides) {
          for (let j = 0; j < 3; j++) globe(b, 5.1 * side, -0.26, 61 + j * 19)
          b.box(9.4 * side, -0.76, 80, 5.3, 1.93, 26, [0.046, 0.116, 0.042, 21])
        }
      })
    }
    b.patch(1, 96, (u, v) => {
      const a = 2 * Math.PI * v, r = 104 + 6 * u
      return [r * Math.sin(a), -0.293, r * Math.cos(a)]
    }, concrete)
    for (let i = 0; i < 32; i++) {
      b.group(0, 0, 0, Math.PI * (i + 0.5) / 16, () => {
        b.box(0, -0.51, 68.5, 11.6, 1.15, 2.71, [0.121, 0.22, 0.062, 21])
        if (i % 4 === 1 || i % 4 === 2) {
          b.box(0, -0.44, 99.3, 17.9, 1.74, 3.9, [0.116, 0.247, 0.056, 21])
          b.box(0, -0.63, 75.5, 12.68, 1.44, 2.9, [0.147, 0.25, 0.071, 21])
        }
      })
    }
    b.ring(0, -0.19, 0, 54, 0.13, granite, undefined, 64)
    b.cyl(0, 0.14, 0, rim, 0.74, [0.51, 0.31, 0.216, 8], rim, null, 64)
    b.cyl(0, 0.55, 0, rim - 0.7, 0.13, [0.27, 0.67, 1.02, 22], rim - 0.7, null, 64)
    for (let i = 0; i < 4; i++) {
      b.group(0, 0, 0, Math.PI * i / 2, () => {
        b.cyl(0, 0.14, 35, 14.3, 0.74, granite, 14.3, null, 28)
        b.cyl(0, 0.55, 35, 13.6, 0.14, [0.27, 0.67, 1.02, 22], 13.6, null, 28)
      })
    }
    for (let j = 0; j < 3; j++) {
      const r = 12 - j * 3.78, y = 0.68 + j * 2.45
      b.contour(0, y, 0, [[r * 0.76, 0], [r * 0.71, 0.8], [r, 1.79], [r + 0.16, 2.3], [r, 2.45], [0, 2.45]], concrete, 40)
      b.ring(0, y + 2.26, 0, r, 0.23, warm)
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6
        b.group(0, y, 0, a, () => {
          b.tube(Array.from({ length: 5 }, (_, k) => [0, 2.48 + 1.55 * k - 0.54 * k * k, r + k]),
            0.103, water, false, 6)
        })
      }
    }
    for (let i = 0; i < 32; i++) {
      b.group(0, 0, 0, i * Math.PI / 16, () => {
        b.tube(Array.from({ length: 5 }, (_, k) => [0, 0.66 + k * (4 - k) * (i % 4 ? 1.2 : 2.34), 33 - 4.5 * k]),
          0.125, i % 4 ? ice : warm, false, 8)
        b.oval(0, 0.81, 33, 0.6, 0.3, 0.6, warm, null, 8)
      })
    }
  })
  b = b.motion ?? b
  b.group(x, 0, z, 0, () => {
    for (let k = 0; k < 3; k++) {
      const jets = {
        position(time, mat) {
          const s = 0.92 + 0.08 * Math.sin(time * 1.81 + k * 2.4)
          return mat.makeScale(1, s, 1).setPosition(0, 8 * (1 - s), 0)
        },
      }
      rotors.push(jets)
      b.movable(jets, () => {
        // Keep the central jet solid even when the spray drifts to either side.
        if (k === 0) b.rod([0, 8, 0], [0, 46, 0], 0.39, water, 0.18, 8)
        for (let i = 0; i < 14; i++) {
          const a = b.random() * Math.PI * 2, h = 37 - k * 9 + b.random() * 2.8
          const endX = Math.cos(a) * (1.66 + k), endZ = Math.sin(a) * (1.66 + k)
          b.rod([0, 8, 0], [endX, 8 + h, endZ], 0.25, k === 2 ? warm : water, 0.091, 4)
          b.rod([endX, h + 8, endZ], [endX * 1.8, h - 4 + b.random() * 11, endZ * 1.8], 0.103, ice, 0.01, 4)
        }
      })
    }
  })
}

function globe(b, x, y, z) {
  b.cyl(x, y + 1.38, z, 0.129, 5.72, bronze, 0.065, null, 6)
  b.cyl(x, y + 4.24, z, 0.109, 0.24, bronze, 0.31, null, 8)
  b.oval(x, y + 4.59, z, 0.278, 0.403, 0.278, warm, null, 8)
}

// Congress Plaza's two bronze riders face each other across Ida B. Wells.
function equestrian(b, [x, z], side) {
  b.group(x, 1.72, z, side > 0 ? 0 : Math.PI, () => {
    b.box(0, 1.4, 0, 2.67, 6.78, 5.25, granite)
    b.box(0, 0.3, 0, 3.28, 0.59, 5.69, concrete)
    b.box(0, 4.79, 0, 2.94, 0.35, 5.48, concrete)
    const body = (x, y, z, w, h, d, tilt = 0) => b.oval(x, y, z, w, h, d, bronze, [tilt, 0, 0], 10)
    const limb = (a, joint, end, r) => {
      b.rod(a, joint, r * 1.41, bronze, r, 7)
      b.rod(joint, end, r, bronze, r * 0.74, 7)
    }
    body(0, 6.82, 0, 0.67, 0.76, 1.56, 0.21)
    body(0, 7.6, -1.12, 0.45, 1.08, 0.59, -0.33)
    body(0, 8.18, -1.78, 0.33, 0.33, 0.68, -0.47)
    b.tube([[0, 6.81, 1.28], [0, 6.41, 1.85], [0, 5.29, 2.15]], 0.19, bronze, false, 8)
    for (const dir of sides) {
      const a = dir * 0.35
      limb([a, 6.54, 0.81], [a, 5.82, 1.36], [a, 4.95, 1.05 + a], 0.16)
      limb([a, 7.15, -1.03], [a, 6.78, -1.66 - a], [a, 5.91 + a, -1.15 - a], 0.15)
      body(a, 6.79, 0.86, 0.33, 0.57, 0.49)
      limb([a, 7.54, 0.12], [a * 2, 7.14, -0.43], [a * 2, 6.26, -0.08], 0.15)
      b.rod([a / 2, 8.21, -1.48], [a * 0.67, 8.86, -1.63], 0.13, bronze, 0.02, 5)
    }
    body(0, 8.26, 0.14, 0.44, 0.9, 0.38, 0.21)
    body(0, 9.33, 0.36, 0.24, 0.37, 0.32)
    limb([-0.29, 8.84, 0.36], [-0.46, 9, -0.38], [-0.51, 9.22, -1.08], 0.14)
    limb([0.29, 8.84, 0.36], [0.47, 8.94, 1.07], [0.42, 9.41, side > 0 ? 1.64 : 0.32], 0.14)
  })
}

function park(b, geo) {
  // Continue the sidewalks and side streets behind temporary barriers.
  b.group(-326, -0.07, 0, 0.02, () => {
    b.box(0, -0.94, 0, 21, 1.97, 912, concrete)
    b.box(42, -1.09, 8, 67, 2.3, 235, concrete)
    for (let z = -417; z < 417; z += 18) {
      if (Math.abs(z - 300) < 14 || Math.abs(z) < 16 || Math.abs(z + 287) < 16) continue
      globe(b, 7.65, 0, z)
      b.box(5.1, 0.29, z, 1.58, 0.54, 6.3, granite)
      b.box(5.1, 0.86, z, 1.33, 0.81, 5.58, [0.148, 0.26, 0.064, 21])
    }
    for (const [z, w] of [[307, 17], [11, 19], [-282, 14]]) {
      b.box(-267, -1, z, 551, 2.19, w, [0.113, 0.111, 0.108, 8])
      for (let i = 0; i < 11; i++) globe(b, -22 - i * 26, 0.1, z + w * 0.53)
    }
  })
  for (const [i, rider] of geo.riders.entries()) equestrian(b, rider, i ? -1 : 1)
  for (const [x, z] of geo.riders) {
    b.box(x - 15, 0, z, 37, 3.42, 21, concrete)
    for (const dir of sides) globe(b, x + 2.82, 1.7, z + dir * 6.25)
  }
  // The park continues past Jackson Drive to Millennium Park. From the
  // Columbus straight this canopy frames the bottom of the Loop skyline.
  for (let j = 0; j < 5; j++) {
    for (let i = -16; i <= 16; i++) {
      const x = 19 * i + 9 * b.random(), z = -525 - j * 83 - b.random() * 38
      if (Math.abs(x + 16) < 22 || (x < -65 && x > -174 && z > -585)) continue
      const h = 14 + b.random() * 9
      fan(b, Math.floor(10 * b.random()), x, -3.1, z, h * 1.45, h, 0, 0, 0.57 + b.random() * 0.51)
    }
  }
  // Lit hospitality tents sit back from the catch fencing on Columbus.
  for (const [start, side, count] of [[-232, 1, 9], [15, 1, 13], [622, 1, 4], [1519, 1, 6], [3104, 1, 9]]) {
    for (let i = 0; i < count; i++) {
      place(b, start + i * 9, side * 16.56, () => {
        b.box(0, 0.3, 0, 7.72, 4.1, 8.44, navy)
        b.box(0, 2.28, 0, 7.82, 0.26, 8.54, warm)
        b.box(0, 2.66, 0, 8.4, 0.54, 8.63, ivory)
        b.cyl(0, 4.06, 0, 6.1, 2.46, ivory, 0.21, [0, Math.PI / 4, 0], 4)
        for (const k of sides) b.box(-side * 3.94, 1.19, k * 3.88, 0.23, 3.18, 0.19, ivory)
      })
    }
  }
  // Beyond the low stone parapet the pedestrian promenade faces the lake.
  b.group(362, -1.87, 365, 0.018, () => {
    b.box(-5, 0, 0, 8, 0.41, 854, concrete)
    b.box(-1.5, -0.86, 0, 0.95, 3.11, 854, granite)
    for (let i = -10; i <= 10; i++) globe(b, -7, 0, i * 41)
  })
}

function harbor(b, lake) {
  for (let i = 0; i < 49; i++) {
    const x = 432 + b.random() * 382, z = -350 + b.random() * 1200
    if (lake.contains(x, z)) dinghy(b, x, lake.level, z, b.random() * Math.PI, i % 4 ? null : ivory)
  }
  // Taller sails and mast lights remain visible from the racing surface.
  for (let i = 0; i < 10; i++) {
    const x = 405 + 52 * (i % 3), z = 84 * i + b.random() * 35
    if (!lake.contains(x, z)) continue
    b.group(x, lake.level, z, -0.51 + b.random() * 1.2, () => {
      b.oval(0, 0.59, 0, 2.1, 1.18, 8.2, i % 3 ? ivory : navy)
      b.box(0, 1.88, 1.19, 2.7, 1.15, 5.32, ivory)
      b.cyl(0, 12, -0.7, 0.146, 23, steel, 0.078, null, 6)
      b.box(0, 23.55, -0.7, 0.27, 0.26, 0.25, warm)
      for (const dir of sides) {
        b.patch(5, 1, (u, v) => [
          0.69 * (1 - v) * Math.sin(Math.PI * u),
          2.9 + v * (dir > 0 ? 19 : 15),
          -0.7 + dir * (0.25 + 6.6 * u * (1 - v)),
        ], dir > 0 ? ivory : [0.59, 0.65, 0.71, 8])
      }
    })
  }
}

function landmarks(b, land, sunny, rotors, lake, geo) {
  chicagoSkyline(b, geo.buildings)
  buckingham(b, geo.fountain, rotors)
  park(b, geo)
  harbor(b, lake)
  streets(b)
  for (const s of [4, 2205]) {
    place(b, s, 0, () => sign(b, 0, 0, 6.56, 0.265, 2 * (barrier(s, 1) + 1), 2.12))
  }
  videoWall(b, 253, 21, -0.51)
  videoWall(b, 1435, 23, -0.91)
}

export default event({
  title: 'GRANT PARK',
  colors: ['#38b4e1', '#ffffff', '#ee2639'],
  sky: 'twilight',
  far: 2550,
  sun: (sunny) => sunny ? [-1, 0.137, -0.49] : [-1, 0.075, -0.26],
  sunlight: (sunny) => sunny ? [1.73, 1.12, 0.71] : [0.36, 0.235, 0.192],
  haze: (sunny) => sunny
    ? { color: [0.126, 0.145, 0.224], density: 0.00072, sunGlow: 0.15 }
    : { color: [0.046, 0.078, 0.149], density: 0.00112, sunGlow: 0.11 },
  textures: { ...waterMaterials.textures, city: 'chicago-city.png' },
  surfaces: [...waterMaterials.surfaces, { id: 23, texture: 'city', emission: 2.2 }],
  water: (geo) => lakes(geo.water, -3.49, [0.071, 0.252, 0.384, 22]),
  map: { left: -1000, top: -1350, right: 1080, bottom: 1800, gridSize: 2, heights: [0, 0, 0, 0] },
  terrainStep: 17,
  ground: [0.65, 0.66, 0.58, 21],
  verge: [0.16, 0.15, 0.154, 8],
  wall: [0.59, 0.59, 0.57, 8],
  spacing: 9.5,
  treeHeight: 16,
  forest(s, side, room, x, z) {
    if (x < -288 || x > 357 || z > 938 || z < -900) return 0
    if (Math.abs(z) < 78 || Math.abs(z - 300) < 21 || Math.abs(z + 290) < 16) return 0
    // Keep the open view west along Balbo towards the Hilton.
    if (x < -93 && Math.abs(z - 304) < 32) return 0
    if (Math.hypot(x - 143, z) < 117) return 0
    if (x > 198 && z > 811 && z < 925) return 0
    if (x > 306 && z > 315 && z < 775) return 0.017
    if (x > 0 && x < 166 && z < -65 && z > -285) return 0
    if (z < -300 && x < -35) return 0
    if (Math.abs(x) < 42 && z < 270) return 0
    if (x > 34 && z < -122 && z > -241) return 0.48
    return room < 26 ? 0.44 : 0.14
  },
  lanes: [
    [-246, 245, [-3.23, 0, 3.23]], [330, 530, [-3.51, 3.51]], [609, 1200, [-3.63, 0, 3.63]],
    [1283, 1356, [-1.77, 1.77]], [1420, 1991, [-3.6, 0, 3.6]], [2065, 2291, [-3.41, 3.41]],
    [2358, 2457, [-1.64, 1.64]], [2510, 2622, [-1.7, 1.7]], [2675, 2785, [-1.7, 1.7]],
    [2837, 2925, [-1.62, 1.62]], [2995, 3220, [-1.69, 1.69]],
  ],
  continuous: true,
  bracing: true,
  trim: blue,
  stands: [
    [92, -1, 10, true, 11], [162, 1, 7, false, 15],
    [356, 1, 8, false, 12], [446, -1, 6, false, 13], [665, 1, 6, false, 14],
    [1500, -1, 6, false, 15], [1915, -1, 6, false, 19], [2084, -1, 6, false, 13],
    [2361, 1, 7, false, 12], [2846, 1, 6, false, 10], [3129, -1, 6, false, 11], [-97, -1, 6, false, 11],
  ],
  bridges: [[4, true], [402], [2205], [3100]],
  fences: [[0, 3541, 0, 3.53]],
  signs: [
    [-167, 107, 1, navy], [-132, 47, -1, blue, 'KESTREL'], [182, 328, 1, blue], [227, 292, -1, navy],
    [320, 474, -1, blue], [490, 668, -1, navy], [539, 637, 1, yellow, 'KESTREL', ink],
    [766, 948, -1, blue], [1092, 1289, -1, red], [1232, 1350, 1, red], [1357, 1458, -1, navy],
    [1655, 1832, 1, blue], [1945, 2095, 1, navy], [2065, 2230, -1, navy, 'KESTREL'],
    [2240, 2405, -1, blue], [2405, 2500, -1, navy], [2500, 2700, 1, navy],
    [2650, 2810, -1, red], [2852, 2992, -1, navy], [2974, 3104, 1, blue],
    [3137, 3334, -1, red], [3314, 3374, 1, red],
  ],
  landmarks,
})
