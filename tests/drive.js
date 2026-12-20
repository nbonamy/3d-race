import { readFile } from 'node:fs/promises'
import { PNG } from 'pngjs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { driveLap } from './lap.js'
import { formatTime } from '../src/race.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const args =
  process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
    : ['--enable-unsafe-swiftshader']
const browser = await chromium.launch({ args })
try {
  const page = await browser.newPage({ viewport: { width: 1140, height: 680 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.text().includes('shader failure')) errors.push(m.text())
  })
  // Replay real key transitions on a deterministic animation clock.
  await page.addInitScript(() => {
    let time = 0,
      queue = []
    window.stages = []
    new MutationObserver(() => {
      const meter = document.querySelector('#loading progress')
      if (meter && window.stages.at(-1) !== meter.value) window.stages.push(meter.value)
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['value'] })
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.tick = (ms = 100) => {
      time += ms
      const now = queue
      queue = []
      for (const fn of now) fn(time)
    }
  })
  const load = async () => {
    await page.goto(server.resolvedUrls.local[0])
    await page.waitForFunction(
      () => {
        window.tick()
        return !document.querySelector('#loading')
      },
      null,
      { polling: 20, timeout: 20000 },
    )
    const stages = await page.evaluate(() => window.stages)
    assert.ok(stages.length >= 8, 'loading should show real intermediate stages')
    assert.deepEqual(
      stages,
      [...stages].sort((a, b) => a - b),
    )
    assert.equal(stages.at(-1), 100)
    await page.evaluate(() => {
      for (let i = 0; i < 10; i++) window.tick()
    })
  }
  const shot = async (label) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + '/' + label + '.jpg', quality: 94 })
  }
  await load()
  await shot('grid')
  for (const view of ['wide', 'hood', 'chase']) {
    await page.keyboard.press('c')
    await page.evaluate(() => {
      for (let i = 0; i < 6; i++) window.tick()
    })
    await shot(view)
  }
  const records = []
  for (const open of [false, true]) {
    if (open) {
      await page.keyboard.press('v')
      await page.evaluate(() => window.tick())
      assert.equal(await page.textContent('#best'), formatTime(Infinity))
      await shot('formula')
    }
    const { inputs, race } = driveLap(open)
    records.push(formatTime(race.best))
    const held = new Set()
    for (let i = 0; i < inputs.length; i++) {
      const [gas, steer] = inputs[i]
      for (const [key, active] of Object.entries({
        ArrowUp: gas === 1,
        ArrowDown: gas === -1,
        ArrowLeft: steer === -1,
        ArrowRight: steer === 1,
      })) {
        if (active === held.has(key)) continue
        if (active) {
          await page.keyboard.down(key)
          held.add(key)
        } else {
          await page.keyboard.up(key)
          held.delete(key)
        }
      }
      await page.evaluate(() => window.tick())
      if ([55, 94, 186, 270, 352, 460, 522, 601, 710].includes(i))
        await shot((open ? 'formula' : 'corner') + i)
    }
    assert.equal(await page.textContent('#lap'), 'LAP 02')
    assert.equal(await page.textContent('#best'), formatTime(race.best))
    await shot(open ? 'finish-formula' : 'finish')
    for (const key of held) await page.keyboard.up(key)
    await page.keyboard.press('Escape')
    const time = await page.textContent('#time')
    await page.evaluate(() => window.tick())
    assert.equal(await page.textContent('#time'), time)
    await page.keyboard.press('Escape')
    await page.keyboard.press('r')
    await page.evaluate(() => window.tick())
    assert.equal(await page.textContent('#time'), '0:00.000')
  }
  await page.keyboard.press('p')
  await page.mouse.move(550, 340)
  await page.mouse.down()
  await page.mouse.move(838, 330, { steps: 10 })
  await page.mouse.up()
  await page.evaluate(() => {
    for (let i = 0; i < 10; i++) window.tick()
  })
  await shot('photo')
  const download = page.waitForEvent('download')
  await page.evaluate(() => document.querySelector('#save').click())
  const photo = await download
  assert.equal(photo.suggestedFilename(), 'Rainline.png')
  const { width, height, data } = PNG.sync.read(await readFile(await photo.path()))
  assert.deepEqual([width, height], [2280, 1360])
  assert.ok(new Set(data).size > 80, 'the saved canvas contains a rendered photo')
  if (process.env.SHOTS) await photo.saveAs(process.env.SHOTS + '/Rainline.png')
  await page.keyboard.press('p')
  await page.evaluate(() => window.tick())
  assert.equal(await page.locator('canvas').evaluate((c) => c.width), 1140)
  await page.setViewportSize({ width: 390, height: 844 })
  await load()
  assert.equal(await page.textContent('#best'), records[0])
  await shot('mobile')
  await page.evaluate(() => {
    document.querySelector('#car').click()
    window.tick()
  })
  assert.equal(await page.textContent('#best'), records[1])
  const pedal = await page.locator('[data-key="ArrowUp"]').boundingBox()
  await page.mouse.move(pedal.x + 5, pedal.y + 5)
  await page.mouse.down()
  await page.evaluate(() => {
    for (let i = 0; i < 20; i++) window.tick()
  })
  await page.mouse.up()
  assert.ok(Number(await page.textContent('#speed')) > 60)
  await shot('mobile-drive')
  // A device without floating point color buffers uses the engine's basic mode.
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const getExtension = proto.getExtension
    proto.getExtension = function (name) {
      return name === 'EXT_color_buffer_float' ? null : getExtension.call(this, name)
    }
  })
  await load()
  await page.keyboard.down('ArrowUp')
  await page.evaluate(() => {
    for (let i = 0; i < 15; i++) window.tick()
  })
  await page.keyboard.up('ArrowUp')
  assert.ok(Number(await page.textContent('#speed')) > 30)
  await shot('basic')
  assert.deepEqual(errors, [])
  console.log(
    'Verified loading progress, both keyboard laps, pause, restart, photo download, on-screen accelerator, saved bests and basic mode',
    records,
  )
} finally {
  await browser.close()
  await server.close()
}
