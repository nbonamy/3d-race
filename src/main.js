import './style.css'
import { loadVenue } from './circuits/calendar.js'
import { floodlights } from './circuits/night.js'
import { lightGallery } from './circuits/harbour.js'
import { createEngine } from '@nbonamy/3d'
import { Vector3, Matrix4 } from 'three'
import { setupPicker, bestLap, resolveWeather, updateCourse } from './selection.js'
import { selectCircuit, circuit, shelter, at, point, angle, barrier, bank, tunnels } from './track.js'
import { world } from './world.js'
import { vehicle, positionCar, park, mountPod } from './car.js'
import { shutterFraction } from './ride.js'
import { racingGuide } from './guide.js'
import { Race, clamp } from './race.js'
import { el, hud, setupMap } from './hud.js'
import { createSound } from './sound.js'
import { lens } from './lens.js'
import { scoreboards } from './arcade.js'
import { drawGhost } from './ghost.js'
import { recorder } from './records.js'
import { spray } from './spray.js'
import { graphicsPreset, graphicsRatio, readQuality, saveQuality } from './graphics.js'

const boards = scoreboards()
let recording
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname))
  el('selection').href = 'http://127.0.0.1:8787/3d-games/'
const cars = [vehicle(), vehicle(true)]
const picker = el('picker')
const options = new URLSearchParams(location.search)
let car = cars[options.get('car') === 'formula' ? 1 : 0]
let engine, scene, camera, race, guide, plume, beads
let quality = readQuality()
let mode = 'setup',
  weather,
  forecast = options.get('weather')
const showSetup = setupPicker(startRace)
function selectCar() {
  race = new Race(bestLap(circuit.id, car.open, weather), car.open, weather === 'sunny')
  boards.select(car.open, weather)
  el('car').textContent = car.open ? 'Formula 53' : 'GT 27'
}
const loading = el('loading')
const canvas = document.querySelector('canvas')
const rotors = []
function progress(percent, stage) {
  loading.querySelector('progress').value = percent
  el('percent').textContent = percent + '%'
  if (el('stage').textContent !== stage) el('stage').textContent = stage
}
// Let the browser paint the stage before synchronous texture and model work.
const paint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
async function loadCircuit() {
  progress(8, 'Starting graphics')
  await paint()
  engine ??= createEngine(canvas)
  const venue = await loadVenue(circuit)
  const course = world(cars, rotors, guide, race.sunny, venue)
  progress(18, 'Loading circuit')
  await paint()
  const scene = await engine.load(course, {
    onProgress({ completed, total }) {
      if (completed === total) progress(66, 'Building circuit')
      else progress(18 + Math.round((48 * completed) / total), 'Loading circuit')
    },
  })
  progress(90, 'Lighting the grid')
  await paint()
  return scene
}
async function startRace(config) {
  mode = 'loading'
  document.body.classList.remove('paused', 'driving', 'finished')
  scene = null
  document.body.append(loading)
  progress(0, 'Starting up')
  forecast = config.weather
  weather = resolveWeather(forecast)
  selectCircuit(config.circuit)
  updateCourse(weather)
  setupMap()
  car = cars[config.car === 'formula' ? 1 : 0]
  selectCar()
  rotors.length = 0
  guide = racingGuide()
  plume = race.sunny ? null : spray()
  beads = race.sunny ? null : lens()
  try {
    scene = await loadCircuit()
    camera = scene.camera
    park(scene, cars[car.open ? 0 : 1])
    resize()
    restart()
  } catch (err) {
    el('stage').textContent = 'Unable to load the circuit'
    el('percent').textContent = ''
    throw err
  }
}
function resize() {
  if (!scene) return
  const ratio = graphicsRatio(quality, innerWidth, innerHeight, devicePixelRatio, mode === 'photo')
  scene.resize(innerWidth, innerHeight, ratio)
}
addEventListener('resize', resize)
const qualityControls = document.querySelectorAll('[data-graphics-quality]')
for (const control of qualityControls) {
  control.value = quality
  control.onchange = () => {
    quality = control.value
    saveQuality(quality)
    for (const other of qualityControls) other.value = quality
    resize()
    scene?.reset()
  }
}
const keys = new Set()
const views = ['Chase', 'Wide', 'Hood', 'TV Pod']
const defaultView = 3
let muted = false,
  audio,
  view = defaultView,
  previous = 0,
  seconds = 0
