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

// A single long frame (for example a shader compiling) shouldn't blur the
// next corner. React to sustained pressure, then recover much more slowly
// to avoid reallocating the render targets every time the view changes.
export function adaptiveResolution() {
  const scales = [1, .87, .76]
  let level = 0, elapsed = 0, frames = 0, late = 0, stable = 0
  return {
    get scale() { return scales[level] },
    update(dt) {
      if (!dt) {
        elapsed = frames = late = stable = 0
        return false
      }
      elapsed += Math.min(dt, .05)
      frames++
      if (dt > .022) late++
      if (elapsed < 1.5) return false
      const previous = level
      const fps = frames / elapsed
      if (fps < 53 || late > .15 * frames) {
        level = Math.min(scales.length - 1, level + (fps < 42 ? 2 : 1))
        stable = 0
      } else {
        stable = fps >= 58 && late <= .025 * frames ? stable + elapsed : 0
        if (stable >= 15) {
          level = Math.max(0, level - 1)
          stable = 0
        }
      }
      elapsed = frames = late = 0
      return previous !== level
    },
  }
}

export function graphicsRatio(quality, width, height, density, photo = false, scale = 1) {
  const preset = graphicsPreset(quality)
  const pixels = Math.max(1, width * height)
  // Keep the existing high-quality photo export, but respect reduced settings.
  if (preset === presets.high && photo) return Math.min(2, Math.sqrt(6_100_000 / pixels))
  const ratio = Math.min(density, preset.ratio, Math.sqrt(preset.pixels / pixels))
  if (preset === presets.high || photo || scale === 1) return ratio
  const minimum = preset === presets.medium ? 640_000 : 420_000
  return Math.min(ratio, Math.max(ratio * scale, Math.sqrt(minimum / pixels)))
}
