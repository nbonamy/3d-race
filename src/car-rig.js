import { createModelBuilder } from '@nbonamy/3d'
import { Bone, BufferAttribute, Matrix4, Skeleton, SkinnedMesh } from 'three'
import { buildCar } from './car.js'

// Each part moves as a rigid unit. Use the engine's existing skinning pass
// with one full-weight bone per part, so a moving car uploads just matrices.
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
  for (const car of cars) buildCar(grid, car, sunny)
  return grid.finish(builder)
}

function bindParts(builder, rest, joints) {
  const originals = new Map()
  const skeleton = new Skeleton([...joints.values()])
  const bind = new Matrix4()
  let index = 0
  for (const item of joints.keys()) {
    const pieces = rest.copyParts(item)
    originals.set(item, pieces)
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
      const joint = joints.get(item)
      if (!joint) return model.updateTransform(item, pose)
      joint.matrix.copy(pose)
      joint.matrixWorldNeedsUpdate = true
    },
    // Ghosts need the original, unposed part in its own local coordinates.
    copyParts: item => originals.get(item) ?? model.copyParts(item),
  }
}
