import test from 'node:test'
import assert from 'node:assert/strict'
import { graphicsProfile, graphicsPreset, graphicsWorld } from '../src/graphics.js'
import { world } from '../src/world.js'
import { existsSync } from 'node:fs'
import { courses, selectCircuit } from '../src/track.js'
import { sunMask, daylight } from '../src/daylight.js'
import { vehicle } from '../src/car.js'

test('multiplayer brake lights have their own material, separate from metallic bodywork', () => {
  const rival = vehicle('amg-gt3', { remote: true })
  const { materials } = world([rival], [], null).rendering
  const ids = [...Object.values(materials.types), ...materials.leds, ...materials.surfaces.map((s) => s.id)]
  assert.equal(new Set(ids).size, ids.length)
})

test('Low preserves the HDR scene design while removing shadow and reflection passes', () => {
  for (const id of ['brume', 'monaco', 'alpine', 'monza']) for (const sunny of [true, false]) {
    selectCircuit(id)
    const course = world([{ remote: true }], [], null, sunny)
    const low = graphicsWorld(course, 'low')
    const { rendering, textures } = low
    assert.equal(graphicsPreset('low').mode, 'auto')
    assert.notEqual(graphicsPreset('low').scene, graphicsPreset('medium').scene)
    assert.equal(graphicsPreset('medium').scene, graphicsPreset('high').scene)
    assert.equal(rendering.shadow, false)
    assert.equal(rendering.reflections, false)
    assert.equal(rendering.environmentReflections, false)
    assert.equal(rendering.occlusion.strength, 0)
    for (const effect of ['groundShadow', 'groundShadows', 'contacts', 'mirrors', 'cameraFeed', 'sunMask'])
      assert.equal(rendering[effect], undefined, effect)
    for (const key of ['build', 'sky', 'environment', 'lighting', 'atmosphere']) assert.equal(low[key], course[key], key)
    for (const key of ['camera', 'haze', 'hemisphere', 'lighting', 'materials', 'sprites', 'lens', 'asphalt'])
      assert.equal(rendering[key], course.rendering[key], key)
    assert.equal(textures, course.textures)
    for (const q of ['medium', 'high']) {
      assert.equal(graphicsPreset(q).mode, 'auto')
      assert.equal(graphicsWorld(course, q), course)
      assert.equal(course.rendering.shadow.size, 2048)
      assert.ok(course.rendering.groundShadows.length)
    }
  }
})

test('graphics profiles preserve each preset’s density and pixel limits for the engine', () => {
  for (const [quality, maxDpr, maxPixels] of [
    ['low', 0.75, 640_000],
    ['medium', 0.9, 1_280_000],
    ['high', 1.65, 2_350_000],
  ]) {
    assert.deepEqual(graphicsProfile(quality, 1920, 1080), { maxDpr, maxPixels })
    if (quality !== 'high') assert.deepEqual(graphicsProfile(quality, 1920, 1080, true), { maxDpr, maxPixels })
  }
  assert.equal(graphicsPreset('low').motionBlur, false)
  assert.equal(graphicsPreset('toString'), graphicsPreset('high'))
})

test('high quality photos still supersample 1× displays up to 6.1 megapixels', () => {
  assert.equal(graphicsProfile('high', 1280, 720, true), 2)
  assert.equal(graphicsProfile('high', 1920, 1080, true), Math.sqrt(6_100_000 / (1920 * 1080)))
})

test('daylight maps cover the entire route and mountain haze follows elevation', () => {
  for (const track of courses) {
    for (const sunny of [true, false]) {
      const field = sunMask(track, sunny)
      if (track.night || (!track.stage && !sunny)) {
        assert.equal(field, undefined, track.id)
        continue
      }
      assert.ok(existsSync(new URL('../public/' + field.texture, import.meta.url)), track.id)
      const { origin: [x0, z0], size: [width, depth] } = field.field
      for (const { x, z } of track.route.getSpacedPoints(100)) {
        assert.ok(x > x0 && x < x0 + width && z > z0 && z < z0 + depth, track.id)
      }
      if (track.stage) assert.ok(daylight(track, null, sunny).haze.height.falloff > 0, track.id)
    }
  }
})
