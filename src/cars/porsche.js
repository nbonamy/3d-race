import { BufferGeometry, Float32BufferAttribute } from 'three'
import { bell, clamp01, mix, section } from '../bodywork.js'
import { decal } from '../livery.js'

const sides = [-1, 1]
const ice = [0.55, 0.598, 0.645, 27], shark = [0.012, 0.235, 0.38, 19]
const guards = [0.68, 0.004, 0.012, 27], lacquer = [0.008, 0.011, 0.016, 27]
const alloy = [0.44, 0.475, 0.51, 24], tungsten = [0.085, 0.1, 0.122, 24]
const shade = [0.002, 0.003, 0.005, 8], rubber = [0.015, 0.018, 0.024, 8]
const carbon = [1, 1, 1, 16], grille = [1, 1, 1, 17]
const glass = [0.002, 0.005, 0.008, 30], white = [0.81, 0.84, 0.88, 8]
const light = [1.24, 1.49, 1.81, 5]
const [nose, tail] = [-1.66, 1.76]
const pi = Math.PI
const between = (a, b, t) => a.map((v, i) => mix(v, b[i], t))
const arc = (u) => 0.5 - 0.5 * Math.cos(pi * u)
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))
const smooth = (t) => clamp01(t) ** 2 * (3 - 2 * clamp01(t))

