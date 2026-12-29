import { CatmullRomCurve3, CircleGeometry, PlaneGeometry, TubeGeometry, Vector3 } from 'three'
import { gripX, gripRadius as handleRadius } from './hand.js'
import { feedSettings, mirrorUV } from './onboard.js'

const pi = Math.PI,
  tau = pi * 2
const sides = [-1, 1]
const black = [0.003, 0.004, 0.006, 8],
  satin = [0.013, 0.015, 0.019, 9],
  hide = [0.013, 0.014, 0.017, 8]
const carbon = [0.57, 0.61, 0.68, 16],
  fibre = [0.98, 1, 1.04, 16],
  silver = [0.267, 0.288, 0.313, 24]
const alloy = [0.074, 0.089, 0.115, 24],
  plastic = [0.038, 0.044, 0.058, 8],
  ivory = [0.78, 0.81, 0.82, 8]
const buttonColours = [
  [0.016, 0.331, 0.962, 27],
  [0.936, 0.097, 0.012, 27],
  [0.014, 0.483, 0.144, 27],
  [0.998, 0.664, 0.014, 27],
]
const straight = [0, 0, 0],
  face = [pi / 2, 0, 0]
const lcd = [0.97, 1, 1, 12],
  print = [0.94, 0.96, 1, 10]
const stroke = (b, a, end, r, mat) => b.rod(a, end, r, mat, r, 7)
const disk = (b, x, y, z, r, h, mat, segments = 16) => b.cyl(x, y, z, r, h, mat, r, face, segments)
const path = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n))

// Decal and fabric coordinates are texels in tools/cockpit-trim.js.
function fit(b, g, [x, y, w, h], mat) {
  const { uv } = g.attributes
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x + uv.getX(i) * w) / 2048, 1 - (y + (1 - uv.getY(i)) * h) / 4096)
  b.emit(g, mat)
}

function faceplate(b, x, y, z, w, h, rect, mat = print) {
  fit(b, new PlaneGeometry(w, h).translate(x, y, z), rect, mat)
}

function screw(b, x, y, z, r = 0.003) {
  disk(b, x, y, z, r, 0.001, silver, 8)
  disk(b, x, y, z + 0.0007, r * 0.56, 0.0005, black, 6)
}

function badge(b, n, y, z, r) {
  disk(b, 0, y, z - 0.002, r + 0.001, 0.0035, alloy, 24)
  fit(b, new CircleGeometry(r, 32).translate(0, y, z), [256 * n + 3, 259, 250, 250], [1.51, 1.56, 1.58, 10])
}

function dial(b, x, y, z, r, i) {
  disk(b, x, y, z - 0.004, r + 0.003, 0.007, black, 32)
  b.ring(x, y, z - 0.0005, r, 0.0011, alloy, straight, 36)
  const rect = i < 3 ? [584 + 264 * i, 514, 252, 252] : [1538 + 256 * (i - 3), 258, 252, 252]
  fit(b, new CircleGeometry(r, 36).translate(x, y, z), rect, lcd)
}

export function instruments(b, c) {
  if (c.id === 'gt3-rs') {
    // Five dials below the eyebrow. The analogue scales leave room for
    // the gear and road speed inside the tachometer.
    b.round(0, 0.001, -0.017, 0.477, 0.134, 0.054, 0.027, black, null, 2)
    for (const s of sides) {
      dial(b, s * 0.177, 0, 0.019, 0.041, s < 0 ? 3 : 4)
      dial(b, s * 0.095, 0, 0.024, 0.044, s < 0 ? 1 : 2)
    }
    dial(b, 0, 0, 0.03, 0.057, 0)
    return
  }
  const metal = c.id === 'a110' ? silver : alloy
  b.round(0, 0.017, 0.007, 0.176, 0.108, 0.036, 0.012, metal, null, 1)
  b.round(0, 0.017, 0.02, 0.169, 0.103, 0.028, 0.009, black, null, 1)
  faceplate(b, 0, 0.017, 0.0346, 0.144, 0.064, [2, 514, 572, 252], lcd)
  for (let i = -6; i <= 6; i++) disk(b, i * 0.0108, 0.058, 0.034, 0.0042, 0.002, satin, 8)
  for (const s of sides) for (const h of [-0.025, 0.059]) screw(b, 0.078 * s, h, 0.034, 0.002)
}

