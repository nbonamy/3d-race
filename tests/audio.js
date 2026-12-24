import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright'
import { createServer } from 'vite'
import { garage } from '../src/vehicles.js'

// Render the real compressed samples, cue envelopes and stereo mixer on the
// browser's audio clock. No output device or user gesture is needed offline.
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = process.argv.includes('--webkit')
  ? await webkit.launch()
  : await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL })
try {
  const page = await browser.newPage()
  const requests = []
  page.on('request', (req) => {
    if (req.url().endsWith('.flac')) requests.push(new URL(req.url()).pathname)
  })
  await page.route('**/listen.html', (route) => route.fulfill({ contentType: 'text/html', body: '<body></body>' }))
  await page.goto(server.resolvedUrls.local[0] + 'listen.html')
  for (const { id } of garage) {
    const report = await page.evaluate(async (id) => {
      const { createSound } = await import('/src/sound.js')
      const { Race, gear } = await import('/src/race.js')
      const { selectCircuit } = await import('/src/track.js')
      selectCircuit(id === 'yaris' ? 'ruuhimaki' : 'monza')
      const rate = 44100
      const ctx = new OfflineAudioContext(2, 3 * rate, rate)
      const player = new Race(Infinity, id, true)
      const rival = new Race(Infinity, id, true)
      player.started = rival.started = true
      rival.offset = 4
      rival.speed = 47
      const mix = createSound(ctx)
      await mix.prepare(id)
      await mix.prepare(id)
      mix(player, 0, true)
      const at = (time, callback) =>
        ctx.suspend(time).then(() => {
          callback()
          return ctx.resume()
        })
      const approach = player.spec.rally ? 30 : 48
      let upshift = approach
      while (upshift < 96 && gear(upshift, id) === gear(approach, id)) upshift += 0.1
      const drive = (speed, gas) => {
        player.speed = speed
        mix(player, gas, true, { view: 3 })
      }
      const events = [
        at(0.5, () => drive(upshift - 1, 1)),
        at(0.63, () => drive(upshift + 1, 1)),
        at(0.8, () => drive(upshift + 2, 1)),
        at(1, () => drive(upshift + 1, 0)),
        at(1.1, () => drive(upshift - 1, -1)),
        at(1.25, () => drive(upshift - 2, -1)),
        at(1.5, () => mix(player, 0, false)),
        at(2, () => {
          player.speed = 0
          mix(player, 0, true, { other: rival, otherGas: 1 })
        }),
        at(2.5, () => mix(player, 0, true)),
      ]
      const buffer = await ctx.startRendering()
      await Promise.all(events)
      const left = buffer.getChannelData(0), right = buffer.getChannelData(1)
      const rms = (channel, t) => {
        const part = channel.subarray(Math.round(t * rate), Math.round((t + 0.2) * rate))
        return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length)
      }
      return {
        idle: rms(left, 0.2), power: rms(left, 0.75), lift: rms(left, 1.28), muted: rms(left, 1.8),
        duel: [rms(left, 2.2), rms(right, 2.2)], solo: [rms(left, 2.8), rms(right, 2.8)],
        peak: left.reduce((peak, v, i) => Math.max(peak, Math.abs(v), Math.abs(right[i])), 0),
      }
    }, id)
    const { idle, power, lift, muted, peak, duel, solo } = report
    const details = id + ' ' + JSON.stringify(report)
    assert.ok(idle > 0.01 && power > idle * 1.4 && lift > 0.01 && lift < power, details)
    assert.ok(muted < 0.00001 && peak < 0.95, details)
    assert.ok(duel[1] > duel[0] * 1.2 && Math.abs(solo[0] - solo[1]) < 0.0001, details)
    assert.deepEqual(requests.splice(0), [`/src/audio/${id}.flac`])
    console.log(id, 'passed, peak', (20 * Math.log10(peak)).toFixed(1), 'dBFS')
  }
} finally {
  await browser.close()
  await server.close()
}
