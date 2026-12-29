import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import test from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { mountPod, positionCar, vehicle } from '../src/car.js'
import { mountCockpit } from '../src/cars/cockpit.js'
import { finishGrid } from '../src/car-rig.js'
import { Race } from '../src/race.js'
import { makeDriver } from '../src/cars/driver.js'
import { sleeve } from '../src/cars/gloves.js'
import { handShell } from '../src/cars/glove-shell.js'
import { fingers, thumb } from '../src/cars/hand.js'
import { garage } from '../src/vehicles.js'

// The art is unwrapped in separate panels. At a knuckle each panel has
// 16 edges and a duplicated seam. Measure those edges on the actual mesh.
test('finger segments and padded widths match the adult hand used to fit the grip', () => {
  const arm = { side: 1, weights: [] }
  let shell
  handShell(
    {
      emit: (g) => {
        shell = g
      },
    },
    arm,
    (x, y, z) => new Vector3(x, y, z),
    0,
    0,
    4096,
  )
  const { uv, position } = shell.attributes
  function circumference(joint, row, targetWidth) {
    const points = []
    for (let i = 0; i < position.count; i++) {
      if (!arm.weights[i]['1' + joint] || (1 - uv.getY(i)) * 4096 !== row) continue
      points.push({ u: uv.getX(i), v: new Vector3().fromBufferAttribute(position, i).multiplyScalar(1000) })
    }
    const loop = points.sort((a, b) => a.u - b.u).map((p) => p.v)
    assert.equal(loop.length, 17, joint)
    assert.ok(loop[0].distanceTo(loop[16]) < 1e-5)
    assert.ok(Math.abs(loop[0].distanceTo(loop[8]) - targetWidth) < 0.2, joint + ' width')
    return loop.slice(1).reduce((sum, p, i) => sum + p.distanceTo(loop[i]), 0)
  }
  // Mean phalanx lengths (including the fingertip pad), median bare
  // widths and girths are independent of the model's cut pattern.
  const thumbMetacarpal = new Vector3(...thumb.base).distanceTo(new Vector3(...thumb.points[0]))
  assert.ok(Math.abs(thumbMetacarpal - 46.22) < 0.02)
  const dimensions = {
    thumb: [[31.57, 27.34], 20.1, 0, 64.5],
    index: [[39.78, 22.38, 19.66], 18, 15.5, 62],
    middle: [[44.63, 26.33, 21.35], 18.1, 15.8, 63],
    ring: [[41.37, 25.65, 21.25], 17, 14.8, 59],
    little: [[32.74, 18.11, 19.69], 14.9, 13.4, 52],
  }
  assert.deepEqual(
    [thumb, ...fingers].map((f) => f.name),
    Object.keys(dimensions),
  )
  for (const { name, points } of [thumb, ...fingers]) {
    const [segments, width, distal, girth] = dimensions[name]
    assert.equal(points.length, segments.length + 1)
    for (const [i, l] of segments.entries()) {
      const length = new Vector3(...points[i + 1]).distanceTo(new Vector3(...points[i]))
      assert.ok(Math.abs(l - length) < 0.02, name + ' segment ' + i)
    }
    const isThumb = name === 'thumb'
    const size = circumference(isThumb ? 'pad' : name + 'PIP', isThumb ? 65 : 174, width + 2)
    assert.ok(Math.abs((size - girth) / Math.PI - 2) < 0.5, name + ' diameter')
    if (!isThumb) circumference(name + 'DIP', 91, distal + 2)
  }
  shell.dispose()
})

