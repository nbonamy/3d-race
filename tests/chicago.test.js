import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createModelBuilder } from '@nbonamy/3d'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { at, barrier, circuit, halfWidthAt, length, point, selectCircuit } from '../src/track.js'
import { loadVenue } from '../src/circuits/calendar.js'
import { weatherName } from '../src/selection.js'

const read = async (path) => JSON.parse(await readFile(new URL('../public/' + path, import.meta.url)))
selectCircuit('chicago')

test('Grant Park starts southbound by Buckingham Fountain and follows the 12 NASCAR turns', () => {
  assert.equal(circuit.id, 'chicago')
  assert.equal(circuit.category, 'other')
  assert.equal(length, 3541)
  assert.ok(point(50).z > 49)
  assert.equal(weatherName('sunny'), 'sunny')
  const turns = circuit.turns
  assert.deepEqual(turns.map((s) => Math.sign(at(s).curve)), [-1, 1, 1, 1, 1, -1, 1, 1, -1, 1, 1, 1])
  const [balbo, lake, sweep, roosevelt, columbus, west, michigan, plaza, crest, north, jackson, finish] =
    turns.map((s) => at(s))
  assert.ok(lake.x > 260 && lake.z - balbo.z < 15)
  assert.ok(sweep.x > 270 && sweep.z > 600)
  assert.ok(roosevelt.z > 900 && columbus.x < 35)
  assert.ok(west.z < columbus.z - 590 && michigan.x < -280)
  assert.ok(crest.x - plaza.x > 55 && crest.x - north.x > 55)
  assert.ok(jackson.z < -260 && finish.x > -24)
  assert.ok(halfWidthAt(turns[2]) > halfWidthAt(turns[3]) + 1)
})

test('the two left turns at Columbus and Balbo have separate walls', () => {
  const [one, , , , , six] = circuit.turns
  let gap = Infinity
  for (let s = one - 28; s <= one + 28; s++)
    for (let t = six - 28; t <= six + 28; t++)
      gap = Math.min(gap, point(s, barrier(s, 1)).distanceTo(point(t, barrier(t, 1))))
  assert.ok(gap > 1 && gap < 10, 'divider gap ' + gap)
})

test('the Chicago shoreline runs east of Lake Shore Drive and leaves the circuit dry', async () => {
  const venue = await loadVenue(circuit, read)
  const map = await read('maps/chicago.json')
  assert.deepEqual(map.origin, circuit.survey.origin)
  const lake = venue.water(map)
  assert.ok(lake.contains(450, 450))
  for (let s = 0; s < length; s += 4) {
    const p = point(s, -barrier(s, -1))
    assert.ok(!lake.contains(p.x, p.z))
  }
})

test('Grant Park keeps the skyline and fountain visible above trackside scenery', async () => {
  const map = await read('maps/chicago.json')
  const venue = await loadVenue(circuit, read)
  const b = createModelBuilder(1, { seed: 67 })
  venue.build(b, true)
  const { geometry } = b.finish()
  const city = new Mesh(geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const sightline = (s, [x, z], y, tolerance) => {
    const eye = point(s, 0, 1.9)
    const target = new Vector3(x, y, z)
    const ray = new Raycaster(eye, target.clone().sub(eye).normalize(), 0, venue.far)
    const hit = ray.intersectObject(city)[0]
    assert.ok(hit && hit.point.distanceTo(target) < tolerance, 'Obstructed view from ' + s + ' m towards ' + [x, z])
  }
  const building = (id) => map.buildings.find((item) => item.id === id).bounds
  sightline(-218, map.fountain, 35, 7)
  sightline(-108, building(509032412), 259, 24) // NEMA
  sightline(94, building(151479984), 219, 44) // One Museum Park
  sightline(1660, building(64388609), 319, 36) // Aon Center
  sightline(1760, building(64388666), 278, 28) // Two Prudential Plaza
  sightline(2150, building(145203365), 76, 35) // Hilton
  const [x, z] = building(147077307)
  sightline(2590, [x + 22, z - 33], 53, 2) // Congress Hotel roof sign
})
