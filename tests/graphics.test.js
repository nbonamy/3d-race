import test from 'node:test'
import assert from 'node:assert/strict'
import { graphicsRatio, graphicsPreset, graphicsWorld } from '../src/graphics.js'
import { world } from '../src/world.js'
import { selectCircuit } from '../src/track.js'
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
    for (const effect of ['groundShadow', 'groundShadows', 'contacts', 'mirrors'])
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
