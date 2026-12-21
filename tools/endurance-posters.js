import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

// Use track-relative coordinates so the cameras follow the surveyed roads.
// Leave space for the picker's live outline in the centre of each picture.
const shots = [
  {
    id: 'lemans', sunny: false,
    eye: [790, -3, 1.65], target: [850, 0, 7.6], fov: 39, car: [809, -1.35],
    light: { sun: [0.91, 0.135, -0.41], sunlight: [0.45, 0.29, 0.21], ambient: 0.55, exposure: 0.98 },
  },
  {
    id: 'nordschleife', sunny: true,
    eye: [12082, 10, 7.5], target: [12110, 3.5, 1.2], fov: 58, car: [12096, -2.6],
    light: { sun: [-0.18, 0.315, 0.8], sunlight: [3.89, 3.09, 2.08], ambient: 0.54, exposure: 0.7 },
  },
]

const server = await createServer({ server: { host: '127.0.0.1', port: 0, hmr: false } })
const engineUrl = '/@fs' + fileURLToPath(import.meta.resolve('@nbonamy/3d'))
const browser = await chromium.launch({
  args: process.platform === 'darwin'
    ? ['--use-gl=angle', '--use-angle=metal', '--enable-gpu']
    : ['--enable-unsafe-swiftshader'],
})
try {
  await server.listen()
  const page = await browser.newPage()
  await page.route('**/poster.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<canvas></canvas>' }),
  )
  for (const shot of shots) {
    await page.goto(server.resolvedUrls.local[0] + 'poster.html')
    const data = await page.evaluate(async ({ engineUrl, shot }) => {
      const { createEngine } = await import(engineUrl)
      const { world } = await import('/src/world.js')
      const { vehicle, positionCar } = await import('/src/car.js')
      const { Race } = await import('/src/race.js')
      const track = await import('/src/track.js')
      const { loadVenue } = await import('/src/circuits/calendar.js')
      track.selectCircuit(shot.id)
      const canvas = document.querySelector('canvas')
      const engine = createEngine(canvas)
      const car = vehicle()
      const race = new Race(Infinity, false, shot.sunny)
      const venue = await loadVenue(track.circuit)
      const course = world([car], [], { build() {} }, shot.sunny, venue)
      Object.assign(course.lighting, shot.light)
      course.rendering.camera.near = 2
      const scene = await engine.load(course)
      const { camera } = scene
      scene.resize(960, 960, 1)
      race.s = shot.car[0]
      race.offset = shot.car[1]
      positionCar(scene, car, race)
      const target = track.point(...shot.target)
      scene.setShadowCenter(...target.toArray())
      camera.position.copy(track.point(...shot.eye))
      camera.lookAt(target)
      camera.fov = shot.fov
      camera.updateProjectionMatrix()
      for (let frame = 0; frame < 16; frame++) scene.render(3, true)
      return canvas.toDataURL('image/webp', 0.9).split(',')[1]
    }, { engineUrl, shot })
    await writeFile(`public/setup/${shot.id}.webp`, Buffer.from(data, 'base64'))
  }
} finally {
  await browser.close()
  await server.close()
}
