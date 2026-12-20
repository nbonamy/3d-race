import { clamp } from './race.js'
export const lensCapacity = 48

// Small beads cling until the airflow pulls them away from the optical centre.
export function lens(random = Math.random) {
  let drops = [],
    carry = 0
  return (scene, speed, dt, visible) => {
    if (!visible) {
      drops = []
      carry = 0
      scene.setLensDrops?.([])
      return
    }
    const airflow = clamp(speed / 55, 0, 1)
    carry += dt * (8 + 23 * airflow)
    while (carry >= 1) {
      carry--
      const x = random(),
        y = random()
      if (drops.length >= lensCapacity || (Math.abs(x - 0.5) < 0.2 && y > 0.133 && y < 0.71)) continue
      const size = 0.005 + 0.031 * random() ** 3
      drops.push({
        x,
        y,
        size,
        aspect: 0.78 + random() * 0.42,
        age: 0,
        lifetime: 0.48 + 1.36 * random(),
        opacity: 0,
      })
    }
    for (const d of drops) {
      d.age += dt
      const slip = Math.max(0, d.age / d.lifetime - 0.62) ** 2 * airflow
      d.x += (d.x - 0.5) * slip * dt * 7
      d.y += ((d.y - 0.56) * slip * 5 - d.size * 0.48) * dt
      d.opacity = 0.58 * clamp(d.age * 16, 0, 1) * clamp((d.lifetime - d.age) * 3.2, 0, 1)
    }
    drops = drops.filter((d) => d.age < d.lifetime && d.x > 0 && d.x < 1 && d.y > 0 && d.y < 1)
    scene.setLensDrops?.(drops)
  }
}
