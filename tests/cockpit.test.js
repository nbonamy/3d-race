import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { vehicle, positionCar, ghostParts, mountPod } from '../src/car.js'
import { mountCockpit } from '../src/cars/cockpit.js'
import { finishGrid } from '../src/car-rig.js'
import { Race } from '../src/race.js'
import { garage } from '../src/vehicles.js'

for (const spec of garage.filter((car) => !car.open)) {
  test(spec.name + ' has an independent driving position, intact roof view and exterior replay', () => {
    const car = vehicle(spec.id)
    const race = new Race(Infinity, spec.id, false)
    const model = finishGrid(createModelBuilder(1), [car], false)
    const poses = new Map()
    const updateTransform = (item, matrix) => {
      poses.set(item, matrix.clone())
      model.updateTransform(item, matrix)
    }
    const scene = { model: { updateTransform }, uniforms: { ledIntensity: {} } }
    const { cabin } = car
    const camera = new PerspectiveCamera(60, 16 / 9)
    const relative = () => camera.position.clone().applyMatrix4(car.pose.clone().invert())
    const body = () => positionsAt(car.body)
    const positionsAt = (item) => new Vector3().setFromMatrixPosition(poses.get(item))
    const near = (item) => positionsAt(item).distanceTo(body()) < 2
    Object.assign(race, { s: 430, steer: 0, speed: 40, steeringLock: 0.23 })
    positionCar(scene, car, race)
    mountPod(camera, car)
    assert.ok(relative().y > spec.height)
    assert.ok(near(cabin.cover) && !near(cabin.shell))
    let previous
    for (const [i, steer] of [0, -1, 1, 0.34].entries()) {
      race.steer = steer
      positionCar(scene, car, race, true, i * 0.15)
      model.skinning.update()
      mountCockpit(camera, car)
      const eye = relative()
      assert.ok(eye.y < spec.height && eye.y > 0.76)
      assert.ok(Math.abs(eye.x) > 0.09 && Math.abs(eye.x) < 0.48)
      assert.ok(near(cabin.shell) && !near(cabin.cover))
      assert.ok(cabin.display.segments.some(near) && cabin.display.kph.some(near))
      const { driver } = cabin
      const wheel = driver.rig.bone('wheel')
      const left = driver.rig.bone('-1wrist').getWorldPosition(new Vector3())
      for (const arm of driver.arms) {
        const grip = arm.grip.clone().applyMatrix4(wheel.matrixWorld)
        const anchor = driver.rig.bone(arm.side + 'grip').getWorldPosition(new Vector3())
        const wrist = driver.rig.bone(arm.side + 'wrist').getWorldPosition(new Vector3())
        assert.ok(anchor.distanceTo(grip) < 0.00001)
        assert.ok(Math.abs(wrist.distanceTo(grip) - arm.wrist.distanceTo(arm.contact)) < 0.00001)
        assert.equal(arm.mesh.skeleton, driver.steering.mesh.skeleton)
      }
      if (previous) assert.ok(left.distanceTo(previous) > 0.04)
      previous = left
      const ghost = new Set(ghostParts(car, race).map((part) => part.item))
      assert.ok(ghost.has(car.body) && ghost.has(cabin.cover))
      assert.ok(!ghost.has(cabin.shell) && !ghost.has(driver.steering))
    }
    positionCar(scene, car, race, false)
    model.skinning.update()
    assert.ok(near(cabin.cover) && !near(cabin.shell))
    assert.ok(!cabin.display.segments.some(near))
    model.geometry.dispose()
  })
}

test('the opponent and open cars have no redundant cabin', () => {
  const cars = [vehicle('a526'), vehicle('amg-gt3', { remote: true })]
  const model = finishGrid(createModelBuilder(1), cars, true)
  for (const car of cars) assert.ok(!car.cabin)
  model.geometry.dispose()
})

test('the wiper clears the swept glass and droplets never appear on the wheel', async () => {
  const { lens } = await import('../src/lens.js')
  const { createCabin } = await import('../src/cars/cockpit.js')
  const car = vehicle('gt')
  car.cabin = createCabin('gt', false)
  const camera = new PerspectiveCamera(60, 16 / 9)
  mountCockpit(camera, car)
  camera.updateMatrixWorld()
  const at = (x, y) =>
    new Vector3(x, y, 0).applyMatrix4(car.cabin.bladePivot).project(camera).addScalar(1).multiplyScalar(0.5)
  let drops
  const scene = {
    camera,
    setLensDrops: (items) => {
      drops = items
    },
  }
  for (const [x, y, inside] of [
    [-0.19, 0.28, true],
    [-0.18, -0.25, false],
  ]) {
    const target = at(x, y)
    let i = 0
    const sequence = [target.x, target.y, 0.4, 0.4, 0.88]
    const run = lens(() => sequence[i++ % sequence.length])
    run(scene, 0, 0.049, true, car.cabin)
    assert.equal(drops.length > 0, inside)
    car.cabin.bladeAngle = 2.45
    run(scene, 0, 0.03, true, car.cabin)
    assert.equal(drops.length, 0)
  }
})
