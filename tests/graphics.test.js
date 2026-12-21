import test from 'node:test'
import assert from 'node:assert/strict'
import { graphicsRatio, graphicsPreset, graphicsWorld } from '../src/graphics.js'
import { world } from '../src/world.js'
import { selectCircuit } from '../src/track.js'

test('Low uses the basic renderer without shadows, reflections, weather effects or detailed finishes', () => {
  for (const id of ['brume', 'monaco', 'alpine']) {
    selectCircuit(id)
    const course = world([{ remote: true }], [], null, false)
    const low = graphicsWorld(course, 'low')
    const { rendering, textures } = low
    assert.equal(graphicsPreset('low').mode, 'basic')
    assert.equal(rendering.reflections, false)
    assert.equal(low.sky, undefined)
    assert.equal(low.environment, undefined)
    assert.equal(low.lighting.lamps, undefined)
    for (const effect of [
      'shadow', 'groundShadow', 'groundShadows', 'contacts', 'lighting',
      'sprites', 'lens', 'asphalt', 'occlusion', 'basicSky',
    ])
      assert.equal(rendering[effect], undefined, effect)
    assert.equal(rendering.materials.layers, undefined)
    assert.deepEqual(rendering.materials.types, { cutout: 25, led: 28 })
    assert.deepEqual(rendering.materials.leds, course.rendering.materials.leds)
    assert.ok(rendering.materials.surfaces.every((s) => !s.relief && !s.reflection && s.projection !== 'triplanar'))
    assert.equal(textures.cutout, course.textures.cutout)
    for (const key of ['asphalt', 'asphaltWear', 'sprite', 'sky']) assert.equal(textures[key], undefined)
    for (const q of ['medium', 'high']) {
      assert.equal(graphicsPreset(q).mode, 'auto')
      assert.equal(graphicsWorld(course, q), course)
      assert.equal(course.rendering.shadow.size, 2048)
      assert.ok(course.rendering.groundShadows.length)
    }
  }
})

test('lower graphics settings reduce drawing-buffer work across screen sizes and photo mode', () => {
  for (const [width, height, density] of [[390, 844, 3], [1280, 720, 1], [1920, 1080, 2], [3840, 2160, 2]]) {
    for (const photo of [false, true]) {
      const ratios = ['low', 'medium', 'high'].map((q) => graphicsRatio(q, width, height, density, photo))
      assert.ok(ratios[0] < ratios[1] && ratios[1] < ratios[2])
      const pixels = (ratio) => Math.floor(width * ratio) * Math.floor(height * ratio)
      assert.ok(pixels(ratios[0]) <= 640_000)
      assert.ok(pixels(ratios[1]) <= 1_280_000)
    }
  }
  assert.equal(graphicsPreset('low').motionBlur, false)
})

test('high quality preserves the original race and photo resolution limits', () => {
  const width = 1920, height = 1080, density = 2
  assert.equal(graphicsRatio('high', width, height, density), Math.sqrt(2_350_000 / (width * height)))
  assert.equal(graphicsRatio('high', width, height, density, true), Math.sqrt(6_100_000 / (width * height)))
  assert.equal(graphicsPreset('toString'), graphicsPreset('high'))
  assert.equal(graphicsRatio('low', 800, 600, 0.5), 0.5)
})
