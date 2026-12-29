import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, Vector3 } from 'three'
import { vehicle, ghostParts } from '../src/car.js'
import { Race } from '../src/race.js'
import { rearView, mirrorUV } from '../src/cars/onboard.js'

test('both mirrors use one camera behind the rear wing with the left lane on the left', () => {
  const car = vehicle('a526')
  const camera = rearView()
  const origin = new Vector3()
  for (const yaw of [0, -1.2, 1.8]) {
    const pose = new Matrix4().makeRotationY(yaw).setPosition(76, 8, 39)
    const feed = camera(pose)
    const back = feed.position.clone().applyMatrix4(pose.clone().invert())
    assert.ok(back.z > 2.3 && back.z < 2.8)
    feed.getWorldDirection(origin).transformDirection(pose.clone().invert())
    assert.ok(origin.z > 0.99 && origin.y < 0)
    for (const side of [-1, 1]) {
      const [u0] = mirrorUV(side, 0, 0.5)
      const [u1] = mirrorUV(side, 1, 0.5)
      assert.ok(u0 > u1 && u0 <= 1 && u1 >= 0)
      const lane = new Vector3(3.3 * side, 1, 14).applyMatrix4(pose).project(feed)
      const x = 0.5 * (1 + lane.x)
      assert.ok(x > u1 && x < u0)
      assert.ok(Math.sign((u0 + u1) / 2 - 0.5) === -side)
    }
  }
})

test('dashboard speed follows the car and turns with the grips without leading zeroes', () => {
  for (const id of ['a526', 'formula']) {
    const race = new Race(Infinity, id, true)
    const car = vehicle(id)
    for (const [kph, lit] of [
      [0, [0, 0, 6]],
      [58, [0, 5, 7]],
      [153, [2, 5, 5]],
      [309, [5, 6, 6]],
    ]) {
      race.speed = kph / 3.6
      race.steer = kph / 320
      const poses = new Map(ghostParts(car, race).map(({ item, matrix }) => [item, matrix]))
      for (let n = 0; n < 3; n++) {
        const digits = car.kph.slice(n * 7, n * 7 + 7).filter((segment) => poses.has(segment))
        assert.equal(digits.length, lit[n])
        for (const digit of digits) assert.deepEqual(poses.get(digit), poses.get(car.steering))
      }
    }
  }
})

test('both gloved hands stay on the grips without stretching, even at full lock and through replay', async () => {
  const { positionCar } = await import('../src/car.js')
  const { finishGrid } = await import('../src/car-rig.js')
  const { createModelBuilder } = await import('@nbonamy/3d')
  for (const id of ['a526', 'formula']) {
    const car = vehicle(id)
    const race = new Race(Infinity, id, true)
    const model = finishGrid(createModelBuilder(1), [car], true)
    const scene = { model, uniforms: { ledIntensity: {} } }
    const driver = car.driver
    for (const steer of [0, -1, -0.65, 0.25, 1, 0]) {
      Object.assign(race, { steeringLock: 0.32, steer, speed: 11, heading: -0.361, s: 450 })
      positionCar(scene, car, race)
      model.skinning.update()
      for (const arm of car.arms) {
        const get = (name) => driver.rig.bone(arm.side + name).getWorldPosition(new Vector3())
        const grip = arm.grip.clone().applyMatrix4(car.steeringPose)
        assert.ok(get('grip').distanceTo(grip) < 0.00001)
        assert.ok(Math.abs(get('wrist').distanceTo(grip) - arm.wrist.distanceTo(arm.contact)) < 0.00001)
        assert.ok(Math.abs(get('elbow').distanceTo(get('shoulder')) - arm.elbow.distanceTo(arm.shoulder)) < 0.00001)
        assert.ok(Math.abs(get('wrist').distanceTo(get('elbow')) - arm.wrist.distanceTo(arm.elbow)) < 0.00001)
        assert.ok(arm.mesh.skeleton === car.steering.mesh.skeleton)
        const { skinWeight } = arm.mesh.geometry.attributes
        assert.ok(skinWeight.array.some((w) => w > 0.1 && w < 0.9))
        const before = get('thumb')
        const parts = ghostParts(car, { ...race, s: 550, steer: -steer, bodyHeading: 0.1, steeringLock: 0.3 })
        assert.ok(get('thumb').distanceTo(before) < 1e-8)
        const replay = parts.find((p) => p.item === arm).mesh
        assert.notEqual(replay.skeleton, arm.mesh.skeleton)
        assert.equal(replay.geometry, arm.mesh.geometry)
      }
    }
    model.geometry.dispose()
  }
})