function toggle(b, x, y, z, r, tone) {
  disk(b, x, y, z, r * 1.27, 0.005, black, 12)
  disk(b, x, y, z + 0.003, r * 1.15, 0.003, alloy, 12)
  disk(b, x, y, z + 0.006, r, 0.006, tone, 12)
  disk(b, x, y, z + 0.0095, r * 0.31, 0.001, ivory, 8)
}
function selector(b, x, y, z, r, angle, mat) {
  disk(b, x, y, z, r + 0.003, 0.004, silver)
  disk(b, x, y, z + 0.003, r + 0.002, 0.005, black)
  for (let i = 0; i < 10; i++) {
    const a = pi * 0.17 + i * 0.569
    disk(b, x + r * Math.cos(a), y + r * Math.sin(a), z + 0.006, 0.0014, 0.001, i < 7 ? ivory : buttonColours[1], 5)
  }
  disk(b, x, y, z + 0.008, r * 0.74, 0.013, mat)
  b.box(x, y, z + 0.016, 0.007, r * 1.32, 0.006, mat, 0, [0, 0, angle])
  b.box(x - 0.006 * Math.sin(angle), y + 0.006 * Math.cos(angle), z + 0.019, 0.003, 0.006, 0.001, ivory, 0, [
    0,
    0,
    angle,
  ])
}

function rim(b, c) {
  const flat = c.id === 'gt' || c.id === 'a110'
  const stripe = [...c.accent, 8]
  const at = (u, v, lift = 0) => {
    const a = u * tau,
      t = v * tau
    const radius = 0.016 + 0.0055 * Math.pow(Math.sin(a), 12) + lift
    const k = 0.158 + radius * Math.cos(t)
    const y=k*Math.cos(a)
    const uGrip=Math.min(1,Math.max(0,(Math.abs(y)-.042)/.048))
    const blend=1-uGrip*uGrip*(3-2*uGrip)
    const gripRadius=handleRadius*.001+lift
    const x=k*Math.sin(a)
    return [
      x+(Math.sign(x)*(gripX*.001+gripRadius*Math.cos(t))-x)*blend,
      Math.max(flat ? -0.135 + radius * Math.cos(t) : -1,y),
      0.004+(radius+(gripRadius-radius)*blend)*Math.sin(t),
    ]
  }
  const suede = new PlaneGeometry(1, 1, 96, 20)
  const { position, uv } = suede.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...at(uv.getX(i), uv.getY(i)))
  suede.computeVertexNormals()
  fit(b, suede, [4, 873, 2040, 145], [0.036, 0.038, 0.045, 10])
  const width = c.id === 'yaris' ? 0.008 : 0.019
  b.patch(8, 12, (u, v) => at(width * (u - 0.5), v, 0.00048), stripe)
  for (const s of sides) {
    b.patch(32, 1, (u, v) => at((u - 0.5) * 0.49 + (s < 0 ? 0.5 : 0), 0.418 + 0.026 * v, 0.00025), satin)
    for (const a of [0.18, 0.315]) b.patch(1, 10, (u, v) => at(s * (a + 0.002 * u), v, 0.00042), black)
  }
}

