// Dimensions in metres, mass in kg, power in kW. GT3/LMH performance is a
// representative game setup; real race performance varies with BoP and gearing.
export const vehicles = [
  { id: 'gt', name: 'GT 27', label: 'Coupé', open: false, poster: '.webp', axles: [-1.42, 1.37], tracks: [0.849, 0.849], radii: [0.352, 0.352], tyres: [0.36, 0.36], length: 4.72, width: 1.9, height: 1.4, redline: 8500 },
  { id: 'formula', name: 'Formula 53', label: '2026', open: true, poster: '.jpg?v=garage-20261222', axles: [-1.8, 1.6], tracks: [0.95 - 0.28 / 2, 0.95 - 0.375 / 2], radii: [0.3525, 0.355], tyres: [0.28, 0.375], length: 5.6, width: 1.9, height: 1.28, redline: 12500 },
  { id: 'amg-gt3', name: 'Mercedes-AMG GT3', label: 'GT3 · V8', open: false, poster: '.jpg?v=garage-20261222',
    axles: [-1.38, 1.25], tracks: [0.86, 0.85], radii: [0.355, 0.36], tyres: [0.325, 0.345], length: 4.746, width: 2.049, height: 1.28, redline: 7500,
    performance: { mass: 1285, power: 410, top: 285 / 3.6, traction: 10.1, grip: 16.9, downforce: 0.00115, brakes: 14.8, aeroBrake: 0.0007, wet: 0.78, response: 8.5, lineWidth: 0.98, shifts: [0, 22, 36, 49, 62, 72, 81], cylinders: 8 } },
  { id: 'gt3-rs', name: 'Porsche 911 GT3 RS', label: 'Road · Flat-six', open: false, poster: '.jpg?v=garage-20261222',
    axles: [-1.2, 1.257], tracks: [0.815, 0.791], radii: [0.35025, 0.3672], tyres: [0.275, 0.335], length: 4.572, width: 1.9, height: 1.322, redline: 9000,
    performance: { mass: 1450, power: 386, top: 296 / 3.6, traction: 10.5, grip: 14.7, downforce: 0.00135, brakes: 13.5, aeroBrake: 0.00065, wet: 0.74, response: 10, lineWidth: 0.92, shifts: [0, 21, 33, 45, 56, 67, 76, 84], cylinders: 6 } },
  { id: 'tr010', name: 'Toyota TR010 Hybrid', label: 'Hypercar · Hybrid', open: false, poster: '.jpg?v=garage-20261222',
    axles: [-1.6, 1.54], tracks: [0.83, 0.82], radii: [0.355, 0.355], tyres: [0.29, 0.34], length: 4.9, width: 2, height: 1.15, redline: 8500,
    // The hybrid motor contributes within the total 520 kW envelope.
    performance: { mass: 1040, power: 520, top: 340 / 3.6, traction: 12.5, grip: 17.6, downforce: 0.0032, brakes: 16.8, aeroBrake: 0.0018, wet: 0.8, response: 12, lineWidth: 1.03, shifts: [0, 25, 39, 53, 65, 77, 87, 96], cylinders: 6 } },
]
const byId = new Map(vehicles.map((car) => [car.id, car]))
export function getCar(value = false) {
  const id = typeof value === 'string' ? value : typeof value === 'object' && value ? value.carId ?? value.id : value ? 'formula' : 'gt'
  return byId.get(id) ?? vehicles[0]
}
export const carId = (value) => getCar(value).id
export const isCar = (id) => typeof id === 'string' && byId.has(id)
export const wheelbase = (value) => { const car = getCar(value); return car.performance ? car.axles[1] - car.axles[0] : car.open ? 3.4 : 2.79 }
export const carGrip = (car, v2, sunny) => (car.performance.grip + car.performance.downforce * v2) * (sunny ? 1 : car.performance.wet)
export const carBrakes = (car, v2, sunny) => (car.performance.brakes + car.performance.aeroBrake * v2) * (sunny ? 1 : car.performance.wet)
export const carThrust = (car, v) => Math.min(car.performance.traction, car.performance.power * 860 / (car.performance.mass * Math.max(1, v)))
export function carResistance(car, v2) {
  const { power, mass, top } = car.performance
  return 0.32 + ((power * 860 / (mass * top) - 0.32) / top ** 2) * v2
}
