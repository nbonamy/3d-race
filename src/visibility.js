import { Box3, DynamicDrawUsage, Frustum, Matrix4, Vector3 } from 'three'
import { sectionStride, landscapeSection } from './scenery.js'

// Keep the world's shared vertex buffers and a single draw. Group just the
// static triangles by location once, including scenery emitted out of order.
// The bounds cover all three corners, even for long bridges and terrain.
function partition(geometry, first, end) {
  const index = geometry.index.array
  const positions = geometry.attributes.position.array
  const pigment = geometry.attributes.pigment
  const groups = new Map()
  const cellIds = new Uint32Array((end - first) / 3)
  const p = new Vector3()
  for (let i = first; i < end; i += 3) {
    const a = index[i] * 3, b = index[i + 1] * 3, c = index[i + 2] * 3
    // A single mountainside can be kilometres wide. Testing it in the
    // same small cells as the track wastes thousands of frustum checks.
    const material = pigment?.getW(index[i])
    const landscape = material >= landscapeSection * sectionStride
    const size = landscape ? 640 : 80
    const x = Math.floor((positions[a] + positions[b] + positions[c]) / (3 * size))
    const z = Math.floor((positions[a + 2] + positions[b + 2] + positions[c + 2]) / (3 * size))
    // Both triangles in a crossed vegetation plane span its full height.
    // Keep tree canopies, large cutouts and all of the ground at any range.
    const brush = material === 25 &&
      Math.max(positions[a + 1], positions[b + 1], positions[c + 1]) -
      Math.min(positions[a + 1], positions[b + 1], positions[c + 1]) < 1.6
    const detail = (material >= sectionStride && !landscape) || brush
    const key = (x * 65536 + z) * 3 + (landscape ? 2 : Number(detail))
    let cell = groups.get(key)
    if (!cell) {
      cell = { id: groups.size, bounds: new Box3(), count: 0, detail }
      groups.set(key, cell)
    }
    cellIds[(i - first) / 3] = cell.id
    cell.count += 3
    cell.bounds.expandByPoint(p.fromArray(positions, a))
    cell.bounds.expandByPoint(p.fromArray(positions, b))
    cell.bounds.expandByPoint(p.fromArray(positions, c))
  }
  const cells = [...groups.values()]
  const grouped = new index.constructor(end - first)
  let cursor = 0
  for (const cell of cells) {
    cell.indices = grouped.subarray(cursor, cursor + cell.count)
    cursor += cell.count
  }
  for (let i = end - 3; i >= first; i -= 3) {
    const cell = cells[cellIds[(i - first) / 3]]
    cell.count -= 3
    const offset = cell.count
    cell.indices[offset] = index[i]
    cell.indices[offset + 1] = index[i + 1]
    cell.indices[offset + 2] = index[i + 2]
  }
  return cells
}

export function trackVisibility(model, rotors = [], scene) {
  const { geometry, traceCount, terrain = [] } = model
  const terrainEnd = terrain.reduce((n, tile) => n + tile.indices.length, 0)
  const cells = terrain.concat(partition(geometry, terrainEnd, traceCount))
  const landmarks = rotors.map(item => {
    const rest = new Box3()
    for (const part of model.copyParts(item)) {
      part.computeBoundingBox()
      rest.union(part.boundingBox)
    }
    return { item, rest, placed: new Box3() }
  })
  const pose = new Matrix4(), next = new Box3()
  const { index } = geometry
  index.setUsage(DynamicDrawUsage)
  let spatial = false
  const view = new Frustum(), rear = new Frustum(), light = new Frustum(), clip = new Matrix4()
  let first = true, previousDetail, previousRear = false
  // Cache a slightly wider view than the one drawn. Check every frame for
  // newly visible cells, but avoid rewriting the index on small movements.
  function frusta(camera, shadow, padding, mirror) {
    clip.copy(camera.projectionMatrix)
    clip.elements[0] /= 1 + padding
    clip.elements[5] /= 1 + padding
    view.setFromProjectionMatrix(clip.multiply(camera.matrixWorldInverse))
    for (const plane of view.planes) plane.constant += 120 * padding
    // At long draw distances even a slight turn sweeps the far corners
    // through hundreds of metres of terrain.
    view.planes[4].constant += camera.far * padding
    if (mirror) {
      rear.setFromProjectionMatrix(clip.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse))
      for (const plane of rear.planes) plane.constant += 120 * padding
    }
    if (shadow) {
      light.setFromProjectionMatrix(shadow)
      for (const plane of light.planes) plane.constant += 120 * padding
    }
  }
  return (camera, shadow, reduced = false, seconds = 0, mirror = null) => {
    // Let the engine cull the fixed cells per camera. Keep the streamed
    // index for detail changes, terrain LODs and WebGL2 recovery.
    const direct = !reduced && !terrain.length && !!scene?.setDrawCells
    if (direct !== spatial) {
      // The first redraw after device loss can happen before the next
      // visibility update. Never leave a stale reduced view in the model.
      if (direct && !first) {
        let start = 0
        for (const cell of cells) {
          index.array.set(cell.indices, start)
          start += cell.indices.length
        }
        geometry.setDrawRange(0, index.count)
        index.clearUpdateRanges()
        index.needsUpdate = true
      }
      scene.setDrawCells?.(direct ? cells : null, traceCount)
      spatial = direct
      previousDetail = undefined
    }
    camera.updateMatrixWorld()
    frusta(camera, shadow, .01, mirror) // Includes subpixel projection jitter.
    const visible = box => view.intersectsBox(box) || (!!shadow && light.intersectsBox(box)) || (!!mirror && rear.intersectsBox(box))
    for (const { item, rest, placed } of landmarks) {
      if (item.position) item.position(seconds, pose)
      else pose.makeRotationZ(seconds * .57 + item.offset).setPosition(item.x, item.y, item.z)
      next.copy(rest).applyMatrix4(pose)
      // Check both positions so a previously skipped cabin can't reappear
      // in its old location when the camera turns back towards the wheel.
      if (!first && !visible(next) && !visible(placed)) continue
      model.updateTransform(item, pose)
      placed.copy(next)
    }
    // The initial environment capture looks in all six directions.
    if (first) {
      first = false
      return
    }
    if (spatial) return
    const draw = (cell, margin) => visible(cell.bounds) &&
      (!reduced || !cell.detail || cell.bounds.distanceToPoint(camera.position) < 400 + margin)
    if (previousDetail === reduced && previousRear === !!mirror) {
      const needsUpdate = cell => cell.active
        ? cell.active === cell.distant && cell.bounds.distanceToPoint(camera.position) < 300
        : draw(cell, 0)
      if (!cells.some(needsUpdate)) return
    }
    frusta(camera, shadow, .18, mirror)
    previousDetail = reduced
    previousRear = !!mirror
    // Pack backwards against the fixed movable suffix. Its offsets must stay
    // intact for moving markers, rotors, the cars and replay copies.
    let start = traceCount
    for (let i = cells.length - 1; i >= 0; i--) {
      const cell = cells[i]
      cell.active = null
      if (!draw(cell, 70)) continue
      // Upgrade before coming close to the car and leave a buffer so the
      // same strip does not switch back and forth during a hairpin.
      const far = reduced && cell.distant && cell.bounds.distanceToPoint(camera.position) > 370
      cell.active = far ? cell.distant : cell.indices
      start -= cell.active.length
      index.array.set(cell.active, start)
    }
    geometry.setDrawRange(start, index.count - start)
    if (start < traceCount) {
      index.addUpdateRange(start, traceCount - start)
      index.needsUpdate = true
    }
  }
}
