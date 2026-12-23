import { Matrix3, Vector3 } from 'three'
import { gravelAt, saturate } from './gravel.js'
import { runoutTime } from './finish.js'

// Airborne dust expands and settles slowly. Large stones and wet clods
// follow short ballistic arcs. A wheel in droop emits neither.
function advance(p, dt) {
  p.age += dt
  p.x += dt * p.velocity.x
  p.y += dt * p.velocity.y
  p.z += dt * p.velocity.z
  if (p.textured) p.velocity.multiplyScalar(Math.exp(-dt * 1.41))
  p.velocity.y -= (p.textured ? .68 : 9.81) * dt
  p.size += p.spread * dt
  p.rotation += dt * p.spin
  p.opacity = p.density * (1 - p.age / p.duration) ** 2
}

export function gravelSpray() {
  const dust = [.82, .581, .349], dirt = [.211, .124, .068]
  const spray = [.414, .345, .287], mud = [.131, .083, .042]
  const rotation = new Matrix3()
  const particles = []
  const carry = [0, 0, 0, 0]
  const patch = {}
  return (base, race, dt) => {
    if (!base || !race.started) {
      particles.length = 0
      carry.fill(0)
      return particles
    }
    let live = 0
    for (const p of particles) {
      advance(p, dt)
      if (p.age < p.duration) particles[live++] = p
    }
    particles.length = live
    const lateral = race.sideSpeed ?? 0
    const speed = Math.hypot(race.speed, lateral)
    if (speed < 2 || !dt || race.elapsed >= runoutTime) return particles
    rotation.setFromMatrix4(base)
    const rand = Math.random
    const dry = race.sunny, slip = Math.min(1, Math.abs(lateral) / 7)
    for (let i = 0; i < 4; i++) {
      const rear = i % 2, side = i < 2 ? -1 : 1
      const wheel = race.ride.wheels?.[i]
      if (wheel && wheel.load < 10) continue
      const across = side * race.spec.tracks[rear], along = -race.spec.axles[rear]
      const w = wheel ?? gravelAt(race.s + along, race.offset + across, dry, patch)
      const amount = saturate((speed - 2) / 17) * (.59 + .41 * w.loose + w.verge + .54 * slip)
      const rate = (rear ? 117 : 22) * amount * (1 + (race.ride.landing ?? 0) + .47 * (race.handbrake ?? 0) * rear)
      carry[i] += dt * rate
      while (carry[i] >= 1) {
        const age = --carry[i] / rate
        const haze = rand() < (dry ? .48 : .22)
        const x = across + (rand() - .5) * .23 - age * lateral
        const pos = new Vector3(x, race.ride.contact[i] + .072, -along + age * race.speed + .15).applyMatrix4(base)
        const velocity = new Vector3(side * (.68 + rand() * 3.19) - lateral * .32,
          1.01 + rand() * (haze ? 2.39 : 3.74), -race.speed * (.03 + .21 * rand())).applyMatrix3(rotation)
        const p = {
          ...pos, velocity, age: 0, duration: haze ? dry ? 1.43 : .65 : .47,
          textured: haze, color: dry ? haze ? dust : dirt : haze ? spray : mud,
          size: haze ? .495 + .677 * rand() : .019 + .046 * rand(),
          density: haze ? (dry ? .224 : .136) : .691,
          spread: haze ? 3.39 + rand() * 2.54 : .007,
          aspect: haze ? 1.28 : .568, rotation: rand() * 6.28, spin: rand() * 6 - 3,
        }
        advance(p, age)
        particles.push(p)
      }
    }
    return particles
  }
}
