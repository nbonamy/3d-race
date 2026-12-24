// Run after the production build. Exercise the real key handlers, cameras,
// UI, timers and WebGL without publishing test times to the arcade.
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { formatTime } from '../src/race.js'
import { rallyStages } from '../src/track.js'
import { stubAnalytics, activity } from './analytics.js'

// Math functions differ by a few ulps between JS runtimes. Over a stage
// identical keys can then carry the car off the road. Record on the same
// platform, with the offline driver in its own copy of the simulation.
const bundle = await build({
  configFile: false, publicDir: false, logLevel: 'error',
  build: { write: false, lib: { entry: 'tools/rally-driver.js', name: 'rallyTest', formats: ['iife'] } },
})
const controller = [bundle].flat()[0].output[0].code
const stages = rallyStages.filter(s => !process.argv[2] || s.id === process.argv[2])
assert.ok(stages.length, 'Unknown rally stage')
const car = process.argv[3] ?? 'yaris'
const server = await preview({
  build: { outDir: process.env.RALLY_BUILD_DIR ?? 'dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL,
  args: process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu', '--mute-audio']
    : ['--enable-unsafe-swiftshader', '--mute-audio'],
})
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  await stubAnalytics(page)
  page.on('pageerror', e => errors.push(e.message))
  page.on('response', r => { if (!r.ok() && r.status() >= 400) errors.push(r.url()) })
  page.on('console', m => { if (m.type() === 'error' || m.text().includes('shader failure')) errors.push(m.text()) })
  await page.route('**/api/client.js*', r => r.fulfill({
    contentType: 'text/javascript', body: 'export function arcade() { return { name: "ACE" } }',
  }))
  await page.addInitScript(() => {
    localStorage.setItem('rainline:graphics', 'low')
    window.spoken = 0
    if (window.speechSynthesis) window.speechSynthesis.speak = () => window.spoken++
    let time = 0, queue = []
    const held = new Set()
    window.requestAnimationFrame = fn => queue.push(fn)
    window.tick = () => {
      time += 50
      const now = queue
      queue = []
      for (const fn of now) fn(time)
    }
    function key(code, active) {
      if (held.has(code) === active) return
      const event = new KeyboardEvent(active ? 'keydown' : 'keyup', { code, bubbles: true })
      Object.defineProperty(event, 'timeStamp', { value: time })
      if (active) held.add(code)
      else held.delete(code)
      window.dispatchEvent(event)
    }
    window.drive = ([gas, steer, lever = false]) => {
      key('ArrowUp', gas === 1)
      key('ArrowDown', gas === -1)
      key('ArrowLeft', steer === -1)
      key('ArrowRight', steer === 1)
      key('ShiftLeft', lever)
      window.tick()
    }
  })
  const tick = n => page.evaluate(n => { for (let i = 0; i < n; i++) window.tick() }, n)
  for (const stage of stages) for (const weather of ['sunny', 'rain']) {
    await page.goto(server.resolvedUrls.local[0] + '?circuit=monaco&car=formula&weather=' + weather)
    const field = name => page.inputValue('#setup input[name="' + name + '"]:checked')
    const choose = id => page.evaluate(id => document.querySelector(id).click(), id)
    await choose('#circuit-tab-2')
    assert.equal(await field('car'), 'formula')
    const tracks = page.locator('#circuits [role=tabpanel]:visible .circuit-tracks')
    assert.ok(await tracks.evaluate(list => list.scrollHeight <= list.clientHeight + 1))
    await choose('#circuits input[value="' + stage.id + '"]')
    assert.ok(await page.isVisible('#heightCredit'))
    assert.equal(await page.textContent('#heightCredit'), stage.heightCredit)
    assert.ok((await page.textContent('#rallyInfo')).includes(stage.country))
    assert.ok(await page.isHidden('#rallyInfo .lever-tip'))
    await choose('#cars input[value="gt"]')
    assert.equal(await field('circuit'), stage.id)
    assert.ok(await page.isVisible('#heightCredit'))
    await choose('#circuit-tab-0')
    assert.equal(await field('circuit'), 'monaco')
    assert.ok(await page.isHidden('#heightCredit'))
    assert.equal(await field('car'), 'gt')
    await choose('#cars input[value="' + car + '"]')
    assert.equal(await field('circuit'), 'monaco')
    await choose('#circuit-tab-2')
    assert.equal(await field('circuit'), stage.id)
    assert.equal(await field('car'), car)
    assert.ok(await page.locator('#cars input:checked').evaluate(input => {
      const row = input.parentElement.getBoundingClientRect()
      const box = input.closest('.options').getBoundingClientRect()
      return row.top >= box.top - 1 && row.bottom <= box.bottom + 1
    }), 'selected rally car is scrolled out of view')
    await page.evaluate(async () => {
      for (const image of document.querySelectorAll('#setup .poster')) {
        const img = new Image()
        img.src = getComputedStyle(image).backgroundImage.slice(5, -2)
        await img.decode()
      }
    })
    await choose('#start')
    await page.waitForFunction(() => {
      window.tick()
      return !document.querySelector('#loading') && document.body.classList.contains('driving')
    }, null, { polling: 20, timeout: 50000 })
    assert.match(await page.getAttribute('#view', 'title'), /Chase/)
    assert.equal(await page.getAttribute('body', 'data-track'), stage.id)
    assert.equal(await page.getAttribute('body', 'data-weather'), weather)
    // The stage countdown holds the car still, but the driver controls the revs.
    const revs = () => page.evaluate(() => [...document.querySelectorAll('#ticks path')].filter(t => t.style.opacity === '1').length)
    const idle = await revs()
    await page.evaluate(() => window.drive([1, 0]))
    assert.ok(await revs() > idle)
    assert.equal(await page.textContent('#speed'), '0')
    assert.deepEqual(await activity(page), [])
    await page.evaluate(() => window.drive([0, 0]))
    assert.equal(await revs(), idle)
    await page.keyboard.press('m')
    await tick(64)
    const attempt = { mode: 'rally', multiplayer: false }
    assert.deepEqual(await activity(page), [attempt])
    await page.evaluate(() => {
      for (let i = 0; i < 44; i++) window.drive([1, 0])
      window.drive([1, -1, true])
      window.drive([1, -1, true])
    })
    assert.ok(await page.isVisible('#rallyStatus'))
    assert.ok(await page.isVisible('#pace'))
    assert.equal(await page.locator('#pace .pace-cue:visible').count(), stage.id === 'argentiera' ? 2 : 1)
    const progress = await page.getAttribute('#done', 'stroke-dasharray')
    await page.keyboard.press('z')
    await tick(4)
    assert.ok(await page.isHidden('#rallyStatus'))
    assert.equal(await page.textContent('#speed'), '0')
    assert.equal(await page.getAttribute('#done', 'stroke-dasharray'), progress)
    assert.ok(await page.isVisible('#pace'))
    assert.equal(await page.textContent('#sectorLabel'), 'Sector splits')
    // Keep engine audio on for the full stage. Notes must still be silent.
    await page.keyboard.press('m')
    assert.equal(await page.getAttribute('#sound', 'aria-pressed'), 'true')
    await page.evaluate(() => window.drive([0, 0]))
    for (const mode of ['Off', 'On']) {
      await page.keyboard.press('n')
      await tick(1)
      assert.equal(await page.textContent('#paceOption b'), mode)
      assert.equal(await page.getAttribute('#paceOption', 'aria-pressed'), String(mode === 'On'))
      assert.equal(await page.isHidden('#pace'), mode === 'Off')
    }
    await page.keyboard.press('MetaRight')
    await tick(5)
    await page.keyboard.press('r')
    assert.equal(await page.textContent('#checkpointLabel'), 'Practice')
    await tick(4)
    await page.keyboard.press('Shift+r')
    await tick(1)
    assert.ok(await page.isHidden('#checkpoint'))
    assert.match(await page.textContent('#signalText'), /Stage starts in 3/)
    assert.deepEqual(await activity(page), [attempt, 'quit', attempt, 'quit'])
    if (await page.getAttribute('#guide', 'aria-pressed') !== 'true') await page.keyboard.press('l')
    assert.equal(await page.getAttribute('#guide', 'aria-pressed'), 'true')
    await tick(60)
    assert.equal(await page.textContent('#time'), '0:00.000')
    await page.addScriptTag({ content: controller })
    const { inputs, last, clean, margin } = await page.evaluate(([sunny, id, car]) => {
      const { inputs, race, clean, margin } = window.rallyTest.driveStage(sunny, 6, id, car)
      return { inputs, last: race.last, clean, margin }
    }, [weather === 'sunny', stage.id, car])
    assert.ok(clean, JSON.stringify({ stage: stage.id, weather, margin }))
    let warned = false, braking = false, jumped = false, hairpin = false
    for (let i = 0; i < inputs.length; i += 32) {
      const flags = await page.evaluate(inputs => {
        const values = new Set()
        for (const input of inputs) {
          window.drive(input)
          values.add(document.querySelector('#braking').textContent)
          const cues = document.querySelectorAll('#pace:not([hidden]) .pace-cue:not([hidden])')
          if (cues.length > 2) throw Error('More than two pace notes on screen')
          if (cues.length) values.add(cues[0].getAttribute('aria-label'))
        }
        return [...values]
      }, inputs.slice(i, i + 32))
      warned ||= flags.some(value => value.startsWith('Brake in'))
      braking ||= flags.includes('Brake')
      jumped ||= flags.some(value => /\bjump\b/i.test(value))
      hairpin ||= flags.some(value => value.startsWith('Hairpin'))
      if (i === 2304) await page.keyboard.press('MetaLeft')
      if (errors.length) assert.deepEqual(errors, [])
    }
    await tick(39)
    assert.equal(await page.textContent('#lap'), '0 M')
    assert.ok(warned && braking, JSON.stringify({ weather, warned, braking }))
    assert.equal(jumped, stage.id === 'ruuhimaki')
    assert.equal(hairpin, stage.id !== 'ruuhimaki')
    assert.ok(await page.isVisible('#finish'))
    assert.ok(await page.isHidden('#pace'))
    assert.equal(await page.evaluate(() => window.spoken), 0)
    assert.equal(await page.textContent('#finishTime'), formatTime(last))
    assert.deepEqual(await activity(page), [attempt, 'quit', attempt, 'quit', attempt, 'finish'])
    assert.match(await page.textContent('#finishSectors'), /S1.*S2.*S3/)
    assert.ok(await page.isHidden('#checkpoint'))
    await page.keyboard.press('r')
    await tick(1)
    assert.equal(await page.textContent('#best'), formatTime(last))
    assert.deepEqual(errors, [])
    console.log(weather, stage.name, 'completed from keyboard input in', formatTime(last),
      'with', margin.toFixed(2), 'm inside the road')
  }
} finally {
  await browser.close()
  await server.close()
}
