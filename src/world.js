import { roadHeight, hasKerb } from './pavement.js'
import { eventTexture } from './circuits/event.js'
import { village } from './village.js'
import { lensCapacity } from './lens.js'
import { capacity } from './spray.js'
import { sky } from './horizon.js'
import { fixtures } from './circuits/night.js'
import { lettering } from './lettering.js'
import { createModelBuilder } from '@nbonamy/3d'
import { grove } from './grove.js'
import { monaco, galleryLights } from './circuits/harbour.js'
import { alpine, weatherBanks } from './circuits/alpine.js'
import { monza } from './circuits/park.js'
import { ribbon as strip } from './circuits/raceway.js'
import { circuit, length, at, point, halfWidth, halfWidthAt, narrowing, barrier, tunnels } from './track.js'
import { buildCar, rivalLED } from './car.js'
import { finishes, mapFittings } from './cars/finishes.js'

const white = [0.87, 0.91, 0.94, 9],
  red = [0.68, 0.052, 0.028, 29],
  paint = [0.75, 0.71, 0.65, 29],
  zinc = [0.32, 0.37, 0.45, 9]
const ink = [0.009, 0.013, 0.024, 8],
  lime = [0.93, 0.61, 0.042, 9],
  light = [1.8, 1.95, 2.1, 5]
const asphalt = [0.081, 0.08, 0.084, 26]
const sides = [-1, 1]

function road(b, venue) {
  const street = circuit.id === 'monaco'
  b.patch(
    circuit.roadColumns ?? 18,
    length,
    (u, v) => {
      const s = v * length,
        x = (u * 2 - 1) * halfWidthAt(s)
      return point(s, x, roadHeight(s, x)).toArray()
    },
    asphalt,
  )
  if (circuit.stage) {
    for (const [a, z] of [
      [-48, 0],
      [length, length + 116],
    ])
      strip(
        b,
        [
          [-halfWidth, 0],
          [0, 0.018],
          [halfWidth, 0],
        ],
        asphalt,
        a,
        z,
        1,
      )
    return
  }
  for (const side of sides) {
    const shift = circuit.narrow || circuit.widths ? (s) => side * (halfWidthAt(s) - halfWidth) : undefined
    const edge = (pairs, mat, start, end) =>
      strip(
        b,
        pairs.map(([x, y]) => [x * side, y]),
        mat,
        start,
        end,
        1.5,
        shift,
      )
    edge(
      [
        [halfWidth - 0.16, 0.009],
        [halfWidth - 0.07, 0.009],
      ],
      paint,
    )
    if (circuit.id === 'monza')
      edge(
        [
          [6.59, -0.005],
          [7.6, -0.005],
          [14, -0.066],
          [28, -0.35],
          [55, -1.23],
        ],
        [0.109, 0.185, 0.049, 0],
      )
    if (circuit.id === 'brume')
      edge(
        [
          [6.59, -0.005],
          [7.6, -0.005],
          [11, -0.06],
          [15, -0.14],
          [23, -0.52],
          [38, -2],
          [65, -9],
        ],
        [0.147, 0.149, 0.061, 0],
      )
    const guard = (pairs, mat) =>
      b.patch(
        pairs.length - 1,
        Math.ceil(length / 1.5),
        (u, v) => {
          const [dx, y] = pairs[Math.round(u * (pairs.length - 1))]
          return point(v * length, side * (barrier(v * length, side) + dx), y).toArray()
        },
        mat,
      )
    if (venue?.wall) {
      // Portable city barriers have a concrete toe and a wide cap below the catch fence.
      guard(
        [
          [-0.12, -0.14],
          [-0.12, 0.21],
          [0, 0.44],
          [0, 1.08],
        ],
        venue.wall,
      )
      guard(
        [
          [0, 1.08],
          [0.06, 1.15],
          [0.39, 1.15],
          [0.39, -0.17],
        ],
        [0.58, 0.58, 0.54, 8],
      )
    } else {
      // Corrugated galvanized barrier, with a bright lip above each recessed fold.
      for (let j = 0; j < 4; j++) {
        const y = 0.115 + j * 0.185
        guard(
          [
            [0, y],
            [-0.087, y + 0.08],
            [-0.088, y + 0.107],
          ],
          [0.166, 0.175, 0.202, 9],
        )
        guard(
          [
            [-0.088, y + 0.107],
            [0, y + 0.185],
          ],
          [0.255, 0.256, 0.269, 3],
        )
      }
      guard(
        [
          [0, 0.854],
          [0.149, 0.854],
        ],
        zinc,
      )
      if (!street && !venue)
        edge(
          [
            [7.6, 0.001],
            [7.81, -0.009],
            [8.18, -0.016],
          ],
          [0.235, 0.206, 0.155, 0],
        )
      for (let i = 0; i < length; i += 6) {
        const p = point(i, side * (barrier(i, side) + 0.15), 0.3)
        b.box(...p.toArray(), 0.16, 0.83, 0.16, ink)
        if (i % 36 === 0) {
          const q = point(i, side * barrier(i, side), 0.88)
          b.box(...q.toArray(), 0.116, 0.072, 0.078, side < 0 ? [0.8, 0.08, 0.008, 5] : [0.5, 0.57, 0.65, 5])
        }
      }
    }
    if (street) {
      for (let i = 0; i < length; i += 2) {
        if (hasKerb(i, side))
          edge(
            [
              [4.7, 0.009],
              [4.82, 0.045],
              [5.23, 0.049],
              [5.36, 0.009],
            ],
            i % 4 ? red : paint,
            i,
            i + 1.99,
          )
      }
      continue
    }
    const kerbs =
      venue?.kerbs ?? (circuit.id === 'monza' ? [red, paint, [0.018, 0.38, 0.14, 29]] : [red, paint])
    for (let i = 0; i < length; i += 3) {
      if (hasKerb(i, side))
        edge(
          [
            [halfWidth - 0.01, 0],
            [halfWidth + 0.22, 0.065],
            [halfWidth + 0.95, 0.058],
            [halfWidth + 1.08, 0],
          ],
          kerbs[(i / 3) % kerbs.length],
          i,
          i + 2.98,
        )
    }
  }
  for (let i = -16; i < 16; i++)
    for (let j = 0; j < 2; j++)
      strip(
        b,
        [
          [(i * halfWidth) / 16, 0.033],
          [((i + 1) * halfWidth) / 16, 0.033],
        ],
        (i + j) % 2 ? paint : ink,
        j * 0.4,
        j * 0.4 + 0.4,
      )
  for (let i = -110; i < 1; i += 12) {
    const x = (i % 24 === -14 ? -1 : 1) * halfWidth * 0.45
    strip(
      b,
      [
        [x - 1.25, 0.033],
        [x + 1.25, 0.033],
      ],
      paint,
      i,
      i + 0.13,
    )
    for (const side of sides)
      strip(
        b,
        [
          [x + side * 1.25, 0.033],
          [x + side * 1.13, 0.033],
        ],
        paint,
        i - 0.85,
        i,
      )
  }
}

