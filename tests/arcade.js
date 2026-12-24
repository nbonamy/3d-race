import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { createGuide } from '../src/guide.js'
import { selectCircuit } from '../src/track.js'
import { checkedTrail } from '../src/records.js'
import { driveLap, inputStepMs } from './lap.js'

// Integration test. Requires the local selector and API on 8787.
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  args:
    process.platform === 'darwin'
      ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
      : ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 720, height: 390 }, hasTouch: true })
  const failures = [],
    submissions = []
  page.on('pageerror', (e) => failures.push(e.message))
  let offline = true,
    interrupt = true
  await page.route('**/*', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.hostname !== '127.0.0.1') return route.abort()
    // Missing analytics must leave both offline and online play intact.
    if (url.pathname.startsWith('/api/analytics')) return route.abort()
    if (url.pathname.startsWith('/api/')) {
      if (url.searchParams.get('action') === 'submit') {
        submissions.push(req.postDataJSON())
        if (interrupt) {
          interrupt = false
          return route.abort()
        }
      }
      if (offline) return route.abort()
    }
    await route.continue()
  })
  await page.addInitScript(() => {
    let time = 0,
      queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.tick = (ms = 100) => {
      const now = queue
      queue = []
      time += ms
      for (const f of now) f(time)
    }
  })
  const wait = (fn) => page.waitForFunction(fn, null, { polling: 30, timeout: 18000 })
  const tap = async (selector) => {
    const point = await page.evaluate((selector) => {
      const node = document.querySelector(selector)
      node.scrollIntoView({ block: 'center' })
      const { x, y, width, height } = node.getBoundingClientRect()
      return [x + width / 2, y + height / 2]
    }, selector)
    await page.touchscreen.tap(...point)
  }
  const shot = async (label) => {
    if (process.env.SHOTS) await page.screenshot({ path: process.env.SHOTS + '/' + label + '.jpg' })
  }
  const stage = process.argv.includes('--stage')
  const id = stage ? 'alpine' : 'brume'
  selectCircuit(id)
  const guide = createGuide(!stage)
  async function start(car) {
    const query = new URLSearchParams({ circuit: id, car, weather: stage ? 'rain' : 'sunny' })
    await page.goto(server.resolvedUrls.local[0] + '?' + query)
    await page.evaluate(() => document.querySelector('#start').click())
    await wait(() => {
      window.tick()
      return !document.querySelector('#loading')
    })
  }
  async function drive(car) {
    const { inputs } = driveLap(car, guide, !stage, true)
    await page.keyboard.press('r')
    await page.evaluate(() => window.tick())
    await page.evaluate(({ inputs, inputStepMs }) => {
      const codes = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
      for (const [a, b] of inputs) {
        for (const [i, held] of [a > 0, a < 0, b < 0, b > 0].entries())
          window.dispatchEvent(new KeyboardEvent(held ? 'keydown' : 'keyup', { code: codes[i] }))
        window.tick(inputStepMs)
      }
    }, { inputs, inputStepMs })
  }
  if (stage) {
    await start('gt')
    await drive('gt')
    assert.equal(submissions.length, 0)
    assert.ok(await page.evaluate(() => document.body.classList.contains('finished')))
  } else {
    await start('tr010')
    await drive('tr010')
    assert.ok(await page.isVisible('#claim'))
    const best = await page.textContent('#best')
    assert.notEqual(best, '–:––.–––')
    await page.evaluate(() => {
      for (let i = 0; i < 75; i++) window.tick()
    })
    assert.ok(!(await page.isVisible('#claim')))
    await page.keyboard.press('r')
    await page.evaluate(() => window.tick())
    // The local delta reference survives a restart even without a signed record.
    assert.equal(await page.textContent('#best'), best)
    assert.equal(await page.evaluate(() => localStorage.getItem('rainline:brume:tr010:sunny')), null)
    assert.equal(submissions.length, 0)
    await start('formula')
    assert.equal(await page.textContent('#best'), '–:––.–––')
    await page.keyboard.press('Escape')
  }
  assert.equal(await page.textContent('#selection'), 'Game selection')
  assert.ok(
    await page.evaluate(() => {
      const style = (id) => getComputedStyle(document.getElementById(id))
      return (
        style('selection').fontSize === style('tracks').fontSize &&
        style('selection').textTransform === 'uppercase'
      )
    }),
  )
  await shot(stage ? 'stage-finish' : 'pause')
  if (!stage) {
    await tap('#showRecords')
    await wait(() => document.querySelector('#scores').textContent.includes('unavailable'))
    offline = false
    await tap('#scores button')
    await wait(
      () =>
        !document.querySelector('#scores').textContent.includes('Loading') &&
        !document.querySelector('#scores button:only-child'),
    )
    await page.focus('#initials')
    assert.equal(await page.inputValue('#initials'), '')
    await page.keyboard.type('tst')
    await page.keyboard.press('Enter')
    assert.equal(await page.textContent('#saveRuns'), 'Stop saving')
    await tap('#closeRecords')
    await tap('#resume')
    await page.evaluate(() => window.tick())
    assert.equal(submissions.length, 0)
    await drive('formula')
    assert.equal(await page.textContent('#lap'), 'LAP 02')
    assert.equal(await page.evaluate(() => document.body.classList.contains('paused')), false)

    assert.ok(await page.isVisible('#claim'))
    await shot('lap-banner')
    await page.keyboard.press('Enter')
    assert.equal(await page.inputValue('#signature'), 'TST')
  }
  const key = stage ? 'rainline:alpine:gt' : 'rainline:brume:formula:sunny'
  const personal = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
  assert.equal(await personal(), null)
  assert.ok(await page.isVisible('#signature'))
  assert.equal(submissions.length, 0)
  if (stage) {
    assert.equal(await page.inputValue('#signature'), '')
    await tap('#saveRecord')
    assert.equal(submissions.length, 0)
    assert.equal(await personal(), null)
  }
  await shot(stage ? 'stage-best' : 'lap-best')
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.evaluate(() => {
    window.dispatchEvent(new Event('resize'))
    window.tick()
  })
  await shot(stage ? 'stage-desktop' : 'lap-desktop')
  await page.setViewportSize({ width: 375, height: 720 })
  await page.evaluate(() => {
    window.dispatchEvent(new Event('resize'))
    window.tick()
  })
  await tap('#signature')
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('r!t7')
  assert.equal(await page.inputValue('#signature'), 'RT7')
  await shot(stage ? 'stage-initials' : 'lap-initials')
  offline = false
  await page.keyboard.press('Enter')
  await wait(() => document.querySelector('#saveRecord').textContent === 'Retry')
  assert.equal((await personal()).name, 'RT7')
  const submitted = page.waitForResponse((response) => response.url().includes('action=submit'))
  await tap('#saveRecord')
  const { rank } = await (await submitted).json()
  assert.ok(rank > 0)
  await wait(() => document.querySelector('#recordStatus').textContent.includes('All-time #'))
  assert.equal(await page.textContent('#recordStatus'), 'RT7 · All-time #' + rank)
  await shot(stage ? 'stage-saved' : 'lap-saved')
  assert.ok(!(await page.isVisible('#signature')))
  await tap('#showRecords')
  assert.equal(await page.textContent('#saveRuns'), stage ? 'Save runs' : 'Stop saving')
  await wait(() => document.querySelector('#initials').value === 'RT7')
  assert.equal(submissions.length, 2)
  const [first, saved] = submissions
  assert.deepEqual(first, saved)
  assert.equal(saved.game, 'rainline')
  assert.equal(saved.name, 'RT7')
  assert.equal(Math.round((await personal()).time * 1000), saved.value)
  assert.equal(saved.board, stage ? 'alpine-gt-rain' : 'brume-formula-sunny')
  assert.equal(saved.metric, 'time')
  checkedTrail(saved.ghost, saved.value)
  await wait(() => !!document.querySelector('#scores li button'))
  await tap('#mine')
  await wait(
    () =>
      document.querySelector('#mine').getAttribute('aria-pressed') === 'true' &&
      !!document.querySelector('#scores li .mine'),
  )
  await shot(stage ? 'stage-leaderboard' : 'leaderboard')
  await tap('#scores li button')
  await wait(() => document.querySelector('#scores button')?.textContent === 'Selected')
  await tap('#closeRecords')
  await wait(() => !document.querySelector('#records').open)
  await page.keyboard.press('r')
  await page.keyboard.press('c')
  await page.setViewportSize({ width: 900, height: 530 })
  // Replay starts at the timing line, after the untimed rolling approach.
  await wait(() => {
    window.tick()
    return document.querySelector('#signalText').textContent === 'Go!'
  })
  // Move off the recorded line so both cars can be seen in chase view.
  const advance = (n) =>
    page.evaluate((count) => {
      for (let i = 0; i < count; i++) window.tick()
    }, n)
  await page.keyboard.down('ArrowUp')
  await advance(11)
  await page.keyboard.down('ArrowLeft')
  await advance(3)
  await page.keyboard.up('ArrowLeft')
  await page.keyboard.down('ArrowRight')
  await advance(2)
  await page.keyboard.up('ArrowRight')
  await page.keyboard.up('ArrowUp')
  await advance(stage ? 10 : 8)
  assert.equal(await page.getAttribute('#ghostDot', 'visibility'), 'visible')
  await shot(stage ? 'stage-ghost' : 'ghost')
  await page.keyboard.press('Escape')
  await tap('#showRecords')
  await tap('#clearGhost')
  await tap('#closeRecords')
  await page.focus('#selection')
  await Promise.all([
    page.waitForURL('http://127.0.0.1:8787/'),
    stage ? tap('#selection') : page.keyboard.press('Enter'),
  ])
  assert.match(await page.textContent('body'), /Rainline/i)
  assert.deepEqual(failures, [])
  console.log(id, 'passed offline retry, timed run, local save, ghost, touch & keyboard, selector')
} finally {
  await browser.close()
  await server.close()
}
