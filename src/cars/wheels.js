import { LatheGeometry, Vector2 } from 'three'
import { decal } from '../livery.js'
import { wrap } from './wrap.js'

const black = [0.004, 0.005, 0.006, 8]
const rubber = [0.023, 0.025, 0.029, 8]
const liner = [0.021, 0.024, 0.026, 8]
const alloy = [0.48, 0.47, 0.46, 24]
const trim = [1, 1, 1, 15]
const axle = [0, 0, Math.PI / 2]
const tau = Math.PI * 2

// Wheel radii refer to the bead seat. Rotor diameters and independent axle
// offsets keep each brake pack recessed behind its own rim.
const sets = {
  a110: {
    rim: [0.2286, 0.2286], disc: [0.355, 0.33],
    finish: [0.89, 0.92, 0.97, 27], caliper: [0.29, 0.014, 0.009, 9],
  },
  yaris: {
    rim: [0.1905, 0.1905], disc: [0.30, 0.30],
    finish: [0.37, 0.39, 0.42, 24], caliper: [0.38, 0.052, 0.016, 9],
  },
  'amg-gt3': {
    rim: [0.2286, 0.2286], disc: [0.390, 0.355], row: 0,
    finish: [0.047, 0.054, 0.065, 24], caliper: [0.76, 0.28, 0.016, 9],
  },
  'gt3-rs': {
    rim: [0.254, 0.2667], disc: [0.410, 0.390], row: 4,
    finish: [0.57, 0.009, 0.012, 27], caliper: [0.97, 0.61, 0.008, 9],
  },
  tr010: {
    rim: [0.2286, 0.2286], disc: [0.380, 0.355], row: 8,
    finish: [0.32, 0.335, 0.345, 24], caliper: [0.123, 0.112, 0.098, 24],
  },
}

// Cross sections run along the wheel axis in metres, from inboard to outboard.
function lathe(b, side, profile, material, n = 56) {
  const shape = profile.map(([x, r]) => new Vector2(r, x))
  b.emit(new LatheGeometry(shape, n).rotateZ(-side * Math.PI / 2), material)
}

function brakes(b, side, h, rotor, car) {
  const back = h - 0.094, face = h - 0.062
  const ceramic = car.id === 'gt3-rs', carbon = car.id === 'tr010'
  const material = carbon ? [0.045, 0.043, 0.041, 8] : [0.135, 0.125, 0.113, 24]
  lathe(b, side, [[back, 0.04], [back, rotor], [face - 0.002, rotor], [face, rotor - 0.002],
    [face, rotor * 0.49]], material)
  lathe(b, side, [[face, rotor * 0.53], [face + 0.006, rotor * 0.51], [face + 0.01, 0.068],
    [h - 0.036, 0.059], [h - 0.036, 0.004]], liner, 32)
  for (let i = 0; i < 10; i++) {
    const a = i * tau / 10
    b.cyl(side * (face + 0.008), 0.084 * Math.cos(a), 0.084 * Math.sin(a), 0.005, 0.006, alloy, 0.005, axle, 6)
  }
  if (carbon) return
  // The PCCB discs are cross drilled. The vented AMG discs have swept slots.
  for (let i = 0; i < 18; i++) {
    const a = i * tau / 18
    if (ceramic) {
      for (const f of [0.61, 0.73, 0.84, 0.94]) {
        const y = rotor * f * Math.cos(a + f * 0.41), z = rotor * f * Math.sin(a + f * 0.41)
        b.patch(5, 1, (u, v) => [side * (face + 0.0007),
          y + 0.0035 * v * Math.cos(tau * u), z + 0.0035 * v * Math.sin(tau * u)], black)
      }
    } else {
      b.patch(1, 2, (u, v) => {
        const angle = a + 0.116 * v + 0.018 * u, r = rotor * (0.62 + 0.33 * v)
        return [side * (face + 0.001), r * Math.cos(angle), r * Math.sin(angle)]
      }, liner)
    }
  }
}

