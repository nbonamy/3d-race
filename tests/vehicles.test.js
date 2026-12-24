import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { Box3 } from 'three'
import { garage, vehicles, getCar, wheelbase } from '../src/vehicles.js'
import { Race, topSpeed, gear, rpm } from '../src/race.js'
import { vehicle, buildCar, ghostParts, park } from '../src/car.js'
import { mapFittings } from '../src/cars/finishes.js'
import { recordKey } from '../src/selection.js'
import { eventFor } from '../src/records.js'
import { validSetup } from '../src/multiplayer/match.js'
import { Heat } from '../src/multiplayer/heat.js'
import { selectCircuit } from '../src/track.js'
import { createGuide } from '../src/guide.js'
import { driveLap } from '../tools/lap-driver.js'

const added = vehicles.filter((c) => c.performance)
test('sports brake calipers follow steering and suspension without rotating with the wheels', () => {
  selectCircuit('monza')
  for (const spec of garage.filter(c => c.performance && !c.open)) {
    const car=vehicle(spec.id),race=new Race(Infinity,spec.id,true)
    const poses=()=>new Map(ghostParts(car,race).map(({item,matrix})=>[item,matrix.clone()]))
    const before=poses()
    race.spin = race.rearSpin = 1.3
    const spinning=poses()
    for(const w of car.wheels){
      assert.deepEqual(spinning.get(w.caliper).elements,before.get(w.caliper).elements)
      assert.notDeepEqual(spinning.get(w).elements,before.get(w).elements)
    }
    race.steer=.3
    const steering=poses()
    for (const w of car.wheels) {
      const turned = steering.get(w.caliper).elements, straight = spinning.get(w.caliper).elements
      if (w.z < 0 || spec.id === 'gt3-rs') assert.notDeepEqual(turned, straight)
      else assert.deepEqual(turned, straight)
    }
    const hidden=new Map()
    park({model:{updateTransform:(part,matrix)=>hidden.set(part,matrix.clone())}},car)
    for(const w of car.wheels)assert.equal(hidden.get(w.caliper).elements[13],-100)
  }
})

test('RS rear wheels and calipers steer opposite at low speed and together at high speed', () => {
  selectCircuit('monza')
  const car = vehicle('gt3-rs'), race = new Race(Infinity, car.carId, true)
  race.steeringLock = 0.48
  for (const steer of [-1, 1]) for (const kph of [40, 100]) {
    race.steer = steer
    race.speed = kph / 3.6
    const poses = new Map(ghostParts(car, race).map(({ item, matrix }) => [item, matrix]))
    const inverse = poses.get(car.body).clone().invert()
    for (const w of car.wheels.filter((w) => w.z > 0)) {
      for (const part of [w, w.caliper]) {
        const m = inverse.clone().multiply(poses.get(part)).elements
        const angle = Math.atan2(m[2], m[0]) * 180 / Math.PI
        assert.equal(Math.sign(angle), kph < 50 ? -steer : steer)
        assert.ok(Math.abs(angle) <= 2.001)
      }
    }
  }
})

