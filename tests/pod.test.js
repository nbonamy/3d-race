import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three'
import { positionCar, vehicle, mountPod } from '../src/car.js'
import { Race } from '../src/race.js'

function projection(open, aspect, moving) {
  const race = new Race(Infinity, open)
  const car = vehicle(open)
  if (moving) {
    race.s = 265
    race.heading = -0.07
    race.turn = 0.6
    Object.assign(race.ride, { height: 0.03, pitch: -0.02, roll: 0.04 })
  }
  let body
  const scene = {
    model: {
      updateTransform(item, transform) {
        if (item === car.body) body = transform.clone()
      },
    },
    uniforms: { ledIntensity: {} },
  }
  positionCar(scene, car, race)
  const camera = new PerspectiveCamera(48, aspect, 0.19, 1000)
  mountPod(camera, car)
  camera.updateMatrixWorld()
  return (...p) => new Vector3(...p).applyMatrix4(body).project(camera)
}

test('TV pod frames the nose, halo and front wheels below the road on desktop and mobile', () => {
  for (const aspect of [16 / 9, 4 / 3, 390 / 844, 21 / 9]) {
    const project = projection(true, aspect, false)
    const nose = project(0, 0.61, -1.42)
    assert.ok(Math.abs(nose.x) < 1e-6 && nose.y < 0 && nose.y > -0.8)
    const halo = project(0, 0.99, -0.41)
    assert.ok(halo.y < nose.y && halo.y > -0.86)
    for (const x of [-0.81, 0.81]) {
      const tire = project(x, 0.705, -1.8)
      assert.ok(Math.abs(tire.x) < 0.96 && tire.y > -0.55 && tire.y < 0)
    }
    assert.ok(project(0, 0, -12).y > nose.y)
  }
})

test('the pod stays fixed to each body through grade, steering, roll and dive', () => {
  for (const open of [false, true]) {
    const still = projection(open, 16 / 9, false)
    const moving = projection(open, 16 / 9, true)
    for (const p of [
      [0, 0.75, -1.8],
      [-0.4, 0.7, -1.6],
      [0.4, 0.7, -1.6],
    ]) {
      const expected = still(...p)
      assert.ok(Math.abs(expected.x) < 1 && Math.abs(expected.y) < 1)
      assert.ok(moving(...p).distanceTo(expected) < 1e-6)
    }
  }
})

test('Formula shift lights build with revs and fall back after each upshift', () => {
  const race = new Race(Infinity, true)
  const car = vehicle(true)
  const lit = new Set()
  const scene = {
    model: {
      updateTransform(item, matrix) {
        if (!car.lights.includes(item)) return
        if (matrix === car.steeringPose) lit.add(item)
        else lit.delete(item)
      },
    },
    uniforms: { ledIntensity: {} },
  }
  function count(speed) {
    race.speed = speed
    positionCar(scene, car, race)
    return lit.size
  }
  assert.equal(count(0), 0)
  assert.ok(count(33.99) > count(34))
  assert.equal(count(43.99), car.lights.length)
})

test('the Formula steering wheel and its shift lights turn with the front tyres', () => {
  const race = new Race(Infinity, true)
  const car = vehicle(true)
  const poses = new Map()
  const scene = {
    model: {
      updateTransform(item, m) {
        poses.set(item, m.clone())
      },
    },
    uniforms: { ledIntensity: {} },
  }
  race.speed = 31.98
  for (const steer of [0.8, -0.8, 0]) {
    race.steer = steer
    positionCar(scene, car, race)
    const local = car.pose.clone().invert().multiply(poses.get(car.steering))
    const up = new Vector3(0, 1, 0).transformDirection(local)
    assert.ok(steer ? up.x * steer > 0.4 : Math.abs(up.x) < 0.001)
    assert.deepEqual(poses.get(car.lights[0]), poses.get(car.steering))
  }
})

test('sleeves stay attached to both grips through full lock and the gear follows the wheel', () => {
  const race = new Race(Infinity, true)
  const car = vehicle(true)
  const poses = new Map()
  const scene = {
    model: {
      updateTransform(item, m) {
        poses.set(item, m.clone())
      },
    },
    uniforms: { ledIntensity: {} },
  }
  race.speed = 86
  for (const steer of [-1, 0, 1]) {
    race.steer = steer
    positionCar(scene, car, race)
    for (const arm of car.arms) {
      const wrist = new Vector3().setFromMatrixPosition(poses.get(arm))
      const grip = arm.grip.clone().applyMatrix4(car.steeringPose)
      const anchor = car.driver.rig.bone(arm.side + 'grip').getWorldPosition(new Vector3())
      assert.ok(anchor.distanceTo(grip) < 0.00001)
      assert.ok(Math.abs(wrist.distanceTo(anchor) - arm.wrist.distanceTo(arm.contact)) < 0.00001)
      const elbow = new Vector3(0, arm.wrist.distanceTo(arm.elbow), 0)
        .applyMatrix4(poses.get(arm))
        .applyMatrix4(car.pose.clone().invert())
      assert.ok(elbow.y < 0.8 && elbow.z > -0.2)
    }
    for (const segment of car.segments) assert.deepEqual(poses.get(segment), car.steeringPose)
  }
})