function trackside(b) {
  const place = (s, x, fn) => b.group(...point(s, x).toArray(), -at(s).yaw, fn)
  for (const [turn, side] of [
    [214, -1],
    [476, 1],
    [690, -1],
    [916, -1],
    [1132, 1],
    [1460, -1],
    [1800, 1],
    [2010, -1],
  ]) {
    for (const distance of [150, 100, 50])
      place(turn - distance, side * 9.15, () => {
        b.box(0, 0.52, 0, 0.14, 1.2, 0.13, ink)
        b.box(0, 1.25, 0, 2.1, 1.16, 0.14, [1.75, 1.8, 1.85, 8])
        lettering(b, String(distance), 0, 1.25, 0.086, 0.74, ink)
      })
    for (let i = 0; i < 4; i++)
      place(turn + 8 + i * 12, side * 10.15, () => {
        b.box(0, 0.64, 0, 0.1, 1.36, 0.1, zinc)
        b.box(0, 1.27, 0, 1.22, 1.18, 0.13, ink)
        for (const sign of sides)
          b.box(0, 1.27 + 0.2 * sign, 0.072, 0.67, 0.22, 0.025, lime, 0, [0, 0, side * sign * 0.75])
      })
  }
  // Catch fencing and soft crash barriers on the outside of fast turns.
  for (const [start, side] of [
    [237, -1],
    [553, 1],
    [856, -1],
    [1148, 1],
    [1435, -1],
    [1790, 1],
    [2120, -1],
  ]) {
    const x = side * 11.16
    for (let i = 0; i <= 16; i++) {
      const s = start + i * 6
      const top = point(s, x, 3.55)
      b.rod(point(s, x, 0.1).toArray(), top.toArray(), 0.048, zinc, 0.038, 6)
      b.rod(top.toArray(), point(s, x - side * 0.55, 4.07).toArray(), 0.037, zinc, 0.033, 6)
    }
    for (const y of [1.32, 2.38, 3.5, 4.04]) {
      const dx = y > 4 ? x - side * 0.55 : x
      strip(
        b,
        [
          [dx, y],
          [dx, y + 0.051],
        ],
        [0.123, 0.132, 0.149, 8],
        start,
        start + 96,
        2,
      )
    }
    for (let j = 0; j < 2; j++) {
      place(start + 23 + j * 52, side * 10.15, () => {
        for (let i = 0; i < 6; i++) b.box(0, 0.54, i * 0.49, 0.53, 1.14, 0.466, [0.71, 0.053, 0.022, 0])
      })
    }
    place(start + 59, side * 12.3, () => {
      b.group(0, 2.28, 0, -side * 1.1, () => {
        b.box(0, 0, 0, 7.85, 1.56, 0.14, lime)
        lettering(b, 'KESTREL', 0, 0, 0.078, 0.69, [0.385, 0.004, 0.003])
      })
    })
  }
  for (const s of [116, 1270])
    place(s, 0, () => {
      b.box(0, 6.6, 0, 20, 1.62, 0.58, ink)
      for (const y of [5.47, 7.57]) b.box(0, y, -0.25, 20, 0.103, 0.15, zinc)
      for (let j = -10; j < 10; j++)
        b.box(j + 0.5, 6.51, -0.25, 0.072, 2.36, 0.1, zinc, 0, [0, 0, j % 2 ? 0.449 : -0.449])
      b.box(0, 5.75, 0.31, 21, 0.067, 0.05, lime)
      lettering(b, 'RAINLINE', 0, 6.6, 0.32, 1, white)
      for (const side of sides) {
        for (let j = 0; j < 5; j++)
          b.box(side * (9 - j * 0.86), 6.6, 0.315, 0.5, 1.62, 0.02, lime, 0, [0, 0, -0.41])
        for (const dz of [-0.6, 0.6]) b.box(side * 9.8, 3, dz, 0.21, 6, 0.22, zinc)
        for (let j = 0; j < 4; j++)
          b.box(side * 9.8, 2.47 + j, 0, 0.105, 1.56, 0.105, zinc, 0, [j % 2 ? 0.876 : -0.876, 0, 0])
        b.box(side * 9.8, 1, 0, 0.98, 2, 1.68, ink)
        b.box(side * 5.2, 5.65, 0, 2, 0.15, 0.4, light)
      }
      b.box(0, 5.32, 0, 3.8, 0.84, 0.42, ink)
      for (let i = -2; i <= 2; i++)
        b.cyl(i * 0.7, 5.32, 0.24, 0.21, 0.08, [0.21, 1, 0.28, 5], 0.21, [Math.PI / 2, 0, 0], 12)
    })
  for (let i = 0; i < length; i += 168) {
    const side = i === 0 || i % 336 ? 1 : -1
    place(i + 13, side * 11.4, () => {
      b.cyl(0, 4.5, 0, 0.145, 10, zinc, 0.085, null, 7)
      b.box(-side * 0.91, 9.4, 0, 2.05, 0.19, 0.32, zinc)
      for (let j = 0; j < 3; j++)
        b.box(-side * (0.66 + j * 0.52), 9.28, 0.06, 0.47, 0.12, 0.43, light, 0, [0.45, 0, 0])
    })
  }
}