test('all cars keep separate records and legacy saves remain compatible', () => {
  assert.equal(garage.length, 8)
  assert.equal(getCar(false).id, 'gt')
  assert.equal(getCar(true).id, 'formula')
  assert.equal(recordKey('brume', false), 'sillage:brume:best')
  assert.equal(recordKey('brume', true), 'sillage:brume:formula')
  for (const circuit of ['brume', 'monza']) for (const weather of ['sunny', 'rain']) {
    assert.equal(new Set(garage.map((c) => recordKey(circuit, c.id, weather))).size, garage.length)
    assert.equal(new Set(garage.map((c) => JSON.stringify(eventFor(circuit, c.id, weather)))).size, garage.length)
  }
})
for (const spec of added) {
  if (!spec.open) test(spec.name + ' has the specified length and wheel sizes with dry and wet tyres', () => {
    selectCircuit('monza')
    for (const sunny of [true, false]) {
      const car = vehicle(spec.id, { alternate: !sunny, remote: !sunny })
      const builder = createModelBuilder(1)
      buildCar(builder, car, sunny)
      const { geometry, copyParts } = builder.finish()
      mapFittings(geometry)
      assert.ok(geometry.attributes.position.count > 5000)
      assert.ok(geometry.attributes.position.count < 100000, 'keep each car within the GT 27 geometry budget')
      for (const name of ['position', 'normal', 'uv', 'pigment'])
        assert.ok(geometry.attributes[name].array.every(Number.isFinite), name)
      const bounds = (item) => {
        const box = new Box3()
        for (const part of copyParts(item)) {
          part.computeBoundingBox()
          box.union(part.boundingBox)
          part.dispose()
        }
        return box
      }
      const body = bounds(car.body)
      assert.ok(Math.abs(body.max.z - body.min.z - spec.length) < 0.003)
      for (const wheel of car.wheels) {
        const i = wheel.z < 0 ? 0 : 1
        const tyre = bounds(wheel)
        assert.ok(Math.abs(tyre.max.y - tyre.min.y - 2 * spec.radii[i]) < 0.002)
        assert.ok(Math.abs(tyre.max.x - tyre.min.x - spec.tyres[i]) < 0.003)
      }
      geometry.dispose()
    }
    assert.ok(wheelbase(spec.id) > 2.4 && wheelbase(spec.id) < 3.2)
  })
  test(spec.name + ' retains its chassis in multiplayer', () => {
    selectCircuit('monza')
    assert.ok(validSetup({ car: spec.id, circuit: 'monza', weather: 'sunny' }))
    const heat = new Heat(true, spec.id, true)
    for (const racer of [heat.me, heat.other]) {
      assert.equal(racer.carId, spec.id)
      assert.equal(racer.speed, 0)
      assert.equal(racer.rolling, false)
    }
  })
  test(spec.name + ' accelerates, shifts and brakes with its own performance', () => {
    selectCircuit('monza')
    const race = new Race(Infinity, spec.id, true)
    let hundred
    const gears = new Set()
    for (let i = 0; i < 120 * 50; i++) {
      race.s = race.offset = race.heading = 0
      race.step(1 / 120, 1, 0)
      if (!hundred && race.speed >= 100 / 3.6) hundred = race.time
      gears.add(gear(race.speed, spec.id))
      assert.ok(Number.isFinite(rpm(race.speed, spec.id)))
    }
    assert.ok(hundred > 2 && hundred < 4.5, '0–100 km/h: ' + hundred)
    assert.ok(race.speed > topSpeed(spec.id) * 0.96 && race.speed <= topSpeed(spec.id))
    assert.equal(Math.max(...gears), spec.performance.shifts.length - 1)
    race.speed = 200 / 3.6
    let stopped = 0
    while (race.speed > 0 && stopped < 6) {
      race.s = race.offset = race.heading = 0
      race.step(1 / 120, -1, 0)
      stopped += 1 / 120
    }
    assert.ok(stopped > 2 && stopped < 5)
  })
  for (const sunny of [true, false]) test(spec.name + (sunny ? ' dry' : ' wet') + ' guide completes clean flying laps on fast and tight tracks', () => {
    for (const circuit of ['monza', 'monaco', 'lemans', 'madrid']) {
      selectCircuit(circuit)
      const run = driveLap(spec.id, createGuide(sunny), sunny, true, true)
      assert.ok(run.clean, `${circuit}: s=${run.race.s}, margin=${run.minTyreMargin}, impact=${run.maxImpact}`)
      assert.ok(Number.isFinite(run.race.last))
      assert.ok(run.brakes.length > 3)
    }
  })
}

test('rebuilt Formula body and livery remain finite in both liveries and weather conditions', () => {
  for (const alternate of [false, true]) for (const sunny of [false, true]) {
    const builder = createModelBuilder(64)
    buildCar(builder, vehicle('formula', { alternate }), sunny)
    const { geometry } = builder.finish()
    for (const name of ['position', 'normal', 'pigment'])
      assert.ok(geometry.attributes[name].array.every(Number.isFinite), name)
    assert.ok(geometry.attributes.position.count < 150000)
    geometry.dispose()
  }
})