export function sportsCaliper(b, car, side, front) {
  const i = front ? 0 : 1, h = car.tyres[i] / 2
  const { disc, caliper } = sets[car.id]
  const r = disc[i] / 2, direction = front ? 1 : -1
  const arc = front ? 0.66 : 0.54
  // The caliper bridges both faces of the disc and follows its curvature.
  const contour = [[-0.108, -0.037], [-0.108, 0.006], [-0.09, 0.013], [-0.044, 0.013],
    [-0.033, 0.001], [-0.033, -0.046], [-0.047, -0.058], [-0.063, -0.058], [-0.108, -0.037]]
  b.patch(8, 12, (u, v) => {
    const [x, dr] = contour[Math.round(8 * u)]
    const a = (2 * v - 1) * arc
    const cap = Math.min(1, (1 - Math.abs(2 * v - 1)) * 6)
    const radius = r - 0.022 + (dr + 0.022) * cap
    return [side * (h - 0.07 + (x + 0.07) * cap), radius * Math.sin(a), direction * radius * Math.cos(a)]
  }, caliper)
  for (const s of [-1, 1]) {
    const y = s * r * 0.355
    b.cyl(side * (h - 0.032), y, direction * (r - 0.045), 0.009, 0.005, liner, 0.009, axle, 8)
    b.cyl(side * (h - 0.028), y, direction * (r - 0.045), 0.004, 0.004, alloy, 0.004, axle, 6)
  }
  if (car.id !== 'tr010' && !car.rally) {
    decal(b, car.id === 'gt3-rs' ? 'PORSCHE' : 'AMG', (u, v) =>
      [side * (h - 0.031), side * direction * (u - 0.5) * 0.095, direction * (r - 0.018 + (v - 0.5) * 0.016)], black)
  }
}

export function sportsWheel(b, car, side, front, sunny) {
  const i = front ? 0 : 1, r = car.radii[i], h = car.tyres[i] / 2
  const { rim, disc, finish } = sets[car.id], lip = rim[i]
  const tread = [[-h + 0.015, lip], [-h, lip + 0.026], [-h + 0.006, r - 0.032], [-h + 0.016, r - 0.012],
    [-h + 0.031, r - 0.003], [-h + 0.049, r]]
  const grooves = sunny ? [-0.26, 0.27] : [-0.54, -0.19, 0.19, 0.54]
  if (car.id !== 'yaris' && (!sunny || car.id === 'gt3-rs')) {
    for (const v of grooves) {
      const x = h * v, w = sunny ? 0.0035 : 0.005
      tread.push([x - w, r], [x - w * 0.66, r - 0.006], [x + w * 0.66, r - 0.006], [x + w, r])
    }
  }
  tread.push([h - 0.049, r], [h - 0.031, r - 0.003], [h - 0.016, r - 0.012], [h - 0.007, r - 0.029])
  if (car.id === 'yaris') {
    // Chamfered shoulders and alternating, open blocks on the 15-inch gravel tyre.
    lathe(b, side, tread.map(([x, radius]) => [x, Math.min(radius, r - 0.009)]), rubber, 64)
    for (let k = 0; k < 44; k++) for (const sign of [-1, 1]) {
      const row = [[0.003, -0.003], [0.01, 0], [0.059, 0], [0.08, -0.005], [0.092, -0.016]]
      b.patch(4, 3, (u, v) => {
        const [x, depth] = row[Math.round(4 * u)]
        const a = (k + sign * .16 + u * .36 + v * .79) * tau / 44
        const radius = r + depth - (v === 1 || v === 0 ? .012 : 0)
        return [sign * x, Math.cos(a) * radius, Math.sin(a) * radius]
      }, [0.033, 0.032, 0.032, 8])
    }
  } else lathe(b, side, tread, rubber, 64)
  lathe(b, side, [[-h + 0.015, lip + 0.002], [-h + 0.015, lip - 0.013], [h - 0.024, lip - 0.013]], liner)
  // Occluded inner barrel and wheel well behind the vented brake pack.
  lathe(b, side, [[-h + 0.019, lip], [-h + 0.019, 0.001]], black, 32)
  lathe(b, side, [[h - 0.029, lip - 0.013], [h - 0.009, lip - 0.01], [h - 0.006, lip - 0.006],
    [h - 0.006, lip + 0.004], [h - 0.01, lip + 0.008], [h - 0.018, lip + 0.006]], finish)
  brakes(b, side, h, disc[i] / 2, car)
  if (car.rally) {
    lathe(b, side, [[h - .05, .001], [h - .026, .085], [h - .012, .073], [h - .018, .059], [h - .019, .001]], finish, 40)
    for (let i = 0; i < 5; i++) {
      const a = i * tau / 5
      const y = Math.cos(a) * .046, z = Math.sin(a) * .046
      b.cyl(side * (h - .017), y, z, .014, .005, black, .014, axle, 10)
      b.cyl(side * (h - .012), y, z, .009, .01, alloy, .009, axle, 6)
    }
    b.cyl(side * (h - .012), 0, 0, .027, .014, liner, .027, axle, 14)
    return
  }
  // Recessed centre lock with a splined collar.
  lathe(b, side, [[h - 0.056, 0.055], [h - 0.033, 0.068], [h - 0.024, 0.059],
    [h - 0.026, 0.047], [h - 0.035, 0.043]], finish, 32)
  lathe(b, side, [[h - 0.056, 0.047], [h - 0.022, 0.045], [h - 0.021, 0.039]], black, 28)
  const lock = car.id === 'amg-gt3' ? [0.4, 0.28, 0.12, 24] : [0.1, 0.095, 0.09, 24]
  b.cyl(side * (h - 0.019), 0, 0, 0.039, 0.024, lock, 0.039, axle, 12)
  b.cyl(side * (h - 0.006), 0, 0, 0.028, 0.005, black, 0.028, axle, 18)
  b.cyl(side * (h - 0.003), 0, 0, 0.017, 0.002, liner, 0.017, axle, 12)
  if (car.id === 'gt3-rs') {
    for (let k = 0; k < 12; k++) {
      const a = k * tau / 12
      b.box(side * (h - 0.006), 0.034 * Math.cos(a), 0.034 * Math.sin(a), 0.006, 0.009, 0.008, liner, 0, [a, 0, 0])
    }
    b.box(side * (h - 0.001), 0, 0, 0.002, 0.006, 0.031, alloy)
  }
}

