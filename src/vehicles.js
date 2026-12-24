// Dimensions in metres, mass in kg, power in kW. GT3/LMH performance is a
// representative game setup; real race performance varies with BoP and gearing.
export const vehicles = [
  { id: 'gt', name: 'GT 27', label: 'Coupé', open: false, axles: [-1.42, 1.37], tracks: [0.849, 0.849], radii: [0.352, 0.352], tyres: [0.36, 0.36], length: 4.72, width: 1.9, height: 1.4, redline: 8500 },
  { id: 'formula', name: 'Formula 53', label: '2026', open: true, axles: [-1.8, 1.6], tracks: [0.95 - 0.28 / 2, 0.95 - 0.375 / 2], radii: [0.3525, 0.355], tyres: [0.28, 0.375], length: 5.6, width: 1.9, height: 1.28, redline: 12500 },
  {
    id: 'a526', name: 'Alpine A526', label: 'F1 · Hybrid', open: true,
    axles: [-1.8, 1.6], tracks: [0.81, 0.7625], radii: [0.3525, 0.355], tyres: [0.28, 0.375],
    length: 5.10, width: 1.9, height: 1.295, redline: 12500,
    tailLight: [0.034, 0.31, 2.14],
    performance: {
      // 2026 qualifying setup. The crank-mounted motor deploys through
      // the gearbox. Ratios, combustion curve and aero balance estimated.
      mass: 686, crew: 82, power: 750, mguK: 350, top: 345 / 3.6, cylinders: 6,
      shifts: [0, 116, 154, 189, 221, 252, 284, 316, 351].map(kph => kph / 3.6),
      torque: [[4800, 246], [7400, 338], [9400, 387], [10500, 364], [11800, 323], [12500, 294]],
      idle: 3900, launch: 6700, efficiency: 0.925, traction: 13.1, wet: 0.19,
      grip: 19.2, brakes: 15.25, downforce: 718, dragArea: 1.044,
      frontLock: 26 * Math.PI / 180,
      response: 15, yawResponse: 22, unwind: 9.5, steeringGain: [1.46, 1.27],
      lineWidth: 1, spring: 22.5, roll: 0.00081, dive: 0.00087,
    },
  },
  {
    id: 'amg-gt3', name: 'Mercedes-AMG GT3', label: 'GT3 · V8', open: false,
    axles: [-1.43, 1.195], tracks: [0.856, 0.849], radii: [0.34, 0.3525], tyres: [0.325, 0.325],
    length: 4.746, width: 2.049, height: 1.238, redline: 7500,
    headlight: [0.705, 0.58, -2.05], tailLight: [0.63, 0.65, 2.18],
    performance: {
      mass: 1285, power: 404, top: 293 / 3.6, cylinders: 8,
      // Hewland standard dog box tooth counts, 31:10 primary.
      shifts: gearbox(7500, 0.349, 3.1, [36/12, 34/16, 30/18, 29/21, 29/24, 26/24]),
      torque: [[3600, 565], [4900, 633], [5400, 650], [6100, 630], [6850, 563], [7500, 498]],
      idle: 1450, launch: 4300, efficiency: 0.904, dragArea: 1.02,
      traction: 9.42, grip: 16, cornerDrag: 0.025, brakes: 15.5, downforce: 425, wet: 0.24,
      frontLock: 29 * Math.PI / 180,
      response: 14.5, yawResponse: 16, unwind: 7.5, steeringGain: [1.75, 1.4],
      lineWidth: 0.98, spring: 18, roll: 0.00143, dive: 0.00156,
    },
  },
  {
    id: 'gt3-rs', name: 'Porsche 911 GT3 RS', label: 'Road · Flat-six', open: false,
    axles: [-1.2, 1.257], tracks: [0.815, 0.791], radii: [0.35025, 0.3672], tyres: [0.275, 0.335],
    length: 4.572, width: 1.9, height: 1.322, redline: 9000,
    headlight: [0.71, 0.673, -1.875], tailLight: [0.61, 0.752, 2.118],
    performance: {
      mass: 1450, power: 386, top: 296 / 3.6, cylinders: 6,
      shifts: gearbox(9000, 0.357, 4.27, [3.75, 2.38, 1.72, 1.34, 1.11, 0.96, 0.84]),
      torque: [[4000, 380], [5400, 432], [6300, 465], [7700, 450], [8500, 434], [9000, 389]],
      idle: 950, launch: 5100, efficiency: 0.812, dragArea: 0.88,
      // More mechanical grip in slow corners. A lower gain from downforce
      // keeps the road tyres below the AMG's slicks in fast sweepers.
      traction: 9.79, grip: 14.65, aeroGrip: 0.64, cornerDrag: 0.052,
      brakes: 13.45, maxDecel: 2 * 9.81, downforce: 409,
      wet: 0.31, wetBrakes: 0.525,
      frontLock: 28.2 * Math.PI / 180,
      response: 18.5, yawResponse: 20, unwind: 10.5, steeringGain: [1.7, 1.35],
      lineWidth: 0.98, spring: 16.5, roll: 0.00192, dive: 0.00182,
    },
  },
  {
    id: 'tr010', name: 'Toyota TR010 Hybrid', label: 'Hypercar · Hybrid', open: false,
    axles: [-1.45, 1.69], tracks: [0.83, 0.82], radii: [0.355, 0.355], tyres: [0.29, 0.34],
    length: 4.9, width: 2, height: 1.15, redline: 8500,
    headlight: [0.72, 0.429, -2.26], tailLight: [0.81, 0.49, 2.38],
    performance: {
      mass: 1040, power: 520, top: 345 / 3.6, cylinders: 6, hybrid: 200,
      // Estimated Le Mans gearing. The team does not publish its ratios.
      shifts: gearbox(8500, 0.348, 3.2, [3, 2.17, 1.73, 1.46, 1.26, 1.106, 0.999]),
      torque: [[3400, 644], [4800, 782], [6300, 787], [7350, 674], [8200, 600], [8500, 548]],
      idle: 2050, launch: 4150, efficiency: 0.933, dragArea: 0.87,
      traction: 11.68, grip: 16.18, brakes: 17.5, maxDecel: 3 * 9.81, downforce: 677, wet: 0.225,
      frontLock: 30 * Math.PI / 180,
      response: 15.5, yawResponse: 18, unwind: 7.5, steeringGain: [1.65, 1.2],
      lineWidth: 1.03, spring: 21, roll: 0.00094, dive: 0.00111,
    },
  },
]

