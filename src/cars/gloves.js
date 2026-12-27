import { CatmullRomCurve3, PlaneGeometry, Vector3 } from 'three'
import { clamp01, mix, section } from '../bodywork.js'
import { column } from './driver.js'

const tau = Math.PI * 2
const weave = [1870, 1285, 170, 246]
const fit = (x) => Math.sign(x) * Math.abs(x) ** 0.79
const seamless = (t) => t * t * (3 - 2 * t)
const dark = [0.01, 0.013, 0.022, 10]
const ivory = [1, 0.99, 0.96, 10]

export function sleeve(b, arm, alpine, suit) {
  const { side: s, weights, wrist, elbow, shoulder } = arm
  const rest = arm.frame.clone().invert()
  const atWheel = (x, y, z) => new Vector3(x * s, y, z).applyMatrix4(column)
  const blue = suit ? [...suit.cloth, 10] : alpine ? [0.011, 0.032, 0.093, 10] : [0.018, 0.03, 0.067, 10]
  const accent = suit ? [...suit.accent, 10] : alpine ? [0.95, 0.355, 0.54, 10] : [0.84, 0.026, 0.008, 10]
  const piping = suit ? [...suit.trim, 10] : alpine ? [0.05, 0.34, 0.86, 10] : [0.87, 0.053, 0.012, 10]
  weights.length = 0

  function cloth(n, m, positionAt, skin, tint, rect = suit ? [1864, 4, 176, 248] : weave) {
    const g = new PlaneGeometry(1, 1, n, m)
    const { uv, position } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      const p = positionAt(u, v).applyMatrix4(rest)
      position.setXYZ(i, p.x, p.y, p.z)
      uv.setXY(i, (rect[0] + u * rect[2]) / 2048, 1 - (rect[1] + (1 - v) * rect[3]) / (suit ? 4096 : 3072))
      weights.push(skin(v, u))
    }
    g.computeVertexNormals()
    b.emit(g, tint)
  }
  const wristJoint = s + 'wrist',
    elbowJoint = s + 'elbow',
    upperJoint = s + 'shoulder'
  const joint = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { [a]: 1 - t, [b]: t })
  // Cloth continues around the elbow and tapers into the gauntlet. Sag
  // folds move with the cloth instead of sliding across a rigid cylinder.
  const path = new CatmullRomCurve3([wrist, elbow, shoulder])
  const weight = (t) => {
    const w = seamless(clamp01((t - 0.012) / 0.158))
    const e = seamless(clamp01((t - 0.408) / 0.2))
    return t < 0.3 ? joint(wristJoint, elbowJoint, w) : joint(elbowJoint, upperJoint, e)
  }
  const radii = [
    [0, 0.032],
    [0.034, 0.036],
    [0.078, 0.04],
    [0.155, 0.044],
    [0.18, 0.042],
    [0.226, 0.049],
    [0.247, 0.044],
    [0.31, 0.055],
    [0.45, 0.052],
    [0.55, 0.058],
    [0.78, 0.061],
    [1, 0.075],
  ]
  function armSurface(u, t, lift = 0) {
    const centre = path.getPoint(t)
    const axis = path.getTangent(t)
    const right = new Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize()
    const out = new Vector3().crossVectors(right, axis).normalize()
    const a = tau * (u - 0.5)
    const wrinkle = Math.sin(t * 112 + 3.5 * Math.cos(a + 0.6)) + 0.7 * Math.sin(t * 160 - 2.2 * Math.sin(2 * a))
    const r = section(radii, t)[1] + lift + (t > 0.16 ? 0.0024 : 0.00076) * wrinkle
    return centre.addScaledVector(right, r * Math.sin(a)).addScaledVector(out, r * 0.921 * Math.cos(a))
  }
  cloth(16, 54, armSurface, weight, blue)
  function trim(start, end, paint, lift = 0.0018) {
    const t = (v) => mix(start, end, v)
    cloth(
      20,
      Math.max(1, Math.ceil(62 * (end - start))),
      (u, v) => armSurface(u, t(v), lift),
      (v) => weight(t(v)),
      paint,
    )
  }
  trim(0.013, 0.149, accent, 0.0024)
  trim(0.022, 0.038, dark, 0.0036)
  trim(0.104, 0.145, dark, 0.0037)
  trim(0.137, 0.142, piping, 0.0043)
  trim(0.163, 0.171, ivory)
  for (const a of [-1, 1]) {
    const t = (v) => 0.16 + 0.301 * v
    cloth(
      1,
      18,
      (u, v) => armSurface(0.5 + a * (0.143 + 0.018 * u - 0.041 * v), t(v), 0.0023),
      (v) => weight(t(v)),
      piping,
    )
  }

  // The hand's cross-sections open over the knuckles, then narrow towards
  // the wrist. The thumb and four finger bases overlap the palm at hand seams.
  const rows = [
    [0, 0.17, -0.058, 0.069, 0.028, 0.021],
    [0.175, 0.17, -0.039, 0.054, 0.032, 0.024],
    [0.403, 0.168, -0.017, 0.041, 0.033, 0.026],
    [0.645, 0.166, 0.012, 0.034, 0.032, 0.026],
    [0.84, 0.164, 0.034, 0.028, 0.029, 0.023],
    [0.95, 0.163, 0.043, 0.021, 0.022, 0.018],
    [1, 0.162, 0.045, 0.018, 0.002, 0.003],
  ]
  function hand(u, v, lift = 0) {
    const [, x, y, z, rx, rz] = section(rows, v),
      a = (u - 0.5) * tau
    const fold = 0.00086 * Math.cos(39 * v + 3 * Math.sin(a))
    const dx = (rx + lift + fold) * fit(Math.sin(a))
    return atWheel(x + dx, y - 0.19 * dx, z + (rz + lift + fold) * fit(Math.cos(a)))
  }
  const palmWeight = (v) => joint(elbowJoint, wristJoint, seamless(clamp01(0.53 + v * 1.9)))
  // Reverse the fabric layout on one glove so the printed lettering reads
  // from the TV camera on both hands.
  cloth(
    28,
    20,
    (u, v) => hand(s === 1 ? u : 1 - u, v),
    palmWeight,
    [1.45, 1.42, 1.44, 10],
    suit ? [suit.glove * 616 + 2, 2, 612, 252] : [586 + (alpine ? 0 : 640), 1282, 636, 252],
  )
  for (const k of [-1, 1]) {
    cloth(
      2,
      15,
      (u, v) => hand(0.5 + k * (0.177 + 0.008 * u + 0.024 * Math.sin(5.4 * v)), v, 0.0011),
      palmWeight,
      piping,
    )
  }

  function finger(name, points, r, pivot, tone) {
    const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)))
    const tints = name === 'thumb' ? blue : dark
    const skin = (v) => joint(wristJoint, s + name, seamless(clamp01((v - 0.02) / 0.39)))
    function face(u, v, lift = 0) {
      const p = curve.getPoint(v),
        axis = curve.getTangent(v)
      const cross = pivot.clone().addScaledVector(axis, -pivot.dot(axis)).normalize()
      const around = new Vector3().crossVectors(axis, cross)
      const cap = Math.sqrt(Math.max(0.003, 1 - clamp01((v - 0.856) / 0.144) ** 2))
      const bulk = 1 + 0.17 * Math.sin(3.9 * v + 0.1) + 0.048 * Math.cos(v * 24)
      const width = (r * bulk + lift) * cap
      p.addScaledVector(cross, width * fit(Math.cos(tau * u)))
      p.addScaledVector(around, width * fit(Math.sin(tau * u)))
      return atWheel(p.x, p.y, p.z)
    }
    cloth(10, 16, face, skin, tints)
    const length = name === 'thumb' ? 0.91 : 0.73
    cloth(
      5,
      12,
      (u, v) => face(0.07 + u * 0.285, v * length, 0.00085),
      (v) => skin(v * length),
      tone,
    )
    cloth(
      1,
      12,
      (u, v) => face(0.048 + u * 0.011, v * length, 0.0011),
      (v) => skin(v * length),
      ivory,
    )
  }
  const fingers = ['index', 'middle', 'ring', 'little']
  for (let i = 0; i < 4; i++) {
    const y = 0.035 - 0.022 * i,
      x = 0.174 - 0.0024 * (i - 1) ** 2
    finger(
      fingers[i],
      [
        [x - 0.009, y - 0.003, 0.036],
        [x + 0.009, y, 0.023],
        [x + 0.011, y, 0.004],
        [x + 0.004, y, -0.021],
        [0.157, y + 0.002, -0.033],
        [0.13 + 0.003 * i, y + 0.006, -0.028],
      ],
      0.01045 - 0.00048 * i,
      new Vector3(0, 1, 0),
      i === 0 ? piping : blue,
    )
  }
  finger(
    'thumb',
    [
      [0.159, -0.023, 0.047],
      [0.144, -0.006, 0.052],
      [0.128, 0.01, 0.054],
      [0.118, 0.026, 0.047],
      [0.115, 0.037, 0.03],
      [0.117, 0.04, 0.019],
    ],
    0.0143,
    new Vector3(0, 0, 1),
    accent,
  )
}