// Taper the spoke in both width and depth. Rows are [radius, tangential
// offset, half width, recess] in the plane of the wheel.
const section = [[-1, 0.45], [-0.98, 0.12], [-0.8, 0], [0.8, 0], [0.98, 0.12], [1, 1], [-1, 1], [-1, 0.45]]
function spokes(b, car, side, h, rim, finish) {
  function blade(a, rows) {
    const cs = Math.cos(a), sn = Math.sin(a)
    b.patch(7, rows.length - 1, (u, v) => {
      const [x, d] = section[Math.round(u * 7)]
      const [radius, shift, w, depth] = rows[Math.round(v * (rows.length - 1))]
      const t = shift + x * w
      return [side * (h - depth - d * 0.019), cs * radius - sn * t, sn * radius + cs * t]
    }, finish)
  }
  if (car.id === 'a110') {
    for (let k = 0; k < 10; k++) {
      blade(k * tau / 10, [[.056, 0, .019, .025], [.086, 0, .021, .016],
        [.154, .003, .014, .009], [rim - .035, .006, .016, .008], [rim - .01, .006, .029, .015]])
    }
  } else if (car.rally) {
    for (let k = 0; k < 14; k++)
      blade(k * tau / 14, [[.068, 0, .0165, .017], [.095, 0, .013, .008],
        [.143, 0, .012, .009], [rim - .012, 0, .023, .013]])
    lathe(b, side, [[h - .017, rim - .035], [h - .007, rim - .027], [h - .007, rim - .01]], finish)
  } else if (car.id === 'gt3-rs') {
    for (let k = 0; k < 7; k++) for (const sign of [-1, 1]) {
      const a = k * tau / 7
      blade(a, [[0.052, sign * 0.023, 0.009, 0.025], [0.106, sign * 0.003, 0.012, 0.017],
        [0.133, sign * 0.01, 0.007, 0.013], [rim - 0.017, sign * 0.05, 0.0048, 0.008]])
      blade(a, [[0.078, sign * 0.011, 0.006, 0.024], [0.069, sign * 0.035, 0.008, 0.022]])
    }
  } else if (car.id === 'amg-gt3') {
    for (let k = 0; k < 5; k++) for (const sign of [-1, 1]) {
      blade(k * tau / 5, [[0.044, sign * 0.014, 0.019, 0.031], [0.082, sign * 0.026, 0.012, 0.031],
        [0.14, sign * 0.033, 0.008, 0.014], [rim - 0.01, sign * 0.034, 0.006, 0.008]])
    }
  } else {
    for (let k = 0; k < 10; k++) {
      const a = tau * (k + 0.5) / 10
      blade(a, [[0.05, 0, 0.024, 0.029], [0.082, 0, 0.016, 0.026],
        [0.139, 0, 0.012, 0.015], [0.178, 0, 0.02, 0.01]])
      for (const s of [-1, 1]) blade(a, [[0.15, 0, 0.014, 0.012],
        [0.181, s * 0.017, 0.017, 0.008], [0.201, s * 0.036, 0.014, 0.009]])
      b.cyl(side * (h - 0.007), 0.213 * Math.cos(a), 0.213 * Math.sin(a), 0.003, 0.003, liner, 0.003, axle, 6)
    }
    lathe(b, side, [[h - 0.024, rim - 0.01], [h - 0.008, rim - 0.009],
      [h - 0.009, rim - 0.028], [h - 0.025, rim - 0.029]], finish)
  }
  b.cyl(side * (h - 0.014), rim - 0.022, 0, 0.005, 0.022, black, 0.005, axle, 8)
}

