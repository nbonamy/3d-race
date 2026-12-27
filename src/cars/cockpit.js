import { Matrix4 } from 'three'
import { makeDriver, column } from './driver.js'
import { sleeve } from './gloves.js'
import { gearDisplay, shiftLights, below, updateDisplay } from './instruments.js'
import { consoleBody, steering, instruments, blade } from './interior.js'

// Local geometry is authored at the steering column, in metres. Only the
// cockpit and the outer glasshouse change places. The bonnet, front wings,
// wheels and the rest of the car stay in the same world pose for every view.
const seats = {
  gt: {
    badge: 0,
    eye: [-0.34, 1.122, 0.245],
    glass: 1,
    accent: [0.98, 0.59, 0.025],
    screen: [0, 0.771, -0.565],
    scale: 1.165,
  },
  'amg-gt3': {
    badge: 1,
    eye: [-0.33, 1.031, 0.41],
    glass: 0.945,
    accent: [0.02, 0.58, 0.43],
    screen: [0, 0.813, -0.563],
    scale: 1.54,
  },
  'gt3-rs': {
    badge: 2,
    eye: [-0.355, 1.085, 0.24],
    glass: 1.05,
    accent: [0.98, 0.693, 0.03],
    screen: [0, 0.797, -0.564],
    scale: 0.958,
  },
  tr010: { badge: 3, eye: [0.118, 0.86, -0.113], glass: 0.826, accent: [0.87, 0.038, 0.018], onWheel: true },
  yaris: {
    badge: 4,
    eye: [-0.351, 1.217, 0.22],
    glass: 1.167,
    accent: [0.98, 0.063, 0.029],
    screen: [0, 0.774, -0.58],
    scale: 1.12,
  },
  a110: { badge: 5, eye: [-0.324, 1.067, 0.28], glass: 0.957, accent: [0.028, 0.297, 0.858], onWheel: true },
}
const eye = [0, 1.019, 0.206]
const idle = () => {}
const parts = (n) => Array.from({ length: n }, () => ({}))

export function createCabin(id, sunny) {
  const seat = seats[id]
  const analogue = id === 'gt3-rs'
  const display = {
    segments: parts(7),
    kph: parts(21),
    lights: parts(analogue ? 0 : 13),
    ...(analogue && { needle: {}, speedNeedle: {} }),
  }
  const screen = seat.onWheel
    ? null
    : new Matrix4()
        .makeRotationX(-0.223)
        .multiply(new Matrix4().makeScale(seat.scale, seat.scale, seat.scale))
        .setPosition(...seat.screen)
  const mount = new Matrix4().makeTranslation(...seat.eye.map((x, i) => x - eye[i]))
  const driver = makeDriver()
  const prototype = id === 'tr010'
  const bladePivot = new Matrix4()
    .makeRotationX(0.706)
    .setPosition(prototype ? -0.09 : 0.21, id === 'amg-gt3' ? 0.816 : id === 'yaris' ? 0.767 : 0.729, -0.881)
  const shell = {},
    wiper = {}
  return {
    ...seat,
    id,
    sunny,
    driver,
    mount,
    screen,
    display,
    shell,
    wiper,
    cover: {},
    bladePivot,
    bladeLength: prototype ? 0.489 : 0.668,
    bladeAngle: 0,
    fixed: [
      shell,
      wiper,
      ...display.segments,
      ...display.kph,
      ...display.lights,
      ...(analogue ? [display.needle, display.speedNeedle] : []),
      ...(screen ? [display] : []),
    ],
    frame: new Matrix4(),
    wheel: new Matrix4(),
    gauges: new Matrix4(),
    stroke: new Matrix4(),
  }
}

export function buildCabin(b, car) {
  const cabin = car.cabin
  const { driver, display, id, accent } = cabin
  const suit = {
    glove: id === 'a110' ? 2 : id === 'tr010' || id === 'yaris' ? 1 : 0,
    cloth: id === 'a110' ? [0.01, 0.036, 0.087] : [0.018, 0.019, 0.024],
    trim: accent,
    accent: id === 'amg-gt3' ? [0.52, 0.561, 0.616] : id === 'gt3-rs' ? [0.077, 0.079, 0.089] : accent,
  }
  display.spec = car.spec
  b.movable(cabin.shell, () => consoleBody(b, cabin))
  b.movable(cabin.wiper, () => blade(b, cabin))
  b.movable(driver.steering, () => {
    steering(b, cabin)
    if (cabin.onWheel) instruments(b, cabin)
  })
  for (const arm of driver.arms) b.movable(arm, () => sleeve(b, arm, false, suit))
  if (!cabin.onWheel) b.movable(display, () => instruments(b, cabin))
  gearDisplay(b, display.segments, display.kph, null, !!display.needle)
  shiftLights(b, display.lights)
  if (display.needle) {
    for (const [part, length] of [
      [display.needle, 0.053],
      [display.speedNeedle, 0.039],
    ]) {
      b.movable(part, () => b.rod([0.021, 0, 0.033], [length, 0, 0.033], 0.0023, [1.49, 0.082, 0.026, 5], 0.0011, 5))
    }
  }
}

export function hideCabin(cabin, update) {
  update(cabin.cover, below)
  cabin.active = false
  for (const item of cabin.fixed) update(item, below)
  cabin.driver.rig.root.position.setFromMatrixPosition(below)
  cabin.driver.rig.root.updateMatrixWorld(true)
}

export function positionCabin(car, race, inside, seconds, update) {
  const c = car.cabin
  if (!inside) {
    if (c.active !== false) hideCabin(c, update)
    update(c.cover, car.pose)
    return
  }
  if (!c.active) update(c.cover, below)
  c.active = true
  const { frame, driver, wheel, gauges, screen, display } = c
  frame.multiplyMatrices(car.pose, c.mount)
  update(c.shell, frame)
  const angle = -race.steer * Math.min(1.13, 10 * race.steeringLock)
  wheel.makeRotationZ(angle).premultiply(column)
  driver.pose(frame, wheel, angle, race.braking, idle)
  if (screen) {
    gauges.multiplyMatrices(frame, screen)
    update(display, gauges)
  } else gauges.multiplyMatrices(frame, wheel)
  updateDisplay(display, race, gauges, update)

  // The return stroke pauses at the scuttle. Use race time so pausing
  // freezes the arm without affecting the player's steering.
  const wipe = c.sunny ? 0 : 0.5 - 0.5 * Math.cos(Math.min(1, ((seconds * 0.96) % 1) * 1.15) * 2 * Math.PI)
  c.bladeAngle = 2.46 * wipe + 0.059
  c.stroke.makeRotationZ(c.bladeAngle).premultiply(c.bladePivot)
  update(c.wiper, c.stroke.premultiply(frame))
}

export function mountCockpit(camera, car) {
  const { frame, id } = car.cabin
  camera.position.set(...eye).applyMatrix4(frame)
  camera.quaternion.setFromRotationMatrix(frame)
  camera.rotateX(-0.117)
  const vertical = (360 / Math.PI) * Math.atan(0.725 / camera.aspect)
  camera.fov = Math.max(id === 'tr010' ? 64 : 60, Math.min(104, vertical))
  camera.updateProjectionMatrix()
}
