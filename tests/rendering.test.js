import assert from 'node:assert/strict'
import test from 'node:test'
import { createModelBuilder } from '@nbonamy/3d'
import { BufferGeometry, Float32BufferAttribute, Matrix4, OrthographicCamera, PerspectiveCamera, PlaneGeometry, Vector3 } from 'three'
import { ghostParts, vehicle } from '../src/car.js'
import { createRig, finishGrid } from '../src/car-rig.js'
import { sceneryBuilder, sectionStride } from '../src/scenery.js'
import { terrainTiles } from '../src/rally/terrain-detail.js'
import { observationWheel } from '../src/circuits/wheel.js'
import { Race } from '../src/race.js'
import { selectCircuit } from '../src/track.js'
import { trackVisibility } from '../src/visibility.js'

test('switching detail keeps the full camera and environment index ready for a device loss', () => {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([
    0, 0, -180, 1, 0, -180, 0, 1, -180,
    0, 0, 180, 1, 0, 180, 0, 1, 180,
    0, 0, 0, 1, 0, 0, 0, 1, 0,
  ], 3))
  geometry.setIndex([0, 1, 2, 3, 4, 5, 6, 7, 8])
  const camera = new PerspectiveCamera(55, 1.7, .1, 500)
  const calls = []
  const scene = { setDrawCells(cells, start) { calls.push([cells?.length, start]) } }
  const update = trackVisibility({ geometry, traceCount: 6 }, [], scene)
  const { index } = geometry
  update(camera)
  update(camera)
  assert.equal(index.version, 0)
  update(camera, null, true)
  assert.deepEqual([...index.array.slice(geometry.drawRange.start)], [0, 1, 2, 6, 7, 8])
  update(camera)
  assert.deepEqual(calls, [[2, 6], [undefined, 6], [2, 6]])
  assert.equal(geometry.drawRange.start, 0)
  assert.deepEqual([...index.array], [0, 1, 2, 3, 4, 5, 6, 7, 8])
  delete scene.setDrawCells
  camera.rotation.y = Math.PI
  update(camera)
  assert.deepEqual([...index.array.slice(geometry.drawRange.start)], [3, 4, 5, 6, 7, 8])
})

test('culling includes the whole first capture, visible terrain, shadow casters and the movable suffix', () => {
  const geometry = new BufferGeometry()
  const vertices = []
  for (const [x, z] of [[0, -180], [0, 180], [310, 0], [-490, 0], [750, 0]])
    vertices.push(x, 0, z, x + 1, 0, z, x, 1, z)
  // Only a corner of this long triangle is in the view.
  vertices.push(0, 0, -10, 620, 0, -10, 620, 1, -10)
  // The movable suffix is in model space, not at its eventual world position.
  vertices.push(2000, 0, 0, 2001, 0, 0, 2000, 1, 0)
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.setIndex(Array.from({ length: vertices.length / 3 }, (_, i) => i))
  const camera = new PerspectiveCamera(55, 1.7, .1, 500)
  const update = trackVisibility({ geometry, traceCount: 18 })
  const { index } = geometry
  const visible = () => [...index.array.slice(geometry.drawRange.start)].filter((_, i) => i % 3 === 0).sort((a, b) => a - b)
  update(camera)
  assert.deepEqual(visible(), [0, 3, 6, 9, 12, 15, 18])
  update(camera)
  assert.deepEqual(visible(), [0, 15, 18])
  const version = index.version
  camera.position.x += .2
  update(camera)
  assert.equal(index.version, version)

  const sun = new OrthographicCamera(-12, 12, 12, -12, .1, 60)
  sun.position.set(310, 0, 25)
  sun.updateMatrixWorld()
  update(camera, new Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse))
  assert.ok(visible().includes(6))
  camera.rotation.y = Math.PI
  update(camera)
  assert.ok(visible().includes(3))
  assert.ok(!visible().includes(0))
  camera.position.set(-490, 0, -10)
  update(camera)
  assert.ok(visible().includes(9))
  assert.deepEqual([...index.array.slice(-3)], [18, 19, 20])
  assert.equal(geometry.drawRange.start + geometry.drawRange.count, index.count)
})

test('distant trim disappears on reduced settings while the road, structures and ridges stay visible', () => {
  const b = createModelBuilder(1, { sectionStride })
  const scenery = sceneryBuilder(b, false)
  scenery.box(0, 0, -600, .1, 3, .1, [1, 1, 1, 9])
  scenery.box(0, 0, -600, 4, 3, 5, [1, 1, 1, 8])
  b.box(0, 0, -600, .1, 3, .1, [1, 1, 1, 29])
  b.section(2, () => b.box(0, -12, -960, 320, 40, 100, [1, 1, 1, 22]))
  const model = b.finish()
  const { geometry } = model
  const update = trackVisibility(model)
  const camera = new PerspectiveCamera(55, 1.7, .1, 1200)
  function materials(reduced) {
    update(camera, null, reduced)
    const active = geometry.index.array.slice(geometry.drawRange.start)
    return new Set([...active].map(i => geometry.attributes.pigment.getW(i)))
  }
  const landscape = new Set([8, 29, 2 * sectionStride + 22])
  const all = new Set([...landscape, sectionStride + 9])
  assert.deepEqual(materials(true), all) // Capture
  assert.deepEqual(materials(true), landscape)
  assert.deepEqual(materials(false), all)
  assert.deepEqual(materials(true), landscape)
  camera.position.z = -250
  assert.deepEqual(materials(true), all)
})

