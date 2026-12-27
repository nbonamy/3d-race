import { gravelSpray } from './rally/dust.js'
import { shelter } from './track.js'
import { surfaceWater } from './pavement.js'
import { Matrix3, Vector3 } from 'three'
import { clamp } from './race.js'

const life = 0.36
const rateLimit = 8400
const drops = 17700
export const capacity = drops + 2 * Math.ceil(life * rateLimit) + 2

// Wrap a volume around the camera. The rain itself moves in world space.
const wrap = (x, period) => x - period * Math.floor(x / period + 0.5)
function shower(reduced) {
  let seed = 976
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const rain = Array.from({ length: reduced ? drops / 2 : drops }, () => ({
    u: rand() * 19,
    v: rand() * 11,
    w: rand() * 19,
    speed: 8 + 6 * rand(),
    brightness: 0.141 + 0.425 * rand() ** 2,
    textured: false,
    size: 1,
    rotation: 0,
    aspect: 1,
  }))
  const velocity = new Vector3()
  const visible = []
  return (camera, time, base, speed, inside) => {
    const eye = camera.position
    camera.updateMatrixWorld()
    const m = camera.matrixWorldInverse.elements
    // Project wind, terminal speed and camera travel onto the viewing plane.
    velocity.setFromMatrixColumn(base, 2).multiplyScalar(speed)
    velocity.x += 1.75
    const vx = m[0] * velocity.x + m[4] * velocity.y + m[8] * velocity.z
    const vy = m[1] * velocity.x + m[5] * velocity.y + m[9] * velocity.z
    const vz = m[2] * velocity.x + m[6] * velocity.y + m[10] * velocity.z
    visible.length = 0
    const height = Math.tan((camera.fov * Math.PI) / 360)
    const width = height * camera.aspect
    for (const drop of rain) {
      const x = wrap(drop.u + time * 1.75 - eye.x, 19)
      const y = wrap(drop.v - time * drop.speed - eye.y, 11)
      const z = wrap(drop.w - eye.z, 19)
      const depth = -(m[2] * x + m[6] * y + m[10] * z)
      const r2 = x * x + y * y + z * z
      if (depth < (inside ? 1.18 : 0.42) || r2 > 90) continue
      const xView = m[0] * x + m[4] * y + m[8] * z
      const yView = m[1] * x + m[5] * y + m[9] * z
      if (Math.abs(xView) > width * depth + 0.1 || Math.abs(yView) > height * depth + 0.1) continue
      drop.x = x + eye.x
      drop.y = y + eye.y
      drop.z = z + eye.z
      visible.push(drop)
      const radial = ((vz - m[6] * drop.speed) * 0.72) / depth
      const dx = vx - m[4] * drop.speed + xView * radial
      const dy = vy - m[5] * drop.speed * 1.16 + yView * radial
      const streak = Math.sqrt(dx * dx + dy * dy)
      const near = clamp((3 - depth) * 0.46, 0, 1)
      drop.size = clamp(0.0049 * streak, 0.031, 0.11) * (1 - 0.59 * near)
      drop.aspect = Math.min(1, (0.011 + 0.052 * near) / drop.size)
      drop.rotation = Math.atan2(dx, -dy)
      drop.opacity =
        drop.brightness * clamp((90 - r2) * 0.027, 0, 1) * (1 - 0.83 * near) * clamp((depth - 0.42) * 2, 0, 1)
    }
    return visible
  }
}

function advance(p, dt) {
  p.life -= dt
  p.x += dt * p.velocity.x
  p.y += dt * p.velocity.y
  p.z += dt * p.velocity.z
  p.velocity.y -= dt * 9.81
  p.opacity = Math.max(0, p.life / life) * p.density
  p.size += dt * p.spread
  p.rotation += dt * p.spin
}

