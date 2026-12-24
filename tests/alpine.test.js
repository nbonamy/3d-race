import assert from 'node:assert/strict'
import test from 'node:test'
import { createModelBuilder } from '@nbonamy/3d'
import { Box3, Vector3 } from 'three'
import { buildCar, vehicle, ghostParts } from '../src/car.js'
import { carGrip, carResistance, downforce } from '../src/dynamics.js'
import { createGuide } from '../src/guide.js'
import { Race, gear, thrust } from '../src/race.js'
import { selectCircuit } from '../src/track.js'
import { getCar, wheelbase } from '../src/vehicles.js'

const dt = 1 / 120

test('A110 Rally runs on its own contact patches and drives only the rear axle', () => {
  selectCircuit('ruuhimaki')
  const car = getCar('a110')
  assert.equal(car.rally, true)
  assert.equal(car.performance.mass, 1100)
  assert.equal(car.performance.power, 243)
  assert.equal(gear(200 / 3.6, car), 6)
  assert.ok(Math.abs(wheelbase(car) - 2.42) < 1e-8)
  const race = new Race(Infinity, car, true)
  const { wheels } = race.ride
  let weight = 0
  for (const [i, wheel] of wheels.entries()) {
    assert.equal(wheel.z, -car.axles[i % 2])
    assert.equal(Math.abs(wheel.x), car.tracks[i % 2])
    weight += wheel.rest
  }
  assert.ok(Math.abs(weight / 9.81 - (car.performance.mass + car.performance.crew)) < 1e-6)
  // Absent rear contact, a throttle input must transmit no force to the ground.
  function launch(id, axle, gas) {
    const r = new Race(Infinity, id, true)
    r.started = true
    for (const [i, wheel] of r.ride.wheels.entries()) if (i % 2 === axle) wheel.load = 0
    r.step(1 / 360, gas, 0)
    return r.acceleration
  }
  assert.equal(launch('a110', 1, 1), launch('a110', 1, 0))
  assert.ok(launch('a110', 0, 1) > 0)
  assert.ok(launch('yaris', 1, 1) > 0)
})

test('switching rally cars keeps the Yaris pace profile on gravel and tarmac', () => {
  selectCircuit('ruuhimaki')
  const line = createGuide(true)
  const yaris = line.speed(100)
  assert.ok(line.speed(100, 'a110') < yaris)
  assert.notEqual(line.target(420, 'a110'), line.target(420, 'yaris'))
  assert.equal(line.speed(100, 'yaris'), yaris)
  assert.ok(Math.abs(line.speed(6110, 'yaris') * 3.6 - 200.46) < .1)
  selectCircuit('turini')
  const climb = createGuide(true)
  assert.notEqual(climb.speed(4070, 'a110'), climb.speed(4070, 'yaris'))
  assert.ok(Math.abs(climb.speed(4070, 'yaris') * 3.6 - 170.79) < .1)
})

test('A526 uses its own eight-speed hybrid power delivery and working cockpit', () => {
  selectCircuit('monza')
  const spec = getCar('a526')
  assert.equal(spec.open, true)
  assert.equal(spec.performance.cylinders, 6)
  assert.equal(spec.performance.mguK, 350)
  assert.equal(spec.performance.mass + spec.performance.crew, 768)
  assert.equal(gear(330 / 3.6, spec), 8)
  assert.notEqual(thrust(spec, 70), thrust(true, 70))
  assert.ok(thrust(spec, 95) < thrust(spec, 70) * .65)
  const car = vehicle(spec), r = new Race(Infinity, spec, true)
  r.speed = 100 / 3.6
  assert.equal(gear(r.speed, spec), 1)
  assert.equal(gear(r.speed, true), 2)
  const parts = () => new Map(ghostParts(car, r).map(({ item, matrix }) => [item, matrix]))
  const closed = parts()
  assert.equal(car.segments.filter(segment => closed.has(segment)).length, 2)
  for (let i = 0; i < 200; i++) r.step(dt, 1, 0)
  assert.ok(r.aero > .95)
  const open = parts()
  const at200 = (200 / 3.6) ** 2
  assert.equal(downforce(spec, at200), spec.performance.downforce)
  assert.ok(downforce(spec, at200, r.aero) < downforce(spec, at200) * .65)
  assert.ok(carResistance(spec, at200, r.aero) < carResistance(spec, at200))
  assert.ok(carGrip(spec, at200, 0, r.aero) < carGrip(spec, at200, 0))
  const local = (map, flap) => map.get(car.body).clone().invert().multiply(map.get(flap))
  assert.ok(local(open, car.frontFlap).elements[6] - local(closed, car.frontFlap).elements[6] > .2)
  // The A526 folds the trailing edge down, around a fixed leading edge.
  const rear = (map, z) => new Vector3(0, 0, z).applyMatrix4(local(map, car.rearFlap))
  assert.ok(rear(closed, 0).distanceTo(rear(open, 0)) < 1e-6)
  assert.ok(rear(closed, .256).y - rear(open, .256).y > .12)
  for (let i = 0; i < 40; i++) r.step(dt, -1, 0)
  assert.ok(r.aero < .01)
})

for (const id of ['a110', 'a526']) {
  test(id + ' has distinct, finite bodywork and correct rolling radii in both liveries', () => {
    let primary
    for (const alternate of [false, true]) {
      const car = vehicle(id, { alternate })
      assert.equal(car.carId, id)
      const b = createModelBuilder(1)
      buildCar(b, car, true)
      const { geometry, copyParts } = b.finish()
      for (const name of ['position', 'normal', 'uv', 'pigment'])
        assert.ok(geometry.attributes[name].array.every(Number.isFinite), name)
      const paint = geometry.attributes.pigment.array
      if (alternate) assert.ok(paint.some((v, i) => v !== primary[i]), 'identical liveries')
      else primary = paint
      assert.ok(geometry.attributes.position.count < (car.open ? 150000 : 100000))
      const bounds = item => {
        const box = new Box3()
        for (const part of copyParts(item)) {
          part.computeBoundingBox()
          box.union(part.boundingBox)
          part.dispose()
        }
        return box
      }
      const body = bounds(car.body)
      assert.ok(Math.abs(body.max.z - body.min.z - car.spec.length) < .003)
      assert.ok(Math.abs(body.max.y - car.spec.height) < .01)
      for (const wheel of car.wheels) {
        const tyre = bounds(wheel)
        assert.ok(Math.abs(tyre.max.y - tyre.min.y - 2 * car.spec.radii[wheel.z < 0 ? 0 : 1]) < .002)
      }
      geometry.dispose()
    }
  })
}
