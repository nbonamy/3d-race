import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// Pass a poster id to render just that view. Each stage uses its in-game
// lighting and geometry. Drive the Yaris to the jump for the garage view.
const shots = [
  { id: 'yaris', stage: 'ruuhimaki', s: 6118, eye: [-4.29, 1.37, -7.19], focus: [.055, .731, -.411], angle: 35.6 },
  { id: 'a110', stage: 'turini', s: 8967, eye: [-3.29, 1.51, -6.84], focus: [.025, .665, -.585], angle: 31.2 },
  { id: 'ruuhimaki', s: -11.91, eye: [-.66, 1.71, 0], focus: [-.354, 2.92, -18], angle: 50.6 },
  { id: 'argentiera', s: 5930, eye: [3.8, 3.4, 0], focus: [4, 1.9, -24], angle: 56 },
  { id: 'turini', s: 8972, eye: [32, 55, 0], focus: [9, 0, -220], angle: 37 },
]
const requested = process.argv[2]
if (requested && !shots.some(({ id }) => id === requested)) throw Error('Unknown rally poster ' + requested)
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL,
  args: process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
    : ['--enable-unsafe-swiftshader'],
})
try {
  await server.listen()
  const page = await browser.newPage()
  await page.route('**/garage.html', route => route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }))
  await page.goto(server.resolvedUrls.local[0] + 'garage.html')
  await page.evaluate(async url => {
    const { createEngine } = await import(url)
    const { world } = await import('/src/world.js')
    const { vehicle, positionCar, park } = await import('/src/car.js')
    const { Race } = await import('/src/race.js')
    const track = await import('/src/track.js')
    const { selectCircuit, point } = track
    const { loadVenue } = await import('/src/circuits/calendar.js')
    const { createGuide } = await import('/src/guide.js')
    const { stageInputs } = await import('/tools/rally-driver.js')
    const canvas = document.querySelector('canvas'), engine = createEngine(canvas)
    let active, scene, car
    window.portrait = async ({ id, stage = id, s, eye, focus, angle }) => {
      const carId = stage === id ? 'yaris' : id
      if (stage !== active || car.carId !== carId) {
        selectCircuit(stage)
        car = vehicle(carId)
        const venue = await loadVenue(track.circuit)
        scene = await engine.load(world([car], [], { build() {} }, true, venue))
        scene.resize(864, 1440, 1)
        active = stage
      }
      const { camera } = scene
      let local
      if (stage !== id) {
        const race = new Race(Infinity, carId, true)
        if (id === 'yaris') {
          const guide = createGuide(true)
          for (let i = 0; race.s < s; i++) {
            if (i > 7000) throw Error('Could not reach the photo location')
            const input = stageInputs(race, guide)
            for (let n = 0; n < 6 && race.s < s; n++) race.step(1 / 120, ...input)
          }
        } else {
          race.s = s
          race.ride.sample(s, 0, 0)
        }
        const base = positionCar(scene, car, race)
        local = ([x, y, z]) => camera.position.clone().set(x, y + race.ride.height, z).applyMatrix4(base)
      } else {
        park(scene, car)
        scene.uniforms.groundTransform?.value.makeTranslation(0, -100, 0)
        local = ([x, y, z]) => point(s - z, x, y)
      }
      scene.setShadowCenter(...point(s).toArray())
      camera.position.copy(local(eye))
      camera.lookAt(local(focus))
      camera.fov = 360 / Math.PI * Math.atan(Math.tan(angle * Math.PI / 360) / camera.aspect)
      camera.updateProjectionMatrix()
      scene.reset()
      for (let frame = 0; frame < 12; frame++) scene.render(3, true)
      if (scene.mode !== 'hdr' || scene.renderer.getContext().getError()) throw Error('Rally rendering failed for ' + id)
      return canvas.toDataURL('image/webp', .94).split(',')[1]
    }
  }, '/@fs' + fileURLToPath(import.meta.resolve('@nbonamy/3d')))
  for (const shot of shots) {
    if (requested && shot.id !== requested) continue
    const data = await page.evaluate(shot => window.portrait(shot), shot)
    await writeFile('public/setup/' + shot.id + '.webp', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
  await server.close()
}