let azimuth = 0.5,
  elevation = 0.16,
  distance = 6,
  heading = at(0).yaw
function changeMode(next) {
  const wasPhoto = mode === 'photo'
  mode = next
  if (wasPhoto !== (mode === 'photo')) resize()
  document.body.classList.toggle('paused', mode === 'pause')
  document.body.classList.toggle('photo', mode === 'photo')
  keys.clear()
  document.querySelectorAll('.held').forEach((button) => button.classList.remove('held'))
  previous = 0
  scene.reset()
}
function restart() {
  boards.reset()
  document.body.classList.remove('finished')
  race.reset()
  race.best = bestLap(circuit.id, car.open, weather)
  recording = recorder()
  heading = at(0).yaw
  setView(defaultView)
  changeMode('drive')
}
function photo() {
  if (mode === 'drive') {
    azimuth = 0.61
    distance = 5.8
    elevation = 0.14
    changeMode('photo')
  } else changeMode('drive')
}
function sound() {
  muted = !muted
  el('sound').setAttribute('aria-pressed', String(!muted))
}
let guidance = false
const guideKey = 'rainline:guide'
try {
  guidance = localStorage.getItem(guideKey) === 'true'
} catch {}
function syncGuide() {
  for (const id of ['guide', 'guideOption']) el(id).setAttribute('aria-pressed', String(guidance))
  el('guideOption').querySelector('b').textContent = guidance ? 'On' : 'Off'
}
syncGuide()
function toggleGuide() {
  guidance = !guidance
  syncGuide()
  try {
    localStorage.setItem(guideKey, String(guidance))
  } catch {}
  scene.reset()
}
function setView(index) {
  view = index
  const label = 'Change camera (C) · ' + views[view]
  el('view').title = label
  el('view').setAttribute('aria-label', label)
}
setView(defaultView)
function cycle() {
  setView((view + 1) % views.length)
  scene.reset()
}
const pause = () => changeMode(mode === 'drive' ? 'pause' : 'drive')
function switchCar() {
  if (race.started || mode !== 'drive') return
  park(scene, car)
  car = cars[car.open ? 0 : 1]
  selectCar()
  restart()
}
function newGame() {
  if (mode === 'photo' || picker.open) return
  const previousMode = mode
  changeMode('pause')
  audio?.(race, 0, false)
  showSetup(car.open, forecast, () => changeMode(previousMode))
}
function showRecords() {
  if (mode === 'photo') return
  const wasDriving = mode === 'drive'
  if (wasDriving) changeMode('pause')
  boards.show(() => {
    if (wasDriving) changeMode('drive')
  })
}
function claim() {
  changeMode('pause')
  el('signature').select()
}
const actions = {
  claim,
  showRecords,
  guide: toggleGuide,
  guideOption: toggleGuide,
  course: newGame,
  tracks: newGame,
  car: switchCar,
  pause,
  photo,
  sound,
  view: cycle,
  restart,
  resume: pause,
  back: photo,
  save() {
    scene.render(seconds, true)
    const link = document.createElement('a')
    link.download = 'Rainline.png'
    link.href = canvas.toDataURL()
    link.click()
  },
}
for (const [id, fn] of Object.entries(actions))
  el(id).onclick = () => {
    if (mode !== 'loading' && !picker.open) fn()
  }

