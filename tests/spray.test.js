import test from 'node:test'
import assert from 'node:assert/strict'
import { Matrix4, PerspectiveCamera } from 'three'
import { lens, lensCapacity } from '../src/lens.js'
import { capacity, spray } from '../src/spray.js'

function setup(reduced = false) {
  const update = spray(false, false, reduced)
  const transform = new Matrix4().makeTranslation(30, 2, 45)
  const camera = new PerspectiveCamera(45, 1.7)
  camera.position.set(30, 4, 51)
  const scene = {
    camera,
    setSprites(sprites) {
      this.sprites = sprites
    },
  }
  let time = 0
  function frame(dt, speed, started = true) {
    time += dt
    update(scene, transform, { speed, started }, dt, time)
    return scene.sprites
  }
  frame.reset = update.reset
  return frame
}

test('rain and tire spray fit the engine buffer from slow corners to full speed at uneven frame rates', () => {
  const frame = setup()
  const rain = frame(0, 0, false).length
  assert.ok(rain > 0)
  for (let i = 0; i < 80; i++) {
    const sprites = frame([1 / 30, 1 / 144, 0.15, 1 / 60][i % 4], i < 25 ? i : 76)
    assert.ok(sprites.length <= capacity)
    if (i > 25) assert.ok(sprites.some((p) => p.life > 0))
    for (const p of sprites) {
      assert.ok(Number.isFinite(p.x + p.y + p.z + p.rotation) && p.size > 0 && p.aspect > 0)
      assert.ok(p.opacity >= 0 && p.opacity <= 1)
    }
  }
  for (let i = 0; i < 4; i++) frame(0.1, 0)
  assert.ok(frame(0, 0).every((p) => !p.life))
})

test('Low keeps rain and tyre spray with fewer particles and reuses settled droplets', () => {
  const low = setup(true), high = setup()
  const rain = low(0, 0, false).length
  assert.ok(rain > 0 && rain < high(0, 0, false).length)
  const sample = low(.1, 60).filter(p => p.life > 0)
  assert.ok(sample.length > 0 && sample.length < high(.1, 60).filter(p => p.life > 0).length)
  const previous = new Set(sample)
  for (let i = 0; i < 3; i++) low(.15, 0)
  const next = low(.1, 60)
  assert.ok(next.some(p => previous.has(p)))
  assert.equal(new Set(next).size, next.length)
})

test('rewinding on Low clears the wake and keeps the reduced rain field', () => {
  const frame = setup(true)
  assert.ok(frame(.1, 60).some(p => p.life > 0))
  const falling = frame(0, 0).filter(p => !p.life)
  assert.ok(falling.length > 0)
  frame.reset()
  const rewound = frame(0, 0)
  assert.equal(rewound.length, falling.length)
  assert.ok(rewound.every((drop, i) => drop === falling[i]))
})

test('reset clears the wake and fractional emission while retaining rain', () => {
  const frame = setup()
  const wake = (...args) => frame(...args).filter((p) => p.life > 0)
  assert.equal(wake(0, 0, false).length, 0)
  const spray = wake(0.015, 4)
  assert.equal(spray.length, 4)
  assert.ok(spray[0].x < 30 && spray[1].x > 30)
  assert.equal(wake(0, 0, false).length, 0)
  assert.equal(wake(0.003, 4).length, 0)
})

test('rain streaks diverge left and right with forward speed', () => {
  const frame = setup()
  const drops = frame(0, 40).filter((p) => p.opacity > 0.2 && p.aspect < 0.4 && p.z < 48)
  assert.ok(drops.some((p) => p.x < 28 && p.rotation < -0.25))
  assert.ok(drops.some((p) => p.x > 32 && p.rotation > 0.25))
})

test('skip rain behind the camera and outside its horizontal field of view', () => {
  const rain = setup()(0, 0, false)
  assert.ok(rain.length > 100)
  for (const p of rain) {
    assert.ok(p.z < 51)
    assert.ok(Math.abs(p.x - 30) < (51 - p.z) * 0.71 + 0.2)
  }
})

test('camera droplets respect capacity, freeze with the clock and clear on entering photo mode', () => {
  let visible
  const scene = {
    setLensDrops(items) {
      visible = items
    },
  }
  const run = lens(() => 0.89)
  for (let i = 0; i < 50; i++) {
    run(scene, 76, 0.05, true)
    assert.ok(visible.length <= lensCapacity)
    for (const drop of visible) {
      assert.ok(drop.x >= 0 && drop.x <= 1 && drop.y >= 0 && drop.y <= 1)
      assert.ok(drop.opacity >= 0 && drop.opacity <= 1 && drop.size > 0)
    }
  }
  assert.ok(visible.length > 0)
  const frozen = structuredClone(visible)
  run(scene, 76, 0, true)
  assert.deepEqual(visible, frozen)
  run(scene, 76, 0, false)
  assert.deepEqual(visible, [])
  run(scene, 76, 0, true)
  assert.deepEqual(visible, [])
})
