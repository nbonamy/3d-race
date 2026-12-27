// The engine's section number travels with the material through batching.
// Put thin trim, branches and fixings in section 1 so we can drop them at
// distance as complete props. Section 2 keeps the broad landscape together
// at all settings. The road, cars and guide use section 0.
export const sectionStride = 32
export const landscapeSection = 2

export function sceneryBuilder(b, reduced, rig, trackside = false) {
  const sides = r => !reduced ? Infinity : r < .18 ? 5 : r < .65 ? 8 : r < 2 ? 12 : Infinity
  const trim = (small, mat, draw) => {
    if (small && (mat[3] === 8 || mat[3] === 9)) b.section(1, draw)
    else draw()
  }
  return {
    ...b,
    trackside,
    emit(geometry, material, ...rest) {
      // The circuit atlas on Medium and High includes the original window
      // texture in its top 2048 rows. Stages use this slot for water.
      if (trackside && material[3] === 31) {
        const { uv } = geometry.attributes
        for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - (1 - uv.getY(i)) * 2048 / 3584)
      }
      b.emit(geometry, material, ...rest)
    },
    reduced,
    motion: reduced ? undefined : rig,
    box(x, y, z, w, h, d, mat, density, rotation) {
      const thin = (w < .22 && h < .22) || (w < .22 && d < .22) || (h < .22 && d < .22)
      trim(thin && Math.max(w, h, d) < 10, mat, () => b.box(x, y, z, w, h, d, mat, density, rotation))
    },
    cyl(x, y, z, r, h, mat, top = r, rotation, segments = 24) {
      const radius = Math.max(r, top)
      trim(radius < .16 && h < 10, mat, () =>
        b.cyl(x, y, z, r, h, mat, top, rotation, Math.min(segments, sides(radius))))
    },
    rod(a, end, r, mat, tip = r, segments = 10) {
      const radius = Math.max(r, tip)
      trim(radius < .14, mat, () => b.rod(a, end, r, mat, tip, Math.min(segments, sides(radius))))
    },
    oval(x, y, z, rx, ry, rz, mat, rotation, segments = 16) {
      const radius = Math.max(rx, ry, rz)
      trim(radius < .38, mat, () =>
        b.oval(x, y, z, rx, ry, rz, mat, rotation, reduced && radius < 1 ? Math.min(8, segments) : segments))
    },
    movable(item, draw) {
      if (!reduced) return b.movable(item, draw)
      // Observation wheels and fountains are already in world space.
      // Turbine blades are authored around the origin of their hub.
      if (item.position) draw()
      else b.group(item.x, item.y, item.z, 0, draw)
    },
  }
}