function hills(b, rotors) {
  const rand = b.random
  grove(b)
  village(b, -174, -256, 11, 101, 0.44)
  village(b, 397, -314, 1, 77, -1.49)
  // Basin floor and wind farm beyond the perimeter.
  b.box(250, -24, -100, 2200, 1, 2200, [0.094, 0.13, 0.076, 8])
  b.patch(
    480,
    12,
    (u, v) => {
      const a = 2 * Math.PI * u,
        r = 460 + v * 420
      const height = 26 + 13 * Math.sin(7 * a + v * 9) + 7 * Math.cos(21 * a + v * 2) + 7 * rand()
      return [260 + r * Math.cos(a), -27 + height * Math.sin(Math.PI * v), -100 + r * Math.sin(a)]
    },
    [0.047, 0.082, 0.048, 8],
  )
  for (const [x, y, z] of [
    [-421, 3, -378],
    [-462, -1, -362],
    [-361, 9, -412],
    [338, 32, 325],
    [465, 30, 297],
    [556, 29, 312],
    [680, 28, -191],
    [703, 37, -95],
  ]) {
    b.cyl(x, y - 20, z, 2, 86, white, 0.84, null, 10)
    b.box(x, y + 23, z, 2, 2, 4, white)
    b.box(x, y + 24.2, z, 0.36, 0.33, 0.36, [1, 0.02, 0.01, 5])
    const rotor = { x, y: y + 23, z: z + 2, offset: rand() * Math.PI }
    rotors.push(rotor)
    b.movable(rotor, () => {
      b.oval(0, 0, 0, 1.42, 1.42, 1.72, white)
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * Math.PI) / 3
        b.rod([0, 0, 0], [Math.cos(a) * 21, Math.sin(a) * 21, 0], 1, white, 0.14, 5)
      }
    })
  }
}
export function world(cars, rotors, guide, sunny = false, venue) {
  const duel = cars.some((car) => car.remote)
  const sports = cars.find((car) => car.spec?.performance)?.spec
  const contact = { size: sports ? [sports.width + 0.21, sports.length] : [2.22, 4.7], opacity: 0.93 }
  const street = circuit.id === 'monaco',
    original = circuit.id === 'brume'
  const stage = circuit.stage
  const night = circuit.night
  const lamps = night || circuit.streetlights ? fixtures : tunnels.length ? galleryLights : []
  const spot = { direction: [0, -0.045, -1], inner: 6, outer: 17, range: [20, 40] }
  return {
    build() {
      const b = createModelBuilder(1, { seed: 67 })
      road(b, venue)
      if (venue) venue.build(b, sunny, rotors)
      else if (stage) alpine(b)
      else if (street) monaco(b)
      else if (original) {
        hills(b, rotors)
        trackside(b)
      } else monza(b)
      for (const car of cars) buildCar(b, car, sunny)
      guide.build(b)
      const model = b.finish()
      if (sports) mapFittings(model.geometry)
      if (stage) weatherBanks(model.geometry)
      return model
    },
    textures: {
      cutout: stage || venue?.firs ? 'spruce.webp' : 'atlas.png',
      stone: street ? 'concrete.png' : 'ground.png',
      asphalt: 'aggregate.png',
      ...(sports && { trim: 'car-trim.webp' }),
      asphaltWear: original ? 'wear.png' : circuit.id + '.png',
      ...(stage
        ? { sky: 'massif.webp', cliff: 'granite.webp', meadow: 'meadow.webp', lake: 'lake.png' }
        : !original && { facades: 'facades.png' }),
      ...(venue && {
        meadow: 'meadow.webp',
        event: eventTexture(venue.title ?? circuit.name, venue.colors),
        ...venue.textures,
      }),
      ...(!sunny && { sprite: 'mist.png' }),
    },
    sky: sky(sunny, venue?.sky ?? (night ? 'night' : venue ? 'monza' : circuit.id)),
    aperture: 0,
    atmosphere: { cover: sunny ? 0.14 : 0.67, offset: 0.26 },
    environment: {
      center: stage || venue ? point(72, 0, 4).toArray() : street ? [171, 9, -126] : [0, 4, -54],
      exclude: 24,
      resolution: 512,
      far: venue?.far ?? 500,
    },
    lighting: {
      sun:
        venue?.sun?.(sunny) ??
        (stage ? [-0.97, 0.63, -0.52] : sunny ? [-0.71, 0.83, -0.44] : [-0.48, 0.074, -1]),
      sunlight:
        venue?.sunlight?.(sunny) ??
        (night
          ? [0.48, 0.503, 0.596]
          : stage && !sunny
            ? [1.16, 0.94, 0.62]
            : sunny
              ? [2.48, 2.23, 1.81]
              : [0.24, 0.151, 0.121]),
      ambient: night ? 0.58 : stage ? 0.56 : sunny ? (original ? 0.79 : 0.61) : street ? 0.62 : 0.405,
      skyTint: night ? [0.54, 0.59, 0.79] : sunny || stage ? [0.82, 0.91, 1.14] : [0.57, 0.608, 0.74],
      exposure: sunny ? 0.88 : 0.9,
      lamps: Array.from({ length: 4 + lamps.length }, () => [0, 0, 0]),
      lampRange: [0.85, 4],
      shadowRadius: 96,
      shadowCenter: [0, 0, 0],
    },
    rendering: {
      basicSky: true,
      camera: { near: 0.19, far: venue?.far ?? (stage ? 2450 : venue ? 1480 : 1000), fov: 48 },
      shadow: { size: 2048, distance: 700, far: 2600 },
      lighting: {
        fixtures: { roughness: 0.36, lights: [{ cone: 1 }, { cone: 1 }, { spot }, { spot }, ...lamps] },
      },
      hemisphere: 0.55,
      glassOpacity: 0.49,
      materials: {
        ...(duel && { leds: [rivalLED] }),
        surfaces: [
          ...(sports ? finishes : []),
          ...(stage
            ? [
                { id: 20, texture: 'cliff', projection: 'triplanar', tileSize: 49, roughness: 1 },
                { id: 21, texture: 'meadow', projection: 'triplanar', tileSize: 13, roughness: 1 },
                {
                  id: 22,
                  texture: 'meadow',
                  projection: 'triplanar',
                  tileSize: 4.7,
                  roughness: 1,
                  relief: 0.021,
                },
                {
                  id: 31,
                  texture: 'lake',
                  projection: 'xz',
                  tileSize: 52,
                  relief: 0.086,
                  roughness: 0.22,
                  reflection: 0.22,
                },
              ]
            : []),
          ...(venue
            ? [
                { id: 20, texture: 'event', emission: night ? 0.79 : sunny ? 0 : 0.61 },
                { id: 21, texture: 'meadow', projection: 'xz', tileSize: 14, roughness: 1 },
                ...(venue.surfaces ?? []),
              ]
            : []),
          ...(original || stage
            ? []
            : [{ id: 31, texture: 'facades', emission: night ? 3.2 : sunny ? 0 : 2.4 }]),
          ...(street ? [{ id: 23, texture: 'stone', roughness: 0.96, relief: 0.002 }] : []),
        ],
        layers: [
          { id: 26, mask: 'asphaltWear' },
          { id: 27, flakes: 0.08, beads: sunny ? 0 : 0.6 },
          { id: 19, flakes: 0.18, beads: sunny ? 0 : 0.6 },
        ],

        types: {
          metallicPaint: 19,
          ...(stage && { cliff: 23 }),
          steel: 24,
          cutout: 25,
          wetAsphalt: 26,
          clearcoat: 27,
          led: 28,
          roadPaint: 29,
          tintedGlass: 30,
        },
      },
      ...(stage && { cliff: { tileSize: 6.7, relief: 1.75 } }),
      haze: venue?.haze?.(sunny) ?? (night
        ? { color: venue?.hazeColor ?? [0.015, 0.021, 0.047], density: sunny ? 0.00169 : 0.00253, sunGlow: 0 }
        : stage
          ? { color: sunny ? [0.158, 0.225, 0.266] : [0.083, 0.117, 0.142], density: 0.00055, sunGlow: 0.041 }
          : sunny
            ? { color: [0.569, 0.746, 0.93], density: original ? 0.00195 : 0.00118, sunGlow: 0.18 }
            : {
                color: [0.044, 0.066, 0.108],
                density: street ? 0.00365 : original ? 0.0066 : 0.0047,
                sunGlow: 0.27,
              }),
      groundShadow: contact,
      ...(duel && { groundShadows: [contact] }),
      lens: sunny ? undefined : { capacity: lensCapacity },
      reflections: { distance: 52, ripple: 1.42, scatter: true },
      sprites: sunny ? undefined : { capacity, sharp: true, color: [0.54, 0.66, 0.82] },
      volumetrics: false,
      occlusion: { strength: 1.05, temporal: true },
      asphalt: { tileSize: 4.7, wetness: sunny ? 0 : 1, relief: night ? 0.59 : 0.87 },
    },
  }
}
