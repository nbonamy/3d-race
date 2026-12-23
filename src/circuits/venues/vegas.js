import map from './vegas.json' with { type: 'json' }
import { event, white, videoWall } from '../gp.js'
import { place, panel, ink, steel, ivory, warm, ice, sides, red } from '../raceway.js'
import { lakes, waterMaterials } from '../water.js'
import { tower, skyline } from '../city.js'
import { palm } from '../harbour.js'
import { observationWheel } from '../wheel.js'
import { Matrix4 } from 'three'

const purple = [0.128, 0.014, 0.254, 8],
  cerise = [0.68, 0.016, 0.144, 29],
  violet = [0.38, 0.068, 2.77, 5],
  cherry = [2.6, 0.035, 0.416, 5],
  blue = [0.12, 0.8, 2.75, 5],
  gold = [2.21, 1.02, 0.16, 5]

// The display moves across the surface. Its plinth stays fixed at the
// centre of the round footprint inside the loop from Turns 5 to 9.
function sphere(b, rotors) {
  const x = -78,
    z = -1261
  const origin = new Matrix4().makeTranslation(x, 0, z)
  const inverse = origin.clone().invert()
  const screen = {
    position(t, m) {
      return m
        .makeRotationY(t * 0.09)
        .premultiply(origin)
        .multiply(inverse)
    },
  }
  rotors.push(screen)
  b.cyl(x, 0.4, z, 66, 8.8, ink, 66, null, 80)
  for (const y of [1, 3]) b.cyl(x, y, z, 66.1, 0.38, violet, 66.1, null, 80)
  b = b.motion ?? b
  b.movable(screen, () =>
    b.patch(
      120,
      49,
      (u, v) => {
        const a = u * Math.PI * 2
        const latitude = -0.35 + (Math.PI / 2 + 0.35) * v
        const r = 79 * Math.cos(latitude)
        return [x + r * Math.cos(a), 31 + 79 * Math.sin(latitude), z + r * Math.sin(a)]
      },
      [1, 1, 1, 23],
    ),
  )
}

// The illuminated iron lattice above Paris Las Vegas. The four splayed
// feet converge through the lower observation decks to a slender mast.
function ironwork(b, x, z) {
  b.group(x, 1, z, -0.11, () => {
    const rows = [
      [0, 27, 5],
      [17, 18, 4.1],
      [31, 12, 3.54],
      [54, 7, 2.76],
      [84, 3.8, 1.66],
      [116, 2.4, 1.2],
      [137, 2.22, 1],
    ]
    for (const i of sides)
      for (const j of sides)
        for (let k = 1; k < rows.length; k++) {
          const [a, d0, w0] = rows[k - 1],
            [c, d1, w1] = rows[k]
          const at = (u, dx = 0, dz = 0) => {
            const d = d0 + (d1 - d0) * u,
              w = w0 + (w1 - w0) * u
            return [i * d + dx * w, a + u * (c - a), j * d + dz * w]
          }
          for (const s of sides)
            for (const t of sides)
              b.rod(at(0, s, t), at(1, s, t), w0 * 0.16, s === i && t === j ? gold : warm, w1 * 0.16, 5)
          for (let n = 0; n < 4; n++) {
            const s = n % 2 ? -1 : 1
            b.rod(at(n / 4, s, j), at((n + 1) / 4, -s, j), 0.23, gold, 0.17, 4)
            b.rod(at(n / 4, i, s), at((n + 1) / 4, i, -s), 0.23, gold, 0.17, 4)
          }
        }
    for (const [h, w] of [
      [27, 38],
      [56, 24],
      [136, 10],
    ]) {
      b.box(0, h, 0, w, 3, w, ink)
      for (const i of sides) b.box(0, h + i * 1.52, 0, w + 0.48, 0.53, w + 0.48, gold)
    }
    b.cyl(0, 146, 0, 1.42, 20, warm, 0.15, null, 9)
    b.oval(0, 156, 0, 0.53, 0.74, 0.53, cherry)
  })
}

