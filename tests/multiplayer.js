import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { stubAnalytics, activity } from './analytics.js'

// Use separate seats, a real WebSocket relay and the production bundle. The
// other browser drives with touch. No test hooks in the game or simulated time.
const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const browser = await chromium.launch({
  args: [
    '--disable-backgrounding-occluded-windows',
    '--disable-renderer-backgrounding',
    ...(process.platform === 'darwin'
      ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
      : ['--enable-unsafe-swiftshader']),
  ],
})
const host = await browser.newPage({ viewport: { width: 1100, height: 640 } })
const guest = await browser.newPage({ viewport: { width: 390, height: 810 }, isMobile: true, hasTouch: true })
const touch = await guest.context().newCDPSession(guest)
const both = (fn) => Promise.all([fn(host), fn(guest)])
const errors = []
const frames = { snapshots: 0, inputs: 0, resumed: 0, maxBytes: 0 }
const rounds = new Set()
const stage = process.argv.includes('--stage')
const descent = { car: 'gt', circuit: 'alpine', weather: 'rain' }
const sprint = { car: 'formula', circuit: 'brume', weather: 'sunny' }
const [first, second] = stage ? [descent, sprint] : [sprint, descent]
let final
async function configure(event) {
  for (const [field, value] of Object.entries(event)) {
    const option = '#setup input[name=' + field + '][value=' + value + ']'
    await host.locator(option).evaluate((el) => el.click())
    await guest.waitForSelector(option + ':checked', { state: 'attached' })
  }
}
async function gas(down) {
  const button = await guest.locator('[data-key="ArrowUp"]').boundingBox()
  await touch.send('Input.dispatchTouchEvent', {
    type: down ? 'touchStart' : 'touchEnd',
    touchPoints: down ? [{ x: button.x + button.width / 2, y: button.y + button.height / 2 }] : [],
  })
}
const waitGrid = () => both((p) => p.waitForSelector('#lights:visible', { timeout: 45000 }))
const green = () => both((p) => p.waitForFunction(() => document.querySelector('#signal').hidden))
const pictures = (name) =>
  process.env.RACE_SHOTS &&
  both((p) =>
    p.screenshot({ path: process.env.RACE_SHOTS + '/' + name + (p === host ? '-host' : '-guest') + '.png' }),
  )
