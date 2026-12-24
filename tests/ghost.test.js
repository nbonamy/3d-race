import test from 'node:test'
import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { vehicle } from '../src/car.js'
import { drawGhost } from '../src/ghost.js'
import { point, selectCircuit } from '../src/track.js'
import { vehicles } from '../src/vehicles.js'

selectCircuit('alpine')
const frames = [
  [0, 0, 0],
  [1000, 25, 0],
  [2000, 50, 2],
  [3000, 45, 1.6],
]
function render(car, race, replay = frames) {
  let layer
  const scene = {
    setTranslucentCopies(parts, style) {
      layer = { parts: new Map(parts.map(({ item, matrix }) => [item, matrix])), ...style }
    },
  }
  drawGhost(scene, car, race, replay)
  return layer
}

for (const spec of vehicles) {
  test(
    spec.name + ' replay moves the actual car parts without touching player transforms or lighting',
    () => {
      const car = vehicle(spec.id)
      car.pose.makeTranslation(1, 2, 3)
      const player = Object.freeze({ time: 1.5, s: 30, offset: 0 })
      const { parts, opacity } = render(car, player)
      assert.ok(opacity > 0 && opacity < 1)
      assert.ok(new Vector3().setFromMatrixPosition(parts.get(car.body)).distanceTo(point(37.5, 1)) < 0.1)
      const next = render(car, { ...player, time: 1.55 })
      for (const w of car.wheels) {
        assert.ok(parts.has(w) && parts.has(w.blur))
        assert.ok(!parts.get(w).equals(next.parts.get(w)))
        if (spec.performance && !spec.open) assert.ok(parts.has(w.caliper) && !parts.has(w.face))
      }
      if (spec.open)
        for (const item of [car.steering, ...car.arms, car.frontFlap, car.rearFlap])
          assert.ok(parts.has(item))
      for (const matrix of parts.values()) assert.ok(matrix.elements.every(Number.isFinite))
      assert.deepEqual(new Vector3().setFromMatrixPosition(car.pose).toArray(), [1, 2, 3])
      assert.equal(car.steeringPose.elements[14], 0)
    },
  )
}

test('a Porsche ghost reconstructs the airbrake from changing speed in a saved run', () => {
  const car = vehicle('gt3-rs')
  const angle = (distance) => {
    const { parts } = render(car, { s: 14, offset: 0, time: 1 }, [
      [0, 0, 0],
      [880, 14, 0],
      [1000, 20, 0],
      [1120, 20 + distance, 0],
    ])
    return parts.get(car.body).clone().invert().multiply(parts.get(car.rearFlap)).elements[6]
  }
  assert.ok(angle(5.7) < 0 && angle(6.1) > 0)
})

test('replay fades when passing, stays visible alongside, and clears on overlap, finish or deselection', () => {
  const car = vehicle()
  const at = (s, offset = 1, time = 1.5) => render(car, { s, offset, time })
  assert.ok(at(35).opacity < at(30).opacity)
  assert.ok(at(37.5, -2).opacity > 0)
  assert.equal(at(37.5).parts.size, 0)
  assert.equal(at(42).parts.size, 0)
  assert.equal(at(33, 1, 3.1).parts.size, 0)
  assert.equal(render(car, { s: 30, time: 1.5, offset: 1 }, null).parts.size, 0)
})

test('a replay in reverse does not flip the car around', () => {
  const car = vehicle(true)
  const { parts } = render(car, { s: 35, offset: 0, time: 2.5 })
  const nose = new Vector3(0, 0, -1).transformDirection(parts.get(car.body))
  assert.ok(nose.dot(point(48, 1.84).sub(point(47, 1.76)).normalize()) > 0.99)
})

test('front wheels steer with the saved line even on a straight', () => {
  const car = vehicle(true)
  function steering(side) {
    const { parts } = render(car, { s: 14, offset: 0, time: 1 }, [
      [0, 0, 0],
      [800, 16, side * 0.5],
      [1000, 20, 0],
      [1200, 24, side * 0.5],
    ])
    const wheel = car.wheels.find((w) => w.z < 0)
    const local = parts.get(car.body).clone().invert().multiply(parts.get(wheel))
    return new Vector3(1, 0, 0).transformDirection(local).z
  }
  assert.ok(steering(1) > 0.05 && steering(-1) < -0.05)
})
