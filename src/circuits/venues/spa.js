import map from './spa.json' with { type: 'json' }
import { edgeBands, event, terrace, yellow, scarlet } from '../gp.js'
import { place, panel, ink, ivory, red, steel, warm } from '../raceway.js'

const slate = [0.073, 0.087, 0.104, 8],
  timber = [0.21, 0.09, 0.033, 8]
function chalet(b, s, x, y, yaw) {
  place(
    b,
    s,
    x,
    () => {
      b.box(0, 0, 0, 15, 12, 8, ivory)
      b.box(0, -2.62, 0, 15.2, 5.75, 8.17, slate)
      for (const sign of [-1, 1]) {
        for (let i = -2; i <= 2; i++) b.box(i * 2.85, -1.69, sign * 4.15, 2.52, 3.54, 0.12, ink)
        for (let j = 0; j < 2; j++)
          for (let i = -1; i <= 1; i++) b.box(sign * 7.51, 1.53 + 2.01 * j, i * 2, 0.1, 1.28, 1.19, ink)
        b.box(0, 6.53, 0, 15, 2.4, 4.76, ivory)
        b.box(0, 7.19, sign * 2.35, 16.9, 0.45, 5.83, slate, 0, [sign * 0.51, 0, 0])
        b.box(sign * 6, 7.37, 0, 1.08, 4.35, 0.86, red)
        b.box(0, 3.54, sign * 4.12, 15, 1.69, 0.2, timber)
        for (let i = -3; i <= 3; i++) {
          b.box(i * 2, 3.65, sign * 4.26, 1.05, 1.39, 0.12, ink)
          b.box(i * 2, 1.29, sign * 4.1, 1.21, 1.77, 0.16, i === 0 ? timber : ink)
          b.box(i * 2, 3.6, sign * 4.36, 0.057, 1.43, 0.06, ivory)
        }
        b.box(0, 2.52, sign * 4.48, 15.2, 0.15, 1.3, slate)
        b.box(0, 3.25, sign * 5.13, 15.2, 0.075, 0.08, timber)
      }
    },
    y,
    yaw,
  )
}

// The old endurance pits step downhill towards the stream. At the top of
// the climb a deeper tier of seats sits beneath the cantilevered canopy.
function landmarks(b) {
  edgeBands(b, 2255, 2310, 1, [[0.135, 0.13, 0.122, 0]], 2.3)
  chalet(b, 1088, -33, 6, 0.47)
  chalet(b, 179, -46, 4, 1.09)
  for (let i = 0; i < 24; i++)
    place(
      b,
      406 + 14 * i,
      24,
      () => {
        b.box(0, 1.6, 0, 14.2, 6.6, 12, slate)
        panel(b, 2, 0, 6.33, 5.83, 14, 2.98, 7, 1)
        b.box(0, 6.16, -0.17, 14.1, 3.24, 11.88, ink)
        b.box(0, 4.75, 1, 14.2, 0.23, 13.2, ivory)
        b.box(0, 8.05, 0, 14.4, 0.51, 13.1, red)
        for (const x of [-4.6, 0, 4.6]) {
          b.box(x, 2, 6.08, 4.18, 3.9, 0.17, steel)
          b.box(x, 4.35, 6.21, 4, 0.09, 0.08, warm)
        }
        b.box(0, 5.63, 7.56, 14.15, 0.08, 0.08, steel)
      },
      0,
      -Math.PI / 2,
    )
  terrace(b, 956, 1056, -1, 33, { depth: 19, rise: 11, roof: slate })
  terrace(b, 612, 802, -1, 18, { depth: 12, rise: 8, trim: red, roof: ivory })
  terrace(b, -173, 39, -1, 15, { depth: 19, rise: 10, trim: red, roof: ivory })
  // Upper glass hospitality ribbon and crenellated parapet of the F1 pits.
  for (let i = 0; i < 23; i++)
    place(
      b,
      -207 + i * 12,
      24,
      () => {
        b.box(0, 11.8, 0, 12.12, 3, 12, ink)
        panel(b, 2, 0, 11.81, 6.1, 12, 2.84, 8, 1)
        b.box(0, 13.32, 1, 12.12, 0.28, 14.6, ivory)
        b.box(0, 13.44, 8.27, 11.8, 0.85, 0.18, slate)
        if (i % 3 === 0) b.box(0, 14.02, 0, 6, 1.4, 6, steel)
      },
      0,
      -Math.PI / 2,
    )
}

export default event({
  map,
  firs: true,
  kerbs: [scarlet, yellow],
  colors: ['#030404', '#ffce21', '#fd2936'],
  sun: (sunny) => (sunny ? [0.51, 0.71, -0.78] : [-0.48, 0.085, 0.96]),
  forest(s, side, d, x, z) {
    if (d > 78) return Math.sin(x * 0.019 + z * 0.003) + Math.cos(z * 0.022) < -1.42 ? 0.26 : 0.88
    if (s < 815 || s > 6360 || (s < 1210 && side < 0)) return d > 64 ? 0.81 : 0
    if ((s > 2140 && s < 3140) || (s > 4610 && s < 5100) || (s > 5410 && s < 6100)) return d > 41 ? 0.86 : 0
    return 0.97
  },
  garages: [[-207, 24, 1]],
  stands: [
    [61, -1, 5, false, 16],
    [182, -1, 5, true, 34],
    [390, -1, 13, false, 17],
    [1056, 1, 9, true, 36],
    [2150, -1, 11, false, 34],
    [2470, -1, 7, false, 35],
    [2806, -1, 8, false, 36],
    [4690, -1, 8, false, 33],
    [4970, -1, 11, false, 36],
    [6460, -1, 9, false, 36],
    [6706, -1, 6, true, 18],
  ],
  bridges: [[30, true], [811], [2065], [6330]],
  gantries: [
    [1657, 'KESTREL'],
    [3464, 'RAINLINE'],
    [5201, 'KESTREL'],
  ],
  fences: [
    [-324, 170],
    [181, 320, -1],
    [340, 810],
    [900, 1155, -1],
    [2100, 2300, -1],
    [2650, 2940, -1],
    [4620, 5140, -1],
    [6445, 6670],
  ],
  signs: [
    [-251, 194, 1, ink, 'KESTREL', yellow],
    [-202, 119, -1, red],
    [175, 273, -1, ink],
    [362, 750, 1, red],
    [735, 934, -1, ink, 'KESTREL', yellow],
    [914, 1060, -1, red],
    [1090, 1310, 1, ink],
    [1830, 2270, -1, red],
    [2420, 2570, -1, ink],
    [2710, 2900, -1, ink, 'KESTREL', yellow],
    [3470, 3810, 1, red],
    [4260, 4400, -1, ink],
    [4690, 5030, -1, red],
    [5370, 5670, -1, ink, 'KESTREL', yellow],
    [5750, 6120, 1, red],
    [6440, 6615, -1, ink],
  ],
  landmarks,
})
