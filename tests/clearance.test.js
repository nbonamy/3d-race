import { readFile } from 'node:fs/promises'
import { loadVenue } from '../src/circuits/calendar.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Box3, Vector3, Triangle } from 'three'
import { createModelBuilder } from '@nbonamy/3d'
import { courses, selectCircuit, point, length, barrier, bank } from '../src/track.js'
import { alpine } from '../src/circuits/alpine.js'
import { monaco } from '../src/circuits/harbour.js'
import { monza } from '../src/circuits/park.js'
// Bucket one-metre samples so each scenery triangle is only tested against
// nearby sections, including adjacent roads at different heights.
const scenery = { monaco, monza, alpine }
for (const course of courses.filter((c) => c.load)) {
  const venue = await loadVenue(course, async (path) =>
    JSON.parse(await readFile(new URL('../public/' + path, import.meta.url))),
  )
  scenery[course.id] = venue.build
}
for (const [id, build] of Object.entries(scenery))
  test(id + ' scenery clears the car and chase camera', () => {
    selectCircuit(id)
    const b = createModelBuilder(1, { seed: 67 })
    const sample = new Map()
    const corridor = new Box3()
    const key = (x, z) => Math.floor(x / 8) + 4096 * Math.floor(z / 8)
    // Tighter boxes on steep cross slopes keep the uphill corners of each
    // box clear of the asphalt without sacrificing sample coverage.
    for (let s = 0; s < length;) {
      const step = bank(s) ? 0.4 : 1
      const left = barrier(s, -1) - 1.07,
        right = barrier(s, 1) - 1.07
      const count = Math.ceil((left + right) / step)
      for (let i = 0; i <= count; i++) {
        const offset = ((left + right) * i) / count - left
        // Allow signboards over the last metre near each guardrail.
        const h = Math.abs(offset) > barrier(s, Math.sign(offset)) - 1.75 ? 1.42 : 3.21
        const p = point(s, offset, 0.15 + h / 2)
        const k = key(p.x, p.z)
        if (!sample.has(k)) sample.set(k, [])
        const box = new Box3().setFromCenterAndSize(p, new Vector3(0.94 * step, h, 0.94 * step))
        sample.get(k).push({ s, box })
        corridor.union(box)
      }
      s += step
    }
    build(b)
    const { geometry: g } = b.finish()
    const tri = new Triangle(),
      bounds = new Box3()
    const { position } = g.attributes

    for (let j = 0; j < g.index.count; j += 3) {
      tri.a.fromBufferAttribute(position, g.index.getX(j))
      tri.b.fromBufferAttribute(position, g.index.getX(j + 1))
      tri.c.fromBufferAttribute(position, g.index.getX(j + 2))
      bounds.setFromPoints([tri.a, tri.b, tri.c])
      if (!bounds.intersectsBox(corridor)) continue
      for (let x = Math.floor((bounds.min.x - 0.6) / 8); x <= Math.floor((bounds.max.x + 0.6) / 8); x++)
        for (let z = Math.floor((bounds.min.z - 0.6) / 8); z <= Math.floor((bounds.max.z + 0.6) / 8); z++) {
          const points = sample.get(x + 4096 * z)
          if (!points) continue
          for (const { s, box } of points) {
            if (bounds.intersectsBox(box) && box.intersectsTriangle(tri)) {
              assert.fail(
                `Obstruction at ${s} m, triangle index ${j}, vertex ${tri.a.toArray().map(Math.round)}`,
              )
            }
          }
        }
    }
  })