function gearbox(rpm, rollingRadius, finalDrive, ratios) {
  const shaftSpeed = rpm * Math.PI * rollingRadius / (30 * finalDrive)
  return [0, ...ratios.map((ratio) => shaftSpeed / ratio)]
}

// Gravel setup. Toyota publishes the minimum mass, power/torque floors,
// wheelbase, damper travel and fifth-gear limit. Ratios and curve estimated
// from the Finnish onboard. Include the crew in the FIA running weight.
export const yaris = {
  id: 'yaris', wrap: 'yaris.webp', name: 'Toyota GR Yaris Rally1', label: 'Rally1 · AWD', open: false, rally: true,
  axles: [-1.22, 1.41], tracks: [0.81, 0.81], radii: [0.326, 0.326], tyres: [0.215, 0.215],
  length: 4.225, width: 1.875, height: 1.5, redline: 7800,
  headlight: [0.623, 0.675, -1.84], tailLight: [0.675, 0.881, 1.83],
  performance: {
    mass: 1180, crew: 170, power: 280, top: 201 / 3.6, cylinders: 4, travel: 0.27,
    shifts: [0, 76, 101, 128, 161, 201].map(kph => kph / 3.6),
    torque: [[2400, 305], [3600, 428], [5100, 440], [6000, 435], [6850, 386], [7800, 319]],
    idle: 1700, launch: 4200, efficiency: 0.882, dragArea: 1.11, downforce: 235, traction: 11.6,
    grip: 10.1, brakes: 11.1, wet: 0.18, lineWidth: 0.84,
    // Keep the Yaris guide's calibrated aero reference and gravel drag.
    // The suspension and drive forces use the full two-person crew above.
    aeroMass: 1255, gravelDrag: .0005,
    frontDrive: 0.52, brakeBias: 0.61, yawInertia: 1690, slideDamping: .09,
    droop: 0.118, wheelMass: 37, springs: [30500, 28000], pitchInertia: 1710, rollInertia: 664,
  },
}

// Signatech MY24 R-GT on the higher-output fuel map. Axle positions put
// 56% of the sprung weight over the driven wheels. Short tarmac gearing.
export const a110 = {
  id: 'a110', name: 'Alpine A110 Rally', label: 'R-GT · RWD', open: false, rally: true,
  axles: [-1.355, 1.065], tracks: [0.778, 0.776], radii: [0.325, 0.325], tyres: [0.225, 0.225],
  length: 4.181, width: 1.798, height: 1.305, redline: 7200,
  headlight: [0.639, 0.682, -2.048], tailLight: [0.603, 0.693, 1.824],
  performance: {
    mass: 1100, crew: 160, power: 243, top: 205 / 3.6, cylinders: 4, travel: 0.18,
    shifts: [0, 67, 93, 119, 146, 174, 205].map(kph => kph / 3.6),
    torque: [[2200, 255], [3400, 330], [4800, 346], [6100, 352], [6700, 346], [7200, 310]],
    idle: 1500, launch: 3900, efficiency: 0.91, dragArea: 0.79, downforce: 88, traction: 7.8,
    grip: 12.4, brakes: 13.4, wet: 0.26, lineWidth: 0.83,
    frontDrive: 0, tarmacDrive: 0.96, brakeBias: 0.585, yawInertia: 1280, slideDamping: .38,
    maxSlip: .34, exitSlip: .04, drivePriority: .09,
    droop: 0.075, wheelMass: 32, springs: [39500, 47500], pitchInertia: 1350, rollInertia: 506,
  },
}

export const garage = [...vehicles, yaris, a110]
const byId = new Map(garage.map((car) => [car.id, car]))
export function getCar(value = false) {
  const id = typeof value === 'string' ? value : typeof value === 'object' && value ? value.carId ?? value.id : value ? 'formula' : 'gt'
  return byId.get(id) ?? vehicles[0]
}
export const carId = (value) => getCar(value).id
export const isCar = (id) => typeof id === 'string' && byId.has(id)
export const wheelbase = (value) => { const car = getCar(value); return car.performance ? car.axles[1] - car.axles[0] : car.open ? 3.4 : 2.79 }