test('both cuffs share their full opening with the glove and bend on the same joint', () => {
  for (const arm of makeDriver().arms) {
    const pieces = []
    sleeve({ emit: (g) => pieces.push(g) }, arm, false)
    const [cloth, hand] = pieces
    const seam = cloth.attributes.position
    const points = hand.attributes.position
    const rim = new Set()
    const joint = arm.side + 'wrist'
    const key = (vertices, i) => new Vector3().fromBufferAttribute(vertices, i).toArray().join(',')
    for (let i = 0; i < points.count; i++) {
      if (arm.weights[seam.count + i][joint] === 1) rim.add(key(points, i))
    }
    const start = seam.count - cloth.parameters.widthSegments - 1
    for (let i = start; i < seam.count - 1; i++) {
      assert.equal(arm.weights[i], joint)
      assert.ok(rim.has(key(seam, i)), joint + ' seam at ' + (i - start))
    }
    for (const piece of pieces) piece.dispose()
  }
})

function shape(mesh) {
  // Glove graphics and UVs vary by team. Topology, shape and skinning do not.
  const hash = createHash('sha256')
  hash.update(mesh.geometry.index.array)
  for (const attr of ['position', 'normal', 'skinIndex', 'skinWeight']) {
    hash.update(mesh.geometry.attributes[attr].array)
  }
  return hash.digest('hex')
}

// Sample the posed glove from inside and the actual rim from outside.
// This avoids measuring a paddle, spoke, or the front face in place of
// the back of the grip. All values are in wheel space.
function checkGrip(arm, wheel, inverse, x, context) {
  const { mesh, side } = arm
  const p = new Vector3()
  const tips = new Map(
    ['pad', 'indexDIP', 'middleDIP'].map((name) => [mesh.skeleton.bones.findIndex((b) => b.name === side + name), []]),
  )
  const { skinIndex } = mesh.geometry.attributes
  const hand = new Mesh(mesh.geometry.clone(), wheel.material)
  const pos = hand.geometry.attributes.position
  for (let i = 0; i < pos.count; i++) {
    mesh.getVertexPosition(i, p).applyMatrix4(inverse)
    pos.setXYZ(i, p.x, p.y, p.z)
    if (p.z < -0.02) tips.get(skinIndex.getX(i))?.push(p.clone())
  }
  // The thumb must fold behind the rim towards both fingertips. Nearest
  // vertices bound the clearance from above even on a coarse triangle.
  const [pad, index, middle] = tips.values()
  for (const ends of [index, middle]) {
    assert.ok(
      ends.some((q) => pad.some((p) => p.distanceToSquared(q) < 0.002 ** 2)),
      context + ' thumb opposition',
    )
  }
  hand.geometry.computeBoundingSphere()
  const ray = new Raycaster()
  function probe(height, angles, area) {
    for (const angle of angles) {
      const theta = (angle * Math.PI) / 180
      ray.ray.origin.set(x * side, height, 0.004)
      ray.ray.direction.set(side * Math.cos(theta), 0, Math.sin(theta))
      const inner = ray.intersectObject(hand)[0]?.distance
      ray.ray.origin.addScaledVector(ray.ray.direction, 0.044)
      ray.ray.direction.negate()
      const outer = 0.044 - ray.intersectObject(wheel)[0]?.distance
      const gap = (inner - outer) * 1000
      assert.ok(Math.abs(gap) < 1, context + ' ' + area + ' at ' + angle + '° gap ' + gap.toFixed(2) + ' mm')
    }
  }
  probe(0.032, [180, 195, 210, 225], 'thumb')
  probe(0.02, [75, 90, 105], 'palm')
  for (const [name, y] of [
    ['index', 40],
    ['middle', 19],
    ['ring', -1],
    ['little', -20],
  ])
    probe(y * 0.001, [0, -45, -75], name)
  hand.geometry.dispose()
}

