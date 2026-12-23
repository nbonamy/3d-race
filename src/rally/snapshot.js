// Rally hubs and chassis can be metres above the road. Send the dynamic
// quantities needed to predict a landing. Derive grip and geometry locally.
const carKeys = ['sideSpeed', 'handbrake', 'rearSpin', 'skid', 'sideForce']
const poseKeys = ['y', 'pitch', 'roll', 'chase', 'sway', 'air', 'flight', 'landing']
const speeds = ['height', 'pitch', 'roll', 'chase', 'sway']
const hubKeys = ['y', 'speed', 'load', 'stroke']
const limits = [
  90, 1, 1e7, 1, 110,
  300, 2, 2, 10, 10, 15, 500, 1,
  90, 35, 35, 100, 100,
  ...Array(4).fill([300, 130, 300000, 0.27]).flat(),
]

export function rallySnapshot(race) {
  const { ride } = race
  return [
    ...carKeys.map(k => race[k]),
    ...poseKeys.map(k => ride[k]),
    ...speeds.map(k => ride.rates[k]),
    ...ride.wheels.flatMap(w => hubKeys.map(k => w[k])),
  ]
}

export function validRally(data) {
  return Array.isArray(data) && data.length === limits.length &&
    limits.every((limit, i) => Number.isFinite(data[i]) && Math.abs(data[i]) <= limit)
}

export function restoreRally(race, data) {
  const { ride } = race
  let i = 0
  for (const k of carKeys) race[k] = data[i++]
  for (const k of poseKeys) ride[k] = data[i++]
  for (const k of speeds) ride.rates[k] = data[i++]
  const road = ride.surface(race.s, race.offset, race.heading, race.sunny)
  ride.height = ride.y - road.y
  for (const [j, w] of ride.wheels.entries()) {
    for (const k of hubKeys) w[k] = data[i++]
    w.lastGround = w.ground
    ride.contact[j] = w.y - road.y
  }
}
