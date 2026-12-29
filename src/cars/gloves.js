import { CatmullRomCurve3, PlaneGeometry, Vector3 } from 'three'
import { clamp01, mix, section } from '../bodywork.js'
import { handShell } from './glove-shell.js'
import { column } from './driver.js'

const tau = Math.PI * 2
const seamless = (t) => t * t * (3 - 2 * t)
const dark = [0.01, 0.013, 0.022, 10]
const ivory = [1, 0.99, 0.96, 10]

export function sleeve(b, arm, alpine, suit) {
  const { side: s, weights, wrist, elbow, shoulder } = arm
  const rest = arm.frame.clone().invert()
  const atWheel = (x, y, z) => new Vector3(x * s, y, z).applyMatrix4(column)
  const blue = suit ? [...suit.cloth, 10] : alpine ? [0.011, 0.032, 0.093, 10] : [0.018, 0.03, 0.067, 10]
  const piping = suit ? [...suit.trim, 10] : alpine ? [0.05, 0.34, 0.86, 10] : [0.87, 0.053, 0.012, 10]
  const originX = suit ? suit.glove * 616 : 584 + (alpine ? 0 : 640)
  const originY = suit ? 0 : 1280
  const cuff = [0.845, 0.96, 1.02, 10]
  weights.length = 0

  const wristJoint = s + 'wrist',
    elbowJoint = s + 'elbow',
    upperJoint = s + 'shoulder'
  const joint = (a, b, t) => (t <= 0 ? a : t >= 1 ? b : { [a]: 1 - t, [b]: t })
  // Cloth continues around the elbow and tapers into the gauntlet. Sag
  // folds move with the cloth instead of sliding across a rigid cylinder.
  const path = new CatmullRomCurve3([wrist, elbow, shoulder])
  const weight = (t) => {
    const w = seamless(clamp01((t + 0.054) / 0.148))
    const e = seamless(clamp01((t - 0.408) / 0.2))
    return t < 0.3 ? joint(wristJoint, elbowJoint, w) : joint(elbowJoint, upperJoint, e)
  }
  const radii = [
    [0, 0.027],
    [0.034, 0.029],
    [0.078, 0.031],
    [0.155, 0.036],
    [0.18, 0.042],
    [0.226, 0.049],
    [0.247, 0.044],
    [0.31, 0.055],
    [0.45, 0.052],
    [0.55, 0.058],
    [0.78, 0.061],
    [1, 0.075],
  ]
  // Knit the trim into one continuous sleeve. A second surface over a
  // wrinkled cuff can separate from it when the forearm twists.
  const steps = (n, start, end) => Array.from({ length: n }, (_, i) => mix(start, end, (i + 1) / n))
  // Extra rows straddle the seams so that the panel edges stay crisp.
  // prettier-ignore
  const bands = [
    0, .003, .01, .012, .015, .016, .021, .023, .025, ...steps(16,.025,.115),
    .117, .123, .127,.129,.135,.141,.143,.15,.152,.157,.159,.162,.164,.17,.172,
    ...steps(19,.172,.458),.461, ...steps(19,.461,1)
  ]
  const seam = []
  // Match the twenty-point wrist opening after one subdivision.
  const stepsAround = 40
  const cloth = new PlaneGeometry(1, 1, stepsAround, bands.length - 1)
  const { position, uv } = cloth.attributes
  const shade = []
  for (const [j, t] of bands.entries()) {
    const centre = path.getPoint(t + 0.028 * (1 - seamless(clamp01(t / 0.23))))
    const axis = path.getTangent(t)
    const right = new Vector3(1, 0, 0).addScaledVector(axis, -axis.x).normalize()
    const out = new Vector3().crossVectors(right, axis).normalize()
    const gauntlet = t < 0.158
    const armStripe = 0.357 + 0.041 * clamp01((t - 0.16) / 0.301)
    // Each half of the cuff uses the same fabric panel. Beyond the cuff,
    // concentrate four vertices at the narrow stripe along the forearm.
    const blend = seamless(clamp01((t - 0.155) / 0.017))
    const pipingEdges = [armStripe - 0.001, armStripe + 0.001, armStripe + 0.018, armStripe + 0.02]
    const edge = t >= 0.129 && gauntlet
    const line = t >= 0.143 && t <= 0.15
    const radius = section(radii, t)[1] + (gauntlet ? (edge ? 0.0043 : 0.0028) : 0)
    const textureV = t <= 0.157 ? 5 + (208 * t) / 0.157 : 229 + 14 * Math.sin(t * 45)
    for (let k = 0; k <= stepsAround; k++) {
      const n = Math.min(k, stepsAround - k)
      const step = pipingEdges[n - 14] ?? n / stepsAround
      const u = mix(k / stepsAround, k < stepsAround / 2 ? step : 1 - step, blend)
      const a = tau * (u - 0.5)
      const wrinkle = Math.sin(t * 112 + 3.5 * Math.cos(a + 0.6)) + 0.7 * Math.sin(t * 160 - 2.2 * Math.sin(2 * a))
      const pleat =
        0.00069 * Math.sin(320 * t + 1.36 * Math.sin(2 * a + t * 51)) * seamless(clamp01((0.115 - t) / 0.03))
      const r = radius + pleat + (t > 0.172 ? 0.00145 : 0.00076) * wrinkle
      const p = centre
        .clone()
        .addScaledVector(right, r * Math.sin(a))
        .addScaledVector(out, r * (0.921 + 0.11 * (1 - seamless(clamp01(t / 0.13)))) * Math.cos(a))
        .applyMatrix4(rest)
      const i = (bands.length - 1 - j) * (stepsAround + 1) + k
      position.setXYZ(i, p.x, p.y, p.z)
      const textureU = 1870 + 344 * Math.min(u, 1 - u)
      uv.setXY(i, textureU / 2048, 1 - (originY + textureV) / (suit ? 4096 : 3072))
      if (!j && k < stepsAround) seam.push(p)
      weights[i] = j ? weight(t) : wristJoint
      let paint = gauntlet ? cuff : blue
      if (edge) paint = line ? piping : dark
      if (t >= 0.164 && t <= 0.17) paint = ivory
      if (t > 0.01 && t < 0.115) {
        const stripe = 0.047 - 0.021 * Math.cos(a)
        const ramp = clamp01(1.55 - Math.abs(t - stripe) / 0.006)
        paint = cuff.map((c, m) => mix(c, piping[m], ramp))
      }
      if (t >= 0.172 && t < 0.46 && (n === 15 || n === 16)) paint = piping
      shade[i] = paint
    }
  }
  cloth.computeVertexNormals()
  b.emit(cloth, blue)
  const tint = cloth.attributes.pigment
  if (tint) shade.forEach((rgba, i) => tint.setXYZW(i, ...rgba))
  handShell(b, arm, (x, y, z) => atWheel(x, y, z).applyMatrix4(rest), originX, originY, suit ? 4096 : 3072, seam)
}