// Fine, ballistic droplets at the contact patch. Larger turbulent billows
// entrain the air behind the car, so they linger higher up in the wake.
function wake(reduced) {
  const rotation = new Matrix3()
  const point = new Vector3()
  const particles = [], free = []
  const density = reduced ? .55 : 1
  const cold = [0.78, 0.93, 1.26],
    silver = [0.36, 0.5, 0.75],
    pink = [0.86, 0.243, 0.215],
    red = [1.65, 0.141, 0.111]
  let carry = 0
  return (base, race, dt) => {
    if (!base || !race.started) {
      for (const p of particles) free.push(p)
      particles.length = 0
      carry = 0
      return particles
    }
    // At full speed more than 16,000 drops per second leave the rear tyres.
    // Recycle expired drops, preserving the draw order of the surviving ones.
    let live = 0
    for (const p of particles) {
      advance(p, dt)
      if (p.life > 0) particles[live++] = p
      else free.push(p)
    }
    particles.length = live
    const speed = Math.max(0, race.speed - 2)
    const cover = shelter(race.s ?? 0)
    const rate = density * (1 - 0.94 * cover) * Math.min(rateLimit, speed * (85 + clamp(speed - 2, 0, 19) * 11))
    carry += dt * rate
    rotation.setFromMatrix4(base)
    const amount = Math.min(1, speed / 12)
    const water = (side) =>
      race.ride
        ? surfaceWater(race.s - race.ride.axles[1], race.offset + side * race.ride.width) *
          (1 - side * clamp(race.ride.roll * 5, -0.22, 0.22))
        : 1
    const left = water(-1),
      right = water(1)
    const car = race.spec?.performance && race.spec
    const patch = car ? car.axles[1] + car.radii[1] : race.open ? 1.86 : 2.067
    while (carry >= 1) {
      carry--
      const age = carry / rate
      for (const side of [-1, 1]) {
        const v = Math.random(),
          mist = Math.random() < 0.067
        const film = side < 0 ? left : right
        const baseX = side * (car ? car.tracks[1] + car.tyres[1] * (v - 0.5)
          : race.open ? 0.575 + 0.375 * v : 0.694 + 0.365 * v)
        point.set(
          baseX,
          0.085,
          patch + Math.random() * 0.32 + age * race.speed,
        ).applyMatrix4(base)
        const lift = 0.48 + Math.random() ** 2 * (mist ? 4.1 : 3.6) * (0.43 + amount * 0.36 + film * 0.29)
        const p = free.pop() ?? { velocity: new Vector3() }
        p.velocity.set(
          side * (v - 0.24) * (mist ? 7.3 : 5.2) - (race.turn || 0) * speed * 0.13,
          lift,
          -speed * (0.28 + 0.47 * Math.random()),
        ).applyMatrix3(rotation)
        const lit = v < (race.open ? 0.072 : 0.21) && Math.random() < 0.66
        p.x = point.x
        p.y = point.y
        p.z = point.z
        p.life = life
        p.size = mist ? 0.187 + Math.random() * 0.384 : 0.012 + Math.random() ** 2 * 0.021
        p.spread = mist ? 2.45 + 3 * Math.random() : 0.021
        p.density = amount * (0.23 + 0.77 * film) * (mist ? 0.085 : 0.4)
        p.color = lit ? (race.braking ? red : pink) : mist ? silver : cold
        p.rotation = mist ? Math.random() * 6.28 : (0.1 + 0.52 * v) * side
        p.aspect = mist ? 1.38 : 0.25 + Math.random() * 0.27
        p.spin = mist ? (v - 0.5) * 8 : 0
        p.textured = mist
        advance(p, age)
        particles.push(p)
      }
    }
    return particles
  }
}

export function spray(gravel = false, sunny = false, reduced = false) {
  const rain = sunny ? null : shower(reduced)
  const source = gravel ? gravelSpray : wake
  const local = source(reduced), rival = source(reduced)
  const sprites = []
  function update(scene, base, race, dt, time, remoteBase, other, inside = false) {
    const cover = shelter(race.s ?? 0)
    const particles = local(base, race, dt)
    const secondary = rival(other && other.s - race.s < 85 ? remoteBase : null, other, dt)
    const falling = !rain || cover === 1 ? [] : rain(scene.camera, time, base, race.speed, inside)
    if (cover > 0) for (const d of falling) d.opacity *= 1 - cover
    sprites.length = 0
    for (const group of [particles, secondary, falling]) {
      for (let i = 0; i < group.length && sprites.length < capacity; i++) sprites.push(group[i])
    }
    scene.setSprites(sprites)
  }
  // A rewind clears the wakes. Keep the preset's rain field and particle pool.
  update.reset = () => {
    local(null)
    rival(null)
  }
  return update
}
