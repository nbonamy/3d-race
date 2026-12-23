import { angle, at, barrier, circuit, point, project } from '../track.js'
import { garage } from '../vehicles.js'
import { start, endOf } from './limits.js'
import { finlandObstacles } from './sites.js'
import { sardegnaObstacles } from './sardegna-sites.js'

const layouts = { ruuhimaki: finlandObstacles, argentiera: sardegnaObstacles }

const maxReach = Math.max(...garage.map(car => Math.hypot(car.width, car.length) / 2))
const cell = x => Math.floor(x / 8)
const key = (i, j) => i * 65536 + j
const clamp = (x, min, max) => Math.max(min, Math.min(max, x))

// World-space broad phase. Expand each entry by the largest car's reach,
// so each physics substep only has to look in the cell under its centre.
function indexStage() {
  const cells = new Map()
  function add(p, height, radius, shape) {
    const { x, z } = p, d = radius + maxReach
    const item = { x, z, top: p.y + height, range: d * d, ...shape }
    for (let i = cell(x - d); i <= cell(x + d); i++) {
      for (let j = cell(z - d); j <= cell(z + d); j++) {
        const k = key(i, j)
        if (!cells.has(k)) cells.set(k, [])
        cells.get(k).push(item)
      }
    }
  }
  function post(p, radius, height) {
    add(p, height, radius, { radius })
  }
  function box(p, yaw, w, l, height) {
    add(p, height, Math.hypot(w, l) / 2, { cs: Math.cos(yaw), sn: Math.sin(yaw), w: w / 2, l: l / 2 })
  }
  function segment(a, b, depth, height) {
    const x = b.x - a.x, z = b.z - a.z
    box(a.clone().lerp(b, .5), Math.atan2(z, x), Math.hypot(x, z), depth, height)
  }
  const layout = layouts[circuit.id]
  layout?.({ post, box, fence: (a, b) => segment(a, b, .065, .15) })
  const end = endOf(circuit)
  // These are the last vertices of the generated land, including the
  // shortened inside of a hairpin. Never bridge a gap between obstacles.
  for (const side of [-1, 1]) {
    let prev
    for (let s = start; s <= end; s++) {
      const p = point(s, side * barrier(s, side))
      if (prev) segment(prev, p, .01, Infinity)
      prev = p
    }
  }
  return cells
}

const stages = new WeakMap()
export function prepareObstacles() {
  if (circuit.gravel && !stages.has(circuit)) stages.set(circuit, indexStage())
}
export function nearby(x, z) {
  return stages.get(circuit)?.get(key(cell(x), cell(z)))
}

// Nearest point on the oriented car to a trunk or a rounded stone.
function postContact(item, dx, dz, cs, sn, width, length) {
  const x = dx * cs + dz * sn, z = dz * cs - dx * sn
  const u = x - clamp(x, -width, width), v = z - clamp(z, -length, length)
  const d = Math.hypot(u, v)
  if (d >= item.radius) return
  if (d > 0) return { x: (u * cs - v * sn) / d, z: (u * sn + v * cs) / d, depth: item.radius - d }
  // Also handle a car that has landed astride a low rock.
  const side = Math.sign(x) || 1, end = Math.sign(z) || 1
  return width - Math.abs(x) < length - Math.abs(z)
    ? { x: side * cs, z: side * sn, depth: width - Math.abs(x) + item.radius }
    : { x: -end * sn, z: end * cs, depth: length - Math.abs(z) + item.radius }
}

// Separate oriented rectangles on the shallowest of their four axes.
function boxContact(item, dx, dz, cs, sn, width, length) {
  let depth = Infinity, nx, nz
  const a = Math.abs(cs * item.cs + sn * item.sn), b = Math.abs(sn * item.cs - cs * item.sn)
  function overlaps(x, z, size) {
    const d = x * dx + z * dz, gap = size - Math.abs(d)
    if (gap <= 0) return false
    if (gap < depth) {
      depth = gap
      nx = d < 0 ? -x : x
      nz = d < 0 ? -z : z
    }
    return true
  }
  if (overlaps(cs, sn, width + item.w * a + item.l * b) &&
      overlaps(-sn, cs, length + item.w * b + item.l * a) &&
      overlaps(item.cs, item.sn, item.w + width * a + length * b) &&
      overlaps(-item.sn, item.cs, item.l + width * b + length * a))
    return { x: nx, z: nz, depth }
}

export function collide(r, dt) {
  const p = point(r.s, r.offset)
  const objects = nearby(p.x, p.z)
  if (!objects) return
  const width = r.spec.width / 2, length = r.spec.length / 2
  const road = at(r.s), yaw = road.yaw + r.heading
  const cs = Math.cos(yaw), sn = Math.sin(yaw)
  const height = r.ride.y ?? road.y + r.ride.height
  const pitch = r.ride.pitch + (r.spec.rally ? 0 : road.pitch)
  for (const item of objects) {
    const dx = p.x - item.x, dz = p.z - item.z
    if (dx * dx + dz * dz > item.range) continue
    const along = clamp(dz * cs - dx * sn, -length, length)
    const across = clamp(-dx * cs - dz * sn, -width, width)
    if (height + pitch * along + r.ride.roll * across > item.top) continue
    const contact = item.radius ? postContact : boxContact
    const hit = contact(item, dx, dz, cs, sn, width, length)
    if (!hit) continue
    const forward = hit.x * sn - hit.z * cs, side = hit.x * cs + hit.z * sn
    const lateral = r.sideSpeed ?? 0
    const closing = -(r.speed * forward + lateral * side)
    // A landing can put a rock under the middle of the chassis. Undo
    // this tick's inward travel and rotation, then ease any older overlap
    // out at 1 m/s. An instant sideways shove across a bank would look
    // like a vertical step to the tyres and launch the car.
    const sweep = Math.max(0, closing) + Math.hypot(width, length) * Math.abs(r.turn)
    const push = Math.min(hit.depth + .001, (sweep + 1) * dt)
    p.x += hit.x * push
    p.z += hit.z * push
    const next = project(r.s, p.x, p.z)
    r.s = next.s
    r.offset = next.offset
    r.heading = angle(yaw - at(r.s).yaw)
    // Resolve only the closing velocity. Backing out and glancing along
    // a fence remain possible, with no sudden rotation of the wheel hubs.
    if (closing <= 0) continue
    const impulse = Math.min(1, closing / 10)
    r.impact = Math.max(r.impact, impulse)
    const tangent = (r.speed * side - lateral * forward) * (1 - .5 * impulse)
    const bounce = .12 * closing * impulse
    r.speed = clamp(tangent * side + bounce * forward, -9, r.spec.performance?.top ?? Infinity)
    if (r.spec.rally) r.sideSpeed = bounce * side - tangent * forward
    r.turn = r.turn * (1 - .8 * impulse) + (along * side - across * forward) * impulse * .42
  }
}