export function wheelFace(b, car, side, front, moving) {
  const i = front ? 0 : 1, h = car.tyres[i] / 2, r = car.radii[i]
  const { finish, rim, row } = sets[car.id], lip = rim[i]
  const strip = (row ?? 0) + i + (moving ? 2 : 0)
  const wall = new LatheGeometry([
    new Vector2(lip + 0.003, h - 0.013), new Vector2(lip + 0.012, h - 0.005),
    new Vector2(lip + 0.029, h), new Vector2(r - 0.048, h), new Vector2(r - 0.028, h - 0.007),
  ], 64).rotateZ(-side * Math.PI / 2)
  const { uv } = wall.attributes
  for (let k = 0; k < uv.count; k++)
    uv.setXY(k, 1 - uv.getX(k), 1 - (strip + 0.98 - 0.96 * uv.getY(k)) / 24)
  if (car.rally) {
    b.emit(wall, rubber)
    if (!moving) for (const offset of [0, Math.PI]) {
      if (car.id === 'a110') {
        decal(b, 'MICHELIN', (u, v) => {
          const a = offset + side * (.5 - u) * 1.14, radius = .259 + .021 * v
          return [side * (h + .001), radius * Math.cos(a), radius * Math.sin(a)]
        }, [0.93, 0.94, 1, 8])
        const a = offset + side * .67
        b.box(side * (h + .001), .269 * Math.cos(a), .269 * Math.sin(a), .002, .02, .029,
          [1, .77, .006, 8], 0, [a, 0, 0])
        continue
      }
      wrap(b, 28, 1, (u, v) => {
        const a = offset + side * (.5 - u) * 1.06, radius = .267 - v * .045
        return [side * (h + .001), radius * Math.cos(a), radius * Math.sin(a)]
      }, [1230, 1610, 708, 108])
      for (const sign of [-1, 1]) {
        const a = offset + sign * .85
        b.box(side * (h + .001), .249 * Math.cos(a), .249 * Math.sin(a), .002, .033, .045,
          [1, .49, .006, 8], 0, [a, 0, 0])
      }
    }
  } else b.emit(wall, trim)
  if (!moving) return spokes(b, car, side, h, lip, finish)
  // Average the spokes over the hub, rotor and barrel separately. Keep the
  // blurred rotor behind the fixed caliper so its colour survives at speed.
  const rotor = sets[car.id].disc[i] / 2
  const carbon = car.id === 'tr010'
  const track = carbon ? 0.041 : 0.097
  let inner = 0.055
  for (const [outer, coverage, base] of [
    [0.069, 0.54, 0.018], [0.088, 0.37, 0.022], [rotor * 0.54, 0.27, 0.013],
    [rotor * 0.64, 0.21, track * 0.73], [rotor - 0.006, 0.16, track],
    [rotor, 0.15, track * 1.32], [lip - 0.025, 0.1, 0.009], [lip - 0.01, 0.19, 0.019],
  ]) {
    if (car.rally && outer <= inner) continue
    const fill = carbon ? coverage * 1.55 : coverage
    const shade = finish.slice(0, 3).map((v) => v * fill + (1 - fill) * base).concat(8)
    lathe(b, side, [[h - 0.048, outer], [h - 0.048, inner]], shade, 48)
    inner = outer
  }
}
