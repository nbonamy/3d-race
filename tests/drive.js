import { readFile } from 'node:fs/promises'
import { PNG } from 'pngjs'
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { createGuide } from '../src/guide.js'
import { selectCircuit, tunnel } from '../src/track.js'
import { createKerbSound } from '../src/sound.js'
import { driveLap, inputStepMs } from './lap.js'
import { formatTime } from '../src/race.js'
import { stubAnalytics, activity } from './analytics.js'

const server = await preview({
  build: { outDir: process.env.DRIVE_BUILD_DIR ?? 'dist' },
  preview: { host: '127.0.0.1', port: 0 },
})
const args =
  process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
    : ['--enable-unsafe-swiftshader']
const browser = await chromium.launch({ args, channel: process.env.PLAYWRIGHT_CHANNEL })
try {
  const page = await browser.newPage({ viewport: { width: 1140, height: 680 } })
  await stubAnalytics(page)
  // Keep the smoke suite independent of the optional local arcade server.
  await page.route('**/api/client.js*', (route) =>
    route.fulfill({
      contentType: 'text/javascript',
      body: "export function arcade() { return { name: 'ACE', save: async () => ({ id: 1, rank: 1, personalRank: 1 }) } }",
    }),
  )
  // Render the actual Web Audio graph in isolation so engine noise cannot
  // mask the stereo position or pulse rate of a single kerb strike.
  await page.addScriptTag({ content: createKerbSound.toString() })
  const sound = await page.evaluate(async () => {
    async function render(speed, contact) {
      const ctx = new OfflineAudioContext(2, 48000, 48000)
      window.createKerbSound(ctx, ctx.destination)(speed, contact)
      const buffer = await ctx.startRendering()
      const rms = (data) => Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length)
      const left = buffer.getChannelData(0),
        right = buffer.getChannelData(1)
      let pulses = 0,
        last = -1000
      for (let i = 24000; i < left.length; i++) {
        if (Math.abs(left[i] + right[i]) > 0.37 && i - last > 480) pulses++
        if (Math.abs(left[i] + right[i]) > 0.37) last = i
      }
      return [rms(left), rms(right), pulses]
    }
    const left = [1, 0, 0, 0]
    return {
      slow: await render(15, left),
      fast: await render(30, [0, 0, 0, 1]),
      stopped: await render(0, left),
      clear: await render(40, [0, 0, 0, 0]),
    }
  })
  assert.deepEqual(sound.stopped, [0, 0, 0])
  assert.deepEqual(sound.clear, [0, 0, 0])
  assert.ok(sound.slow[0] > 2 * sound.slow[1] && sound.fast[1] > 2 * sound.fast[0])
  assert.ok(Math.abs(sound.slow[2] - 12) <= 1 && Math.abs(sound.fast[2] - 24) <= 1, JSON.stringify(sound))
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
  const waitForGrid = async () => {
    await page.waitForFunction(
      () => {
        window.tick()
        return !document.querySelector('#loading')
      },
      null,
      { polling: 20, timeout: 20000 },
    )
    const stages = await page.evaluate(() => window.stages)
    // Cached textures can settle in the same mutation batch on subsequent races.
    for (const stage of [8, 18, 66, 90, 100])
      assert.ok(stages.includes(stage), 'Missing ' + stage + '% in ' + stages)
    assert.deepEqual(
      stages,
      [...stages].sort((a, b) => a - b),
    )
    assert.equal(stages.at(-1), 100)
    await page.evaluate(() => {
      for (let i = 0; i < 10; i++) window.tick()
    })
  }
  async function start(config = {}) {
    await page.evaluate((config) => {
      for (const [name, value] of Object.entries(config))
        document.querySelector('#setup input[name="' + name + '"][value="' + value + '"]').click()
      window.stages = []
      document.querySelector('#start').click()
    }, config)
    await waitForGrid()
  }
  // Cycling cars reloads the grid with just the selected model and materials.
  async function nextCar(name, touch = false) {
    await page.evaluate(() => { window.stages = [] })
    if (touch) await page.evaluate(() => document.querySelector('#car').click())
    else await page.keyboard.press('v')
    await waitForGrid()
    assert.equal(await page.textContent('#car'), name)
  }
  const load = async (config = {}) => {
    // The draw counts and resolution probes below inspect WebGL viewports.
    await page.goto(server.resolvedUrls.local[0] + '?webgl2')
    await page.waitForFunction(() => document.querySelector('#picker').open, null, { polling: 20 })
    assert.equal(await page.locator('#setup input:checked').count(), 3)
    assert.equal(await page.inputValue('#weather input:checked'), 'sunny')
    const games = page.getByRole('link', { name: 'Game selection' })
    assert.ok(await games.isVisible())
    assert.equal(await games.getAttribute('href'), await page.getAttribute('#selection', 'href'))
    assert.ok(await page.getByRole('tab', { name: /^Others\b/ }).isVisible())
    assert.ok(await page.locator('#start').evaluate(button => button.getBoundingClientRect().bottom <= innerHeight))
    await shot('setup-' + page.viewportSize().width)
    await start(config)
    assert.equal(await page.getAttribute('body', 'data-weather'), config.weather ?? 'sunny')
  }
  const shot = async (label) => {
    if (process.env.SHOTS)
      await page.screenshot({ path: process.env.SHOTS + '/' + label + '.jpg', quality: 94 })
  }
  // Both the main pass and the 4:1 rear feed draw the circuit. Only the main
  // pass follows the canvas aspect, rounded down to whole pixels.
  async function checkResolution(width, height, scale, capture = false) {
    const sizes = await page.locator('canvas').evaluate((canvas, capture) => {
      const gl = canvas.getContext('webgl2')
      const draw = gl.drawElements
      let largest = 0, viewport
      gl.drawElements = function (mode, count, ...rest) {
        if (count > largest) {
          const [, , w, h] = gl.getParameter(gl.VIEWPORT)
          if (Math.abs(w * canvas.height - h * canvas.width) <= Math.max(canvas.width, canvas.height)) {
            largest = count
            viewport = [w, h]
          }
        }
        return draw.call(this, mode, count, ...rest)
      }
      try {
        if (capture) document.querySelector('#save').click()
        else window.tick()
        return [[canvas.width, canvas.height], viewport, gl.getError()]
      } finally {
        delete gl.drawElements
      }
    }, capture)
    assert.deepEqual(sizes, [[width, height], [Math.floor(width * scale), Math.floor(height * scale)], 0])
  }
  // Measure the actual WebGL work. A smaller canvas alone still pays for
  // the reflection, shadow and post-processing passes on the full renderer.
  const frameDraws = async () => {
    await page.waitForFunction(() => !document.querySelector('canvas[aria-busy]'), null, { polling: 20 })
    return page.locator('canvas').evaluate((canvas) => {
      const gl = canvas.getContext('webgl2')
      window.tick()
      let draws = 0
      const methods = ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']
      for (const method of methods) {
        const draw = gl[method].bind(gl)
        gl[method] = (...args) => {
          draws++
          draw(...args)
        }
      }
      try {
        window.tick()
        if (gl.getError() !== gl.NO_ERROR) throw Error('WebGL error after changing graphics quality')
        return draws
      } finally {
        for (const method of methods) delete gl[method]
      }
    })
  }
  await load({ weather: 'rain' })
  assert.deepEqual(await activity(page), [])
  await shot('grid')
  assert.ok((await page.getAttribute('#view', 'title')).endsWith('TV Pod'))
  // The rolling approach is untimed. Wait for the crossing before testing a paused lap.
  assert.equal(await page.textContent('#time'), '0:00.000')
  assert.match(await page.textContent('#signalText'), /Rolling start/)
  await page.keyboard.press('MetaLeft')
  assert.ok(await page.isHidden('#checkpoint'))
  await page.keyboard.down('w')
  await page.evaluate(() => {
    for (let i = 0; i < 40 && document.querySelector('#time').textContent === '0:00.000'; i++) window.tick()
  })
  await page.keyboard.up('w')
  await page.evaluate(() => { for (let i = 0; i < 12; i++) window.tick() })
  await page.evaluate(() => { document.querySelector('#view').click(); window.tick() })
  assert.match(await page.getAttribute('#view', 'title'), /Cockpit$/)
  await shot('cockpit')
  await page.keyboard.press('c')
  await page.keyboard.press('p')
  assert.ok(await page.isHidden('#checkpoint'))
  const saved = await page.textContent('#time')
  const speed = await page.textContent('#speed')
  await page.keyboard.down('MetaLeft')
  await page.evaluate(() => window.tick())
  assert.ok(await page.isHidden('#checkpoint'))
  await page.keyboard.up('MetaLeft')
  assert.equal(await page.textContent('#checkpointTime'), saved)
  assert.equal(await page.textContent('#checkpointLabel'), 'Checkpoint')
  assert.ok(await page.isVisible('#checkpoint'))
  await page.keyboard.press('Meta+c')
  assert.equal(await page.textContent('#checkpointTime'), saved)
  assert.match(await page.getAttribute('#view', 'title'), /Chase$/)
  await page.keyboard.press('c')
  await page.keyboard.down('a')
  await page.evaluate(() => { for (let i = 0; i < 24; i++) window.tick() })
  const progress = await page.getAttribute('#done', 'stroke-dasharray')
  const recoveringAt = await page.textContent('#time')
  await page.keyboard.down('ArrowDown')
  await page.keyboard.press('z')
  await page.evaluate(() => { for (let i = 0; i < 8; i++) window.tick() })
  assert.equal(await page.textContent('#speed'), '0')
  assert.equal(await page.getAttribute('#done', 'stroke-dasharray'), progress)
  assert.notEqual(await page.textContent('#time'), recoveringAt)
  assert.equal(await page.textContent('#checkpointTime'), saved)
  assert.equal(await page.textContent('#checkpointLabel'), 'Checkpoint')
  assert.match(await page.getAttribute('#view', 'title'), /Wide$/)
  await page.keyboard.up('ArrowDown')
  await page.keyboard.up('a')
  assert.notEqual(await page.textContent('#time'), saved)
  for (const attempt of [1, 2]) {
    await page.keyboard.press('r')
    await page.evaluate(() => window.tick())
    assert.equal(await page.textContent('#time'), saved)
    assert.equal(await page.textContent('#speed'), speed)
    assert.ok((await page.getAttribute('#view', 'title')).endsWith('Chase'))
    assert.equal(await page.textContent('#checkpointLabel'), 'Practice')
    assert.ok(await page.isHidden('#signal'))
    await page.evaluate(() => window.tick())
    assert.notEqual(await page.textContent('#time'), saved, 'resume driving on retry ' + attempt)
  }
  await page.click('#savePoint')
  const replacement = await page.textContent('#time')
  assert.equal(await page.textContent('#checkpointTime'), replacement)
  await page.evaluate(() => window.tick())
  await page.click('#checkpoint')
  await page.evaluate(() => window.tick())
  assert.equal(await page.textContent('#time'), replacement)
  await page.keyboard.press('Escape')
  const lapTime = await page.textContent('#time')
  assert.notEqual(lapTime, '0:00.000')
  const high = await frameDraws()
  assert.ok(high > 1)
  await page.evaluate(() => { for (let i = 0; i < 20; i++) window.tick() })
  assert.equal(await frameDraws(), 0, 'a settled paused scene must stop drawing')
  assert.equal(await page.inputValue('#pauseResolution'), 'auto')
  for (const scale of [1, 0.85, 0.7, 0.5]) {
    await page.selectOption('#pauseResolution', String(scale))
    await checkResolution(1140, 680, scale)
    assert.equal(await page.inputValue('#setupResolution'), String(scale))
    assert.equal(await page.textContent('#time'), lapTime)
  }
  await page.selectOption('#pauseQuality', 'low')
  const low = await frameDraws()
  assert.ok(low > 0 && low < high, `expected fewer draws at Low (${low}) than High (${high})`)
  assert.equal(await page.inputValue('#setupQuality'), 'low')
  assert.equal(await page.locator('canvas').evaluate((c) => c.width), 855)
  await checkResolution(855, 510, 0.5)
  await page.selectOption('#pauseQuality', 'medium')
  assert.ok((await frameDraws()) > 1)
  await page.selectOption('#pauseQuality', 'low')
  assert.equal(await frameDraws(), low)
  assert.equal(await page.textContent('#time'), lapTime)
  await page.click('#restart')
  await page.evaluate(() => window.tick())
  assert.equal(await page.textContent('#time'), replacement)
  await page.keyboard.press('Shift+r')
  await page.evaluate(() => window.tick())
  assert.equal(await page.textContent('#time'), '0:00.000')
  assert.ok(await page.isHidden('#checkpoint'))
  assert.match(await page.textContent('#signalText'), /Rolling start/)
  console.log('Paused lap preserved. WebGL draws per rainy frame', { high, low })
  await page.reload()
  assert.equal(await page.inputValue('#setupQuality'), 'low')
  assert.equal(await page.inputValue('#setupResolution'), '0.5')
  await page.selectOption('#setupResolution', 'auto')
  await page.selectOption('#setupQuality', 'high')
  assert.equal(await page.inputValue('#pauseQuality'), 'high')
  await start({ weather: 'rain' })
  assert.equal(await page.locator('canvas').evaluate((c) => c.width), 1140)
  const guideOn = async () => (await page.getAttribute('#guide', 'aria-pressed')) === 'true'
  assert.equal(await guideOn(), false)
  await page.keyboard.press('l')
  await page.evaluate(() => window.tick())
  assert.equal(await guideOn(), true)
  await shot('grid-guide')
  for (const view of ['Cockpit', 'Chase', 'Wide', 'Hood', 'TV Pod']) {
    await page.keyboard.press('c')
    await page.evaluate(() => {
      for (let i = 0; i < 6; i++) window.tick()
    })
    assert.ok((await page.getAttribute('#view', 'title')).endsWith(view))
    await shot(view.toLowerCase().replace(' ', '-'))
  }
  const records = []
  async function saveRecord() {
    // The local arcade module loads asynchronously on the first finish.
    // Submitting an empty required field would move keyboard focus to it.
    await page.waitForFunction(() => document.querySelector('#signature').value === 'ACE', null, { polling: 20 })
    await page.evaluate(() => document.querySelector('#victory').requestSubmit())
  }
  async function lap(open, id = 'brume', sunny = false) {
    selectCircuit(id)
    const prefix = (sunny ? 'sunny-' : '') + (id === 'brume' ? '' : id + '-')
    const { inputs, race, distances } = driveLap(open, createGuide(sunny), sunny, true)
    // Reset after camera/setup checks so replay starts at the same approach pose.
    await page.keyboard.press('r')
    await page.evaluate(() => window.tick())
    const beforeLap = (await activity(page)).length
    let peak = 0
    const held = new Set()
    assert.equal(await guideOn(), true)
    let warned = false,
      braking = false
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
      const message = await page.evaluate((ms) => {
        window.tick(ms)
        return document.querySelector('#braking').textContent
      }, inputStepMs)
      if (i === Math.floor(inputs.length / 2)) {
        await page.keyboard.press('MetaRight')
        assert.ok(await page.isVisible('#checkpoint'))
      }
      if (sunny && id === 'monaco' && distances[i] > tunnel[0] && distances[i] < tunnel[1]) {
        const speed = Number(await page.textContent('#speed'))
        if (speed > 300 && peak <= 300) await shot('sunny-tunnel')
        peak = Math.max(peak, speed)
      }
      if (/^Brake in [0-9]+ m$/.test(message)) warned = true
      if (message === 'Brake' && warned) braking = true
      if ([55, 94, 186, 270, 352, 460, 522, 601, 710].includes(i))
        await shot(prefix + (open ? 'formula' : 'corner') + i)
    }
    if (sunny && id === 'monaco') {
      console.log('Monaco tunnel peak', peak, 'km/h')
      assert.ok(peak > 300)
    }
    assert.ok(braking, id + ' should count down to a braking point')
    // Node and Chromium can round a sub-millisecond physics difference to
    // adjacent clock ticks. Check the replay against the reference, then
    // require every in-game display to agree with the browser's exact time.
    assert.equal(await page.locator('#checkpoint').evaluate((button) => button.hidden), true)
    const best = await page.textContent('#best')
    const [minutes, seconds] = best.split(':').map(Number)
    assert.ok(Math.abs(minutes * 60 + seconds - race.best) < 0.001, id + ': ' + best + ' vs ' + race.best)
    records.push(best)
    if (race.finished) {
      assert.equal(await page.textContent('#finishTime'), best)
      assert.equal(await page.textContent('#lap'), '0 M')
      assert.equal(await page.locator('#runProgress').evaluate((p) => p.value), 1)
      assert.ok(await page.isVisible('#finish'))
      assert.ok(await page.isVisible('#signature'))
      await shot('downhill-finish')
      await saveRecord()
      for (const key of held) await page.keyboard.up(key)
      await page.keyboard.press('Escape')
      await page.evaluate(() => window.tick())
      assert.equal(await page.textContent('#time'), best)
      await page.evaluate(() => {
        document.querySelector('#restart').click()
        window.tick()
      })
      assert.equal(await page.textContent('#time'), '0:00.000')
      assert.equal(await page.textContent('#best'), best)
      assert.equal(await page.locator('#runProgress').evaluate((p) => p.value), 0)
      return
    }
    assert.equal(await page.textContent('#lap'), 'LAP 02')
    assert.deepEqual((await activity(page)).slice(beforeLap), [{ mode: 'time-trial', multiplayer: false }])
    await shot(prefix + (open ? 'finish-formula' : 'finish'))
    for (const key of held) await page.keyboard.up(key)
    await page.keyboard.press('Escape')
    await saveRecord()
    const time = await page.textContent('#time')
    await page.evaluate(() => document.querySelector('#guideOption').click())
    assert.equal(await guideOn(), false)
    assert.equal(await page.textContent('#guideOption b'), 'Off')
    await page.keyboard.press('l')
    assert.equal(await page.textContent('#guideOption b'), 'On')
    await page.evaluate(() => window.tick())
    assert.equal(await page.textContent('#time'), time)
    await page.keyboard.press('Escape')
    await page.keyboard.press('r')
    await page.evaluate(() => window.tick())
    assert.equal(await page.textContent('#time'), '0:00.000')
  }
  for (const open of [false, true]) {
    if (open) {
      await nextCar('Formula 53')
      assert.equal(await page.textContent('#best'), formatTime(Infinity))
      await shot('formula')
    }
    await lap(open)
  }
  await page.keyboard.press('Escape')
  await page.selectOption('#pauseResolution', '0.5')
  await page.evaluate(() => document.querySelector('#resume').click())
  await page.keyboard.press('Shift+p')
  await page.mouse.move(550, 340)
  await page.mouse.down()
  await page.mouse.move(838, 330, { steps: 10 })
  await page.mouse.up()
  await page.evaluate(() => {
    for (let i = 0; i < 10; i++) window.tick()
  })
  await shot('photo')
  await checkResolution(2280, 1360, 0.5)
  const download = page.waitForEvent('download')
  await checkResolution(2280, 1360, 1, true)
  const photo = await download
  assert.equal(photo.suggestedFilename(), 'Rainline.png')
  const { width, height, data } = PNG.sync.read(await readFile(await photo.path()))
  assert.deepEqual([width, height], [2280, 1360])
  assert.ok(new Set(data).size > 80, 'the saved canvas contains a rendered photo')
  if (process.env.SHOTS) await photo.saveAs(process.env.SHOTS + '/Rainline.png')
  await checkResolution(2280, 1360, 0.5)
  await page.keyboard.press('Shift+p')
  await checkResolution(1140, 680, 0.5)
  await page.keyboard.press('Escape')
  await page.selectOption('#pauseResolution', 'auto')
  await page.evaluate(() => document.querySelector('#resume').click())
  for (const id of ['monaco', 'monza']) {
    const open = id === 'monaco'
    if (open) await page.keyboard.press('t')
    else {
      await page.keyboard.press('Escape')
      await page.evaluate(() => document.querySelector('#tracks').click())
    }
    await shot('choose-' + id)
    assert.ok(await page.isHidden('#gameSelection'))
    await start({ circuit: id, car: open ? 'formula' : 'gt' })
    assert.equal(await page.textContent('#car'), open ? 'Formula 53' : 'GT 27')
    assert.equal(await page.textContent('#best'), formatTime(Infinity))
    assert.ok((await page.getAttribute('#view', 'title')).endsWith('TV Pod'))
    await shot(id)
    await lap(open, id)
    assert.ok((await page.getAttribute('#view', 'title')).endsWith('TV Pod'))
    await page.evaluate(() => document.querySelector('#course').click())
    const record = await page.textContent('#record')
    assert.equal(record, records.at(-1))
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.body.classList.contains('paused'), null, { polling: 20 })
  }
  // Swap on the same grid so markers with unchanged colours must also move.
  await nextCar('Formula 53')
  await shot('monza-formula-grid')
  await lap(true, 'monza')
  await page.keyboard.press('t')
  await start({ car: 'formula', circuit: 'monaco', weather: 'sunny' })
  await page.keyboard.press('n')
  await page.evaluate(() => window.tick())
  assert.ok(await page.isHidden('#pace'))
  assert.equal(await page.evaluate(() => localStorage.getItem('rainline:pace')), null)
  assert.equal(await page.getAttribute('body', 'data-weather'), 'sunny')
  assert.equal(await page.textContent('#best'), formatTime(Infinity))
  await lap(true, 'monaco', true)
  await page.keyboard.press('t')
  await start({ weather: 'random' })
  const weather = await page.getAttribute('body', 'data-weather')
  assert.ok(['sunny', 'rain'].includes(weather))
  await page.keyboard.press('r')
  await page.evaluate(() => window.tick())
  assert.equal(await page.getAttribute('body', 'data-weather'), weather)
  assert.equal(await page.textContent('#best'), weather === 'rain' ? records[2] : records.at(-1))
  await page.keyboard.press('t')
  for (const [id, label] of [['lemans', 'Le Mans'], ['nordschleife', 'Nürburgring'], ['chicago', 'Chicago']]) {
    const row = page.locator('#circuits label').filter({ has: page.locator('input[value="' + id + '"]') })
    await row.evaluate((el) => el.click())
    assert.equal(await row.evaluate((el) => el.querySelector('input').nextSibling.textContent), label)
    const image = await page.locator('#circuits .poster').evaluate(async (poster) => {
      const img = new Image()
      img.src = getComputedStyle(poster).backgroundImage.slice(5, -2)
      await img.decode()
      return new URL(img.src).pathname
    })
    assert.equal(image, '/setup/' + id + '.webp')
  }
  for (const [id, label] of [
    ['singapore', 'Clear'],
    ['alpine', 'Sunny'],
  ]) {
    await page.locator('#circuits input[value="' + id + '"]').evaluate((input) => input.click())
    assert.equal(await page.textContent('#dryLabel'), label)
    assert.equal(await page.isVisible('.nightIcon'), id === 'singapore')
    assert.equal(await page.isVisible('.dayIcon'), id !== 'singapore')
  }
  await start({ car: 'gt', circuit: 'alpine', weather: 'rain' })
  await lap(false, 'alpine')
  assert.deepEqual((await activity(page)).slice(-2), [{ mode: 'downhill', multiplayer: false }, 'finish'])
  await page.keyboard.press('t')
  await start({ car: 'gt', circuit: 'alpine', weather: 'rain' })
  assert.equal(await page.textContent('#best'), records.at(-1))
  assert.ok(!(await page.isVisible('#finish')))
  await page.keyboard.press('t')
  for (const [id, name] of [
    ['a526', 'Alpine A526'],
    ['a110', 'Alpine A110 Rally'],
    ['amg-gt3', 'Mercedes-AMG GT3'],
    ['gt3-rs', 'Porsche 911 GT3 RS'],
    ['tr010', 'Toyota TR010 Hybrid'],
  ]) {
    const poster = await page.evaluate(async (id) => {
      document.querySelector('#cars [value="' + id + '"]').click()
      const img = new Image()
      img.src = getComputedStyle(document.querySelector('#cars .poster')).backgroundImage.slice(5, -2)
      await img.decode()
      return new URL(img.src).pathname
    }, id)
    assert.equal(poster, '/setup/' + id + '.webp')
    await start({ circuit: 'monza', weather: 'rain' })
    assert.equal(await page.textContent('#car'), name)
    await page.keyboard.press('c')
    await page.keyboard.down('ArrowUp')
    await page.evaluate(() => { for (let i = 0; i < 29; i++) window.tick() })
    await page.keyboard.up('ArrowUp')
    assert.notEqual(await page.textContent('#time'), '0:00.000')
    const before = Number(await page.textContent('#speed'))
    assert.ok(before > 150, name + ' rolling start')
    const view = id === 'a526' ? 'Chase' : 'Cockpit'
    assert.ok((await page.getAttribute('#view', 'title')).endsWith(view))
    await shot(id + '-' + view.toLowerCase())
    await page.keyboard.down('ArrowDown')
    await page.evaluate(() => { for (let i = 0; i < 7; i++) window.tick() })
    await page.keyboard.up('ArrowDown')
    assert.ok(Number(await page.textContent('#speed')) < before - 20, name + ' braking')
    await shot(id + '-braking')
    if (id === 'a526') await lap(id, 'monza')
    await page.keyboard.press('t')
  }
  if (process.env.CIRCUIT) {
    const id = process.env.CIRCUIT
    await start({ car: 'formula', circuit: id, weather: 'sunny' })
    assert.equal(await page.getAttribute('body', 'data-track'), id)
    await lap(true, id, true)
    console.log(id, 'Formula 53 lap', records.at(-1))
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(server.resolvedUrls.local[0] + '?circuit=turini&car=a110&weather=sunny')
  await page.waitForSelector('#picker[open]')
  assert.equal(await page.inputValue('#cars input:checked'), 'a110')
  assert.ok(await page.locator('#cars .options').evaluate(list => list.scrollHeight <= list.clientHeight + 1))
  assert.ok(await page.locator('#start').evaluate(button => button.getBoundingClientRect().bottom <= innerHeight))
  await shot('mobile-alpine')
  await load({ weather: 'rain' })
  assert.equal(await page.textContent('#best'), records[0])
  await shot('mobile')
  const toggle = await page.locator('#guide').boundingBox()
  await page.mouse.click(toggle.x + 10, toggle.y + 10)
  assert.equal(await guideOn(), false)
  await page.mouse.click(toggle.x + 10, toggle.y + 10)
  assert.equal(await guideOn(), true)
  await nextCar('Formula 53', true)
  assert.equal(await page.textContent('#best'), records[1])
  for (let i = 0; i < 3; i++) await page.keyboard.press('c')
  const pedal = await page.locator('[data-key="ArrowUp"]').boundingBox()
  await page.mouse.move(pedal.x + 5, pedal.y + 5)
  await page.mouse.down()
  await page.evaluate(() => {
    for (let i = 0; i < 20; i++) window.tick()
  })
  await page.mouse.up()
  assert.ok(Number(await page.textContent('#speed')) > 60)
  await shot('mobile-drive')
  // Two fingers on separate pedals. Braking wins, including after stopping.
  const brake = await page.locator('[data-key="ArrowDown"]').boundingBox()
  const input = await page.context().newCDPSession(page)
  await input.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 2 })
  const touch = (type, touchPoints) => input.send('Input.dispatchTouchEvent', { type, touchPoints })
  const gasFinger = { x: pedal.x + 12, y: pedal.y + 12, id: 1 }
  await touch('touchStart', [gasFinger])
  await touch('touchStart', [gasFinger, { x: brake.x + 12, y: brake.y + 12, id: 2 }])
  assert.equal(await page.locator('#touch .held').count(), 2)
  await page.evaluate(() => {
    for (let i = 0; i < 80; i++) window.tick()
  })
  assert.equal(Number(await page.textContent('#speed')), 0)
  await touch('touchEnd', [])
  await input.detach()
  // A device without floating point color buffers uses the engine's basic mode.
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype
    const getExtension = proto.getExtension
    proto.getExtension = function (name) {
      return name === 'EXT_color_buffer_float' ? null : getExtension.call(this, name)
    }
  })
  await load()
  await page.keyboard.press('Escape')
  await page.selectOption('#pauseResolution', '0.7')
  await checkResolution(390, 844, 0.7)
  await page.evaluate(() => document.querySelector('#resume').click())
  await page.keyboard.down('ArrowUp')
  await page.evaluate(() => {
    for (let i = 0; i < 15; i++) window.tick()
  })
  assert.ok(Number(await page.textContent('#speed')) > 30)
  await page.keyboard.down('Space')
  await page.evaluate(() => {
    for (let i = 0; i < 80; i++) window.tick()
  })
  assert.equal(Number(await page.textContent('#speed')), 0)
  await page.keyboard.up('Space')
  await page.keyboard.up('ArrowUp')
  await shot('basic')
  assert.deepEqual(errors, [])
  console.log(
    'Verified loading progress, TV Pod, Cockpit, racing line and braking cues, setup, weather, seven keyboard laps on three circuits and a full downhill stage, pause, restart, photo download, on-screen accelerator, saved bests and basic mode',
    records,
  )
} finally {
  await browser.close()
  await server.close()
}
