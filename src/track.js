import { CatmullRomCurve3, Vector3 } from 'three'

export const halfWidth = 6.6,
  rail = 10.5
// Survey stations in metres, clockwise from the start lights.
const path = new CatmullRomCurve3(
  [
    [0, 0, 0],
    [0, -3, -120],
    [14, 2, -222],
    [71, 7, -272],
    [184, 9, -272],
    [266, 7, -300],
    [324, 1, -412],
    [407, -3, -449],
    [491, -6, -415],
    [517, -7, -337],
    [481, -5, -264],
    [390, 1, -213],
    [352, 5, -150],
    [388, 11, -89],
    [524, 17, -28],
    [585, 18, 59],
    [549, 13, 145],
    [450, 6, 168],
    [351, 2, 128],
    [239, 3, 155],
    [176, 8, 232],
    [87, 9, 245],
    [19, 6, 187],
    [0, 3, 100],
  ].map((p) => new Vector3(...p)),
  true,
)
path.arcLengthDivisions = 5000
export const length = Math.round(path.getLength())
const wrap = (s) => ((s % length) + length) % length
export const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x))
const stations = Array.from({ length }, (_, i) => {
  const { x, y, z } = path.getPointAt(i / length)
  const t = path.getTangentAt(i / length)
  return { x, y, z, yaw: Math.atan2(t.x, -t.z), pitch: Math.asin(t.y) }
})
for (let i = 0; i < length; i++) {
  stations[i].curve = angle(stations[wrap(i + 3)].yaw - stations[wrap(i - 3)].yaw) / 6
}
export function at(s) {
  const d = wrap(s),
    i = Math.floor(d),
    f = d - i
  const a = stations[i],
    b = stations[(i + 1) % length]
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
    yaw: a.yaw + angle(b.yaw - a.yaw) * f,
    pitch: a.pitch + (b.pitch - a.pitch) * f,
    curve: a.curve + (b.curve - a.curve) * f,
  }
}
export function point(s, offset = 0, height = 0) {
  const { x, y, z, yaw } = at(s)
  return new Vector3(x + offset * Math.cos(yaw), y + height, z + offset * Math.sin(yaw))
}
