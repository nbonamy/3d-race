import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// A wide crop on desktop and a tall one beside the list on phones. Frame
// each car by horizontal angle so the sides stay in shot at either size.
const portraits = [
  { id: 'gt', s: 20, eye: [2.28, 1.13, 5.84], focus: [-0.08, 0.72, 0.89], angle: 40.1 },
  { id: 'formula', s: 1520, eye: [-3.35, 1.53, -7.52], focus: [0, 0.62, -1.03], angle: 36.2 },
  { id: 'a526', s: 1310, eye: [4.14, 1.64, -7.42], focus: [-.045, .653, -1.03], angle: 35.5, exposure: 1.29 },
  { id: 'amg-gt3', s: 1520, eye: [-2.9, 1.36, -6.5], focus: [0, 0.68, -0.57], angle: 32.2 },
  { id: 'gt3-rs', s: 20, eye: [3.1, 1.11, 6.28], focus: [0, 0.63, 0.64], angle: 35.6 },
  { id: 'tr010', s: 1450, eye: [3.7, 1.36, -6.84], focus: [0, 0.6, -0.55], angle: 34.8 },
]
const requested = process.argv[2]
if (requested && !portraits.some(({ id }) => id === requested)) throw Error('Unknown garage poster ' + requested)
const engineUrl = '/@fs' + fileURLToPath(import.meta.resolve('@nbonamy/3d'))
const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const browser = await chromium.launch({
  args: process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
    : ['--enable-unsafe-swiftshader'],
})
try {
  await server.listen()
  const page = await browser.newPage()
  await page.route('**/garage.html', route => route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }))
  await page.goto(server.resolvedUrls.local[0] + 'garage.html')
  await page.evaluate(async (url) => {
    const { createEngine } = await import(url)
    const { world } = await import('/src/world.js')
    const { vehicle, positionCar } = await import('/src/car.js')
    const { Race } = await import('/src/race.js')
    const { selectCircuit, point } = await import('/src/track.js')
    selectCircuit('brume')
    const canvas = document.querySelector('canvas')
    const engine = createEngine(canvas)
    window.portrait = async ({ id, s, eye, focus, angle, exposure = 1.08 }) => {
      const car = vehicle(id), race = new Race(Infinity, id, false)
      const rotors = []
      const course = world([car], rotors, { build() {} }, false)
      if (id !== 'gt') Object.assign(course.lighting, {
        ambient: 0.76, skyTint: [0.64, 0.68, 0.83], sunlight: [0.7, 0.52, 0.32], exposure,
      })
      const scene = await engine.load(course)
      const { camera } = scene
      scene.resize(864, 1440, 1)
      race.s = s
      const base = positionCar(scene, car, race)
      for (const rotor of rotors) {
        const transform = base.clone().makeRotationZ(rotor.offset).setPosition(rotor.x, rotor.y, rotor.z)
        scene.model.updateTransform(rotor, transform)
      }
      scene.setShadowCenter(...point(s).toArray())
      const local = pos => camera.position.clone().set(...pos).applyMatrix4(base)
      camera.position.copy(local(eye))
      camera.lookAt(local(focus))
      camera.fov = 360 / Math.PI * Math.atan(Math.tan(angle * Math.PI / 360) / camera.aspect)
      camera.updateProjectionMatrix()
      for (let frame = 0; frame < 20; frame++) scene.render(3, true)
      if (scene.mode !== 'hdr' || scene.renderer.getContext().getError()) throw Error('Garage rendering failed for ' + id)
      return canvas.toDataURL('image/webp', 0.92).split(',')[1]
    }
  }, engineUrl)
  for (const shot of portraits) {
    if (requested && shot.id !== requested) continue
    const data = await page.evaluate(shot => window.portrait(shot), shot)
    await writeFile('public/setup/' + shot.id + '.webp', Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
  await server.close()
}