// The grip centres agree with the articulated wrists in driver.js. Each
// hub has its own spokes, thumb keys, shifter paddles and button layout.
export function steering(b, c) {
  const road = c.id === 'gt3-rs',
    amg = c.id === 'amg-gt3',
    proto = c.id === 'tr010'
  const rally = c.id === 'yaris',
    alpine = c.id === 'a110'
  disk(b, 0, 0, -0.066, 0.034, 0.075, satin, 24)
  disk(b, 0, 0, -0.033, 0.046, 0.017, alloy, 24)
  disk(b, 0, 0, -0.028, 0.047, 0.006, [...c.accent, 24], 24)
  if (!proto && !amg) rim(b, c)
  else {
    const xGrip=gripX*.001
    for (const s of sides) {
      const rail = [
        [0.063, -0.042],
        [0.132, -0.085],
        [0.153, -0.066],
        [xGrip, -0.033],
        [xGrip, -0.018],
        [xGrip, 0.019],
        [xGrip, 0.039],
        [0.157, 0.058],
        [0.145, 0.079],
        [0.118, 0.078],
        [0.083, 0.058],
      ]
      const spine=new CatmullRomCurve3(rail.map(([x,y])=>new Vector3(x*s,y,.004)))
      b.emit(new TubeGeometry(spine,54,handleRadius*.001,20,false),
        amg ? [0.12, 0.128, 0.139, 8] : [0.036, 0.029, 0.035, 8])
      b.round(0.131 * s, 0.072, -0.002, 0.043, 0.031, 0.033, 0.014, satin, null, 2)
    }
  }
  for (const s of sides) {
    if (!rally) {
      b.round(s * 0.115, 0.009, -0.043, 0.042, 0.136, 0.013, 0.006, fibre, [0, 0, -s * 0.09], 1)
      b.box(s * 0.12, 0.063, -0.036, 0.013, 0.002, 0.001, ivory)
      if (s > 0) b.box(s * 0.12, 0.063, -0.036, 0.002, 0.013, 0.001, ivory)
    }
  }
  if (proto || alpine) {
    b.round(0, 0.005, -0.004, 0.204, 0.131, 0.035, 0.017, carbon, null, 1)
    b.round(0, -0.041, -0.003, 0.173, 0.125, 0.032, 0.014, fibre, null, 1)
    if (alpine) for (const s of sides) stroke(b, [s * 0.035, -0.065, 0], [s * 0.079, -0.115, 0], 0.014, satin)
    for (const s of sides) {
      b.round(s * .121, -.014, -.001, .076, .043, .024, .011, carbon, [0,0,-s*.13], 2)
      for (let i = 0; i < 4; i++)
        toggle(
          b,
          s * (0.09 + 0.004 * Math.sin((i * pi) / 3)),
          0.059 - 0.031 * i,
          0.017,
          0.0086,
          buttonColours[(i + (s > 0 ? 1 : 0)) % 4],
        )
      for (const y of [0.041, -0.047]) screw(b, s * 0.084, y, 0.017)
      selector(b, s * 0.051, -0.052, 0.014, 0.017, s * 0.4, buttonColours[alpine ? 1 : s < 0 ? 0 : 2])
    }
    badge(b, c.badge, -0.049, 0.021, 0.022)
    selector(b, 0, -0.086, 0.014, 0.016, -0.3, alpine ? buttonColours[1] : alloy)
    return
  }
  for (const s of sides) {
    const finish = road || amg ? satin : fibre
    b.round(s * .065, .001, -.006, .094, .064, .03, .014, finish, [0,0,s*.12], 2)
    b.round(s * .121, -.009, -.001, .074, .034, .024, .011, finish, [0,0,-s*.135], 2)
    if (!amg) {
      const x = rally ? 0.058 : 0.041
      stroke(b, [s * 0.021, -0.024, -0.006], [s * x, road ? -0.137 : -0.124, 0.003], 0.014, carbon)
      stroke(b, [s * 0.021, -0.027, 0.007], [s * x, road ? -0.137 : -0.124, 0.011], 0.0032, road ? silver : satin)
    }
    if (road) {
      b.round(s * 0.080, 0.004, 0.011, 0.057, 0.036, 0.014, 0.006, black, [0, 0, 0.09 * s], 1)
      disk(b, s * 0.087, 0.006, 0.02, 0.011, 0.004, plastic)
      b.box(s * 0.087, 0.008, 0.024, 0.013, 0.002, 0.002, silver)
      for (let j = 0; j < 3; j++) b.box(s * 0.063, 0.011 - j * 0.008, 0.02, 0.012, 0.002, 0.001, greyKey)
      selector(b, s * 0.083, -0.049, 0.009, 0.017, 0.16 * s, black)
    } else {
      for (const [j, [x, y]] of [
        [amg ? 0.081 : 0.094, amg ? 0.051 : 0.047],
        [0.076, 0.023],
        [0.095, -0.016],
        [amg ? 0.058 : 0.063, -0.041],
      ].entries()) {
        b.rod([s * 0.066, 0.002, -0.008], [s * x, y, -0.007], 0.018, carbon, 0.016, 7)
        if (amg) disk(b, x * s, y, 0.015, 0.012, 0.019, satin)
        toggle(b, x * s, y, amg ? 0.025 : 0.011, 0.0095, buttonColours[(j + (s < 0 ? 2 : 0)) % 4])
      }
      if (amg) selector(b, s * 0.111, -0.046, 0.003, 0.014, 0.32 * s, satin)
      if (rally) stroke(b, [s * 0.072, -0.02, 0], [s * 0.067, -0.134, 0.003], 0.006, satin)
    }
  }
  disk(b, 0, 0, 0.002, road ? 0.061 : 0.055, 0.035, road ? hide : fibre, 36)
  b.ring(0, 0, 0.021, road ? 0.057 : 0.052, 0.0026, road ? alloy : black, straight, 36)
  badge(b, c.badge, 0, 0.024, road ? 0.024 : amg ? 0.045 : 0.032)
  if (!road)
    for (let j = 0; j < 6; j++) screw(b, 0.047 * Math.sin((j * pi) / 3), 0.047 * Math.cos((j * pi) / 3), 0.021, 0.0034)
}
const greyKey = [0.44, 0.486, 0.523, 8]

