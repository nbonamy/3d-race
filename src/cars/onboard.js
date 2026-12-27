import { PerspectiveCamera, PlaneGeometry } from 'three'

const carbon = [1, 1, 1, 16],
  seal = [0.006, 0.008, 0.012, 8]
const tau = Math.PI * 2
const signPow = (x) => Math.sign(x) * Math.abs(x) ** 0.41
export const mirrorRange = 188
export const feedSettings = { material: 13, resolution: [448, 112], fps: 20 }

// The camera looks along local +Z, past the moving wing. Both mirrors include
// the centre lane, with a different crop towards the outside of each car.
export function rearView() {
  const fov = (2 * Math.atan(Math.tan((50 * Math.PI) / 180) / 4) * 180) / Math.PI
  const camera = new PerspectiveCamera(fov, 4, 0.18, mirrorRange)
  return (pose) => {
    camera.position.set(0, 0.98, 2.45).applyMatrix4(pose)
    camera.quaternion.setFromRotationMatrix(pose)
    camera.rotateY(Math.PI)
    camera.rotateX(-0.054)
    camera.updateMatrixWorld()
    return camera
  }
}

export function mirrorUV(side, u, v) {
  return [0.5 - side * 0.17 + (0.5 - u) * 0.526, 0.5 + (v - 0.5) * 0.66]
}

export function wingMirror(b, side, paint, alpine) {
  const x = alpine ? 0.602 : 0.559
  const y = alpine ? 0.795 : 0.823
  const z = alpine ? -0.543 : -0.519
  const stem = [side * (x - 0.066), y - 0.021, z - 0.012]
  // Swept blade and the short brace attach to the underside of the pod.
  b.patch(
    10,
    8,
    (u, v) => [
      side * (0.218 + (x - 0.284) * v),
      0.674 + (y - 0.691) * (1 - (1 - v) ** 2) + 0.008 * Math.cos(tau * u),
      -0.385 + (z + 0.372) * v + (0.041 - 0.017 * v) * Math.sin(tau * u),
    ],
    carbon,
  )
  b.rod([side * (x - 0.025), 0.574, z + 0.071], stem, 0.009, carbon, 0.006, 7)
  const point = (a, w, h, depth) => {
    const dx = w * signPow(Math.cos(a)),
      dy = h * signPow(Math.sin(a))
    return [
      side * x + dx * 0.963 - side * depth * 0.268,
      y + dy + depth * 0.15,
      z + depth * 0.958 + side * dx * 0.268 - dy * 0.15,
    ]
  }
  // A continuous rolled rim avoids the exposed corners of the old plate.
  const stations = [
    [0.001, 0.001, -0.073],
    [0.074, 0.022, -0.065],
    [0.098, 0.031, -0.039],
    [0.109, 0.035, -0.006],
    [0.109, 0.034, 0.014],
    [0.105, 0.033, 0.023],
  ]
  const loft = (rows, mat) =>
    b.patch(36, rows.length - 1, (u, v) => point(u * tau, ...rows[Math.round(v * (rows.length - 1))]), mat)
  loft(stations, paint)
  loft([stations.at(-1), [0.103, 0.0315, 0.026], [0.097, 0.0275, 0.026], [0.096, 0.0269, 0.019]], seal)
  const glass = new PlaneGeometry(1, 1, 12, 6)
  const { position, uv } = glass.attributes
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    const a = u * 2 - 1,
      t = v * 2 - 1
    const radius = Math.max(Math.abs(a), Math.abs(t))
    const angle = Math.atan2(Math.sign(t) * Math.abs(t) ** 2.44, Math.sign(a) * Math.abs(a) ** 2.44)
    const k = (Math.abs(a) ** 4.88 + Math.abs(t) ** 4.88) ** 0.205
    const scale = radius ? Math.min(k, 1) : 0
    position.setXYZ(i, ...point(angle, 0.097 * scale, 0.0275 * scale, 0.0195))
    uv.setXY(i, ...mirrorUV(side, u, v))
  }
  glass.computeVertexNormals()
  b.emit(glass, [0.095, 0.139, 0.193, feedSettings.material])
  // A slim aero vane curls down around the outer tip.
  b.patch(
    20,
    3,
    (u, v) => {
      const drop = Math.max(0, (u - 0.88) / 0.12) ** 1.65
      return [side * (x - 0.1 + 0.22 * u), y + 0.048 - 0.004 * v - 0.082 * drop, z - 0.064 + 0.075 * v + 0.048 * u]
    },
    carbon,
  )
  b.rod([side * (x - 0.082), y + 0.022, z - 0.031], [side * (x - 0.061), y + 0.047, z - 0.017], 0.004, seal, 0.004, 6)
}
