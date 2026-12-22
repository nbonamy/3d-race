const presets = {
  high: { mode: 'auto', scene: 'full', ratio: 1.65, pixels: 2_350_000, motionBlur: true },
  medium: { mode: 'auto', scene: 'full', ratio: 0.9, pixels: 1_280_000, motionBlur: true },
  low: { mode: 'auto', scene: 'reduced', ratio: 0.75, pixels: 640_000, motionBlur: false },
}
const key = 'rainline:graphics'

export const graphicsPreset = (quality) => Object.hasOwn(presets, quality) ? presets[quality] : presets.high

// Keep the same sky, textures, finishes, lighting and colour pipeline.
// Low removes extra visibility/reflection passes, not the art direction.
export function graphicsWorld(course, quality) {
  if (graphicsPreset(quality).scene !== 'reduced') return course
  const { rendering } = course
  return {
    ...course,
    rendering: {
      ...rendering,
      shadow: false,
      groundShadow: undefined,
      groundShadows: undefined,
      contacts: undefined,
      occlusion: { strength: 0 },
      reflections: false,
      environmentReflections: false,
      mirrors: undefined,
      volumetrics: false,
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
