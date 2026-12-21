import { CatmullRomCurve3, Vector3 } from 'three'

// Plan stations along the eastern shore, with a pair of switchbacks in
// the forest and a straight crossing over the mouth of a glacial inlet.
const plan = [
  [0, 0],
  [-46, -104],
  [-54, -182],
  [-20, -243],
  [53, -297],
  [72, -352],
  [33, -409],
  [-50, -447],
  [-79, -503],
  [-56, -565],
  [38, -628],
  [135, -640],
  [169, -658],
  [172, -694],
  [137, -721],
  [15, -732],
  [-46, -759],
  [-51, -801],
  [-12, -837],
  [69, -878],
  [94, -946],
  [54, -1020],
  [-20, -1055],
  [-132, -1074],
  [-192, -1111],
  [-219, -1185],
  [-225, -1300],
  [-243, -1645],
  [-248, -1741],
  [-225, -1818],
  [-142, -1894],
  [-126, -1956],
  [-153, -2013],
  [-244, -2077],
  [-280, -2142],
  [-278, -2240],
  [-253, -2332],
  [-209, -2405],
  [-209, -2460],
  [-270, -2520],
  [-329, -2552],
  [-357, -2608],
  [-350, -2680],
  [-322, -2760],
  [-335, -2828],
  [-383, -2901],
  [-446, -3012],
]
const shore = new CatmullRomCurve3(plan.map(([x, z]) => new Vector3(x, 0, z)))
shore.arcLengthDivisions = 12000
const points = shore.getSpacedPoints(900)
let height = 9
for (let i = points.length - 1; i >= 0; i--) {
  const p = points[i]
  const grade = (p.z > -1470 ? 0.092 : 0.022) * (1 + 0.31 * Math.cos(i * 0.051) + 0.19 * Math.sin(i * 0.029))
  const deck = Math.min(1, Math.max(0, (Math.abs(p.z + 1470) - 160) / 75))
  p.y = height
  if (i) height += grade * deck * Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z)
}
const route = new CatmullRomCurve3(points)
route.arcLengthDivisions = 12000
export default {
  id: 'alpine',
  name: 'Lac des Cimes',
  country: 'Switzerland',
  stage: true,
  length: Math.round(route.getLength()),
  route,
  halfWidth: 3.72,
  rail: 4.35,
  stops: [158, 380, 599, 933, 1218, 1440, 1800, 2520, 2700, 2940, 3290, 3500, 3700],
  bridge: [2060, 2380],
  tunnel: [2950, 3166],
}