async function observe(p) {
  p.setDefaultTimeout(15000)
  await p.addInitScript(() => {
    window.WebSocket = class extends WebSocket {
      constructor(...args) {
        super(...args)
        if (this.url.endsWith('/api/realtime')) window.raceSocket = this
      }
    }
  })
  p.on('pageerror', (e) => {
    if (!errors.includes(e.message)) errors.push(e.message)
  })
  p.on('websocket', (ws) => {
    if (!ws.url().endsWith('/api/realtime')) return
    ws.on('framesent', ({ payload }) => {
      const packet = JSON.parse(payload)
      const data = packet.body?.data
      if (packet.type === 'resume') frames.resumed++
      if (!data) return
      frames.maxBytes = Math.max(frames.maxBytes, Buffer.byteLength(JSON.stringify(data)))
      if (data.action === 'input') frames.inputs++
      if (data.phase === 'running') {
        frames.snapshots++
        rounds.add(data.round)
      }
      if (data.phase === 'finished') final = data
    })
    ws.on('framereceived', ({ payload }) => {
      const packet = JSON.parse(payload)
      if (packet.type === 'error') errors.push(packet.error)
    })
  })
  await p.route('**/*', (route) => {
    const url = new URL(route.request().url())
    if (url.hostname !== '127.0.0.1') return route.abort()
    if (url.pathname.startsWith('/api/') && url.pathname !== '/api/multiplayer.js') {
      errors.push('Unexpected request during multiplayer ' + url.pathname)
      return route.abort()
    }
    return route.continue()
  })
  await stubAnalytics(p)
  await p.goto(server.resolvedUrls.local[0])
  await p.click('#multiplayer')
}
try {
  await both(observe)
  await host.fill('#driver', 'ni')
  await host.click('#createRoom')
  assert.match(await host.textContent('#roomError'), /three/)
  await host.fill('#driver', 'nic')
  await host.click('#createRoom')
  await host.waitForSelector('#code:visible')
  const code = await host.textContent('#code')
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/)
  assert.ok(await host.isDisabled('#start'))
  await host.context().grantPermissions(['clipboard-write'])
  await host.click('#roomCode')
  await host.waitForFunction(() => document.querySelector('#roomCode span').textContent === 'Copied')
  await guest.fill('#driver', 'ace')
  await guest.fill('#roomInput', 'no!')
  await guest.tap('#joinRoom')
  assert.match(await guest.textContent('#roomError'), /six/)
  await guest.fill('#roomInput', code.toLowerCase())
  await guest.route('**/api/multiplayer.js', (route) => route.abort(), { times: 1 })
  await guest.tap('#joinRoom')
  await guest.waitForFunction(() =>
    document.querySelector('#roomError').textContent.includes('Unable to connect'),
  )
  await guest.tap('#joinRoom')
  await host.waitForSelector('#start:enabled')
  await guest.selectOption('#setupQuality', 'medium')
  await guest.selectOption('#setupResolution', '0.85')
  await configure(first)
  assert.equal(await host.inputValue('#setupQuality'), 'high')
  assert.equal(await host.inputValue('#setupResolution'), 'auto')
  assert.equal(await guest.inputValue('#setupQuality'), 'medium')
  assert.ok(await guest.isDisabled('#cars input[value=gt]'))
  assert.ok(await guest.isDisabled('#start'))
  assert.equal(await host.textContent('#theirName'), 'ACE')
  assert.equal(await guest.textContent('#theirName'), 'NIC')
  await pictures('lobby')
  await guest.setViewportSize({ width: 820, height: 410 })
  await host.click('#start')
  await waitGrid()
  await both(async (p) => {
    assert.equal(await p.textContent('#time'), '0:00.000')
    assert.equal(await p.getAttribute('body', 'data-track'), first.circuit)
    assert.equal(await p.getAttribute('body', 'data-weather'), first.weather)
    assert.match(await p.getAttribute('#view', 'title'), /TV Pod$/)
    await p.keyboard.press('c')
    await p.waitForSelector('#you:visible')
    await p.waitForSelector('#rival:visible')
  })
  await pictures('countdown')
  await both(async p => assert.deepEqual(await activity(p), []))
  await host.keyboard.down('w')
  await gas(true)
  await green()
  await both((p) => p.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 65))
  await both(async (p) => {
    await p.keyboard.press('MetaLeft')
    await p.keyboard.press('MetaRight')
    assert.ok(await p.isHidden('#savePoint'))
    assert.ok(await p.isHidden('#checkpoint'))
    assert.ok(await p.isHidden('#studio'))
  })
  await host.keyboard.up('w')
  await host.keyboard.down('s')
  await host.waitForFunction(() => document.querySelector('#interval').textContent.includes('ahead'))
  await host.keyboard.up('s')
  await host.keyboard.down('w')
  await host.keyboard.press('r')
  await host.keyboard.press('b')
  await pictures('racing')
  await both(async (p) => {
    assert.equal(await p.getAttribute('#ghostDot', 'visibility'), 'visible')
    assert.ok(!(await p.isVisible('#records')))
    assert.notEqual(await p.textContent('#time'), '0:00.000')
  })
  await gas(false)
  await guest.tap('#pause')
  await both((p) => p.waitForSelector('#duelMenu[open]'))
  await host.keyboard.up('w')
  assert.equal(await guest.isVisible('#continueRace'), false)
  const frozen = await both((p) => p.textContent('#time'))
  const width = (p) => p.locator('canvas').evaluate((c) => c.width)
  const before = await both(width)
  assert.equal(await guest.inputValue('#duelResolution'), '0.85')
  await guest.selectOption('#duelResolution', '0.7')
  assert.equal(await host.inputValue('#duelResolution'), 'auto')
  assert.deepEqual(await both(width), before)
  await guest.selectOption('#duelQuality', 'low')
  await guest.waitForSelector('canvas[aria-busy]', { state: 'detached' })
  assert.equal(await width(host), before[0])
  assert.ok((await width(guest)) < before[1])
  await host.waitForTimeout(300)
  assert.deepEqual(await both((p) => p.textContent('#time')), frozen)
  await host.click('#continueRace')
  await waitGrid()
  await host.keyboard.down('w')
  await gas(true)
  await green()
  console.log('Both drivers launched, changed position and resumed. Racing to the finish…')
  await both((p) => p.waitForSelector('#standings:visible', { timeout: 175000 }))
  await gas(false)
  await host.keyboard.up('w')
  const times = await both((p) => p.locator('#standings time').allTextContents())
  assert.deepEqual(times[0], times[1])
  assert.ok(final.leader.finished && final.guest.finished)
  assert.deepEqual((await both((p) => p.textContent('#duelTitle'))).sort(), ['Rival wins', 'You win'])
  assert.ok(frames.inputs > 100 && frames.snapshots > 100)
  assert.ok(frames.maxBytes < 16000)
  await both(async (p) => {
    assert.ok(!(await p.isVisible('#claim')))
    assert.deepEqual(
      await p.evaluate(() =>
        Object.keys(localStorage).filter((k) => k.startsWith('sillage:') || k.startsWith('rainline:')),
      ),
      p === guest ? ['rainline:graphics'] : [],
    )
  })
  await pictures('finish')
  const attempt = config => ({ mode: config === sprint ? 'race' : 'downhill', multiplayer: true })
  const completed = [attempt(first), 'pause', 'resume', 'finish']
  await both(async p => assert.deepEqual(await activity(p), completed))
  console.log('Agreed finish', times[0], frames)
  await host.click('#continueRace')
  await waitGrid()
  await host.keyboard.press('Escape')
  await host.click('#changeEvent')
  await guest.waitForSelector('#picker[open]')
  assert.equal(await guest.textContent('#code'), code)
  assert.equal(await guest.inputValue('#setupQuality'), 'low')
  assert.equal(await guest.inputValue('#setupResolution'), '0.7')
  await configure(second)
  await host.click('#start')
  await waitGrid()
  assert.equal(await guest.getAttribute('body', 'data-track'), second.circuit)
  assert.equal(await guest.getAttribute('body', 'data-weather'), second.weather)
  await pictures('second-grid')
  await both(async p => assert.deepEqual(await activity(p), completed))
  await host.keyboard.down('ArrowUp')
  await gas(true)
  await green()
  await guest.waitForFunction(() => Number(document.querySelector('#speed').textContent) > 34)
  const interrupted = stage ? host : guest
  await interrupted.evaluate(() => window.raceSocket.close(4011))
  await host.waitForSelector('#duelMenu[open] #continueRace:visible')
  await guest.waitForSelector('#duelMenu[open]')
  await host.keyboard.up('ArrowUp')
  await gas(false)
  assert.equal(frames.resumed, 1)
  await host.click('#continueRace')
  await waitGrid()
  await green()
  await pictures('rejoined')
  assert.deepEqual([...rounds], [1, 2, 3])
  assert.notEqual(await guest.textContent('#time'), '0:00.000')
  await guest.tap('#pause')
  await guest.tap('#quitRace')
  await host.waitForSelector('#picker[open] #start:disabled')
  await guest.waitForSelector('#picker[open] #start:enabled')
  await both(async p => {
    const log = await activity(p)
    assert.deepEqual(log.slice(0, -1).filter(x => x !== 'pause' && x !== 'resume'), [attempt(first), 'finish', attempt(second)])
    assert.equal(log.at(-1), 'quit')
    assert.deepEqual(log.slice(completed.length + 1, completed.length + 3), ['pause', 'resume'])
  })
  await guest.tap('#multiplayer')
  await guest.fill('#roomInput', code)
  await guest.tap('#joinRoom')
  await host.waitForSelector('#start:enabled')
  await host.click('#leaveRoom')
  await guest.waitForSelector('#invite[open]')
  await guest.tap('#backSolo')
  await both(async (p) => {
    assert.ok(await p.isVisible('#multiplayer'))
    assert.equal(await p.evaluate(() => window.raceSocket.readyState), 3)
    assert.ok(await p.isEnabled('#start'))
  })
  await guest.tap('#start')
  await guest.waitForSelector('#loading', { state: 'detached', timeout: 45000 })
  assert.ok(await guest.isVisible('#best'))
  assert.ok(!(await guest.isVisible('#rival')))
  assert.equal(await guest.getAttribute('#ghostDot', 'visibility'), 'hidden')
  await guest.keyboard.down('w')
  await guest.waitForFunction(() => document.querySelector('#time').textContent !== '0:00.000')
  await guest.keyboard.up('w')
  await guest.keyboard.press('r')
  // Restarting a solo time trial restores the moving, untimed approach.
  await guest.waitForFunction(() => document.querySelector('#time').textContent === '0:00.000')
  assert.match(await guest.textContent('#signalText'), /Rolling start/)
  assert.ok(Number(await guest.textContent('#speed')) > 10)
  assert.deepEqual(errors, [])
  console.log('Rematch, course and car change, reconnect, room cleanup passed', frames)
} catch (error) {
  console.error(errors)
  await pictures('failure')
  throw error
} finally {
  await browser.close()
  await server.close()
}