function fountains(b, water, rotors) {
  b = b.motion ?? b
  // Water plumes anchored to the Bellagio lake, each pump with its own phase.
  for (let i = 0; i < 36; i++) {
    const x = -1127 + Math.sin(0.36 * i) * 12,
      z = -441 + 7 * i
    if (!water.contains(x, z)) continue
    const h = 12 + 24 * Math.sin(i * 0.27) ** 2
    const jet = {
      position(time, mat) {
        const t = 0.1 + 0.9 * (0.5 + 0.5 * Math.cos(time * 2.35 - i * 0.54)) ** 2
        return mat.makeScale(1, t, 1).setPosition(0, water.level * (1 - t), 0)
      },
    }
    rotors.push(jet)
    b.movable(jet, () => {
      b.cyl(x, water.level + 0.5 * h, z, 0.35, h, ice, 0.87, null, 6)
      for (const dir of sides)
        b.rod(
          [x, water.level, z],
          [x - 3, water.level + h * 0.61, z + dir * 6],
          0.184,
          [0.41, 0.84, 1.59, 5],
          0.52,
          5,
        )
    })
  }
}
// Warm stone arcades, glass bridges and stacked, edge-lit pylons give the
// long boulevard its own scale and a series of braking references.
function arcades(b, s, end, side, h) {
  for (let d = s; d < end; d += 24) {
    place(b, d, side * 33, () => {
      b.box(0, h / 2 - 3, 0, 20, h + 6, 25, [0.45, 0.31, 0.217, 8])
      b.group(-side * 10.08, 0, 0, (-side * Math.PI) / 2, () => {
        panel(b, 1, 0, h * 0.56, 0, 24, h * 0.85, 8, Math.ceil(h / 4), [1.47, 1.15, 0.84])
        for (const i of [-12, -6, 0, 6, 12]) {
          b.cyl(i, h * 0.4, 0.47, 0.59, h * 1.14, ivory, 0.52, null, 8)
          b.box(i, h * 0.51, 1.07, 0.19, h * 0.91, 0.091, warm)
        }
        for (const y of [5, h - 1.6, h]) {
          b.box(0, y, 0.82, 24.5, 0.92, 1.86, ivory)
          b.box(0, y, 1.765, 24.4, 0.194, 0.082, gold)
        }
      })
    })
  }
}
function pylon(b, s, d, h, tint) {
  place(
    b,
    s,
    d,
    () => {
      b.box(0, h * 0.45, 0, 4, h + 5, 3, steel)
      b.box(0, h * 0.675, 0, 9, h * 0.72, 3.8, ink)
      for (const i of sides) {
        b.box(i * 4.5, h * 0.675, 0, 0.33, h * 0.72, 4.2, tint)
        b.box(i * 4.18, h * 0.68, 2, 0.19, h * 0.689, 0.16, gold)
      }
      for (const y of [0.33, 0.99]) b.box(0, h * y, 2.1, 8.2, 0.36, 0.25, tint)
      b.patch(1, 1, (u, v) => [7.94 * (u - 0.5), h * (0.35 + 0.608 * v), 1.96], [1, 1, 1, 23])
      for (let i = 0; i < 5; i++) b.box(0, h + 1 + i * 0.84, 0, 9 - i * 1.19, 0.47, 3, tint)
    },
    0,
    -Math.sign(d) * 0.39,
  )
}
function walkway(b, s, tint) {
  place(b, s, 0, () => {
    b.box(0, 6.17, 0, 54, 0.96, 7.53, steel)
    b.box(0, 8.16, 0, 54, 3.1, 6.4, ink)
    for (let i = -26; i < 27; i += 2) {
      b.box(i, 8.19, 3.33, 0.12, 3, 0.12, ivory)
      b.box(i, 9.42, 3.25, 1.55, 0.13, 0.06, warm)
    }
    for (const x of sides) b.box(x * 19, 3, 0, 2, 9, 6.8, steel)
    for (const y of [6.61, 9.81]) b.box(0, y, 0, 54, 0.31, 7.74, tint)
  })
}

