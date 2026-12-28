// Exercise the built game. Watch context creation without asking an unused
// canvas for a context ourselves, which would lock it to the wrong backend.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { PNG } from 'pngjs'
import { preview } from 'vite'
import { stubAnalytics } from './analytics.js'

const server = await preview({
  build: { outDir: process.env.DRIVE_BUILD_DIR ?? 'dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
const browser = await chromium.launch({
  args: process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
    : ['--enable-unsafe-swiftshader'],
})
const errors = []
const viewport = { width: 900, height: 540 }
const canvas = 'body > canvas'

async function start(scenario) {
  const page = await browser.newPage({ viewport, hasTouch: true })
  await stubAnalytics(page)
  await page.route('**/api/client.js*', r => r.fulfill({
    contentType: 'text/javascript', body: 'export const arcade = () => ({ name: "" })',
  }))
  page.on('pageerror', e => errors.push(e.message))
  page.on('console', m => {
    if (m.type() === 'error' || m.text().includes('shader failure')) errors.push(m.text())
  })
  await page.addInitScript(scenario => {
    const getContext = HTMLCanvasElement.prototype.getContext
    const contexts = new WeakMap()
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      const context = getContext.call(this, kind, ...args)
      if (context) contexts.set(this, kind)
      return context
    }
    window.activeRenderer = () => contexts.get(document.querySelector('body > canvas'))
    if (scenario === 'missing') Object.defineProperty(navigator, 'gpu', { value: undefined })
    if (scenario === 'unavailable') Object.defineProperty(navigator, 'gpu', { value: { requestAdapter: async () => null } })
    if (window.GPUAdapter) {
      const request = GPUAdapter.prototype.requestDevice
      GPUAdapter.prototype.requestDevice = async function (...args) {
        const device = await request.apply(this, args)
        window.activeDevice = device
        return device
      }
    }
  }, scenario)
  const url = new URL(server.resolvedUrls.local[0])
  url.search = '?car=amg-gt3&circuit=brume&weather=rain&view=cockpit'
  if (scenario === 'override') url.search += '&webgl2'
  await page.goto(url.href)
  if (scenario === 'low') await page.selectOption('#setupQuality', 'low')
  await page.tap('#start')
  await page.waitForSelector('#loading', { state: 'detached' })
  assert.match(await page.getAttribute('#view', 'title'), /Cockpit$/)
  return page
}

async function check(page, backend) {
  await page.waitForSelector('canvas[aria-busy]', { state: 'detached' })
  assert.equal(await page.locator(canvas).count(), 1)
  assert.equal(await page.evaluate(() => activeRenderer()), backend)
  assert.match(await page.getAttribute(canvas, 'aria-label'), /Brume/)
  assert.deepEqual(errors, [])
}

async function photo(page) {
  const download = page.waitForEvent('download')
  await page.tap('#save')
  const image = PNG.sync.read(await readFile(await (await download).path()))
  assert.deepEqual([image.width, image.height], [2 * viewport.width, 2 * viewport.height])
  assert.ok(new Set(image.data).size > 80, 'the full-resolution photo has image content')
}

try {
  const page = await start('default')
  const supported = await page.evaluate(async () => !!(await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })))
  const preferred = supported ? 'webgpu' : 'webgl2'
  await check(page, preferred)
  await page.waitForFunction(() => document.querySelector('#time').textContent !== '0:00.000')
  const pedal = await page.locator('[data-key="ArrowDown"]').boundingBox()
  const touch = await page.context().newCDPSession(page)
  const speed = () => page.locator('#speed').evaluate(el => Number(el.textContent))
  const before = await speed()
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: pedal.x + 12, y: pedal.y + 12 }],
  })
  await page.waitForFunction(speed => Number(document.querySelector('#speed').textContent) < speed - 10, before)
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await touch.detach()
  await page.keyboard.press('Escape')
  const paused = await page.textContent('#time')
  for (const [quality, backend] of [['medium', preferred], ['low', 'webgl2'], ['high', preferred]]) {
    await page.selectOption('#pauseQuality', quality)
    await check(page, backend)
    assert.equal(await page.inputValue('#setupQuality'), quality)
    assert.equal(await page.textContent('#time'), paused)
  }
  await page.selectOption('#pauseResolution', '0.5')
  await page.tap('#resume')
  await page.tap('#photo')
  if (supported) {
    await photo(page)
    await check(page, 'webgpu')
    await page.evaluate(() => activeDevice.destroy())
    await page.waitForFunction(() => activeRenderer() === 'webgl2')
    await check(page, 'webgl2')
  }
  await page.mouse.move(350, 240)
  await page.mouse.down()
  assert.ok(await page.locator(canvas).evaluate(c => c.hasPointerCapture(1)))
  await page.mouse.move(440, 265)
  await page.mouse.up()
  await page.mouse.wheel(0, 100)
  await photo(page)
  await page.tap('#back')
  await page.waitForFunction(t => document.querySelector('#time').textContent !== t, paused)
  await page.close()
  console.log('Default', preferred, 'with touch, quality switching, photo capture and recovery')
  for (const name of ['low', 'override', 'missing', 'unavailable']) {
    const fallback = await start(name)
    await check(fallback, 'webgl2')
    assert.equal(await fallback.evaluate(() => !!window.activeDevice), false)
    if (name === 'low') {
      await fallback.keyboard.press('Escape')
      await fallback.selectOption('#pauseQuality', 'high')
      await check(fallback, preferred)
    }
    await fallback.close()
    console.log(name, 'started in WebGL 2')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
