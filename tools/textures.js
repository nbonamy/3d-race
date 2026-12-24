// Rebuild the linear material maps with "node tools/textures.js".
import { PNG } from 'pngjs'
import { writeFileSync } from 'node:fs'
import { length, halfWidthAt, courses, selectCircuit, shelter } from '../src/track.js'
import { racingLine, drainage } from '../src/pavement.js'

const track = process.argv[2]
let seed = 8097
const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const noiseTable = Float32Array.from({ length: 1024 * 1024 }, () => rand() - 0.5)
const mix = (a, b, t) => a + (b - a) * t
const clamp = (x) => Math.min(1, Math.max(0, x))
const smooth = (x) => x * x * (3 - 2 * x)
function noise(x, y, n) {
  const u = x * n,
    v = y * n,
    a = Math.floor(u),
    b = Math.floor(v)
  const value = (i, j) => noiseTable[((i + n) % n) + 1024 * ((j + n) % n)]
  const f = smooth(u - a)
  return mix(
    mix(value(a, b), value(a + 1, b), f),
    mix(value(a, b + 1), value(a + 1, b + 1), f),
    smooth(v - b),
  )
}
function texture(name, n, pixel) {
  if (track && { baku: 'limestone', vegas: 'marquee' }[track] !== name) return
  const image = new PNG({ width: n, height: n })
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const values = pixel(i / n, j / n)
      for (let k = 0; k < 4; k++) image.data[4 * (j * n + i) + k] = Math.round(255 * clamp(values[k] ?? 1))
    }
  writeFileSync(new URL('../public/' + name + '.png', import.meta.url), PNG.sync.write(image))
}
// Aggregate bonded in asphalt. The gaps between chips are rougher and darker.
texture('aggregate', 1024, (x, y) => {
  const patch = noise(x, y, 5) + 0.57 * noise(x, y, 13) + 0.29 * noise(x, y, 33)
  const chips = noise(x, y, 183) + 0.72 * noise(x, y, 315) + 0.36 * noise(x, y, 832)
  const grit = noise(x, y, 64) + 0.7 * noise(x, y, 93)
  const pits = Math.min(0, chips + 0.12) * 0.53
  const crown = Math.min(0.18, chips * 0.44) + grit * 0.17
  return [
    0.54 + 0.16 * patch + crown + pits,
    0.37 + 0.86 * patch + 0.32 * grit - 0.26 * chips,
    0.53 + 0.17 * patch + 0.17 * grit + 0.29 * chips + 0.27 * (rand() - 0.5) + pits,
  ]
})
texture('ground', 512, (x, y) => {
  const n =
    0.742 + 0.3 * noise(x, y, 7) + 0.21 * noise(x, y, 26) + 0.23 * noise(x, y, 63) + 0.29 * (rand() - 0.5)
  return [n, n, n]
})
texture('mist', 256, (x, y) => {
  const radial = clamp(1 - 4 * ((x - 0.5) ** 2 + (y - 0.5) ** 2))
  const f =
    noise(x, y, 5) +
    0.73 * noise(x, y, 11) +
    0.57 * noise(x, y, 21) +
    0.49 * noise(x, y, 48) +
    0.28 * noise(x, y, 97)
  return [1, 1, 1, radial ** 1.25 * clamp(0.42 + f * 0.79 + (rand() - 0.5) * 0.49)]
})

// One UV unwrap of the whole circuit. AsphaltWear uses linear channels for
// tire rubber, drainage and roughness. The image origin is at the top left.
for (const { id, stops, survey, gravel } of courses) {
  if (gravel) continue
  if (track && id !== track) continue
  const initialSeed = seed
  if (survey) seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 0)
  selectCircuit(id)
  const wear = new PNG({ width: id === 'brume' ? 384 : id === 'turini' ? 128 : 256, height: 4096 })

  for (let j = 0; j < wear.height; j++) {
    const s = length * (1 - (j + 0.5) / wear.height),
      halfWidth = halfWidthAt(s),
      line = racingLine(s)
    const braking = stops.reduce((v, t) => Math.max(v, Math.exp(-((s - t) ** 2) / 1140)), 0)
    const flare = Math.sin(s * 0.046) * 0.61
    for (let i = 0; i < wear.width; i++) {
      const x = halfWidth * ((2 * (i + 0.5)) / wear.width - 1)
      const lane = x - line
      const streak = noise(lane / 4 + 1, (s / length) * 5, 157)
      const patches = noise(x / 34, (s / length) * 11, 79)
      const tyre = drainage(lane + 0.07 * patches)
      const band = Math.exp(-lane * lane * 0.37)
      const skid = Math.max(0, 1 - Math.abs(Math.abs(lane - flare) - 0.85) * 6)
      const joint = Math.max(0, 1 - Math.abs(Math.abs(x + 0.02 * patches) - 3.28) * 19)
      const flecks = rand() ** 7
      const rubber =
        (tyre * (0.34 + 0.36 * braking) + 0.19 * band + skid * braking * 0.82) *
          (0.91 + 0.72 * streak + 0.38 * patches) +
        0.212 * joint +
        flecks * 0.22 * Math.max(0, Math.abs(x) - 4.5)
      const dry = shelter(s) * 0.97 + tyre * (0.5 + 0.32 * patches + 0.31 * streak) + 0.093 * band
      const rough =
        0.029 + 0.26 * patches + 0.231 * joint + 0.22 * flecks + 0.16 * Math.max(0, Math.abs(x) - 5.25)
      const idx = 4 * (i + j * wear.width)
      for (const [k, value] of [rubber, dry, rough].entries())
        wear.data[idx + k] = Math.round(63 * clamp(value)) * 4
      wear.data[idx + 3] = 255
    }
  }
  writeFileSync(
    new URL('../public/' + (id === 'brume' ? 'wear' : id) + '.png', import.meta.url),
    PNG.sync.write(wear),
  )
  if (id === 'alpine' || survey) seed = initialSeed
}

