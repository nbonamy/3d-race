import { village } from './turini-village.js'
import { eventTexture, event } from './turini-event.js'
import { mountains } from './turini-land.js'
import { roadFurniture } from './turini-road.js'

export default {
  eventTexture,
  sky: 'monza',
  far: 12400,
  sun: (sunny) => (sunny ? [-0.58, 0.82, 0.74] : [-0.73, 0.083, 0.46]),
  sunlight: (sunny) => (sunny ? [2.49, 2.13, 1.62] : [1.32, 0.82, 0.59]),
  haze: (sunny) => ({
    color: sunny ? [0.43, 0.627, 0.82] : [0.157, 0.201, 0.287],
    density: sunny ? 0.00024 : 0.00051,
    sunGlow: 0.084,
  }),
  meadow: false,
  textures: {
    cutout: 'turini-trees.webp',
    cliff: 'granite.webp',
    masonry: 'turini-masonry.webp',
    canopy: 'turini-canopy.webp',
  },
  surfaces: [
    { id: 21, texture: 'canopy', projection: 'triplanar', tileSize: 9.4, roughness: 1 },
    { id: 22, texture: 'canopy', projection: 'triplanar', tileSize: 143, roughness: 1 },
    { id: 31, texture: 'masonry', relief: 0.009, roughness: 0.92 },
  ],
  build(b, sunny, rotors, map) {
    mountains(b, map)
    roadFurniture(b, map)
    village(b, map)
    event(b, map)
  },
}
