import test from 'node:test'
import assert from 'node:assert/strict'
import { graphicsRatio, graphicsPreset } from '../src/graphics.js'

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