// Find the four corners of the patch on the back of the glove in
// texture space. This samples the final skinned surface in both cameras.
function checkBack(arm, open, camera, up, context) {
  const { mesh } = arm
  const uv = mesh.geometry.attributes.uv
  const corners = []
  for (let i = 0; i < uv.count; i++) {
    const u = open ? (uv.getX(i) * 2048 - 584) % 640 : (uv.getX(i) * 2048) % 616
    const v = (1 - uv.getY(i)) * (open ? 3072 : 4096) - (open ? 1280 : 0)
    if (Math.abs(Math.abs(u - 308) - 40.5) > 0.01 || Math.abs(Math.abs(v - 100) - 44.5) > 0.01) continue
    corners[(v < 100 ? 0 : 2) + (u < 308 ? 0 : 1)] = mesh.getVertexPosition(i, new Vector3())
  }
  const [a, b, c, d] = corners
  const normal = b.clone().sub(c).cross(a.clone().sub(d)).normalize()
  const view = camera.position.clone().sub(a).normalize()
  assert.ok(Math.abs(normal.dot(up)) < 0.12, context + ' glove tilt ' + normal.dot(up))
  assert.ok(Math.abs(normal.dot(view)) < 0.2, context + ' glove facing ' + normal.dot(view))
}

test('every glove wraps the rim on both sides with a stable wrist as the shoulder rises', () => {
  let reference
  for (const { id } of garage) {
    const car = vehicle(id)
    const model = finishGrid(createModelBuilder(1), [car], false)
    const driver = car.driver ?? car.cabin.driver
    const shapes = driver.arms.map((arm) => shape(arm.mesh))
    reference ??= shapes
    assert.deepEqual(shapes, reference, id)
    const wheel = new Mesh(driver.steering.mesh.geometry, new MeshBasicMaterial({ side: DoubleSide }))
    const race = new Race(Infinity, id, false)
    const baseline = new Map()
    const camera = new PerspectiveCamera(60, 16 / 9)
    for (const steer of [0, -1, 1]) {
      Object.assign(race, { steer, s: 430, speed: 30, steeringLock: 0.33, braking: steer > 0 })
      positionCar({ model, uniforms: { ledIntensity: {} } }, car, race, true)
      model.skinning.update()
      if (steer === 0) {
        if (car.open) mountPod(camera, car)
        else mountCockpit(camera, car)
        camera.updateMatrixWorld()
      }
      const inverse = driver.rig.bone('wheel').matrixWorld.clone().invert()
      for (const arm of driver.arms) {
        const joint = (name) => driver.rig.bone(arm.side + name).getWorldPosition(new Vector3())
        const shoulder = joint('shoulder'),
          elbow = joint('elbow'),
          wrist = joint('wrist')
        const context = id + ' side ' + arm.side + ' steering ' + steer
        if (steer === 0) {
          baseline.set(arm.side, { shoulder, elbow })
          const up = new Vector3(0, 1, 0).transformDirection(driver.rig.root.matrixWorld)
          const knuckles = new Vector3()
          for (const { name } of fingers) {
            const knuckle = joint(name)
            knuckles.add(knuckle)
            const axis = joint(name + 'PIP')
              .applyMatrix4(inverse)
              .sub(knuckle.applyMatrix4(inverse))
            assert.ok(Math.abs(axis.normalize().y) < 0.05, context + ' ' + name + ' angle to rim')
          }
          const height = knuckles.divideScalar(fingers.length).sub(wrist).dot(up)
          assert.ok(Math.abs(height) < 0.01, context + ' wrist height ' + height)
          checkBack(arm, car.open, camera, up, context)
        } else if (steer * arm.side < 0) {
          const ref = baseline.get(arm.side)
          assert.ok(shoulder.y > ref.shoulder.y + 0.04 && elbow.y > ref.elbow.y + 0.05, context)
        }
        const bend = wrist.clone().sub(elbow).angleTo(joint('middle').sub(wrist))
        assert.ok(bend < (15 * Math.PI) / 180, context + ' wrist ' + (bend * 180) / Math.PI)
        checkGrip(arm, wheel, inverse, car.open ? 0.14725 : 0.15925, context)
      }
    }
    wheel.material.dispose()
    model.geometry.dispose()
  }
})
