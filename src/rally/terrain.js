import { PlaneGeometry } from 'three'
import { at, barrier, circuit, point, halfWidthAt } from '../track.js'
import { start, endOf } from './limits.js'
import { gravelHeight, packed, rutCentre, smooth } from './gravel.js'
import { arena, distances, groundVertex, junction, gravelEdge, mix, noise, root } from './ground.js'

const sides = [-1, 1]

// One mesh includes the crown and two wheel grooves at metre intervals.
// The randomised outer edge belongs to both meshes, leaving no daylight
// between the road and verge even on a steeply banked crest.
function gravel(b, sunny, options) {
  const end = endOf(circuit), material = options.gravel ?? [1, 1, 1, 20]
  const steps = 18
  const g = new PlaneGeometry(1, 1, steps, end - start)
  const { position, uv } = g.attributes
  const tones = new Float32Array(position.count * 3)
  let i = 0
  for (let s = end; s >= start; s--) {
    const w = halfWidthAt(s), a = gravelEdge(s, -1), z = gravelEdge(s, 1)
    const rut = rutCentre(s)
    for (let k = 0; k <= steps; k++) {
      const t = (k - steps / 2) / (steps / 2)
      const x = t * (t < 0 ? a : z)
      const p = point(s, x, gravelHeight(s, x, w))
      position.setXYZ(i, p.x, p.y, p.z)
      uv.setXY(i, .5 + (x - rut) / 10, s / 18)
      const shoulder = smooth((Math.abs(x) - w + .42) / .64)
      const tone = .96 - packed(s, x) * .241 - .51 * shoulder +
        .098 * noise(s * .38, x * 1.26) + .085 * noise(s * .043, x * .83)
      const shade = (sunny ? .672 : .42 + .085 * noise(s * .29, x * 3.9)) * tone
      if (options.gravelTint) tones.set(options.gravelTint(s, x, shade), i * 3)
      else {
        tones[i * 3] = shade * 1.01
        tones[i * 3 + 1] = shade
        tones[i * 3 + 2] = shade * 1.04
      }
      i++
    }
  }
  tintMesh(b, g, material, tones)
  return g
}

function tintMesh(b, g, material, shades) {
  g.computeVertexNormals()
  b.emit(g, material)
  const { pigment } = g.attributes
  for (let j = 0; j < pigment.count; j++)
    pigment.setXYZ(j, shades[3 * j] * material[0], shades[3 * j + 1] * material[1], shades[3 * j + 2] * material[2])
}

function verge(b, side, options) {
  const end = endOf(circuit)
  const n = distances.length
  // The first ring meets the gravel at every metre. Further rows follow
  // the measured crossfall all the way out to the wooded skyline.
  const g = new PlaneGeometry(1, 1, n, end - start)
  const { position } = g.attributes
  const colors = new Float32Array(position.count * 3)
  let i = 0
  for (let m = start; m <= end; m++) {
    const s = side < 0 ? m : end + start - m
    const width = gravelEdge(s, side)
    const cap = barrier(s, side)
    for (let k = 0; k <= n; k++) {
      // Only the final skirt drops below the neighbouring cross-section.
      const distance = distances[k] ?? distances[n - 1]
      const x = side * Math.min(width + distance, cap)
      const p = point(s, x, groundVertex(s, x) - (k === n ? 5 : 0))
      position.setXYZ(i, p.x, p.y, p.z)
      const grass = smooth(distance / 1.08)
      const clearing = arena(s) || s > circuit.length - 90 || junction(s, side, 6)
      const dry = clearing ? .684 + .196 * noise(x * .373, s * .69) : .93
      const tint = .827 + .39 * noise(s, x) + .18 * noise(x * .3, s * .29)
      colors[i * 3] = tint * mix(1.23, .79 / dry, grass)
      colors[i * 3 + 1] = tint * mix(.49, .85 * Math.sqrt(dry), grass)
      colors[i * 3 + 2] = tint * mix(.72, .68, grass)
      if (options.vergeTint)
        colors.set(options.vergeTint(s, x, colors[i * 3], colors[i * 3 + 1], colors[i * 3 + 2], p), i * 3)
      i++
    }
  }
  tintMesh(b, g, options.verge ?? [1, 1, 1, 21], colors)
  return g
}

function crossroads(b, options) {
  // Gravel spurs extend away from the closed road. Flags and a ribbon
  // mark which road is live. Keep the centreline itself unobstructed.
  for (const [s, hand] of circuit.junctions ?? []) for (const side of hand ? [hand] : sides) {
    const w = s === 7650 ? 3.36 : 2.82
    const road = new PlaneGeometry(1, 1, 8, 20)
    const { position, uv } = road.attributes
    for (let i = 0; i < position.count; i++) {
      const u = uv.getX(i) - .5, t = uv.getY(i)
      const d = halfWidthAt(s) + .097 + t * 19
      const z = s + 2 * u * w * (1 + .42 * (1 - t) ** 4) / (1 + d * Math.abs(at(s).curve))
      const x = d * side
      const p = root(z, x, .026 + .067 * t)
      position.setXYZ(i, p.x, p.y, p.z)
      uv.setXY(i, .5 + u * .64, d / 18)
    }
    road.computeVertexNormals()
    const color = options.gravelTint?.(s, 0, .56) ?? [.61, .61, .61]
    b.emit(road, [...color, 20])
  }
}

export function ground(b, sunny, options = {}) {
  const road = gravel(b, sunny, options)
  const banks = sides.map(side => verge(b, side, options))
  crossroads(b, options)
  return { road, banks }
}
