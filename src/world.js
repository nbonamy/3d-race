import { kerbPlans, kerbScale, limitLines, standardKerb } from './circuits/kerbs.js'
import { roadHeight, hasKerb } from './pavement.js'
import { eventTexture } from './circuits/event.js'
import { village } from './village.js'
import { lensCapacity } from './lens.js'
import { capacity } from './spray.js'
import { sky } from './horizon.js'
import { fixtures } from './circuits/night.js'
import { lettering } from './lettering.js'
import { PlaneGeometry } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { grove } from './grove.js'
import { monaco, galleryLights } from './circuits/harbour.js'
import { alpine, weatherBanks } from './circuits/alpine.js'
import { tracksideMaterials, wireUV } from './circuits/grandstand.js'
import { monza } from './circuits/park.js'
import { ribbon as strip } from './circuits/raceway.js'
import { circuit, length, at, point, halfWidth, halfWidthAt, barrier, tunnels } from './track.js'
import { daylight, sunMask } from './daylight.js'
import { feedSettings } from './cars/onboard.js'
import { rivalLED } from './car.js'
import { createRig, finishGrid } from './car-rig.js'
import { sceneryBuilder, sectionStride } from './scenery.js'
import { rallySigns } from './rally/signs.js'
import { finland, gravelSurfaces } from './rally/finland.js'
import { sardegna } from './rally/sardegna.js'
import { terrainTiles } from './rally/terrain-detail.js'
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
    // Measured courses keep a 12 cm white edge and leave room for the
    // adjacent blue detection line at selected apexes and exits.
    const inset = circuit.widths ? 0.2 : 0.16
    edge([[halfWidth - inset, 0.009], [halfWidth - (circuit.widths ? 0.08 : 0.07), 0.009]], paint)
    for (const [sign, from, to, treatment] of limitLines[circuit.id] ?? []) {
      if (side !== sign) continue
      if (treatment !== 'wide')
        edge([[halfWidth - 0.08, 0.009], [halfWidth, 0.009]], [0.017, 0.205, 0.78, 29], from, to)
      if (treatment)
        edge([[halfWidth - 0.32, 0.009], [halfWidth - 0.2, 0.009]], paint, from, to)
    }
    if (circuit.id === 'monza') {
      // Keep the shoulder low enough to expose recessed entry kerbs. Carry
      // level grass past each escape lane all the way to the guardrail.
      const heights = [-0.005, -0.053, -0.009, -0.01, -0.01, -0.22, -1.23]
      b.patch(6, length, (u, v) => {
        const s = v * length, i = Math.round(u * 6)
        const w = halfWidthAt(s), wall = barrier(s, side)
        const x = [w - 0.01, w + 0.95, w + 1.12, w + 2, wall + 0.25, wall + 12, wall + 40]
        return point(s, side * x[i], heights[i]).toArray()
      }, [0.109, 0.185, 0.049, 0])
    }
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
    const colors = venue?.kerbs ?? (circuit.id === 'monza' ? [red, paint, [0.018, 0.38, 0.14, 29]] : [red, paint])
    const outer = venue?.outerKerbs ?? colors
    const plain = { black: ink, concrete: [0.53, 0.52, 0.46, 0] }
    function paintKerb(run) {
      // The first four profile points form the striped row. A second row
      // starts at its outer seam, with either alternating blocks or a bump.
      const first = run.shape.slice(0, 4)
      const second = run.shape.slice(3)
      const block = (row, s, end, color) =>
        b.patch(row.length - 1, Math.ceil((end - s) / 1.5), (u, v) => {
          const t = s + v * (end - s)
          const [distance, height] = row[Math.round(u * (row.length - 1))]
          return point(t, side * (halfWidthAt(t) + distance), 0.006 + height * kerbScale(run, t)).toArray()
        }, color)
      for (let s = run.from, i = 0; s < run.to; s += run.stripe, i++) {
        const end = Math.min(run.to, s + run.stripe)
        block(first, s, end, plain[run.kind] ?? colors[i % colors.length])
        if (second.length > 1) {
          const tint = run.kind === 'double'
            ? outer[(i + 1) % outer.length]
            : venue?.secondaryKerb ?? [1, 0.58, 0.018, 29]
          block(second, s, end, tint)
        }
      }
    }
    const plan = kerbPlans[circuit.id]
    if (plan) {
      for (const run of plan[side]) paintKerb(run)
    } else {
      for (let i = 0; i < length; i += 3) {
        if (hasKerb(i, side)) {
          edge(standardKerb.shape.map(([x, h]) => [halfWidth + x, h]), colors[(i / 3) % colors.length], i, i + 2.98)
        }
      }
    }
  }
  const gridWidth = halfWidthAt(0)
  for (let i = -16; i < 16; i++)
    for (let j = 0; j < 2; j++)
      strip(
        b,
        [
          [(i * gridWidth) / 16, 0.033],
          [((i + 1) * gridWidth) / 16, 0.033],
        ],
        (i + j) % 2 ? paint : ink,
        j * 0.4,
        j * 0.4 + 0.4,
      )
  for (let i = -110; i < 1; i += 12) {
    const x = (i % 24 === -14 ? -1 : 1) * halfWidthAt(i) * 0.45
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
      if (i < 16 && b.trackside) {
        const mesh = new PlaneGeometry(1, 1, 4, 1)
        const { uv, position } = mesh.attributes
        for (let j = 0; j < uv.count; j++) {
          const u = uv.getX(j), v = uv.getY(j)
          position.setXYZ(j, ...point(s + 6 * u, x, .8 + 2.75 * v).toArray())
          uv.setXY(j, ...wireUV(u, v, 3.55))
        }
        mesh.computeVertexNormals()
        b.emit(mesh, [0.78, 0.82, 0.88, 6])
      }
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
    const motion = b.motion ?? b
    motion.movable(rotor, () => {
      motion.oval(0, 0, 0, 1.42, 1.42, 1.72, white)
      for (let j = 0; j < 3; j++) {
        const a = (j * 2 * Math.PI) / 3
        motion.rod([0, 0, 0], [Math.cos(a) * 21, Math.sin(a) * 21, 0], 1, white, 0.14, 5)
      }
    })
  }
}
export function world(cars, rotors, guide, sunny = false, venue, reduced = false, nativeSky) {
  const duel = cars.some((car) => car.remote)
  const openWheel = cars.some(car => car.open)
  const sports = cars.find((car) => car.spec?.performance)?.spec
  const contact = { size: sports ? [sports.width + 0.21, sports.length] : [2.22, 4.7], opacity: 0.93 }
  const light = daylight(circuit, venue, sunny)
  const mask = !reduced && sunMask(circuit, sunny)
  const detailedStands = !reduced && !circuit.stage
  const street = circuit.id === 'monaco',
    original = circuit.id === 'brume'
  const stage = circuit.stage
  const alpineLake = circuit.id === 'alpine'
  const gravel = circuit.gravel
  const coast = circuit.id === 'argentiera'
  const night = circuit.night
  const skyline = venue?.sky ?? (night ? 'night' : venue || gravel && !coast ? 'monza' : circuit.id)
  // The HDR fragment shader has 16 texture slots on the Mac. Some street
  // circuits have no grass at all. Use procedural road grain for Rally1
  // where several scenery maps share the pass with its livery.
  const meadow = venue?.meadow !== false
  const roadGrain = sports?.wrap && (meadow || stage) && venue?.surfaces?.length > 1
  const lamps = night || circuit.streetlights ? fixtures : tunnels.length ? galleryLights : []
  const spot = { direction: [0, -0.045, -1], inner: 6, outer: 17, range: [20, 40] }
  return {
    build() {
      const b = createModelBuilder(1, { seed: 67, sectionStride })
      const rig = createRig()
      const scenery = sceneryBuilder(b, reduced, rig, detailedStands)
      const moving = reduced ? [] : rotors
      // The road and both verges occupy the start of the static index.
      const terrain = gravel && (coast ? sardegna(scenery, sunny) : finland(scenery, sunny))
      if (!gravel) road(b, venue)
      if (venue) venue.build(scenery, sunny, moving)
      else if (stage) {
        if (!gravel) alpine(scenery)
      }
      else if (street) monaco(scenery)
      else if (original) {
        hills(scenery, moving)
        trackside(scenery)
      } else monza(scenery)
      guide.build(b)
      const model = finishGrid(b, cars, sunny, rig)
      if (terrain) model.terrain = terrainTiles(terrain)
      mapFittings(model.geometry, openWheel)
      if (alpineLake) weatherBanks(model.geometry)
      return model
    },
    textures: {
      ...(mask && { sunMask: mask.texture }),
      cutout: stage && !coast || venue?.firs ? 'spruce.webp' : 'atlas.png',
      stone: street ? 'concrete.png' : 'ground.png',
      // The coast also needs a water sampler. Do not bind unused tarmac
      // maps on gravel courses, where WebGL can otherwise exceed 16 units.
      ...(!gravel && {
        asphalt: roadGrain ? undefined : sunny ? 'aggregate.png' : 'aggregate-wet.png',
        asphaltWear: original ? 'wear.png' : circuit.id + '.png',
      }),
      trim: openWheel ? 'open-trim.webp' : 'closed-trim.webp',
      ...(sports?.wrap && { wrap: sports.wrap }),
      ...(coast && { lake: 'lake.png' }),
      ...(gravel ? { signs: rallySigns(circuit), gravel: 'gravel.webp', cliff: 'granite.webp', meadow: 'meadow.webp' } : alpineLake
        ? { sky: 'massif.webp', cliff: 'granite.webp', meadow: 'meadow.webp', lake: 'lake.png' }
        : detailedStands ? { facades: 'trackside.webp' } : !stage && !original && { facades: 'facades.png' }),
      ...(venue && {
        ...(meadow && { meadow: 'meadow.webp' }),
        event: venue.eventTexture ? venue.eventTexture() : eventTexture(venue.title ?? circuit.name, venue.colors),
        ...venue.textures,
      }),
      ...((gravel || !sunny) && { sprite: 'mist.png' }),
    },
    sky: sky(sunny, skyline),
    skyWGSL: nativeSky?.(sunny, skyline),
    aperture: 0,
    atmosphere: { cover: sunny ? 0.14 : 0.67, offset: 0.26 },
    environment: {
      center: stage || venue ? point(72, 0, 4).toArray() : street ? [171, 9, -126] : [0, 4, -54],
      exclude: 24,
      resolution: 512,
      far: venue?.far ?? 500,
    },
    lighting: {
      ...light.lighting,
      lamps: Array.from({ length: 4 + lamps.length }, () => [0, 0, 0]),
      lampRange: [0.85, 4],
      shadowRadius: sunny && !night ? 78 : 96,
      shadowCenter: [0, 0, 0],
    },
    rendering: {
      sections: { stride: sectionStride },
      basicSky: true,
      horizonCache: !!nativeSky && !sunny && !night && !alpineLake,
      camera: { near: 0.19, far: venue?.far ?? (coast ? 2070 : gravel ? 830 : stage ? 2450 : venue ? 1480 : 1000), fov: 48 },
      shadow: { size: 2048, distance: 700, far: 2600 },
      lighting: {
        fixtures: { roughness: 0.36, lights: [{ cone: 1 }, { cone: 1 }, { spot }, { spot }, ...lamps] },
      },
      ...(!reduced && { cameraFeed: feedSettings }),
      ...(mask && { sunMask: mask.field }),
      hemisphere: light.hemisphere,
      glassOpacity: 0.49,
      materials: {
        ...(duel && { leds: [rivalLED] }),
        surfaces: [
          ...(detailedStands ? tracksideMaterials : []),
          ...finishes,
          { id: 10, texture: 'trim', roughness: .92, relief: .00014 },
          { id: 12, texture: 'trim', roughness: .56, emission: .63 },
          ...(openWheel ? [
            { id: 1, texture: 'trim', roughness: .25, reflection: .055 },
            { id: 11, texture: 'trim', roughness: sunny ? .76 : .61, relief: .00036, reflection: sunny ? .018 : .046 },
          ] : []),
          ...(sports?.wrap ? [{ id: 14, texture: 'wrap', roughness: 0.32, reflection: 0.04 }] : []),
          ...(gravel ? gravelSurfaces(sunny) : alpineLake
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
              ]
            : []),
          ...(coast || alpineLake ? [{
            id: 31,
            texture: 'lake',
            projection: 'xz',
            tileSize: coast ? 42 : 52,
            relief: 0.086,
            roughness: 0.22,
            reflection: 0.22,
          }] : []),
          ...(venue
            ? [
                { id: 20, texture: 'event', emission: night ? 0.79 : sunny ? 0 : 0.61 },
                ...(meadow ? [{ id: 21, texture: 'meadow', projection: 'xz', tileSize: 14, roughness: 1 }] : []),
                ...(venue.surfaces ?? []),
              ]
            : []),
          ...(original || stage
            ? []
            : [{ id: 31, texture: 'facades', emission: night ? 3.2 : sunny ? 0 : 2.4 }]),
          ...(street ? [{ id: 23, texture: 'stone', roughness: 0.96, relief: 0.002 }] : []),
        ],
        layers: [
          ...(gravel ? [] : [{ id: 26, mask: 'asphaltWear' }]),
          { id: 27, flakes: 0.08, beads: sunny ? 0 : 0.6 },
          { id: 19, flakes: 0.18, beads: sunny ? 0 : 0.6 },
        ],

        types: {
          metallicPaint: 19,
          ...(stage && !gravel && { cliff: 23 }),
          steel: 24,
          cutout: 25,
          ...(!gravel && { wetAsphalt: 26, roadPaint: 29 }),
          clearcoat: 27,
          led: 28,
          tintedGlass: 30,
        },
      },
      ...(stage && !gravel && { cliff: { tileSize: 6.7, relief: 1.75 } }),
      haze: light.haze,
      groundShadow: contact,
      ...(duel && { groundShadows: [contact] }),
      lens: sunny ? undefined : { capacity: lensCapacity },
      reflections: { distance: 52, ripple: alpineLake ? .9 : .66, scatter: true },
      sprites: sunny && !gravel ? undefined : { capacity, sharp: true, color: [0.54, 0.66, 0.82] },
      volumetrics: false,
      occlusion: { strength: sunny && !night ? 1.2 : 1.05, temporal: true },
      asphalt: { tileSize: sunny ? 3 : 3.1, wetness: sunny ? 0 : alpineLake ? .865 : 1, relief: sunny ? .58 : alpineLake ? .7 : .56 },
    },
  }
}
