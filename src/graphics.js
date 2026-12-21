const presets = {
  high: { mode: 'auto', ratio: 1.65, pixels: 2_350_000, motionBlur: true },
  medium: { mode: 'auto', ratio: 0.9, pixels: 1_280_000, motionBlur: true },
  low: { mode: 'basic', ratio: 0.75, pixels: 640_000, motionBlur: false },
}
const key = 'rainline:graphics'

export const graphicsPreset = (quality) => Object.hasOwn(presets, quality) ? presets[quality] : presets.high

// Basic draws directly to the canvas. Keep the signs, tree silhouettes and
// brake lights, but skip even the optional detail work in that single pass.
export function graphicsWorld(course, quality) {
  if (graphicsPreset(quality).mode !== 'basic') return course
  const { build, lighting, rendering } = course
  const { camera, haze, hemisphere, materials } = rendering
  const { cutout, led } = materials.types
  const textures = { cutout: course.textures.cutout }
  const surfaces = materials.surfaces.map(({ id, texture, projection, tileSize, emission }) => {
    if (texture) textures[texture] = course.textures[texture]
    return { id, texture, tileSize, emission, projection: projection === 'triplanar' ? 'xz' : projection }
  })
  return {
    build,
    textures,
    lighting: {
      sun: lighting.sun,
      exposure: lighting.exposure,
      skyTint: lighting.skyTint,
      background: haze.color,
    },
    rendering: {
      camera,
      haze,
      hemisphere,
      reflections: false,
      materials: { types: { cutout, led }, leds: materials.leds, surfaces },
    },
  }
}

export function readQuality() {
  try {
    const saved = localStorage.getItem(key)
    return Object.hasOwn(presets, saved) ? saved : 'high'
  } catch {
    return 'high'
  }
}

export function saveQuality(quality) {
  try {
    localStorage.setItem(key, quality)
  } catch {}
}

export function graphicsRatio(quality, width, height, density, photo = false) {
  const preset = graphicsPreset(quality)
  const pixels = Math.max(1, width * height)
  // Keep the existing high-quality photo export, but respect reduced settings.
  if (preset === presets.high && photo) return Math.min(2, Math.sqrt(6_100_000 / pixels))
  return Math.min(density, preset.ratio, Math.sqrt(preset.pixels / pixels))
}