export function blade(b, c) {
  const l = c.bladeLength
  stroke(b, [0, 0, 0], [l * 0.49, 0.032, 0], 0.006, black)
  stroke(b, [l * 0.49, 0.032, 0], [l * 0.68, 0.034, 0], 0.0045, alloy)
  b.tube(
    path(12, (t) => [l * (0.33 + t * 0.67), 0.008 + 0.024 * Math.sin(t * pi), -0.005 * t * t]),
    0.005,
    black,
    false,
    12,
  )
  stroke(b, [l * 0.33, 0.006, 0], [l, 0.006, -0.005], 0.004, hide)
}

function monitor(b, x, y, z, width, height, side, angle) {
  b.group(x, y, z, angle, () => {
    b.round(0, 0, 0, width + 0.022, height + 0.019, 0.033, 0.014, black, null, 2)
    b.round(0, 0, 0.014, width + 0.012, height + 0.01, 0.011, 0.005, alloy, null, 1)
    const panel = new PlaneGeometry(width, height)
    const { uv } = panel.attributes
    for (let i = 0; i < 4; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      uv.setXY(i, ...(side ? mirrorUV(side, u, v) : [1 - u, v]))
    }
    b.emit(panel.translate(0, 0, 0.0201), [0.055, 0.084, 0.103, feedSettings.material])
    for (const s of sides) screw(b, s * (width / 2 + 0.006), 0, 0.017, 0.002)
  })
}

function vent(b, x, y, z, r) {
  disk(b, x, y, z, r, 0.026, black)
  b.ring(x, y, z + 0.014, r, 0.005, alloy, straight, 24)
  b.ring(x, y, z + 0.018, r * 0.94, 0.0016, silver, straight, 24)
  for (let i = -2; i <= 2; i++) {
    const v = i * 0.305
    b.box(x, y + v * r, z + 0.014, r * 1.86 * Math.sqrt(1 - v * v), 0.004, 0.012, plastic, 0, [0.26, 0, 0])
  }
  b.box(x, y, z + 0.02, 0.014, 0.006, 0.003, silver)
}

function switches(b, x, y, z, angle, rally) {
  b.group(x, y, z, angle, () => {
    b.round(0, 0, -0.013, 0.248, 0.111, 0.038, 0.013, carbon, null, 1)
    faceplate(b, 0, 0, 0.007, 0.229, 0.091, [1380, 512, 648, 256])
    for (let i = 0; i < 12; i++) {
      const dx = ((i % 6) - 2.5) * 0.0382,
        dy = 0.0271 - 0.044 * Math.floor(i / 6)
      const tone = i === 2 || i === 5 ? buttonColours[i === 2 ? 1 : 2] : satin
      if (i < 6) {
        disk(b, dx, dy, 0.01, 0.0098, 0.007, tone)
        b.box(dx, dy + 0.002, 0.015, 0.006, 0.006, 0.003, i === 2 ? ivory : alloy)
      } else {
        disk(b, dx, dy, 0.011, 0.008, 0.007, alloy)
        stroke(b, [dx, dy, 0.014], [dx, dy + 0.009, 0.032], 0.0035, silver)
      }
    }
    for (const s of sides) for (const dy of [-0.045, 0.045]) screw(b, s * 0.118, dy, 0.006)
    if (rally) {
      // Vertical sequential lever and safety collars beside the navigator.
      b.rod([0, -0.238, 0.182], [0, -0.006, 0.169], 0.012, alloy, 0.009)
      b.cyl(0, -0.015, 0.169, 0.018, 0.046, silver, 0.017)
      b.cyl(0, -0.005, 0.169, 0.018, 0.004, buttonColours[1])
      b.round(0, 0.039, 0.169, 0.044, 0.091, 0.045, 0.02, hide)
    }
  })
}