const shortcuts = {
  KeyB: showRecords,
  KeyL: toggleGuide,
  KeyT: newGame,
  KeyV: switchCar,
  Escape: pause,
  KeyP: photo,
  KeyM: sound,
  KeyC: cycle,
  KeyR: restart,
}
const inputs = {
  KeyW: 'ArrowUp',
  KeyS: 'ArrowDown',
  KeyA: 'ArrowLeft',
  KeyD: 'ArrowRight',
  Space: 'ArrowDown',
}
function press(code) {
  if (mode !== 'drive') return
  keys.add(code)
  if (!audio && window.AudioContext) audio = createSound()
}
addEventListener('keydown', (e) => {
  if (el('records').open) return
  if (e.target.closest('select')) return
  if (e.target === el('signature')) {
    if (e.code === 'Escape') {
      e.preventDefault()
      e.target.blur()
    }
    return
  }
  if (
    e.code === 'Enter' &&
    !picker.open &&
    document.activeElement === document.body &&
    ((mode === 'drive' && !el('claim').hidden) || (mode === 'pause' && el('signature').offsetWidth))
  ) {
    e.preventDefault()
    if (!e.repeat) claim()
    return
  }
  if (race?.finished && !['KeyR', 'KeyT', 'KeyB'].includes(e.code)) return
  if (picker.open || mode === 'loading' || e.ctrlKey || e.altKey || e.metaKey) return
  const code = inputs[e.code] || e.code
  if (code.startsWith('Arrow') || shortcuts[code]) e.preventDefault()
  if (e.repeat) return
  if (shortcuts[code]) shortcuts[code]()
  else if (code.startsWith('Arrow')) press(code)
})
addEventListener('keyup', (e) => keys.delete(inputs[e.code] || e.code))
for (const btn of document.querySelectorAll('[data-key]')) {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId)
    btn.classList.add('held')
    press(btn.dataset.key)
  }
  btn.onlostpointercapture = () => {
    keys.delete(btn.dataset.key)
    btn.classList.remove('held')
  }
}
addEventListener('blur', () => {
  keys.clear()
  if (race?.started && mode === 'drive') changeMode('pause')
})
canvas.onpointerdown = (e) => {
  if (mode === 'photo') canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove = (e) => {
  if (mode !== 'photo' || !canvas.hasPointerCapture(e.pointerId)) return
  azimuth += e.movementX * 0.008
  elevation = clamp(elevation + e.movementY * 0.006, -0.07, 1.43)
}
canvas.onwheel = (e) => {
  if (mode === 'photo') distance = clamp(distance * Math.exp(e.deltaY * 0.0015), 3.7, 10)
}

function follow(dt) {
  const road = at(race.s),
    p = point(race.s, race.offset)
  scene.setShadowCenter(p.x, p.y, p.z)
  const speed = Math.max(0, race.speed)
  const intro = view === 0 && race.lap === 1 ? Math.exp(-race.time * 3.35) : 0
  const portrait = Math.max(0, 1.28 - camera.aspect)
  const orbit = mode === 'photo',
    hood = view === 2 && !orbit
  const target = road.yaw + race.heading
  if (mode === 'drive') heading += angle(target - heading) * (1 - Math.exp(-dt * 8))
  if (view === 3 && !orbit) return mountPod(camera, car)
  const yaw = orbit ? target + azimuth : hood ? target : heading - intro * (0.32 - portrait * 0.18)
  const { ride } = race
  const d = orbit
    ? (distance + portrait * 1.85) * Math.cos(elevation)
    : hood
      ? -1
      : view === 1
        ? 9.8
        : (race.open ? 5.68 : 6.67) - intro * 0.45 + portrait * 1.65 + ride.chase
  const height = orbit
    ? Math.max(0.16, 0.69 + distance * Math.sin(elevation))
    : hood
      ? 1.18 + ride.height + ride.pitch
      : view === 1
        ? 3.4
        : (race.open ? 1.87 : 1.938) - 0.58 * intro + ride.height - ride.chase * 0.23
  const back = new Vector3(-Math.sin(yaw), 0, Math.cos(yaw))
  camera.position.copy(p).addScaledVector(back, d)
  const sway = hood || orbit ? 0 : ride.sway
  camera.position.x -= sway * Math.cos(road.yaw)
  camera.position.z -= sway * Math.sin(road.yaw)
  // Account for the corner's sagitta behind the car, especially on the hairpin.
  const cameraS = race.s - d * Math.cos(yaw - road.yaw)
  const behind = at(cameraS)
  const lateral =
    (camera.position.x - behind.x) * Math.cos(behind.yaw) +
    (camera.position.z - behind.z) * Math.sin(behind.yaw)
  const correction = clamp(lateral, -barrier(cameraS, -1) + 0.6, barrier(cameraS, 1) - 0.6) - lateral
  camera.position.x += correction * Math.cos(behind.yaw)
  camera.position.z += correction * Math.sin(behind.yaw)
  camera.position.y += height - road.pitch * d * Math.cos(yaw - road.yaw)
  const cant = bank(race.s, race.offset)
  if (circuit.banks) {
    // Stay above the banking even when orbiting uphill from the car.
    const surface = point(cameraS, lateral + correction).y
    camera.position.y = Math.max(camera.position.y, surface + (orbit ? 0.18 : height * 0.78))
  }
  if (orbit && shelter(race.s)) camera.position.y = Math.min(camera.position.y, p.y + 4.4)
  camera.position.y += race.impact * 0.05 * Math.sin(seconds * 93)
  if (hood) {
    p.addScaledVector(back, -12)
    p.y += 1 + (road.pitch + ride.pitch * 0.47) * 12 + ride.height
  } else p.y += orbit ? 0.69 : view === 1 ? 1.08 : (race.open ? 1.11 : 1.151) - 0.04 * intro
  camera.fov = (orbit ? 43 : hood ? 68 : 41.5 + speed * 0.09 + intro * 3) + portrait * 41
  if (circuit.stage && !orbit && !hood) camera.fov += 6
  camera.updateProjectionMatrix()
  camera.lookAt(p)
  if (!orbit)
    camera.rotateZ((cant?.roll ?? 0) * (hood ? 0.91 : 0.31) + (hood ? ride.roll * 0.7 : -ride.sway * 0.042))
}

let base
function frame(now) {
  requestAnimationFrame(frame)
  if (picker.open || mode === 'loading' || !scene) return
  const dt = previous ? Math.min(0.15, (now - previous) / 1000) : 0
  previous = now
  // Brake overrides throttle on overlapping keys or touches, but holding
  // both at a standstill must not accidentally engage reverse.
  const gas = keys.has('ArrowDown')
    ? keys.has('ArrowUp')
      ? -Math.sign(race.speed)
      : -1
    : Number(keys.has('ArrowUp'))
  const steer = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
  if (mode === 'drive') {
    seconds += dt
    for (let t = 0; t < dt; t += 1 / 120) {
      const lap = race.lap
      race.step(Math.min(dt - t, 1 / 120), gas, steer)
      if (race.lap !== lap || race.finished) {
        boards.finish(race.last, recording.finish(race.last, race.offset), race.newBest)
        if (race.finished) break
      } else recording.sample(race)
    }
    if (!el('claim').hidden && race.time > 7) boards.reset()
    for (const rotor of rotors) {
      const transform = rotor.position
        ? rotor.position(seconds, new Matrix4())
        : new Matrix4().makeRotationZ(seconds * 0.57 + rotor.offset).setPosition(rotor.x, rotor.y, rotor.z)
      scene.model.updateTransform(rotor, transform)
    }
    base = positionCar(scene, car, race)
    if (tunnels.length) lightGallery(scene, race.s)
    if (circuit.night) floodlights(scene, race.s)
  }
  const brakeIn = guide.update(scene.model, race, guidance && mode !== 'photo' && race.speed >= 0)
  if (mode === 'drive') hud(race, brakeIn, boards.frames)
  if (race.finished && mode === 'drive') {
    document.body.classList.add('finished')
    changeMode('pause')
  }
  audio?.(race, gas, mode === 'drive' && !muted)
  follow(dt)
  drawGhost(scene, car, race, mode === 'photo' ? null : boards.frames)
  if (base && plume) plume(scene, base, race, mode === 'drive' ? dt : 0, seconds)
  beads?.(scene, race.speed, mode === 'drive' ? dt : 0, mode !== 'photo' && shelter(race.s) < 0.99)
  scene.uniforms.motionBlur.value =
    mode === 'drive' && graphicsPreset(quality).motionBlur ? shutterFraction(race.speed, dt) : 0
  scene.render(seconds)
  if (loading.isConnected) {
    progress(100, 'Ready')
    requestAnimationFrame(() => loading.remove())
  }
}
showSetup(car.open, forecast)
requestAnimationFrame(frame)
