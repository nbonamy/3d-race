import { createModelBuilder } from '@nbonamy/3d'
import { Bone, BufferAttribute, Matrix4, Skeleton, SkinnedMesh } from 'three'
import { createCabin, buildCabin } from './cars/cockpit.js'
import { buildCar } from './car.js'

// Rigid parts use one joint each. The driver binds weighted sleeves, gloves
// and the wheel to its own articulated skeleton in the same engine batch.
// The same transforms drive the body, glass and shadow passes.
export function createRig() {
  const parts = createModelBuilder(1)
  const joints = new Map()
  return {
    ...parts,
    movable(item, draw) {
      const joint = new Bone()
      joint.matrixAutoUpdate = false
      joints.set(item, joint)
      parts.movable(item, draw)
    },
    finish(builder) {
      return bindParts(builder, parts.finish(), joints)
    },
  }
}

export function finishGrid(builder, cars, sunny, grid = createRig()) {
  for (const car of cars) {
    if (!car.open && !car.remote) car.cabin = createCabin(car.carId, sunny)
    buildCar(grid, car, sunny)
    if (car.cabin) buildCabin(grid, car)
  }
  return grid.finish(builder)
}

function bindParts(builder, rest, joints) {
  const originals = new Map()
  const rigid = [...joints].filter(([item]) => !item.bind)
  const skeleton = new Skeleton(rigid.map(([, joint]) => joint))
  const bind = new Matrix4()
  let index = 0
  for (const item of joints.keys()) {
    const pieces = rest.copyParts(item)
    originals.set(item, pieces)
    if (item.bind) {
      for (const geometry of pieces) builder.skinned(item.bind(geometry))
      continue
    }
    for (const geometry of pieces) {
      const count = geometry.attributes.position.count
      const ids = new Uint16Array(count * 4)
      const weights = new Uint8Array(count * 4)
      for (let i = 0; i < count * 4; i += 4) {
        ids[i] = index
        weights[i] = 1
      }
      geometry.setAttribute('skinIndex', new BufferAttribute(ids, 4))
      geometry.setAttribute('skinWeight', new BufferAttribute(weights, 4))
      const mesh = new SkinnedMesh(geometry)
      mesh.bind(skeleton, bind)
      builder.skinned(mesh)
    }
    index++
  }
  const model = builder.finish()
  // The engine has packed the influences into a GPU texture. Keep only the
  // local parts for ghost rendering, releasing the temporary merged model.
  for (const pieces of originals.values()) {
    for (const geometry of pieces) {
      geometry.deleteAttribute('skinIndex')
      geometry.deleteAttribute('skinWeight')
    }
  }
  return {
    ...model,
    updateTransform(item, pose) {
      if (item.bind) return
      const joint = joints.get(item)
      if (!joint) return model.updateTransform(item, pose)
      joint.matrix.copy(pose)
      joint.matrixWorldNeedsUpdate = true
    },
    // Ghosts need the original, unposed part in its own local coordinates.
    copyParts: item => originals.get(item) ?? model.copyParts(item),
  }
}