function coaming(b, c) {
  const { id } = c
  const road = id === 'gt3-rs',
    rally = id === 'yaris',
    alpine = id === 'a110'
  const proto = id === 'tr010',
    amg = id === 'amg-gt3'
  const w = road ? 0.257 : rally ? 0.134 : proto ? 0.142 : 0.184
  const rise = road ? 0.127 : alpine ? 0.061 : rally ? 0.146 : proto ? 0.07 : amg ? 0.191 : 0.147
  const z = c.screen ? c.screen.elements[14] : -0.685
  const top = (a, v, lift = 0) => {
    const f = Math.sign(a) * Math.abs(a) ** 1.4
    return [
      w * a * (1 - 0.18 * v),
      0.742 + (1 - f ** 4) * rise * (1 - 0.78 * v * v) + lift,
      z + 0.081 - 0.38 * v - 0.025 * a * a,
    ]
  }
  const cap = road || rally ? hide : carbon
  b.patch(28, 14, (u, v) => top(2 * u - 1, v), cap)
  b.patch(28, 3, (u, v) => top(2 * u - 1, 0, -v * 0.014), satin)
  b.patch(28, 2, (u, v) => top(2 * u - 1, 0.32, -v * 0.22), black)
  b.patch(28, 3, (u, v) => top(2 * u - 1, v * 0.24, -0.014), black)
  const lip = path(24, (t) => top(t * 2 - 1, 0.04, 0.0007))
  b.tube(lip, 0.0017, road ? buttonColours[1] : alloy, false, 28)
  if (alpine || proto) {
    b.round(0, 0.782, -0.643, 0.219, 0.073, 0.028, 0.012, carbon, null, 1)
    faceplate(b, 0, 0.781, -0.626, 0.138, 0.036, [c.badge * 340 + 3, 770, 332, 88])
  }
}

