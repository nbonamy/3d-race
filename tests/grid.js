import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// Use Rainline's real grid and movable cars. Compare the two lanes separately
// so a shared brake channel or a stationary contact shadow fails this test.
const server = await createServer({ server: { host: '127.0.0.1', port: 0 } })
await server.listen()
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL,
  args:
    process.platform === 'darwin'
      ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
      : ['--enable-unsafe-swiftshader'],
})
const engineUrl = '/@fs' + fileURLToPath(import.meta.resolve('@nbonamy/3d'))
try {
  const page = await browser.newPage({ viewport: { width: 864, height: 480 } })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.text().includes('shader failure')) errors.push(msg.text())
  })
  await page.route('**/grid.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<body style="margin:0"><canvas></canvas></body>' }),
  )
  for (const mode of ['hdr', 'basic']) {
    await page.goto(server.resolvedUrls.local[0] + 'grid.html')
    const reports = await page.evaluate(
      async ({ engineUrl, mode }) => {
        const { createEngine } = await import(engineUrl)
        const { world } = await import('/src/world.js')
        const { positionCar, positionRival, vehicle } = await import('/src/car.js')
        const track = await import('/src/track.js')
        const { point } = track
        const { racingGuide } = await import('/src/guide.js')
        const { Heat } = await import('/src/multiplayer/heat.js')
        const canvas = document.querySelector('canvas')
        const engine = createEngine(canvas, { mode: mode === 'hdr' ? 'auto' : mode })
        const reports = []
        const { garage } = await import('/src/vehicles.js')
        for (const { id: open } of garage) {
          const { me, other } = new Heat(true, open, false)
          const car = vehicle(open),
            peer = vehicle(open, { remote: true, alternate: true })
          const course = world([car, peer], [], racingGuide())
          Object.assign(course.rendering, { temporal: false, motionBlur: 0, reflections: false })
          const scene = await engine.load(course)
          const { camera, uniforms } = scene
          const w = 864,
            h = 480
          scene.resize(w, h, 1)
          camera.position.copy(point(11, 0, 2.4))
          camera.lookAt(point(20, 0, 0.7))
          camera.fov = 38
          camera.updateProjectionMatrix()
          me.s = other.s = 20
          function put() {
            positionCar(scene, car, me)
            positionRival(scene, peer, other, me)
          }
          const gl = scene.renderer.getContext()
          function pixels() {
            scene.render(1)
            const data = new Uint8Array(w * h * 4)
            gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
            return data
          }
          function change(a, b, shadow = false) {
            const lanes = [0, 0]
            let sum = 0
            for (let i = 0; i < a.length; i += 4) {
              const x = (i / 4) % w,
                y = Math.floor(i / 4 / w)
              const light = b[i] + b[i + 1] + b[i + 2] - a[i] - a[i + 1] - a[i + 2]
              if (light < 9 || (!shadow && a[i] < a[i + 1] + 40)) continue
              lanes[Number(x >= w / 2)]++
              sum += y
            }
            return { lanes, y: Math.round(sum / (lanes[0] + lanes[1])) }
          }
          put()
          pixels()
          const cruise = pixels()
          me.braking = true
          put()
          const left = change(cruise, pixels())
          me.braking = false
          other.braking = true
          put()
          const right = change(cruise, pixels())
          other.braking = false
          function contacts() {
            put()
            const on = pixels()
            const shadows = [uniforms.groundTransform.value, uniforms.groundTransforms.value[0]]
            return shadows.map((m) => {
              const pose = m.clone()
              m.makeTranslation(0, -100, 0)
              const delta = change(on, pixels(), true)
              m.copy(pose)
              return delta
            })
          }
          const here = contacts()
          me.s += 3
          other.s += 3
          const ahead = contacts()
          const result = { mode: scene.mode, open, left, right, here, ahead, error: gl.getError() }
          reports.push(result)
        }
        // The Yaris wrap and city textures can exceed the 16 fragment
        // samplers available on some laptops. Exercise the full HDR shader.
        if (mode === 'hdr') {
          const { loadVenue } = await import('/src/circuits/calendar.js')
          for (const id of ['vegas', 'baku', 'chicago']) {
            track.selectCircuit(id)
            const venue = await loadVenue(track.circuit)
            const course = world([vehicle('yaris')], [], racingGuide(), false, venue)
            const scene = await engine.load(course)
            scene.resize(864, 480, 1)
            scene.render(1)
            if (scene.mode !== 'hdr' || scene.renderer.getContext().getError())
              throw Error('Yaris HDR rendering failed at ' + id)
          }
        }
        engine.dispose()
        return reports
      },
      { engineUrl, mode },
    )
    for (const report of reports) {
      console.log(JSON.stringify(report))
      assert.equal(report.mode, mode)
      assert.equal(report.error, 0)
      for (const lane of [0, 1]) {
        const light = lane === 0 ? report.left : report.right
        for (const effect of [light, report.here[lane], report.ahead[lane]]) {
          assert.ok(effect.lanes[lane] > 5)
          assert.ok(effect.lanes[lane] > effect.lanes[1 - lane] * 5)
        }
        assert.ok(report.ahead[lane].y > report.here[lane].y + 8)
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