test('rally detail levels share every edge, including the final short strip and both banks', () => {
  // Use 16-bit source indices whose combined vertex count needs 32 bits.
  const grid = width => new PlaneGeometry(1, 1, width, 48 * 30 + 1)
  const road = grid(18), banks = [grid(14), grid(14)]
  const tiles = terrainTiles({ road, banks })
  let base = 0, slot = 0
  for (const mesh of [road, ...banks]) {
    const { widthSegments: width, heightSegments: height } = mesh.parameters
    const stride = width + 1
    assert.ok(mesh.index.array instanceof Uint16Array)
    for (let y = 0; y < height; y += 48) {
      const { indices, distant } = tiles[slot++]
      const rows = Math.min(48, height - y)
      const start = 6 * width * y
      assert.equal(indices.length, 6 * width * rows)
      for (let i = 0; i < indices.length; i++) assert.equal(indices[i], mesh.index.array[start + i] + base)
      if (rows === 48) assert.ok(distant.length < indices.length / 3)
      const edges = new Set()
      let area = 0
      for (let i = 0; i < distant.length; i += 3) {
        const [a, b, c] = distant.subarray(i, i + 3).map(v => v - base - y * stride)
        const row = n => Math.floor(n / stride)
        const twice = (row(b) - row(a)) * (c % stride - a % stride) -
          (row(c) - row(a)) * (b % stride - a % stride)
        assert.ok(twice > 0)
        area += twice / 2
        for (const [j, k] of [[a, b], [b, c], [c, a]]) {
          assert.ok(row(j) <= rows)
          if (!edges.delete(k + '/' + j)) edges.add(j + '/' + k)
        }
      }
      assert.equal(area, width * rows)
      assert.equal(edges.size, 2 * (width + rows))
      for (const edge of edges) {
        const [a, b] = edge.split('/').map(Number)
        assert.ok(Math.abs(a - b) === 1 || Math.abs(a - b) === stride)
      }
    }
    base += mesh.attributes.position.count
  }
  assert.ok(base > 65535)
  assert.equal(tiles.length, slot)
})

test('moving landmarks use GPU poses and skip offscreen updates, while Low bakes them into the scenery', () => {
  for (const reduced of [false, true]) {
    const builder = createModelBuilder(1)
    const rig = createRig()
    const rotors = []
    observationWheel(sceneryBuilder(builder, reduced, rig), rotors, 0, -20, -180, .2, 20, { count: 8 })
    const model = reduced ? builder.finish() : rig.finish(builder)
    const { geometry } = model
    if (reduced) {
      assert.equal(geometry.index.count, model.traceCount)
      continue
    }
    const update = trackVisibility(model, rotors)
    const camera = new PerspectiveCamera(55, 1.7, .1, 500)
    const pose = t => {
      update(camera, null, false, t)
      model.skinning.update()
      return model.skinning.version
    }
    const first = pose(1)
    assert.ok(pose(2) > first)
    camera.rotation.y = Math.PI
    assert.equal(pose(3), pose(4))
    camera.rotation.y = 0
    assert.ok(pose(5) > first + 1)
    assert.equal(geometry.attributes.position.version, 0)
    geometry.dispose()
  }
})

test('the GPU poses both cars without touching the shared vertex buffers or moving the replay geometry', () => {
  selectCircuit('ruuhimaki')
  const builder = createModelBuilder(1)
  const marker = {}
  builder.movable(marker, () => builder.box(0, 0, 0, 1, 1, 1, [1, 1, 1, 5]))
  const cars = [vehicle('yaris'), vehicle('yaris', { remote: true, alternate: true })]
  const model = finishGrid(builder, cars, true)
  const { geometry, skinning, updateTransform, copyParts } = model
  const { position, normal } = geometry.attributes
  const { skinMatrices, skinInfluences, skinStart } = skinning.uniforms
  const first = skinStart.value
  const joint = skinInfluences.value.image.data
  const poses = skinMatrices.value.image.data
  const indices = geometry.index.array.slice()
  const local = copyParts(cars[0].body)[0].attributes.position
  const expected = []
  for (const [i, car] of cars.entries()) {
    const race = new Race(Infinity, car.carId, true)
    Object.assign(race, { s: 450 + 12 * i, heading: -.34, steer: .5, spin: .73, speed: 28 })
    for (const { item, matrix } of ghostParts(car, race)) {
      updateTransform(item, matrix)
      if (item === car.body) expected.push(matrix)
    }
  }
  skinning.update()
  assert.equal(position.version, 0)
  assert.equal(normal.version, 0)
  assert.deepEqual(geometry.index.array, indices)
  assert.deepEqual(copyParts(cars[0].body)[0].attributes.position.array, local.array)
  // Only the local Yaris has an articulated cabin. Count the exterior parts
  // from the end so we still test the first vertex of both distinct bodies.
  const rival = cars[1]
  const parts = [rival.body, ...rival.wheels.flatMap(w => [w, w.face, w.blur, w.caliper])]
  const rivalCount = parts.flatMap(copyParts).reduce((n, g) => n + g.attributes.position.count, 0)
  const second = position.count - first - rivalCount
  assert.ok(second > rivalCount)
  for (const [i, offset] of [0, second].entries()) {
    const matrix = new Matrix4().fromArray(poses, joint[offset * 8] * 16)
    const p = new Vector3().fromBufferAttribute(position, first + offset)
    assert.ok(p.clone().applyMatrix4(matrix).distanceTo(p.applyMatrix4(expected[i])) < .001)
  }
  updateTransform(marker, new Matrix4().makeTranslation(3, 0, 0))
  assert.ok(position.version > 0)
  assert.ok(copyParts(marker).length)
  geometry.dispose()
})