// One concrete ceiling bay. Formwork joints and recessed tie holes follow
// the curve with the mesh UVs. Keep the aggregate subtle at driving speed.
texture('concrete', 512, (u, v) => {
  const x = u * 15.4 - 8.5
  const z = (v - 0.5) * 12
  const seam = (d, period) => Math.abs(d - Math.round(d / period) * period)
  const dx = seam(x, 2.4),
    dz = seam(z, 3)
  const joints = Math.min(dx, dz)
  const hole = Math.hypot(dx - 0.21, dz - 0.27)
  const grain =
    0.079 * noise(u, v, 8) + 0.065 * noise(u, v, 35) + 0.062 * noise(u, v, 129) + 0.074 * (rand() - 0.5)
  const edge = 0.05 * Math.exp(-10 * joints) + (joints < 0.021 ? 0.19 : 0)
  const dirt = 0.04 * Math.exp(-Math.abs(Math.abs(x) - 4.5) * 3)
  const n = 0.79 + grain - edge - dirt - (hole < 0.04 ? 0.29 : 0)
  return [n, n, n]
})

// Long wind ripples cross smaller wavelets on the lake.
texture('lake', 512, (u, v) => {
  const waves = noise(u, 4 * v, 17) * 0.2 + noise(u, 3 * v, 39) * 0.14 + noise(u, v, 6) * 0.084
  const l = 0.76 + waves + 0.065 * noise(u, 2 * v, 128)
  return [l, l, l]
})

// Uneven limestone courses on the Old City wall. Keep the joints at the
// same world height on the curved towers as on the straight curtain walls.
texture('limestone', 512, (u, v) => {
  const y = v * 17 + 0.046 * noise(u, v, 31) + 0.052 * noise(u, v, 101)
  const row = Math.floor(y)
  const x = u * 9 + 0.38 * Math.sin(((2 * Math.PI * row) / 17) * 5) + 0.055 * noise(u, v, 76)
  const joint = Math.min(Math.abs(y - Math.round(y)), 1.8 * Math.abs(x - Math.round(x)))
  const block = noise((Math.floor(x) + 9) / 9, (row + 17) / 17, 27)
  const grain = noise(u, v, 128) * 0.09 + noise(u, v, 345) * 0.095 + noise(u, v, 506) * 0.064
  const patina = 0.13 * block + noise(u, v, 8) * 0.104 + noise(u, v, 33) * 0.063
  const value = 0.827 + patina + grain - 0.237 * Math.exp(-joint * 19)
  return [value, value * 0.932 + 0.055 * block, value * 0.82 + 0.065 * block]
})

// A continuous LED wrap. The chequered ribbon weaves between two neon
// trails. Longitude repeats exactly where the panorama closes.
texture('marquee', 1024, (u, v) => {
  const a = 2 * Math.PI * u
  const center = 0.51 + 0.168 * Math.sin(a * 3) + 0.069 * Math.cos(a * 6 + 0.67)
  const t = (v - center) * 5.45
  const race = Math.abs(t) < 0.5
  const i = Math.floor((u + 0.014 * t) * 72)
  const j = Math.floor((t + 0.5) * 5)
  const pulse = 0.5 + 0.5 * Math.sin(2 * a + v * 5)
  const stripe = race && !((i + j) & 1)
  const edge = Math.exp(-66 * Math.abs(Math.abs(t) - 0.554))
  const trail =
    Math.abs(t) > 0.62 && Math.abs(t) < 1.86
      ? 0.75 * Math.pow(Math.sin(21 * t + 0.51 * Math.cos(a * 7)), 14) * (0.65 + 0.35 * Math.cos(a * 9 + t))
      : 0
  const light =
    (0.15 + trail + 0.38 * Math.exp(-2 * Math.abs(t))) * (0.45 + 0.55 * Math.sin(a * 5 + v * 4) ** 2)
  const glow = race ? (stripe ? 0.99 : 0.195) : light + edge
  const c = stripe ? 0.73 : 0
  return [
    c + glow * (0.21 + 0.84 * pulse),
    c + glow * (0.14 + 0.68 * (1 - pulse)),
    c + glow * (1.12 - 0.57 * pulse) + 0.095,
  ]
})
