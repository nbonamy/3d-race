import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { createGuide } from '../src/guide.js'
import { selectCircuit } from '../src/track.js'
import { checkedTrail } from '../src/records.js'
import { driveLap } from './lap.js'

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
    if (url.pathname.startsWith('/3d-games/api/')) {
      if (offline) return route.abort()
      if (url.searchParams.get('action') === 'submit') {
        submissions.push(req.postDataJSON())
        if (interrupt) {
          interrupt = false
          return route.abort()
        }
      }
    }
    await route.continue()
  })
  await page.addInitScript(() => {
    let time = 0,
      queue = []
    window.requestAnimationFrame = (fn) => queue.push(fn)
    window.tick = () => {
      const now = queue
      queue = []
      time += 100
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
  await page.goto(
    server.resolvedUrls.local[0] +
      '?circuit=' +
      id +
      (stage ? '&car=gt&weather=rain' : '&car=formula&weather=sunny'),
  )
  await page.evaluate(() => document.querySelector('#start').click())
  await wait(() => {
    window.tick()
    return !document.querySelector('#loading')
  })
  const { inputs } = driveLap(!stage, createGuide(!stage), !stage)
  async function drive() {
    await page.evaluate((inputs) => {
      const codes = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
      for (const [a, b] of inputs) {
        for (const [i, held] of [a > 0, a < 0, b < 0, b > 0].entries())
          window.dispatchEvent(new KeyboardEvent(held ? 'keydown' : 'keyup', { code: codes[i] }))
        window.tick()
      }
    }, inputs)
  }
  if (stage) {
    await drive()
    assert.equal(submissions.length, 0)
    assert.ok(await page.evaluate(() => document.body.classList.contains('finished')))
  } else await page.keyboard.press('Escape')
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
  await page.keyboard.type('tst')
  assert.equal(await page.inputValue('#initials'), 'TST')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#saveRuns'), 'Stop saving')
  if (!stage) {
    await tap('#closeRecords')
    await tap('#resume')
    await page.evaluate(() => window.tick())
    await drive()
    assert.equal(await page.textContent('#lap'), 'LAP 02')
    assert.equal(await page.evaluate(() => document.body.classList.contains('paused')), false)
    assert.ok(await page.evaluate(() => Number(localStorage.getItem('rainline:brume:formula:sunny')) > 0))
    await page.keyboard.press('b')
  }
  await wait(() => !document.querySelector('#retrySave').hidden)
  await tap('#retrySave')
  await wait(() => document.querySelector('#saveState').textContent.includes('Saved'))
  assert.equal(submissions.length, 2)
  const [first, saved] = submissions
  assert.deepEqual(first, saved)
  assert.equal(saved.game, 'rainline')
  assert.equal(saved.name, 'TST')
  assert.equal(saved.board, stage ? 'alpine-gt-rain' : 'brume-formula-sunny')
  assert.equal(saved.metric, 'time')
  checkedTrail(saved.ghost, saved.value)
  await tap('#mine')
  await wait(() => !!document.querySelector('#scores li button'))
  await page.setViewportSize({ width: 375, height: 720 })
  await shot(stage ? 'stage-leaderboard' : 'leaderboard')
  await tap('#scores li button')
  await wait(() => !!document.querySelector('#scores button:disabled'))
  await tap('#closeRecords')
  await wait(() => !document.querySelector('#records').open)
  await page.keyboard.press('r')
  await page.setViewportSize({ width: 900, height: 530 })
  await page.keyboard.down('ArrowUp')
  await page.evaluate(() => {
    for (let i = 0; i < 18; i++) window.tick()
  })
  await page.keyboard.up('ArrowUp')
  await page.evaluate(() => {
    for (let i = 0; i < 25; i++) window.tick()
  })
  assert.equal(await page.getAttribute('#ghostDot', 'visibility'), 'visible')
  await shot(stage ? 'stage-ghost' : 'ghost')
  await page.keyboard.press('Escape')
  await tap('#showRecords')
  await tap('#clearGhost')
  await tap('#closeRecords')
  await page.focus('#selection')
  await Promise.all([
    page.waitForURL('http://127.0.0.1:8787/3d-games/'),
    stage ? tap('#selection') : page.keyboard.press('Enter'),
  ])
  assert.match(await page.textContent('body'), /Rainline/i)
  assert.deepEqual(failures, [])
  console.log(id, 'passed offline retry, timed run, local save, ghost, touch & keyboard, selector')
} finally {
  await browser.close()
  await server.close()
}