// The campanile, the ball over the Paris forecourt and the lattice
// are deliberately different silhouettes even at the end of the straight.
function boulevard(b) {
  place(b, 3459, -49, () => {
    b.box(0, 29, 0, 13, 66, 13, [0.51, 0.127, 0.037, 8])
    b.box(0, 64, 0, 15, 12, 15, ivory)
    for (const k of sides) for (const d of sides) b.box(6.52 * k, 33, 6.52 * d, 0.52, 57, 0.52, warm)
    for (let n = 0; n < 4; n++)
      b.group(0, 64, 0, (n * Math.PI) / 2, () => {
        for (const x of [-4, 0, 4]) b.box(x, 0, 7.53, 2.4, 8, 0.27, gold)
      })
    b.cyl(0, 81, 0, 11.3, 22, [0.048, 0.237, 0.184, 8], 0.12, [0, Math.PI / 4, 0], 4)
    for (const k of sides) for (const d of sides) b.rod([k * 8, 70, d * 8], [0, 92, 0], 0.17, warm)
    b.oval(0, 93, 0, 0.79, 1.53, 0.79, gold)
  })
  place(b, 4585, -39, () => {
    b.cyl(0, 17, 0, 3.8, 37, ink, 2.7, null, 16)
    const r = 14.75
    for (let j = 0; j < 20; j++) {
      const slice = (u, v) => {
        const a = (2 * Math.PI * (j + u)) / 20,
          h = 2.57 * v - 1.09
        const radius = (r + 0.02) * Math.cos(h)
        return [radius * Math.sin(a), 45 + 17 * Math.sin(h), radius * Math.cos(a)]
      }
      b.patch(
        4,
        20,
        slice,
        j % 5 === 0 ? cherry : j % 2 === 0 ? [0.015, 0.057, 0.8, 5] : [0.088, 0.043, 0.346, 5],
      )
      for (let i = 0; i < 14; i++) b.rod(slice(0, i / 14), slice(0, (i + 1) / 14), 0.149, gold, 0.148, 4)
    }
    for (const y of [26, 28, 30]) b.cyl(0, y, 0, 7.78, 0.41, gold, 7.78, null, 20)
    for (const y of [41, 49]) b.ring(0, y, 0, 14.73, 0.39, gold, [Math.PI / 2, 0, 0], 40)
    b.cyl(0, 45, 0, 14.95, 7.3, [0.043, 0.133, 0.62, 5], 14.95, null, 40)
    b.oval(0, 62, 0, 2.1, 1.2, 2.1, gold)
  })
}

function landmarks(b, land, sunny, rotors, water, geo) {
  boulevard(b)
  skyline(
    b,
    land,
    geo.buildings,
    (x, z, id) =>
      id === 'osm-way-976405284' ||
      id === 'osm-way-111339081' ||
      id === 'osm-way-27831699' ||
      id === 'osm-way-25723909',
  )
  sphere(b, rotors)
  observationWheel(b, rotors, -616, 3, -861, 1.58, 76, { count: 28, period: 1800, lights: blue })
  ironwork(b, -986, -285)
  fountains(b, water, rotors)
  // Three radiating hotel wings behind the lake.
  for (const a of [-0.54, 1.53, 3.588]) {
    const x = -1374 + 92 * Math.cos(a),
      z = -353 - 92 * Math.sin(a)
    tower(b, x, 1, z, 187, 38, 116, a, 1, [1.15, 0.88, 0.62])
    b.group(x, 1, z, a, () => {
      for (const side of sides) {
        for (const h of [104, 110, 115]) b.box(0, h, side * 19.4, 188, 0.62, 0.47, warm)
        for (let i = -88; i <= 88; i += 11) b.box(i, 62, side * 19.47, 0.62, 104, 0.82, gold)
      }
    })
  }
  for (const [s, end, side, h] of [
    [3251, 3375, -1, 18],
    [3477, 3599, -1, 22],
    [3742, 3852, -1, 19],
    [3831, 3938, 1, 16],
    [4033, 4154, 1, 21],
    [3917, 4078, -1, 14],
    [4254, 4341, 1, 22],
    [4238, 4368, -1, 17],
    [4628, 4721, -1, 14],
    [4817, 4931, -1, 20],
    [5168, 5273, -1, 12],
    [5471, 5616, 1, 8],
  ])
    arcades(b, s, end, side, h)
  for (const [s, x, h, color] of [
    [610, -31, 28, violet],
    [984, 33, 24, cherry],
    [2215, 38, 30, cherry],
    [2672, -37, 32, blue],
    [3247, -24, 31, gold],
    [3390, 28, 37, cherry],
    [3536, -27, 38, blue],
    [3733, 31, 34, violet],
    [3862, -22, 35, cherry],
    [4017, 24, 46, blue],
    [4109, -31, 32, gold],
    [4237, 26, 38, gold],
    [4361, -27, 32, violet],
    [4532, 19, 23, blue],
    [4684, -24, 36, cherry],
    [4817, 29, 25, gold],
    [4942, -32, 41, blue],
    [5271, -25, 27, violet],
  ])
    pylon(b, s, x, h, color)
  for (const [s, tint] of [
    [813, blue],
    [2800, gold],
    [3189, gold],
    [3667, ice],
    [4141, violet],
    [4215, gold],
    [4798, cherry],
    [5476, ice],
  ])
    walkway(b, s, tint)
  for (const [s, end, k] of [
    [586, 747, 1],
    [851, 1158, -1],
    [2492, 2718, 1],
    [3286, 3572, -1],
    [3370, 3630, 1],
    [3747, 4111, -1],
    [3806, 4133, 1],
    [4237, 4350, 1],
    [4248, 4464, -1],
    [4524, 4809, -1],
    [4837, 4947, 1],
    [5192, 5312, -1],
    [5553, 5707, 1],
  ]) {
    for (let i = s; i < end; i += 14 + b.random() * 9)
      place(b, i, k * (13.9 + b.random() * 2), () => palm(b, 0, -1.7, 0, 9 + b.random() * 6))
  }
  for (const [s, d, a] of [
    [168, -36, 0.43],
    [553, 33, -0.42],
    [1716, 47, -0.37],
    [2104, 31, -0.34],
    [3022, 49, -0.54],
    [5056, 44, -0.38],
    [5804, 37, -0.76],
  ])
    videoWall(b, s, d, a)
}