// Weld a closed seam or the apex of a taper before computing its normals.
// The same small polygons also let vinyl meet an edge precisely.
function mesh(b, material, build) {
  const positions = [], indices = [], vertices = new Map()
  function vertex(p) {
    const key = p.map(x => Math.round(x * 1e6)).join(',')
    if (!vertices.has(key)) {
      vertices.set(key, positions.length / 3)
      positions.push(...p)
    }
    return vertices.get(key)
  }
  build(points => {
    const ids = points.map(vertex)
    for (let i = 2; i < ids.length; i++) {
      const a = ids[0], d = ids[i - 1], e = ids[i]
      if (a !== d && a !== e && d !== e) indices.push(a, d, e)
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  b.emit(geometry, material)
}

function clipped(points, distance) {
  const poly = []
  for (let i = 0; i < points.length; i++) {
    const a = points[i], d = points[(i + 1) % points.length]
    const h = distance(a), next = distance(d)
    if (h >= 0) poly.push(a)
    if (h * next < 0) poly.push(between(a, d, h / (h - next)))
  }
  return poly
}

function joined(b, nu, nv, point, material, clip) {
  mesh(b, material, face => {
    let prev = path(nu, u => point(u, 0))
    for (let j = 1; j <= nv; j++) {
      const next = path(nu, u => point(u, j / nv))
      for (let i = 0; i < nu; i++) {
        const quad = [next[i], prev[i], prev[i + 1], next[i + 1]]
        face(clip ? clipped(quad, clip) : quad)
      }
      prev = next
    }
  })
}

// Longitudinal stations in metres, with separate guides for the pinch below
// the waist, the base of the glazing (or lid) and the top of each haunch.
//         Z    width    sill X, Y    crown X, Y    roll-off Y
const stations = [
  [nose,        .929,   .515, .689,   .718, .815,   .528],
  [-1.47,       .946,   .550, .740,   .753, .854,   .625],
  [-1.20,       .950,   .602, .793,   .780, .876,   .666],
  [-.96,        .941,   .650, .834,   .799, .883,   .650],
  [-.78,        .921,   .705, .858,   .801, .878,   .631],
  [-.59,        .884,   .768, .861,   .797, .868,   .626],
  [-.32,        .867,   .772, .870,   .792, .873,   .640],
  [.08,         .864,   .770, .884,   .787, .887,   .666],
  [.48,         .878,   .759, .899,   .787, .904,   .683],
  [.70,         .902,   .744, .908,   .783, .917,   .688],
  [.94,         .932,   .726, .919,   .778, .931,   .695],
  [1.257,       .950,   .653, .925,   .770, .949,   .682],
  [1.47,        .947,   .565, .918,   .751, .939,   .658],
  [1.60,        .940,   .526, .902,   .724, .917,   .641],
  [tail,        .928,   .505, .860,   .680, .873,   .620],
]
const rail = (z) => section(stations, z)
function shoulder(s, z, t) {
  const [, , a, y, x, h] = rail(z)
  return [s * mix(a, x, t), mix(y, h, arc(t)), z]
}

// Three deep scallops leave room for the blades beside the wheel wells.
function bladeRecess(z, y) {
  const front = smooth((-z - 1.382) / .102) * smooth((.5 - y) / .092)
  const door = smooth((z + 1.061) / .108) * smooth((-.645 - z) / .074) * smooth((.617 - y) / .091)
  const back = smooth((z - 1.445) / .111) * smooth((.63 - y) / .105)
  return .048 * Math.max(front, door, back)
}

function flank(s, z, y, lift = 0) {
  const [, width, , , x, h, roll] = rail(z)
  const t = clamp01((y - roll) / (h - roll))
  const radius = x + (width - x) * Math.sqrt(1 - t * t)
  const door = bell(z + .22, .61) * smooth((h - y) / .125)
  const crease = .679 + .095 * z
  const scallop = .057 * bell(y - crease + .148, .169) + .024 * bell(y - crease + .042, .046)
  const seam = .012 * bell(y - crease, .018)
  const sill = .033 * smooth((.225 - y) / .071) + .008 * bell(y - .216, .017)
  return [s * (radius + door * (seam - scallop) - sill - bladeRecess(z, y) + lift), y, z]
}

function arches(b, car, s, paint) {
  // The pressings run right into the arch, including its bevel, inner return
  // and a dark liner. Parameterising by angle also samples the vertical ends.
  const wheelEnds = []
  for (const [i, z] of car.axles.entries()) {
    const y = car.radii[i], r = y + .028, outer = r + .042
    const edge = (u, radius, lift = 0) => {
      const a = pi * u
      return flank(s, z - radius * Math.cos(a), y + radius * Math.sin(a), lift)
    }
    const arch = (u, v) => {
      const p = edge(u, outer), q = edge(u, r)
      q[0] = s * (.941 + .009 * Math.sin(pi * u) - bladeRecess(q[2], q[1]))
      return between(p, q, v)
    }
    // Break the painted lip horizontally at the top of each outlet.
    const cut = ([, h, depth]) => h - (depth > z ? (i ? .626 : .613) : (i ? 0 : .497))
    joined(b, 44, 2, arch, paint, cut)
    joined(b, 44, 2, arch, rubber, p => -cut(p))
    b.patch(44, 2, (u, v) => {
      const p = arch(u, 1)
      p[0] *= 1 - .41 * v
      return p
    }, shade)
    b.patch(24, 1, (u, v) => {
      const [, top, depth] = arch(u, 1)
      return [s * .56, mix(.121, top + .019, v), depth]
    }, shade)
    for (const u of [0, 1]) {
      const p = arch(u, 1), a = arch(u, 0)
      b.patch(3, 4, (t, v) => {
        const h = mix(.137, y, v)
        return between(flank(s, a[2], h), [p[0], h, p[2]], t)
      }, i && u === 0 ? paint : rubber)
      b.patch(1, 2, (t, v) => [p[0] * (1 - t * .41), mix(.115, y, v), p[2]], shade)
    }
    wheelEnds.push([z - outer, z + outer, y])
  }
  const [[a, b1, f], [c, d, r]] = wheelEnds

  // Keep the density near the crown high without subdividing the flat doors.
  const panel = (n, point) => {
    b.patch(n, 17, (u, v) => {
      const [z, y] = point(u)
      return flank(s, z, mix(y, rail(z)[5], 1 - (1 - v) ** 1.55))
    }, paint)
    b.patch(n, 6, (u, v) => shoulder(s, point(u)[0], v), paint)
  }
  const over = (start, end, y) => panel(44, (u) =>
    [mix(start, end, arc(u)), y + (end - start) * .5 * Math.sin(u * pi)])
  over(a, b1, f)
  over(c, d, r)
  panel(4, (u) => [mix(nose, a, u), f])
  panel(56, (u) => [mix(b1, c, u), mix(f, r, u)])
  panel(5, (u) => [mix(d, tail, u), r])
  b.patch(48, 10, (u, v) => flank(s, mix(b1, c, u), mix(.16, mix(f, r, u), v)), paint)
  for (const [start, end, y] of [[nose, a, f], [d, tail, r]])
    b.patch(3, 4, (u, v) => flank(s, mix(start, end, u), mix(.139, y, v)), rubber)

  // Lower sill curves in behind each tyre, then kicks up into a side blade.
  const sill = [
    [0, .737, .114], [.18, .821, .114], [.31, .895, .120], [.41, .919, .129],
    [.50, .921, .143], [.58, .914, .151], [.75, .858, .168], [1, .793, .185],
  ]
  b.patch(30, 10, (u, v) => {
    const [, x, h] = section(sill, v)
    const z = mix(b1 - .041, c + .041, u)
    return [s * (x + .026 * (2 * u - 1) ** 4), h + .017 * u, z]
  }, carbon)
}

function doors(b, s, paint, stripe) {
  const front = [[.224, -.645], [.516, -.682], [.642, -.684], [.782, -.652], [.861, -.59]]
  const back = [[.249, .225], [.279, .357], [.374, .459], [.57, .555], [.738, .595], [.902, .511]]
  for (const gap of [front, back]) {
    b.patch(27, 1, (u, v) => {
      const [y, z] = section(gap, mix(gap[0][0], gap.at(-1)[0], u))
      return flank(s, z + (v - .5) * .005, y, .0065)
    }, rubber)
  }
  b.patch(28, 1, (u, v) => flank(s, mix(-.645, .225, u), .224 + .023 * u + .004 * v, .005), rubber)

  // The belt of vinyl is cut short of the carbon blades. The swept lettering
  // follows the door's undercut all the way onto the rear quarter.
  const belt = (z) => .283 + z * .025
  b.patch(44, 4, (u, v) => {
    const radius = .008 * (2 * v - 1) ** 4
    const z = mix(-.615 - .023 * v + radius, .758 + .008 * v - radius, u)
    return flank(s, z, belt(z) + .091 * v, .003)
  }, stripe)
  // Split each letter exactly at the top of the stripe, so the two inks
  // share an edge and reflections never reveal a second layer underneath.
  function emit(mark) {
    const p = mark.attributes.position
    const points = Array.from({ length: p.count }, (_, i) => [p.getX(i), p.getY(i), p.getZ(i)])
    const triangles = Array.from(mark.index.array, i => points[i])
    for (const [j, ink] of [[-1, white], [1, stripe]]) {
      const offset = ([, y, z]) => j * (y - belt(z) - .091)
      mesh(b, ink, face => {
        for (let i = 0; i < triangles.length; i += 3)
          face(clipped(triangles.slice(i, i + 3), offset))
      })
    }
  }
  decal({ emit }, 'GT3 RS', (u, v) => {
    const z = .076 - s * (1.016 * (u - .5) + .124 * (v - .5))
    return flank(s, z, belt(z) + .007 + .119 * v, .0058)
  }, stripe)

  const pull = (u, v, lift) => {
    const z = .386 + .108 * u
    return flank(s, z, .716 + .022 * v + .005 * u, lift)
  }
  joined(b, 24, 3, (u, v) => pull(Math.cos(2 * pi * u) * v, Math.sin(2 * pi * u) * v, .0028), lacquer)
  joined(b, 20, 6, (u, v) => {
    const a = 2 * pi * u
    return pull(.97 * Math.cos(a) * v, .78 * Math.sin(a) * v - .11, .006 + .016 * (1 - v ** 3))
  }, paint)

  // Narrow, rearward leaning air inlet ahead of the haunch.
  const slot = (u, t, lift) => {
    const a = 2 * pi * u, v = Math.sin(a) * t
    const w = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .685
    const z = .837 + .076 * v + (.057 + .017 * v) * w * t
    return flank(s, z, .696 + .123 * v, lift)
  }
  joined(b, 32, 4, (u, v) => slot(u, 1.16 - v * .16, .002 + .013 * arc(v)), paint)
  joined(b, 32, 3, (u, v) => slot(u, 1 - v * .14, .015 - v * .011), tungsten)
  joined(b, 32, 5, (u, v) => slot(u, .86 * v, .004), shade)
}

function sideBlades(b, car, s) {
  // The pressure outlets follow the cut lines of the arches. Their swept
  // carbon blades stand off from the duct on a pair of small bridges.
  for (const [i, direction, end, hi] of [[0, -1, -1.767, .497], [0, 1, -.679, .613], [1, 1, 1.768, .626]]) {
    const r = car.radii[i]
    const opening = (u, v) => {
      const y = mix(.139, hi - .012 * u ** 8, v)
      const start = car.axles[i] + direction * Math.sqrt((r + .026) ** 2 - Math.max(0, y - r) ** 2)
      const z = mix(start, end + (i ? .105 : direction * .046) * (1 - v), u)
      const wall = flank(1, z, y)[0] + .008 + (direction < 0 ? .032 * smooth((u - .41) / .56) * (1 - .41 * v ** 6) : 0)
      const inner = .948 - bladeRecess(z, y) - .04 * Math.sin(pi * u) ** 2
      return [s * Math.min(.95, Math.max(inner, wall, i ? .916 : 0)), y, z]
    }
    b.patch(8, 12, opening, shade)
    for (const edge of [u => opening(u, 1), v => opening(0, v), v => opening(1, v)]) {
      b.patch(12, 1, (u, t) => {
        const [x, y, z] = edge(u)
        return [x - s * .081 * t, y, z]
      }, rubber)
    }
    for (const v of [.18, .72]) {
      const bridge = (u, t) => {
        const [x, y, z] = opening(.1 + .68 * u, v)
        return [mix(x, s * .936, t), y, z]
      }
      b.patch(6, 1, bridge, rubber)
      b.patch(6, 1, (u, t) => {
        const [x, y, z] = bridge(u, 1)
        return [x, y - .008 * t, z]
      }, tungsten)
    }
    const blade = (u, v) => {
      const width = (direction < 0 ? .126 : .179) * (1 - .24 * v)
      const a = 2 * pi * u, w = Math.cos(a)
      const start = i ? 1.714 : direction < 0 ? -1.697 : -.733
      const z = start + (i ? .072 : direction * .064) * (1 - v) ** 1.5
      const x = .938 + .01 * Math.sin(a) - .004 * v ** 3 - .008 * w ** 2
      return [s * x, mix(i ? .158 : .117, hi - (direction < 0 ? .007 : .06), v) - .019 * v ** 8 * w ** 2,
        z + .5 * width * w]
    }
    joined(b, 14, 9, blade, carbon)
    for (const v of [0, 1]) joined(b, 7, 1, (u, t) => between(blade(u / 2, v), blade(1 - u / 2, v), t), rubber)
    if (direction < 0) {
      b.patch(9, 2, (u, v) => {
        const [x, y, z] = blade(.06 + .31 * u, .714 + .027 * v)
        return [x + s * .002, y, z]
      }, [.79, .212, .009, 19])
    }
    if (i) {
      b.patch(16, 3, (u, v) => {
        const [x, y, z] = blade(.5 * u, 0)
        return [x - s * .138 * v, y + .019 * v, z + .028 * v]
      }, carbon)
    }
  }
}

// A cross section through the roof. The windshield is swept forward at the
// centre, while the rear glass curves back to meet the air intake surround.
//       edge Z      edge Y  centre Y   sweep
const roof = [
  [-.59,             .861,   .881,     -.229],
  [-.43,             .993,   .999,     -.183],
  [-.25,            1.124,  1.145,     -.137],
  [-.115,           1.204,  1.235,     -.091],
  [-.035,           1.231,  1.270,     -.077],
  [.124,            1.254,  1.310,     -.036],
  [.285,            1.258,  1.322,      .000],
  [.54,             1.234,  1.302,      .006],
  [.77,             1.185,  1.258,      .017],
  [1.01,            1.121,  1.191,      .046],
  [1.265,           1.046,  1.100,      .044],
  [1.47,             .963,  1.018,      .014],
  [1.60,             .902,   .956,      .000],
]
function sideGlass(s, z, y, lift = 0) {
  const [, , x, h] = rail(z), dy = y - h
  return [s * (x - dy * (.39 + .55 * dy) + lift), y, z]
}

// Carry the tighter corners of the windscreen into the hood and roof,
// keeping their tangent continuous at the glass seals.
function curvature(t, z) {
  const wrap = smooth((z + 1.14) / .55) * (1 - smooth((z + .035) / .355))
  return mix(t * t, t ** 6, wrap)
}

function canopy(t, z, lift = 0) {
  const [, y, h, sweep] = section(roof, z)
  const [x] = sideGlass(1, z, y)
  const curve = curvature(t, z)
  return [x * t, mix(h, y, curve) + lift, z + sweep * (1 - curve)]
}

function greenhouse(b, paint) {
  const windshield = -.035, hatch = .77
  b.patch(34, 24, (u, v) => canopy(2 * u - 1, mix(windshield, hatch, v)), paint)
  for (const [a, d] of [[-.59, windshield], [hatch, 1.60]]) {
    b.patch(32, 19, (u, v) => canopy(2 * u - 1, mix(a, d, v)), glass)
    for (const s of sides) {
      b.patch(24, 2, (u, v) => canopy(s * (1 - .042 * v), mix(a, d, u), .002), lacquer)
      b.patch(32, 2, (u, v) => {
        const t = 2 * u - 1
        const radius = .019 + .044 * t ** 18
        return canopy(t, (s < 0 ? a : d) - s * radius * v, .002)
      }, rubber)
    }
  }

  // The door glass and fixed quarter light share the same bowed surface.
  const windowLine = [
    [-.527, .864], [-.36, .989], [-.165, 1.124], [.028, 1.192],
    [.204, 1.210], [.44, 1.202], [.687, 1.166], [.947, 1.094],
    [1.09, 1.041], [1.139, 1.004], [1.159, .978], [1.166, .947], [1.167, .924],
  ]
  for (const s of sides) {
    const pane = (z, v, lift = 0) => {
      const lo = rail(z)[3] + .023 * smooth((z - .902) / .265)
      const hi = Math.max(lo, section(windowLine, z)[1])
      return sideGlass(s, z, mix(lo, hi, v), lift)
    }
    const a = windowLine[0][0], d = windowLine.at(-1)[0]
    const sweep = (u) => mix(a, d, arc(u))
    joined(b, 46, 9, (u, v) => pane(sweep(u), v), glass)
    joined(b, 12, 3, (u, v) => {
      const z = .902 + .265 * u
      return sideGlass(s, z, rail(z)[3] + .023 * smooth(u) * v)
    }, paint)
    for (const [lo, hi, n] of [[-.59, a, 3], [a, d, 46], [d, 1.6, 14]]) {
      joined(b, n, 6, (u, v) => {
        const z = mix(lo, hi, arc(u)), sill = rail(z)[3]
        const base = lo === a ? pane(z, 1)[1] : sill
        return sideGlass(s, z, mix(base, section(roof, z)[1], v))
      }, paint)
    }
    for (const j of [0, 1]) {
      b.patch(46, 2, (u, v) => {
        const z = sweep(u), [, y] = pane(z, j)
        const border = Math.min(.019, .5 * Math.abs(pane(z, 1 - j)[1] - y) + .004)
        return sideGlass(s, z, y + (j ? -1 : 1) * (v * border - .003), .003)
      }, lacquer)
    }
    b.patch(4, 12, (u, v) => pane(.494 + .057 * v + .030 * (u - .5), v, .004), rubber)
    b.patch(1, 12, (u, v) => pane(.483 + .057 * v + .005 * u, v, .006), tungsten)
    b.patch(4, 12, (u, v) => pane(.497 + .057 * v + .062 * u, v, -.024), shade)
    // Inside returns and window reveals put the seats in the shade and
    // give the pillars thickness without stacking another sheet of glass.
    b.patch(42, 3, (u, v) => {
      const z = sweep(u), p = pane(z, 1, -.004)
      return [p[0] - s * .07 * v, p[1] - .018 * v, z]
    }, shade)
    b.patch(30, 4, (u, v) => {
      const z = mix(-.58, 1.38, u)
      return sideGlass(s, z, rail(z)[3] - .011 * v, -.085 * v)
    }, rubber)
    b.patch(30, 4, (u, v) => {
      const z = mix(-.58, 1.38, u)
      return sideGlass(s, z, rail(z)[3] - .011 - .252 * v, -.085 - .088 * v)
    }, shade)
    b.patch(20, 6, (u, v) => {
      const z = mix(-.585, -.039, u)
      return canopy(s * (.827 + .164 * v), z, -.006)
    }, shade)
    b.patch(20, 1, (u, v) => canopy(s * (.916 + .008 * v), mix(windshield, hatch, u), .0015), rubber)
    // Tapered turning vanes divert the hot air off the rear intake.
    joined(b, 16, 8, (u, v) => {
      const t = .85 + .061 * u ** 2 + .007 * Math.sin(v * 2 * pi)
      const h = (.032 + .006 * Math.sin(pi * u)) * (1 - .8 * u ** 10)
      return canopy(s * t, .325 + .438 * u, h * arc(2 * v))
    }, carbon)

    // Twin wipers follow the bow of the glass, including the blade pivots.
    const blade = (t) => canopy(.448 * s + t * .422, -.547 - .009 * t - .006 * t * t, .006)
    b.tube(path(8, (u) => blade(2 * u - 1)), .005, rubber, false, 10)
    b.rod(canopy(.45 * s + .22, -.578, .002), blade(-.08), .006, rubber, .005, 6)
  }
}

function mirrors(b, s, paint) {
  const pod = (u, v) => {
    const a = u * 2 * pi
    const radius = Math.sqrt(1 - (1 - v) ** 2.7)
    const w = radius * Math.cos(a), h = radius * Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .71
    return [s * (.915 + .0969 * w), .934 + .057 * h - .007 * w + .007 * v,
      -.391 + .194 * v + .027 * w]
  }
  // Tapered mounting foot and arm blend into the underside of the cap.
  joined(b, 18, 8, (u, v) => {
    const a = 2 * pi * u
    const width = .035 - .014 * Math.sin(v * pi)
    return [s * (.804 + .086 * v + width * Math.sin(a)), .793 + .116 * v + .011 * Math.sin(a),
      -.362 + .032 * v + (.065 - .029 * v) * Math.cos(a)]
  }, lacquer)
  for (const [start, mat] of [[0, paint], [.5, lacquer]]) {
    joined(b, 14, 9, (u, v) => pod(start + u / 2, v), mat)
  }
  joined(b, 28, 2, (u, v) => {
    const [x, y, z] = pod(u, 1 - .05 * v)
    return [x + .0016 * s * Math.cos(2 * pi * u), y + .0016 * Math.sin(2 * pi * u), z]
  }, rubber)
  joined(b, 28, 4, (u, v) => {
    const p = pod(u, 1)
    return between([s * .915, .941, -.191], p, v)
  }, lacquer)
  joined(b, 28, 4, (u, v) => {
    const p = between([s * .915, .941, -.187], pod(u, 1), .863 * v)
    p[2] += .003
    return p
  }, alloy)
}

function interior(b) {
  b.box(0, .45, .183, 1.427, .45, 1.78, shade)
  b.box(0, .753, 1.157, 1.27, .244, .876, rubber)
  b.patch(16, 8, (u, v) => canopy(2 * u - 1, mix(-.035, .77, v), -.008), rubber)
  b.patch(16, 6, (u, v) => {
    const t = 2 * u - 1
    return [t * (.657 - .144 * v), .866 + .051 * Math.sin(pi * v), .671 + .935 * v]
  }, shade)
  b.patch(26, 10, (u, v) => {
    const t = 2 * u - 1
    return [.735 * t, .857 + .022 * Math.sin(pi * v) - .025 * t * t, mix(-.82 + .23 * t * t, -.344, v)]
  }, rubber)
  b.oval(-.348, .858, -.478, .193, .071, .164, shade)
  b.oval(0, .871, -.598, .057, .059, .095, lacquer, null, 10)
  b.ring(-.333, .844, -.212, .158, .016, shade, [-.23, 0, 0], 24)
  b.rod([0, 1.224, -.107], [0, 1.146, -.183], .012, shade, .014, 6)
  b.oval(0, 1.156, -.16, .114, .038, .025, lacquer, null, 12)
  for (const s of sides) {
    const x = .343 * s
    // Wrapped shoulder bolsters, headrests and harnesses.
    b.oval(x, .745, .424, .227, .344, .095, shade, [-.14, 0, 0], 14)
    b.oval(x, 1.044, .473, .158, .121, .075, shade, [-.12, 0, 0], 14)
    b.patch(12, 6, (u, v) => {
      const t = 2 * u - 1
      return [x + t * (.216 - .064 * v), .864 + .276 * v - .021 * t ** 4, .547 + .062 * v - .019 * t * t]
    }, carbon)
    for (const j of sides) {
      b.oval(x + .181 * j, .865, .366, .051, .161, .095, rubber, [-.1, 0, 0], 12)
      b.rod([x + j * .138, .661, .277], [x + j * .082, 1.015, .386], .021, guards, .019, 6)
    }
    b.tube([[s * .628, .621, .693], [s * .603, 1.047, .693], [s * .503, 1.15, .686], [0, 1.174, .686]], .021, rubber, false, 14)
    b.rod([s * .576, .676, .734], [-s * .516, 1.143, .728], .019, rubber, .019, 8)
    b.rod([s * .503, 1.13, .685], [s * .407, .845, 1.32], .02, rubber, .02, 8)
  }
}

function driver(b) {
  const shell = [
    [.923, .087, .154, .062], [.939, .102, .178, .104],
    [.971, .115, .175, .131], [1.029, .127, .155, .156],
    [1.081, .127, .154, .166], [1.126, .114, .13, .147],
    [1.158, .083, .089, .111], [1.178, .031, .031, .044], [1.181, 0, 0, 0],
  ]
  const helmet = (a, y, lift = 0) => {
    const [, w, front, back] = section(shell, y)
    const k = Math.cos(a)
    return [-.342 + (w + lift) * Math.sin(a), y, .197 - (lift + (k > 0 ? front : back)) * k]
  }
  const visor = (u, v, lift) => {
    const t = 2 * u - 1
    const h = (1 - .68 * t ** 4) * .067
    return helmet(t * 1.455, 1.054 + h * (v - .5), lift)
  }
  joined(b, 26, 15, (u, v) => helmet(2 * pi * u, mix(.923, 1.181, arc(v))), [.053, .061, .07, 19])
  b.patch(22, 6, (u, v) => visor(u, v, .003), shade)
  b.patch(22, 5, (u, v) => visor(.044 + .912 * u, .084 + .793 * v, .006), [.055, .097, .127, 24])
  b.patch(22, 2, (u, v) => visor(u, .895 + .092 * v, .006), guards)
  joined(b, 24, 2, (u, v) => helmet(2 * pi * u, .965 + .011 * v + .054 * arc(2 * u), .003), guards)
  joined(b, 24, 2, (u, v) => helmet(2 * pi * u, .97 + .003 * v + .054 * arc(2 * u), .004), alloy)
  b.oval(-.347, .805, .20, .191, .208, .144, rubber, [-.13, 0, 0], 14)
  for (const s of sides) {
    b.rod([-.342 + s * .123, 1.054, .182], [-.342 + s * .132, 1.054, .182], .016, tungsten, .016, 10)
    b.rod([-.342 + s * .132, 1.054, .182], [-.342 + s * .134, 1.054, .182], .01, guards, .01, 8)
    for (const a of [.273, .416, .559]) {
      b.patch(3, 1, (u, v) => helmet(s * (a + .077 * u), .988 + .013 * v, .002), shade)
    }
    const elbow = [-.347 + s * .189, .715, .044]
    b.rod([-.347 + s * .136, .881, .221], elbow, .069, rubber, .053, 8)
    b.rod(elbow, [-.333 + s * .158, .857, -.204], .052, rubber, .026, 8)
    b.oval(-.333 + s * .151, .863, -.203, .038, .052, .042, lacquer, null, 10)
    b.rod([-.347 + s * .097, .965, .155], [-.347 + s * .071, .765, .044], .019, guards, .019, 6)
  }
}

// The hood meets the bowed cowl. Each fender surrounds a real cutout for
// the lamp cup and merges with the outer corner of the bumper below it.
const hoodLine = [
  [-2.082, .414, .526, .518, -.043],
  [-1.908, .464, .617, .611, -.015],
  [nose,   .515, .689, .690, .000],
  [-1.285, .587, .776, .771, -.027],
  [-.91,   .671, .847, .846, -.128],
  [-.59,   .768, .861, .881, -.229],
]
function hood(s, u, z, lift = 0) {
  const [, w, h, center, sweep] = section(hoodLine, z)
  const [, , x, y] = rail(z)
  const t = smooth((-z - .59) / .31) * smooth((z + 2.082) / .165)
  const bead = .018 * t * (bell(u - .841, .075) - .024) * u
  const curve = curvature(u, z)
  return [s * u * (z < nose ? w : x), mix(center, z < nose ? h : y, curve) + bead + lift,
    z + sweep * (1 - curve)]
}

function bonnet(b, s, paint) {
  const a = -1.802, d = -1.272, lo = .202, hi = .78
  for (const [left, right, start, end, nu, nv] of [
    [0, 1, -2.082, a, 23, 8], [0, lo, a, d, 4, 12], [hi, 1, a, d, 9, 12], [0, 1, d, -.59, 23, 18],
  ]) b.patch(nu, nv, (u, v) => hood(s, mix(left, right, u), mix(start, end, v)), paint)
  b.patch(1, 38, (u, v) => hood(s, .992 + u * .008, mix(-2.082, -.59, v), .0018), rubber)
  b.patch(18, 1, (u, v) => hood(s, u, -2.082 + v * .006, .0018), rubber)

  // Recessed centre radiator exits with flared inner fences, a rolled front
  // lip, three guide vanes inside and honeycomb at the bottom of each duct.
  const exit = (u, v, h) => hood(s, mix(lo, hi, u), mix(a, d, v), h)
  b.patch(10, 12, (u, v) => exit(u, v, -.049), grille)
  for (const i of [0, 1]) {
    b.patch(16, 3, (u, v) => exit(i + (i ? -.045 : .022) * v, u, -.049 * v), rubber)
    b.patch(10, 3, (u, v) => exit(u, i, -.049 * v), i ? paint : rubber)
  }
  const vane = (u, v) => {
    const z = mix(a, -.996, u)
    const height = (.018 + .049 * Math.sin(pi * u)) * (1 - smooth((u - .61) / .39))
    const offset = .092 * v + .111 * v ** 6
    return hood(s, lo + offset * (1 - u ** 3), z, .002 + height * (1 - v ** 2.4))
  }
  joined(b, 16, 8, vane, carbon)
  b.patch(16, 2, (u, v) => between(hood(s, lo - .012, mix(a, -.996, u), .001), vane(u, 0), v), carbon)
  b.patch(8, 2, (u, v) => between(exit(.36 * u, 0, -.006), vane(0, u), v), rubber)
  b.patch(14, 2, (u, v) => {
    const [x, y, z] = vane(u * .662, 1)
    return [x + s * .014 * v, y - .051 * v, z]
  }, rubber)
  b.patch(10, 7, (u, v) => exit(u, .189 * v - .019, .003 + .025 * Math.sin(pi * v) * (1 - u ** 6)), carbon)
  for (const v of [.27, .47, .67]) {
    b.patch(5, 2, (u, t) => exit(.21 + .214 * u, v - .05 * t, mix(-.045, .034 * (1 - u ** 3), t)), rubber)
  }
}

function badge(b) {
  const crest = (u, v, lift) => {
    const z = -1.971 - .061 * v
    const radius = .027 * (1 - .12 * v) * Math.sqrt(1 - v ** 3)
    return hood(1, u * radius / .454, z, lift)
  }
  const gold = [.83, .47, .056, 24]
  joined(b, 6, 8, (u, v) => crest(2 * u - 1, v, .003), gold)
  for (const s of sides) {
    for (let j = 0; j < 4; j++) {
      b.patch(3, 1, (u, v) => crest(s * (.22 + .688 * u),
        (s < 0 ? .49 : .175) + j * .08 + v * .077, .004), j % 2 ? guards : shade)
    }
    joined(b, 1, 8, (u, v) => crest(s * (.912 + .052 * u), v, .004), tungsten)
  }
  b.patch(6, 1, (u, v) => crest(1.61 * (u - .5), .063 + .058 * v, .004), shade)
  b.patch(4, 3, (u, v) => crest(.352 * (u - .5), .298 + .322 * v, .005), shade)
}

function noseEdge(s, t) {
  if (t <= .4) return hood(s, t / .4, -2.082)
  const [, x, y, z] = section([
    [.4, .414, .526, -2.082], [.6, .611, .529, -2.043],
    [.8, .794, .537, -1.968], [.90, .883, .552, -1.864],
    [.955, .919, .566, -1.755], [1, .929, .573, nose],
  ], t)
  return [s * x, y, z]
}

function headlights(b, s, paint) {
  const lens = (x, y, depth = 0) =>
    [s * (.708 + .124 * x + .008 * y + .20 * depth), .674 + .119 * y - .007 * x + .73 * depth,
      -1.875 + .135 * y + .042 * x - .66 * depth]
  const rim = (u, r, depth) => {
    const a = (2 * u - .75) * pi
    return lens(Math.cos(a) * r, Math.sin(a) * r, depth)
  }
  const boundary = (u) => {
    if (u <= .25) return noseEdge(s, .4 + u * 1.6)
    if (u <= .375) return noseEdge(s, .8 + (u - .25) * 1.6)
    if (u <= .625) return flank(s, nose, mix(.573, rail(nose)[5], 1 - (2.5 - u * 4) ** 2))
    if (u <= .75) return shoulder(s, nose, 6 - u * 8)
    return hood(s, 1, mix(nose, -2.082, 4 * u - 3))
  }
  joined(b, 64, 8, (u, v) => {
    const p = between(rim(u, 1, 0), boundary(u), v)
    const a = (u * 2 - .75) * pi
    p[0] += s * .009 * Math.cos(a) * Math.sin(v * pi)
    p[1] += .011 * Math.sin(v * pi) * (.8 - .52 * Math.sin(a))
    return p
  }, paint)
  for (const [outer, inner, start, end, mat] of [
    [1, .966, 0, -.003, rubber], [.966, .93, -.003, .001, alloy],
    [.93, .833, .001, -.018, lacquer], [.833, .765, -.018, -.016, tungsten],
  ]) joined(b, 48, 1, (u, v) => rim(u, mix(outer, inner, v), mix(start, end, v)), mat)
  joined(b, 36, 4, (u, v) => rim(u, .77 * v, -.033 + .017 * v * v), shade)
  joined(b, 48, 7, (u, v) => rim(u, .965 * v, .023 * (1 - v * v)), glass)

  // The lens is opaque in basic mode. The diode faces follow the outer
  // curvature, with the reflector cups and projector behind the glass.
  const optic = (x, y, r, h) => {
    const point = (u, v, d) => {
      const a = x + r * Math.cos(2 * pi * u) * v, k = y + r * Math.sin(2 * pi * u) * v
      return lens(a, k, .0245 - .0247 * (a * a + k * k) + d)
    }
    joined(b, 16, 2, (u, v) => point(u, 1 - .37 * v, -.034 * (1 - v)), alloy)
    joined(b, 16, 3, (u, v) => point(u, .63 * v, .002 * (1 - v * v)), h)
  }
  for (const x of sides) for (const y of sides) optic(.415 * x, .331 * y + .053, .176, light)
  const projector = (u, v, depth) => {
    const a = 2 * pi * u
    const rounded = t => Math.sign(t) * Math.abs(t) ** .68
    return lens(.394 * v * rounded(Math.cos(a)), .04 + .28 * v * rounded(Math.sin(a)), depth)
  }
  joined(b, 24, 2, (u, v) => projector(u, 1 - .16 * v, -.015 + .016 * v), alloy)
  joined(b, 24, 4, (u, v) => projector(u, .84 * v, .001 + .011 * (1 - v * v)), [.041, .082, .176, 24])
  b.patch(10, 2, (u, v) => lens(.432 * (u - .5), -.003 + .094 * v, .024), light)
  for (const y of sides) b.patch(8, 1, (u, v) => lens(.416 * (u - .5), y * .135 + .036 + .024 * v, .012), alloy)
  for (const [y, w, h] of [[-.642, .728, .111], [.422, .406, .055]]) {
    b.patch(14, 3, (u, v) => lens(w * (u - .5), y + h * v + .035 * (2 * u - 1) ** 2, -.012), alloy)
  }
  for (let i = 0; i < 3; i++) {
    b.patch(10, 1, (u, v) => lens(.632 * (u - .5), -.63 + .031 * i + .012 * v, -.009), tungsten)
  }
}

// Inner contour of the bumper. Its returns, the leading lip and the deep
// radiator opening are connected by a single continuous recess on each side.
const mouth = [
  [0, .000, .337, -2.224], [.31, .315, .344, -2.208],
  [.52, .524, .354, -2.161], [.67, .674, .391, -2.11],
  [.743, .741, .416, -2.056], [.767, .761, .409, -2.029],
  [.79, .79, .343, -1.997], [.834, .829, .142, -1.962],
  [.884, .868, .145, -1.900], [.958, .908, .15, -1.79], [1, .891, .137, nose],
]
function bumper(s, t, v, lift = 0) {
  const [, x, y, z] = section(mouth, t)
  const p = between(noseEdge(s, t), [s * x, y, z], v)
  const round = Math.sin(pi * v)
  p[0] += s * (.011 * round + .014 * bell(p[1] - .187, .023)) * smooth((t - .77) / .091)
  p[0] = mix(p[0], flank(s, nose, p[1])[0], smooth((t - .89) / .11))
  p[2] -= .063 * round * (1 - t ** 3) + .019 * bell(p[1] - .189, .026) * bell(t - .856, .095) + lift
  p[1] += round * (.007 + .027 * bell(t - .67, .084))
  return p
}

function front(b, s, paint) {
  b.patch(54, 12, (u, v) => bumper(s, u, v), paint)
  b.patch(36, 1, (u, v) => {
    const p = bumper(s, .4 + .6 * u, v * .017, .0023)
    p[0] += s * .0024 * u
    return p
  }, rubber)
  b.patch(7, 1, (u, v) => flank(s, mix(nose, -1.556, u), .573 - .004 * v, .003), rubber)
  const brow = (u, v, lift) => {
    const t = .503 + .237 * u + .019 * (1 - v) - .009 * u ** 7
    return bumper(s, t, mix(.628 + .122 * u, 1, v), lift)
  }
  b.patch(20, 6, (u, v) => brow(u, v, .0034), lacquer)
  b.patch(18, 2, (u, v) => brow(.14 + .79 * u, .15 + .132 * v, .0056), light)
  b.patch(18, 1, (u, v) => brow(.047 + .916 * u, .493 + .056 * v, .005), tungsten)
  if (s > 0) b.patch(26, 1, (u, v) => {
    const a = 2 * pi * u
    return bumper(s, .35 + (.026 + .003 * v) * Math.cos(a), .513 + (.135 + .015 * v) * Math.sin(a), .0018)
  }, rubber)
  const lip = (u, v = 0) => {
    const t = u * .834
    return [s * t, .122 + .02 * u ** 5 - .018 * v, -2.251 + .289 * u ** 2.86 - .035 * v * (1 - u ** 2)]
  }
  const aperture = (u) => {
    const [, x, y, z] = section([
      [0, 0, .301, -2.193], [.336, .47, .306, -2.143], [.414, .506, .304, -2.131],
      [.46, .529, .284, -2.123], [.546, .551, .196, -2.131],
      [.604, .537, .166, -2.153], [.701, .46, .157, -2.174], [1, 0, .153, -2.218],
    ], u)
    return [s * x, y, z]
  }
  b.patch(50, 7, (u, v) => {
    const outer = u <= .6 ? bumper(s, u / .6 * .834, 1) : lip((1 - u) / .4)
    const p = between(outer, aperture(u), v)
    p[2] += (.023 + .095 * bell(u - .548, .105)) * Math.sin(pi * v)
    return p
  }, rubber)
  b.patch(44, 2, (u, v) => {
    const [x, y, z] = aperture(u)
    return [x * (1 - .025 * v), y, mix(z, -1.976, v)]
  }, shade)
  b.patch(12, 4, (u, v) => [s * .56 * u, .133 + .182 * v, -1.975], grille)
  b.patch(44, 2, (u, v) => {
    const [x, y, z] = aperture(u)
    return [x * (1 - .007 * v), mix(y, .23, .052 * v), z + .009 * v - .003]
  }, lacquer)

  const edge = (u, v) => {
    if (u <= .8) return lip(u / .8, v)
    const t = (u - .8) * 5
    return [s * (.834 + .115 * (1 - (1 - t) ** 2.45)), .142 - .021 * v - .01 * t, mix(-1.962, -1.604, t)]
  }
  b.patch(40, 2, edge, carbon)
  b.patch(40, 4, (u, v) => between(edge(u, 0), [s * .91 * u, .128, -1.638], v), carbon)
  b.patch(40, 2, (u, v) => between(edge(u, 1), [s * .935 * u, .105, -1.638], v), rubber)
  b.patch(15, 2, (u, v) => {
    const top = bumper(s, .834 + .166 * u, 1)
    return between(top, edge(.8 + .17 * u, .326), v)
  }, rubber)
}

function fenderVents(b, s) {
  // Two recessed louvres and the turned-up gurney along the lip of the arch.
  const vent = (u, v, lift = 0) => {
    const z = -1.382 + .281 * u - .07 * v
    const h = rail(z)[5] - .007
    const p = flank(s, z, mix(.773 - .094 * (u - .51) ** 2, h, v), .003 + lift * (.454 - .218 * v))
    p[1] += .57 * lift
    return p
  }
  b.patch(15, 7, (u, v) => vent(u, v, .0036), shade)
  for (const i of [0, .5]) {
    b.patch(7, 9, (u, v) => vent(i + .474 * u, v, .004 + .042 * u * Math.sin(pi * v) ** .42), carbon)
    joined(b, 1, 9, (u, v) => vent(i + .474, v, .004 + .042 * u * Math.sin(pi * v) ** .42), shade)
    b.patch(2, 9, (u, v) => vent(i + .469 - .02 * u, v, .006 + (.041 - .002 * u) * Math.sin(pi * v) ** .42), tungsten)
  }
  b.patch(30, 3, (u, v) => {
    const a = .794 + 1.56 * u
    return flank(s, -1.2 + .42 * Math.cos(a), .35 + .42 * Math.sin(a) + .015 * v, .003 + .016 * v * Math.sin(pi * u))
  }, rubber)
  if (s > 0) b.patch(30, 1, (u, v) => {
    const a = 2 * pi * u, z = -.875 + (.096 + .005 * v) * Math.cos(a)
    return flank(s, z, .789 + (.056 + .003 * v) * Math.sin(a), .003)
  }, rubber)
}

// Wrap the tail continuously into the quarters. The small inset at the light
// bar, shelf for the badge and proud edge of the bumper have distinct radii.
const backProfile = [
  [.171, 2.172], [.26, 2.235], [.424, 2.246], [.548, 2.268],
  [.601, 2.286], [.621, 2.280], [.661, 2.229], [.708, 2.166],
  [.723, 2.15], [.77, 2.146], [.792, 2.17],
]
function rear(s, t, y, lift = 0) {
  const x = t * mix(.928, flank(1, tail, y)[0], t ** 5)
  const [, z] = section(backProfile, y + .034 * t * t * smooth((y - .608) / .102))
  return [s * x, y, mix(z - .098 * t ** 2, tail, t ** 9) + lift]
}
const topOfBar = (t) => .792 - .034 * t * t
const lowerBar = (t) => topOfBar(t) - .056 - .034 * smooth((t - .555) / .052)
const valance = (t) => .548 - .015 * t * t - .272 * smooth((t - .785) / .16)

function deck(s, u, v) {
  let top
  if (u <= .54) {
    const t = u / .54
    top = [s * .505 * t, .86 + .043 * (1 - t * t), tail]
  } else if (u <= .72) top = shoulder(s, tail, (u - .54) / .18)
  else top = flank(s, tail, .873 - .115 * ((u - .72) / .28) ** 2)
  const p = between(top, rear(s, u, topOfBar(u)), v)
  p[1] += .017 * Math.sin(pi * v) * (1 - u ** 4)
  return p
}

function engineCover(b, s, paint, led) {
  b.patch(10, 4, (u, v) => {
    const z = mix(1.60, tail, v)
    const [, , x, y] = rail(z)
    return [s * x * u, y + mix(.054, .043, v) * (1 - u * u), z]
  }, rubber)
  joined(b, 40, 14, (u, v) => deck(s, u, v), paint)

  // Recessed engine grille, upright strakes and high-mounted stop lights.
  const engine = (t, v, lift = 0) => {
    if (v >= .5) {
      const p = deck(s, .54 * t, (v - .5) * .77)
      p[1] += .005 + lift
      return p
    }
    const z = 1.60 + .32 * v, [, , x, y] = rail(z)
    return [s * x * t, y + (.054 - .022 * v) * (1 - t * t) + .005 + lift, z]
  }
  b.patch(20, 12, (u, v) => engine(u * (1 - .047 * v ** 9), v), lacquer)
  b.patch(12, 12, (u, v) => engine(.73 * u, .062 + .85 * v, .003), grille)
  for (const t of [.128, .267, .408, .549, .69]) {
    joined(b, 10, 6, (u, v) => engine(t - .011 * Math.sin(v * 2 * pi), u,
      .002 + (.006 + .029 * Math.sin(pi * u)) * arc(2 * v)), rubber)
  }
  b.patch(8, 8, (u, v) => engine(.847 + (.094 - .012 * (2 * v - 1) ** 8) * (2 * u - 1),
    .073 + .704 * v, .003), rubber)
  b.patch(12, 2, (u, v) => engine(.807 + .08 * v, .021 + .51 * u, .007), shade)
  b.patch(12, 2, (u, v) => engine(.821 + .052 * v, .043 + .457 * u, .01), [.79, .002, .004, led])
  b.patch(14, 2, (u, v) => engine(.017 + .068 * v, .078 + .849 * u, .016 * Math.sin(pi * u) + .006), tungsten)
  b.patch(12, 1, (u, v) => engine(.029 + .029 * v, .126 + .62 * u, .018 * Math.sin(pi * u) + .007), alloy)
  b.patch(20, 1, (u, v) => {
    const p = deck(s, .532 + .165 * u + .005 * v, .37 + .63 * u)
    p[1] += .002
    return p
  }, rubber)

  // The rolled ducktail below the two wing elements turns up sharply.
  const kick = [
    [0, .413, -.008], [.25, .6, .014], [.45, .824, .079], [.52, .857, .083],
    [.635, .839, .059], [.88, .814, .013], [1, .939, -.005],
  ]
  joined(b, 22, 14, (u, v) => {
    const [, z, h] = section(kick, v)
    const p = deck(s, .60 * u, mix(z, .682, u ** 10))
    p[1] += h * (1 - u ** 8)
    return p
  }, paint)
}

function taillights(b, s, paint, led) {
  const cluster = (u, v, lift = 0) => {
    const t = u * (.945 - .068 * v ** 2)
    return rear(s, t, mix(topOfBar(t), lowerBar(t), v), lift)
  }
  b.patch(42, 8, (u, v) => rear(s, u, mix(topOfBar(u), lowerBar(u), v)), paint)
  b.patch(44, 8, (u, v) => cluster(u, v, .008), lacquer)
  b.patch(46, 2, (u, v) => cluster(u, .046 + .062 * v, .01), tungsten)
  const band = (t, h, lift = 0) => rear(s, t, topOfBar(t) - .026 + h, lift)
  b.patch(42, 4, (u, v) => band(.887 * u, .026 * (v - .5), .011 + .002 * Math.sin(pi * v)), [.129, .001, .004, 27])
  b.patch(44, 2, (u, v) => band(.873 * u, .017 * (v - .5), .015), [1.82, .006, .007, led])
  b.patch(26, 1, (u, v) => cluster(.631 + .289 * u, .694 + .159 * v, .013), tungsten)
  b.patch(24, 2, (u, v) => cluster(.632 + .226 * u, .585 + .137 * v, .015), [.84, .003, .004, led])
  for (let j = 0; j < 5; j++) {
    b.patch(2, 4, (u, v) => cluster(.924 + .013 * j + .009 * u, .185 + .659 * v, .012), tungsten)
  }
  b.patch(28, 1, (u, v) => rear(s, .914 + .086 * u, topOfBar(.914 + .086 * u) + v * .0035, .003), rubber)
  b.patch(13, 1, (u, v) => flank(s, mix(tail, 1.451, u), .758 + .008 * u + v * .003, .003), rubber)
}

function rearTrim(b, s, paint) {
  const lower = (t) => .285 - .011 * t * t - .055 * smooth((t - .73) / .17)
  b.patch(42, 9, (u, v) => rear(s, u, mix(lowerBar(u), .602, v)), paint)
  b.patch(42, 7, (u, v) => rear(s, u, mix(.602, valance(u), v)), paint)
  const insert = (u, v, lift = 0) => {
    const p = rear(s, u, mix(valance(u), lower(u), v), lift)
    p[2] -= .063 * (1 - u ** 6) * (smooth(v / .186) - smooth((v - .81) / .19))
    return p
  }
  b.patch(40, 12, (u, v) => insert(u, v), rubber)
  const reflector = (u, v, lift) => {
    const t = .521 + .316 * u
    const y = .382 + (v - .5) * .112 * (1 - .27 * (u * 2 - 1) ** 8) - .016 * u ** 3
    const q = (valance(t) - y) / (valance(t) - lower(t))
    return insert(t, q, lift * smooth(u / .33) * smooth((1 - u) / .054))
  }
  b.patch(23, 10, (u, v) => reflector(u, v, .003 + .021 * Math.sin(v * 2 * pi) ** 2), rubber)
  b.patch(18, 4, (u, v) => reflector(.292 + .659 * u - .034 * v, .374 + .252 * v,
    .026 + .005 * Math.sin(pi * v)), [.48, .002, .005, 27])
  b.patch(18, 1, (u, v) => reflector(.277 + .642 * u, .553 + .027 * v, .032), [.84, .011, .005, 19])
  if (s > 0) b.patch(18, 1, (u, v) => {
    const a = 2 * pi * u
    return insert(.424 + (.027 + .005 * v) * Math.cos(a), .437 + (.088 + .018 * v) * Math.sin(a), .003)
  }, shade)

  // Flat floor sweeps up into the diffuser. Each fin has a tapered exit.
  b.patch(30, 7, (u, v) => {
    const p = rear(s, u, lower(u))
    return [p[0], mix(.102, p[1], v ** 1.7), mix(1.675, p[2], v)]
  }, carbon)
  const lip = (u, v) => {
    const p = rear(s, u, lower(u))
    const h = .232 - .063 * smooth((u - .62) / .204)
    return [p[0], mix(p[1], h, v), p[2] + .012 * Math.sin(v * pi) - .024 * v]
  }
  b.patch(32, 6, lip, rubber)
  b.patch(32, 3, (u, v) => {
    const [x, y, z] = lip(u, 1)
    return [x, y - .012 * v, z - .098 * v]
  }, lacquer)
  b.patch(22, 4, (u, v) => {
    const [x, y, z] = lip(.702 + .298 * u, .327)
    const t = Math.sin(pi * v) * Math.sin(pi * u)
    return [x + s * .032 * t, y + .011 - .024 * v, z + .056 * t]
  }, carbon)
  for (const x of [.174, .341, .516, .664]) {
    const end = 2.19 - .194 * x ** 2
    const height = .123 - .082 * x ** 3
    for (const j of sides) {
      joined(b, 6, 2, (u, v) => [s * (x + .006 * j + .023 * u ** 3),
        .093 + .012 * u + height * v * u ** 1.4, mix(1.581, end + .018 * v, u)], carbon)
    }
    b.box(s * (x + .022), .105 + height / 2, end + .006, .012, height, .011, rubber)
  }
}

function tailpipe(b, s) {
  const pipe = (t, r, z) => [s * .074 + r * Math.cos(2 * pi * t), .198 + r * Math.sin(2 * pi * t), z]
  for (const [a, d, r, h, mat] of [
    [1.922, 2.182, .049, .064, shade], [2.182, 2.214, .064, .062, tungsten],
    [2.214, 2.273, .062, .06, alloy], [2.273, 2.278, .06, .056, alloy],
    [2.278, 2.277, .056, .051, tungsten], [2.277, 2.216, .051, .05, rubber],
    [2.216, 2.207, .05, .0001, shade],
  ]) joined(b, 26, 1, (u, v) => pipe(u, mix(r, h, v), mix(a, d, v)), mat)
}

// Extrude only the exposed outline of the lettering. The front faces stay
// flat, while the sides catch the light independently of the inset behind.
function wordmark(b) {
  function emit(face, material) {
    const points = face.attributes.position, n = points.count
    const outline = new Map(), pos = [], indices = []
    for (let i = 0; i < face.index.count; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = face.index.getX(i + j), d = face.index.getX(i + (j + 1) % 3)
        if (!outline.delete(n * d + a)) outline.set(n * a + d, [a, d])
      }
    }
    for (const depth of [0, .035]) for (let i = 0; i < n; i++)
      pos.push(points.getX(i), points.getY(i), points.getZ(i) - depth)
    for (const [a, d] of outline.values()) indices.push(a, d, d + n, a, d + n, a + n)
    const sides = new BufferGeometry()
    sides.setAttribute('position', new Float32BufferAttribute(pos, 3))
    sides.setIndex(indices)
    b.emit(sides, tungsten)
    b.emit(face, material)
  }
  decal({ emit }, 'PORSCHE', (u, v) => {
    const x = .607 * (u - .5)
    return [x, .709 + .031 * v, 2.18 - .117 * x * x]
  }, [.015, .019, .027, 19])
}

function numberPlate(b) {
  const edge = (u, r, z) => {
    const t = Math.round(20 * u) % 20, corner = Math.floor(t / 5)
    const a = pi * .5 * (corner + t % 5 / 4)
    return [(.25 * (corner === 0 || corner === 3 ? 1 : -1)) + r * Math.cos(a),
      (corner < 2 ? .047 : -.047) + r * Math.sin(a), z]
  }
  joined(b, 20, 1, (u, v) => edge(u, .014, -.025 * v), rubber)
  joined(b, 20, 1, (u, v) => edge(u, .014 - .006 * v, .001 * v), shade)
  joined(b, 20, 1, (u, v) => between([0, 0, .001], edge(u, .008, .001), v), white)
  // EU band, country code, registration and inspection seals.
  b.patch(1, 9, (u, v) => {
    const [x, y] = edge(.25 + .45 * v, .008, .002)
    return [mix(x, -.214, u), y, .002]
  }, [.008, .053, .297, 8])
  b.patch(1, 1, (u, v) => [-.243 + .004 * u, -.039 + .027 * v, .003], white)
  b.patch(8, 1, (u, v) => {
    const a = pi * (u - .5)
    return [-.239 + (.012 - .004 * v) * Math.cos(a), -.0255 + (.0135 - .004 * v) * Math.sin(a), .003]
  }, white)
  for (let i = 0; i < 12; i++) {
    const a = i * pi / 6
    b.patch(1, 1, (u, v) => [-.2355 + .014 * Math.cos(a) + .002 * (u - v),
      .026 + .014 * Math.sin(a) + .002 * (u + v - 1), .003], [.83, .61, .016, 8])
  }
  for (const j of sides) {
    const seal = j < 0 ? [.57, .51, .255, 8] : [.82, .35, .038, 8]
    const disc = (u, r, z) => [-.112 + r * Math.cos(2 * pi * u), .024 * j + r * Math.sin(2 * pi * u), z]
    joined(b, 16, 1, (u, v) => disc(u, .013 * v, .003), seal)
    for (const r of [.007, .0125]) joined(b, 16, 1, (u, v) => disc(u, r - .0015 * v, .0035), tungsten)
    b.patch(1, 1, (u, v) => [-.115 + .006 * u, .024 * j + .008 * (v - .5), .0035], shade)
  }
  decal(b, 'S GT 525', (u, v) => [.023 + .417 * (u - .5), .077 * (v - .5), .004], shade)
}

function badging(b) {
  wordmark(b)
  decal(b, 'GT3 RS', (u, v) => rear(1, .262 * (u - .5) + .019 * (v - .5), .648 + .028 * v, .005), guards)
  b.box(0, .418, 2.184, .588, .185, .046, rubber)
  b.group(0, .425, 2.223, 0, () => numberPlate(b))
  b.box(0, .408, -2.195, .423, .096, .105, rubber)
  b.group(0, .408, -2.262, pi, () => numberPlate(b))
}

// Only the upper plane moves. Its local origin is the hydraulic hinge.
// A rotation of +0.43 radians about X flattens the trailing edge for DRS.
export const rsHinge = [0, 1.263, 2.003]
export function rsFlap(b, car, alternate) {
  const width = car.width - .061
  const profile = (u, v) => {
    const t = 2 * u - 1, a = 2 * pi * v, f = arc(2 * v)
    const z = -.016 + (.251 - .005 * t * t) * f
    const y = .015 * Math.sin(a) * (1.1 - .63 * f) - .016 * Math.sin(pi * f)
    return [width * .5 * t, y + z * Math.sin(.43), z * Math.cos(.43)]
  }
  joined(b, 30, 18, profile, alternate ? lacquer : carbon)
  for (const u of [0, 1]) {
    joined(b, 9, 1, (t, q) => between(profile(u, t / 2), profile(u, 1 - t / 2), q), rubber)
  }
}

function swanNeck(b, s) {
  const x = s * .313
  const support = [
    [0, 1.521, .894, 1.637, .894], [.30, 1.572, 1.069, 1.675, 1.062],
    [.54, 1.661, 1.252, 1.715, 1.194], [.619, 1.695, 1.284, 1.742, 1.231],
    [.723, 1.772, 1.299, 1.794, 1.257], [.849, 1.865, 1.296, 1.861, 1.254],
    [.94, 1.926, 1.273, 1.871, 1.225], [1, 1.933, 1.212, 1.877, 1.207],
  ]
  const rear = [[0, 1.774, .868, 1.821, .868], [1, 1.719, 1.266, 1.761, 1.263]]
  for (const shape of [support, rear]) {
    joined(b, shape === rear ? 4 : 20, 10, (u, v) => {
      const [, z1, y1, z2, y2] = section(shape, u)
      const t = arc(2 * v), thick = Math.sin(v * pi * 2)
      return [x + .013 * Math.sign(thick) * Math.abs(thick) ** .41, mix(y1, y2, t), mix(z1, z2, t)]
    }, carbon)
  }
  b.rod([x, 1.271, 1.86], [x, 1.263, 2.003], .012, guards, .008, 10)
  b.rod([x - .018, 1.263, 2.003], [x + .018, 1.263, 2.003], .016, tungsten, .016, 10)
  for (const z of [1.737, 1.832, 1.899]) {
    b.rod([x - .014, 1.273, z], [x + .014, 1.273, z], .006, alloy, .006, 6)
  }
}

function wing(b, car, paint) {
  const width = car.width - .056
  joined(b, 30, 22, (u, v) => {
    const t = 2 * u - 1, a = v * 2 * pi, f = arc(2 * v)
    const y = 1.211 + .012 * f - .017 * Math.sin(pi * f) + .022 * Math.sin(a) * (1.2 - .7 * f)
    return [t * width / 2, y - .009 * t * t, 1.749 + .288 * f + .011 * t * t]
  }, paint)
  const plate = [
    [0, 1.739, 1.171, 1.177], [.054, 1.752, 1.165, 1.215],
    [.21, 1.808, 1.166, 1.318], [.29, 1.843, 1.168, 1.345],
    [.63, 2.024, 1.193, 1.374], [.929, 2.185, 1.287, 1.388],
    [.977, 2.213, 1.307, 1.385], [1, 2.222, 1.335, 1.368],
  ]
  for (const s of sides) {
    swanNeck(b, s)
    const end = (u, v, j) => {
      const [, z, low, high] = section(plate, u)
      const y = mix(low, high, v)
      return [s * (width * .5 + .01 * j + .051 * (y - 1.272)), y, z]
    }
    for (const j of sides) b.patch(26, 4, (u, v) => end(u, v, j), carbon)
    for (const v of [0, 1]) {
      b.patch(26, 2, (u, t) => end(u, v, t * 2 - 1), lacquer)
      b.patch(4, 1, (u, t) => end(v, u, t * 2 - 1), lacquer)
    }
  }
}

export function porscheCover(b, car, alternate) {
  greenhouse(b, alternate ? shark : ice)
  interior(b)
  driver(b)
  for (const s of sides) mirrors(b, s, alternate ? shark : ice)
}

export function porsche(b, car, alternate, led) {
  const paint = alternate ? shark : ice
  b.box(0, .125, 0, 1.21, .049, 3.73, rubber)
  for (const s of sides) {
    arches(b, car, s, paint)
    doors(b, s, paint, alternate ? lacquer : guards)
    sideBlades(b, car, s)
    bonnet(b, s, paint)
    headlights(b, s, paint)
    front(b, s, paint)
    fenderVents(b, s)
    engineCover(b, s, paint, led)
    taillights(b, s, paint, led)
    rearTrim(b, s, paint)
    tailpipe(b, s)
  }
  badge(b)
  badging(b)
  wing(b, car, paint)
}
