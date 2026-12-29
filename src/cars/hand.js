// Right hand in the steering wheel's coordinate system, in millimetres.
// https://doi.org/10.4067/S0717-95022010000300015
// https://www.airc.aist.go.jp/dhrt/hand/data/list.html
// Buryanov & Kotiuk (2010), table I. The final segment includes the pulp
// beyond the distal phalanx. AIST hand survey B05–13 and C02–06 give the
// bare joint breadths and girths. The glove adds 1 mm around the fingers.
// Poses are fitted to a 40.5 mm grip, not a population-wide pose estimate.
export const gripRadius = 20.25
export const gripX = 159.25
export const allowance = 1
export const openInset = 12

// Roll the hand around the grip axis. The first knuckles turn with the
// fingers. The palm eases back to its unturned frame at the wrist.
export function wrapGrip([x, y, z], amount = 1) {
  const phi = ((8 * Math.PI) / 180) * amount
  const dx = x - gripX,
    dz = z - 4
  return [gripX + dx * Math.cos(phi) + dz * Math.sin(phi), y, 4 + dz * Math.cos(phi) - dx * Math.sin(phi)]
}

// Digit, segment lengths, PIP/DIP breadth and PIP circumference, MCP,
// taper toward the middle of the grip, then direction and two flexions.
// prettier-ignore
const pattern = [
  ['index', [39.78,22.38,19.66], [18,15.5,62], [184.95,40.5,31.40], [40,38.5,35.8], [10,62.4,29.2]],
  ['middle',[44.63,26.33,21.35], [18.1,15.8,63], [185.37,19,34.4], [19,18.75,17.7], [9,66.3,33.7]],
  ['ring', [41.37,25.65,21.25], [17,14.8,59], [183.2,-1.7,33.9], [-1.25,-.8,-.25], [12.5,64.6,33.6]],
  ['little',[32.74,18.11,19.69], [14.9,13.4,52], [181.25,-20.9,31.1], [-20.3,-19,-17.4], [16.1,52.9,27.8]]
]
export const fingers = pattern.map(([name, lengths, sizes, base, levels, [a, b, c]]) => {
  const angles = [a, a - b, a - b - c]
  const points = [base]
  for (const [j, l] of lengths.entries()) {
    const [x, y, z] = points[j],
      alpha = (angles[j] * Math.PI) / 180
    const d = Math.sqrt(l * l - (levels[j] - y) ** 2)
    points.push([x + d * Math.sin(alpha), levels[j], z - d * Math.cos(alpha)])
  }
  return { name, sizes, points, angles }
})
export const thumb = {
  name: 'thumb',
  // Basal joint, 46.22 mm from the first knuckle.
  base: [138, -3.45, 56.727],
  sizes: [20.1, 0, 64.5],
  points: [
    [123.1, 19.5, 19.477],
    [129.8, 34.1, -7.7],
    [151.8, 31.4, -23.706],
  ],
}