export default event({
  map,
  continuous: true,
  bracing: true,
  trim: cerise,
  colors: ['#e01466', '#6921d9', '#00b9e8'],
  kerbs: [cerise, white],
  paint: cerise,
  textures: { ...waterMaterials.textures, marquee: 'marquee.png' },
  surfaces: [...waterMaterials.surfaces, { id: 23, texture: 'marquee', emission: 2.36 }],
  water: (geo) => lakes(geo.water, 8.65, [0.043, 0.193, 0.275, 22]),
  relief: 0.18,
  meadow: false,
  ground: [0.083, 0.076, 0.109, 8],
  verge: [0.175, 0.155, 0.184, 8],
  apron: [0.119, 0.116, 0.14, 8],
  wall: [0.59, 0.57, 0.61, 8],
  garages: [[-164, 20, -1]],
  stands: [
    [-180, 1, 23, false, 17],
    [211, 1, 8, false, 19],
    [343, 1, 7, false, 18],
    [455, -1, 7, false, 15],
    [1239, 1, 12, false, 15],
    [1524, -1, 10, false, 19],
    [1718, 1, 11, false, 16],
    [1956, 1, 7, false, 19],
    [2101, 1, 10, false, 19],
    [2280, 1, 12, false, 15],
    [4377, 1, 5, false, 14],
    [4659, 1, 6, false, 16],
    [4887, 1, 6, false, 17],
    [5338, 1, 10, false, 15],
    [5752, 1, 11, false, 18],
  ],
  lanes: [
    [602, 1329, [-3.4, 0, 3.4]],
    [2188, 2476, [-3.7, 0, 3.7]],
    [3211, 3581, [-3.65, 0, 3.65]],
    [3698, 4080, [-3.6, 0, 3.6]],
    [4221, 4941, [-3.61, 0, 3.61]],
    [5197, 5780, [-3.44, 0, 3.44]],
  ],
  bridges: [
    [18, true],
    [208],
    [541],
    [1129],
    [1652],
    [2005],
    [2432],
    [3041],
    [3456],
    [3890],
    [4610],
    [5117],
    [5839],
  ],
  gantries: [
    [412, 'KESTREL'],
    [943, 'RAINLINE'],
    [1378, 'KESTREL'],
    [1821, 'RAINLINE'],
    [2598, 'KESTREL'],
    [4313, 'RAINLINE'],
    [5020, 'KESTREL'],
    [5593, 'RAINLINE'],
  ],
  fences: [[0, 6201]],
  signs: [
    [-154, 109, 1, purple],
    [-105, 68, -1, red],
    [199, 368, 1, ink, 'KESTREL'],
    [423, 604, -1, purple],
    [633, 916, 1, red],
    [830, 1220, -1, ink, 'KESTREL'],
    [1214, 1441, 1, purple],
    [1467, 1726, -1, purple],
    [1720, 1953, 1, red],
    [1908, 2068, -1, ink],
    [2071, 2313, 1, purple],
    [2350, 2611, -1, red],
    [2752, 3018, 1, ink, 'KESTREL'],
    [3154, 3551, -1, purple],
    [3261, 3502, 1, red],
    [3672, 3934, 1, purple],
    [3902, 4173, -1, ink, 'KESTREL'],
    [4274, 4599, 1, red],
    [4343, 4749, -1, purple],
    [4664, 4887, 1, ink, 'KESTREL'],
    [4937, 5150, -1, red],
    [5195, 5578, 1, purple],
    [5444, 5828, -1, ink, 'KESTREL'],
    [5790, 6035, 1, red],
  ],
  landmarks,
})