export function consoleBody(b, c) {
  const { id, glass, eye, badge: n } = c
  const road = id === 'gt3-rs',
    amg = id === 'amg-gt3',
    proto = id === 'tr010'
  const alpine = id === 'a110',
    rally = id === 'yaris' || alpine
  const centre = -eye[0]
  const edge = proto ? 0.57 : 0.861
  const brow = road ? hide : alpine ? [0.012, 0.029, 0.064, 8] : amg || proto ? carbon : [0.011, 0.014, 0.017, 8]
  const seam = [...c.accent.map((x) => x * 0.5), 8]
  // Convex dash continuing into the windscreen. A rolled seam separates
  // the padded upper lip from the harder lower panel.
  const contour = [
    [-0.266, 0.333],
    [-0.534, 0.593],
    [-0.514, 0.66],
    [-0.525, 0.683],
    [-0.538, 0.721],
    [-0.566, 0.741],
    [-0.71, 0.75],
    [-0.89, 0.739],
    [-1.12, 0.688],
  ]
  const section = (x, k, d = 0) => {
    const [z, y] = contour[k]
    return [x + centre, y - 0.043 * x * x + 0.023 * Math.cos(x * 3.1) + d, z + 0.115 * x * x]
  }
  b.patch(32, 5, (u, v) => section((u - 0.5) * edge * 2, Math.round(v * 5)), brow)
  // Follow the scuttle of each bonnet all the way up to the windscreen
  // seal. The textured upper pad stays matte in direct afternoon sun.
  const ledge = amg ? 0.849 : id === 'yaris' ? 0.798 : proto ? 0.774 : 0.748
  const pad = (u, v) => {
    const x = (u - 0.5) * edge * 2
    const [a, y, z] = section(x, 5)
    const drop = x * x
    const zz = amg ? -0.752 : id === 'yaris' ? -1.016 : road ? -1.056 : proto ? -1.05 : -0.968
    return [a, y + (ledge - 0.034 * drop - y) * v + 0.008 * Math.sin(v * pi), z + v * (zz + 0.13 * drop - z)]
  }
  const upper = new PlaneGeometry(1, 1, 44, 12)
  const { position, uv } = upper.attributes
  for (let i = 0; i < position.count; i++) position.setXYZ(i, ...pad(uv.getX(i), uv.getY(i)))
  upper.computeVertexNormals()
  fit(b, upper, [8, 873, 2032, 145], alpine ? [0.028, 0.055, 0.092, 10] : [0.036, 0.038, 0.045, 10])
  const lip = path(32, (t) => pad(t, 1))
  b.tube(lip, 0.009, black, false, 32)
  b.patch(
    32,
    1,
    (u, v) => {
      const [x, y, z] = pad(u, 1)
      return [x, y - v * 0.19, z]
    },
    black,
  )
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const strip = (u, v) => {
        const [x, y, z] = pad(0.5 + s * (0.083 + u * 0.247), 0.72 + i * 0.048 + v * 0.025)
        return [x, y + 0.0018, z]
      }
      b.patch(12, 1, strip, black)
    }
  }
  b.box(centre, 0.361, -0.755, 2 * edge, 0.412, 0.631, black)
  b.tube(
    path(24, (t) => section((2 * t - 1) * edge, 5, 0.002)),
    0.0011,
    seam,
    false,
    27,
  )
  for (const s of sides) {
    // Split the stitch line at the instrument binnacle.
    for (let i = 0; i < 36; i++) {
      const t = s * (0.199 + 0.014 * i) - centre
      if (Math.abs(t) < edge - 0.018) stroke(b, section(t, 5, 0.0029), section(t + s * 0.008, 5, 0.0029), 0.00062, seam)
    }
  }
  b.tube(
    path(24, (t) => section((2 * t - 1) * edge, 4, 0.002)),
    0.005,
    alloy,
    false,
    27,
  )
  b.rod([0, 0.676, -0.52], [0, 0.768, -0.339], 0.042, satin, 0.031, 16)
  coaming(b, c)
  // Deep A pillars, rubber windscreen bead, painted cage and roof lining.
  const cage = alpine || id === 'yaris' ? [0.568, 0.581, 0.595, 8] : amg ? [0.131, 0.139, 0.149, 24] : carbon
  const header = 1.026 + 0.211 * glass
  const roofZ = -0.311
  b.round(centre, header + 0.062, -0.06, 2 * edge, 0.129, 0.582, 0.042, hide, null, 1)
  b.tube(
    path(20, (t) => [
      centre + (2 * t - 1) * edge,
      header - 0.017 * (2 * t - 1) ** 2,
      roofZ - 0.05 * (1 - (2 * t - 1) ** 2),
    ]),
    0.024,
    satin,
    false,
    22,
  )
  for (const s of sides) {
    const sill = centre + s * edge
    const post = (t, dx = 0, dz = 0) => [
      sill - s * (0.027 + 0.12 * t) + dx,
      0.704 + (header - 0.696) * t,
      -0.695 + t * 0.52 + dz,
    ]
    b.patch(3, 14, (u, v) => post(v, s * (u - 0.5) * 0.08, 0.105 * u), black)
    b.tube(
      path(9, (t) => post(t)),
      road ? 0.052 : 0.037,
      brow,
      false,
      12,
    )
    b.tube(
      path(9, (t) => post(t, -s * 0.032, -0.023)),
      0.007,
      plastic,
      false,
      12,
    )
    if (!road) {
      b.tube(
        path(8, (t) => post(t, -s * 0.044, 0.069)),
        0.024,
        cage,
        false,
        12,
      )
      for (const t of [0.22, 0.28, 0.755, 0.848])
        stroke(b, post(t, -s * 0.044, 0.069), post(t + 0.016, -s * 0.044, 0.069), 0.0255, black)
      b.rod(post(0.09, -s * 0.044, 0.07), [sill - s * 0.11, 0.534, 0.417], 0.024, cage)
    }
    const lining = proto ? 0.78 : 0.8
    b.round(sill, lining - 0.215, -0.043, 0.19, 0.43, 1.432, 0.034, brow, null, 1)
    b.box(sill - 0.097 * s, lining - 0.059, 0.018, 0.011, 0.005, 1.254, seam)
    b.rod([sill - s * 0.09, lining - 0.012, -0.601], [sill - s * 0.09, lining - 0.012, 0.468], 0.015, black)
    if (!proto) {
      const x = sill + 0.009 * s
      b.rod([sill, 0.765, -0.312], [x, 0.843, -0.399], 0.013, satin)
      b.round(sill, 0.793, -0.353, 0.066, 0.032, 0.105, 0.014, black, null, 1)
      monitor(b, x, 0.88, -0.397, 0.17, 0.066, s, -s * 0.43)
    }
    if (!proto && !rally) vent(b, sill - 0.223 * s, 0.66, -0.394, 0.056)
  }
  if (!proto) {
    // Suspended mirror and snap-in centre bracket.
    const x = 0.182
    b.rod([x - 0.023, header + 0.024, -0.334], [x - 0.004, header - 0.045, -0.466], 0.009, black)
    b.round(x - 0.022, header - 0.006, -0.335, 0.062, 0.03, 0.056, 0.008, black, [0.31, 0, 0], 1)
    b.rod([x - 0.015, header - 0.004, -0.334], [x + 0.004, header - 0.038, -0.451], 0.003, satin)
    monitor(b, x, header - 0.08, -0.453, 0.234, 0.059, 0, -0.153)
  } else {
    monitor(b, -0.28, 0.867, -0.602, 0.222, 0.073, 0, 0.32)
    b.round(-0.283, 0.796, -0.621, 0.06, 0.12, 0.021, 0.009, fibre, null, 1)
    b.rod([0.364, header - 0.028, -0.386], [0.379, 0.599, -0.624], 0.022, satin)
    for (const s of sides) {
      // Raised carbon door bars inside the two red air channels.
      const x = centre + s * 0.38
      b.round(x, 0.557, -0.345, 0.103, 0.515, 1.04, 0.033, carbon, null, 1)
      b.rod([x - 0.039 * s, 0.802, -0.779], [x - 0.039 * s, 0.801, 0.138], 0.017, black)
      for (let i = 0; i < 5; i++) disk(b, x - s * 0.036, 0.784, -0.728 + 0.14 * i, 0.005, 0.006, silver, 8)
    }
  }
  if (road) {
    b.round(0.382, 0.657, -0.44, 0.351, 0.198, 0.064, 0.023, satin, null, 1)
    b.round(0.382, 0.666, -0.401, 0.326, 0.168, 0.02, 0.009, black, null, 1)
    faceplate(b, 0.388, 0.701, -0.387, 0.153, 0.041, [684, 769, 331, 88])
    disk(b, 0.37, 0.784, -0.577, 0.054, 0.092, hide, 32)
    dial(b, 0.37, 0.789, -0.526, 0.038, 2)
    for (const s of sides) vent(b, 0.36 + s * 0.085, 0.519, -0.399, 0.047)
  } else {
    const x = proto ? 0.251 : rally ? 0.408 : 0.373
    switches(b, x, rally ? 0.685 : proto ? 0.743 : 0.634, proto ? -0.353 : -0.411, proto ? -1.019 : -0.23, rally)
    if (amg) {
      b.tube(
        [
          [0.179, 0.759, -0.646],
          [0.332, 0.813, -0.625],
          [0.48, 0.825, -0.563],
        ],
        0.009,
        black,
      )
      for (const s of sides) vent(b, 0.344 + 0.071 * s, 0.758, -0.531, 0.047)
    }
    if (!proto) {
      const centreX = rally ? 0.55 : 0.571
      b.group(centreX, 0.709, rally ? -0.49 : -0.453, -0.202, () => {
        b.round(0, 0, -0.005, 0.148, 0.037, 0.011, 0.005, satin, null, 1)
        faceplate(b, 0, 0, 0.001, 0.136, 0.035, [n * 340 + 3, 770, 332, 88])
      })
    }
    if (alpine) vent(b, -0.327, 0.682, -0.374, 0.054)
  }
  if (rally) {
    // Orange belt releases and pull handles. The navigator's side remains
    // open to give an unobstructed view through a right-hand hairpin.
    b.group(0.56, 0.662, -0.475, -0.27, () => {
      b.round(0, 0, -0.003, 0.114, 0.036, 0.015, 0.006, black, null, 1)
      b.box(0, 0, 0.009, 0.075, 0.014, 0.006, buttonColours[1])
      for (const s of sides) screw(b, s * 0.048, 0, 0.005)
    })
  }
}
