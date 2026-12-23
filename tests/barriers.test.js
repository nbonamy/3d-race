import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { buildCar, vehicle, positionCar } from '../src/car.js'
import { Race } from '../src/race.js'
import { at, point, barrier, escapeAt, length, selectCircuit } from '../src/track.js'

// Check the rendered tyre, wing and body vertices against the road-facing
// guardrail in the world. The camera can hide a clipped wing in chase view.
function verifyBody(open) {
  const b = createModelBuilder(1),
    car = vehicle(open)
  buildCar(b, car, true)
  const model = b.finish()
  return (race) => {
    positionCar({ model, uniforms: { ledIntensity: {} } }, car, race)
    const side = Math.sign(race.offset),
      yaw = escapeAt(race.s, side)?.direction(race.s) ?? at(race.s).yaw
    const { position: p } = model.geometry.attributes
    const forward = (x, z) => Math.sin(yaw) * x - Math.cos(yaw) * z
    const step = length / Math.ceil(length / 1.5)
    const edge = (s) => point(s, side * (barrier(s, side) - 0.088))
    let worst = Infinity
    const reach = escapeAt(race.s, side) ? 18 : 7
    for (let i = Math.floor(race.s / step) - reach; i < Math.ceil(race.s / step) + reach; i++) {
      const a = edge(i * step),
        b = edge((i + 1) * step)
      const start = forward(a.x, a.z),
        end = forward(b.x, b.z)
      const dx = b.x - a.x,
        dz = b.z - a.z
      for (let k = 0; k < p.count; k++) {
        if (p.getY(k) < a.y - 2 || p.getY(k) > a.y + 2) continue
        const x = p.getX(k),
          z = p.getZ(k),
          s = forward(x, z)
        if (s < start || s > end) continue
        const gap = (side * ((x - a.x) * dz - (z - a.z) * dx)) / (end - start)
        worst = Math.min(worst, gap)
      }
    }
    assert.ok(worst > 0 && worst < 2.5, 'gap ' + worst + ' m at ' + race.s)
  }
}

for (const open of [true, false])
  test(
    (open ? 'Formula' : 'GT') + ' stays inside the rail when angled in, reversing or running out of runoff',
    () => {
      const verify = verifyBody(open)
      for (const [id, s, side, heading, speed] of [
        ['baku', 2607, -1, -0.33, 18],
        ['baku', 2622, 1, 0.41, 13],
        ['interlagos', 1547, 1, 0.41, 28],
        ['monza', 635, -1, 0, 45],
        ['monza', 1960, 1, 0, 43],
        ['monaco', 2057, 1, 1.15, 64],
        ['monaco', 1193, -1, 0.43, -8],
        ['miami', 3331, 1, 0.74, 15],
        ['monza', -0.05, 1, 0.62, 69],
        ['zandvoort', 3871, -1, -0.38, 36],
      ]) {
        selectCircuit(id)
        const race = new Race(Infinity, open, true)
        race.s = s
        race.heading = heading
        race.offset = side * (barrier(s, side) - 1.75)
        race.speed = speed
        race.step(1 / 120, 1, side)
        verify(race)
      }
    },
  )
test('a closing runoff returns a parallel car to the track with a single impact', () => {
  selectCircuit('monza')
  const r = new Race(Infinity, true, true)
  r.speed = 38
  // The Rettifilo escape now stays open. Use the closing apron at Ascari.
  r.s = 3768
  r.offset = -barrier(r.s, -1) + 1.85
  r.step(1 / 120, 1, 0)
  assert.ok(r.impact > 0.2)
  assert.ok(r.speed > 0 && r.speed < 35 && r.heading > 0)
  for (let i = 0; i < 20; i++) r.step(1 / 120, 1, 0)
  assert.ok(r.speed > 15)
})
