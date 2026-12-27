import { Euler, Matrix4, PlaneGeometry } from 'three'

const liner = [0.009, 0.013, 0.024, 8]
const carbon = [0.78, 0.81, 0.92, 16]
const metallic = [0.14, 0.18, 0.21, 24]
const tau = Math.PI * 2

// One polar UV island per livery. Keep the centre of rotation inside the
// helmet so turning into an apex doesn't swing the head through the halo.
export function helmet(b, alpine, alternate) {
  const tile = (alpine ? 0 : 2) + Number(alternate)
  const shell = new PlaneGeometry(1, 1, 52, 22)
  const { position, uv } = shell.attributes
  for (let i = 0; i < position.count; i++) {
    const a = uv.getX(i) * tau,
      t = (1 - uv.getY(i)) * 2.45
    const x = Math.sin(a),
      z = Math.cos(a),
      r = Math.sin(t),
      d = 246 * Math.tanh(t * 1.35)
    position.setXYZ(i, 0.16 * r * x, 0.177 * Math.cos(t), 0.167 * r * z)
    uv.setXY(i, (512 * tile + 256 + d * x) / 2048, 1 - (2304 + d * z) / 3072)
  }
  shell.computeVertexNormals()
  b.emit(shell, [1.17, 1.14, 1.16, 1])
  const visor = (u, v, lift = 0) => {
    const a = (u - 0.5) * 3.2,
      y = 0.017 + 0.086 * v
    const r = Math.sqrt(1 - (y / 0.177) ** 2)
    return [(0.169 * r + lift) * Math.sin(a), y, -(0.187 * r + lift) * Math.cos(a)]
  }
  b.patch(36, 8, visor, liner)
  b.patch(36, 7, (u, v) => visor(u, 0.064 + v * 0.78, 0.002), [0.024, 0.071, 0.128, 24])
  b.patch(36, 2, (u, v) => visor(u, 0.847 + v * 0.141, 0.002), carbon)
  b.oval(0, -0.078, -0.023, 0.141, 0.064, 0.151, liner, null, 20)
  for (const s of [-1, 1]) {
    b.oval(s * 0.16, 0.04, -0.006, 0.011, 0.029, 0.026, metallic, null, 14)
    b.oval(s * 0.17, 0.04, -0.006, 0.004, 0.013, 0.013, liner, null, 10)
    // Raised brow vents and the rubber gasket at the chin.
    for (const x of [0.049, 0.076]) {
      const z = -0.101
      const y = 0.177 * Math.sqrt(1 - (x / 0.16) ** 2 - (z / 0.167) ** 2)
      b.oval(s * x, y, z, 0.009, 0.006, 0.014, carbon, [-0.62, 0, -s * 0.45], 10)
    }
  }
}

export function helmetPose(body, race) {
  const { ride, steer } = race
  const glance = 0.15 * steer + 0.13 * Math.tanh(race.turn ?? 0)
  const lean = Math.tanh(2.75 * (ride.sway ?? 0))
  const nod = Math.tanh(2 * (ride.chase ?? 0))
  return new Matrix4()
    .makeRotationFromEuler(new Euler(0.05 * nod, -glance, -0.072 * lean, 'YXZ'))
    .setPosition(0.008 * lean, 0.864, 0.11 + 0.009 * nod)
    .premultiply(body)
}
