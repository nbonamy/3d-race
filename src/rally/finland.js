import { rallyEvent } from './event.js'
import { ground } from './terrain.js'
import { forest } from './forest.js'

export function finland(b, sunny) {
  const terrain = ground(b, sunny)
  forest(b)
  rallyEvent(b)
  return terrain
}

export const gravelSurfaces = sunny => [
  { id: 20, texture: 'gravel', roughness: sunny ? .911 : .68, relief: .013, reflection: sunny ? 0 : .029 },
  { id: 22, texture: 'signs', roughness: .769 },
  { id: 21, texture: 'meadow', projection: 'xz', tileSize: 5.86, roughness: 1, relief: .014 },
  { id: 23, texture: 'cliff', projection: 'triplanar', tileSize: 4.12, roughness: .88, relief: .029 },
]
