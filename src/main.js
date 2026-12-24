import './style.css'
import { loadVenue } from './circuits/calendar.js'
import { floodlights } from './circuits/night.js'
import { lightGallery } from './circuits/harbour.js'
import { createEngine, resolutionPreference } from '@nbonamy/3d'
import { Vector3, Matrix4 } from 'three'
import { setupPicker, bestLap, resolveWeather, updateCourse } from './selection.js'
import { selectCircuit, circuit, shelter, at, point, angle, barrier, bank, tunnels } from './track.js'
import { world } from './world.js'
import { vehicle, positionCar, positionRival, mountPod } from './car.js'
import { shutterFraction } from './ride.js'
import { racingGuide } from './guide.js'
import { Race, clamp } from './race.js'
import { rollingStart } from './rolling-start.js'
import { el, hud, setupMap } from './hud.js'
import { createSound } from './sound.js'
import { lens } from './lens.js'
import { scoreboards } from './arcade.js'
import { drawGhost } from './ghost.js'
import { recorder } from './records.js'
import { LapTiming } from './timing.js'
import { vehicles, getCar } from './vehicles.js'
import { spray } from './spray.js'
import { multiplayerUI, raceDisplay } from './multiplayer/ui.js'
import { graphicsPreset, graphicsProfile, graphicsWorld, readQuality, saveQuality } from './graphics.js'

const boards = scoreboards()
let recording, timing
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  for (const id of ['selection', 'gameSelection']) el(id).href = 'http://127.0.0.1:8787/'
}
const cars = vehicles.map((spec) => vehicle(spec.id))
const picker = el('picker')
const options = new URLSearchParams(location.search)
let car = cars.find((item) => item.carId === getCar(options.get('car')).id)
let engine, engineMode, scene, camera, race, venue, guide, plume, beads, rotors
let quality = readQuality()
const resolutionKey = 'rainline.resolution'
const initialResolution = resolutionPreference(window, resolutionKey)
let mode = 'setup',
  weather,
  forecast = options.get('weather')
let match,
  heat,
  rival,
  loadingRound,
  generation = 0
const setup = setupPicker(
  (config) => (match ? match.start() : startRace(config)),
  (config) => match?.choose(config),
)
const multiplayer = multiplayerUI(setup, roomChanged)
function soloSettings() {
  return { car: car.carId, circuit: circuit.id, weather: forecast }
}
function roomChanged(next) {
  match = next
  if (!match || match.phase === 'lobby') {
    generation++
    scene = heat = rival = loadingRound = null
    changeMode('setup')
    loading.remove()
    document.body.classList.remove('online', 'driving', 'finished')
    el('gap').hidden = el('signal').hidden = true
    if (!match) setup.show(setup.read())
    return
  }
  if (match.phase === 'loading' && loadingRound !== match.round) {
    loadingRound = match.round
    startRace(match.settings)
    return
  }
  if (!scene || mode === 'loading') return
  const nextMode = match.connected && ['running', 'loading'].includes(match.phase) ? 'drive' : 'hold'
  if (mode !== nextMode) changeMode(nextMode)
}
function selectCar() {
  race = new Race(bestLap(circuit.id, car.carId, weather), car.carId, weather === 'sunny')
  timing = new LapTiming(car.carId, weather)
  boards.select(car.carId, weather)
  el('car').textContent = car.spec.name
}
const loading = el('loading')
const canvas = document.querySelector('canvas')
function progress(percent, stage) {
  loading.querySelector('progress').value = percent
  el('percent').textContent = percent + '%'
  if (el('stage').textContent !== stage) el('stage').textContent = stage
}
// Let the browser paint the stage before synchronous texture and model work.
const paint = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 0)))
async function loadCircuit(token, initial = false) {
  const selected = quality
  const preset = graphicsPreset(selected)
  if (initial) {
    progress(8, 'Starting graphics')
    await paint()
    if (token !== generation) return
    // Keep the map for the whole race, including quality changes while paused.
    const nextVenue = await loadVenue(circuit)
    if (token !== generation) return
    venue = nextVenue
  }
  const grid = match ? [car, rival] : [car]
  const nextGuide = racingGuide()
  const nextRotors = []
  const course = graphicsWorld(world(grid, nextRotors, nextGuide, race.sunny, venue), selected)
  if (initial) {
    progress(18, 'Loading circuit')
    await paint()
    if (token !== generation) return
  }

  if (!engine) {
    engine = createEngine(canvas, { mode: preset.mode, resolutionKey })
    // The pre-race choice also works when the browser blocks storage.
    engine.setResolution(initialResolution.mode)
  }
  const loaded = await engine.load(course, {
    mode: preset.mode,
    onProgress({ completed, total }) {
      if (!initial || token !== generation) return
      if (completed === total) progress(66, 'Building circuit')
      else progress(18 + Math.round((48 * completed) / total), 'Loading circuit')
    },
  })
  if (token !== generation) return
  engineMode = preset.mode
  appliedQuality = selected
  scene = loaded
  camera = scene.camera
  rotors = nextRotors
  guide = nextGuide
  const rain = !race.sunny && engineMode !== 'basic'
  plume = rain ? spray() : null
  beads = rain ? lens() : null
  base = remoteBase = null
  if (match) rival.parked = false
  resize()
  if (initial) {
    progress(90, 'Lighting the grid')
    await paint()
  }
}
async function startRace(config) {
  const token = ++generation
  if (race) audio?.(race, 0, false)
  picker.close()
  boards.reset()
  mode = 'loading'
  document.body.classList.remove('paused', 'driving', 'finished')
  document.body.classList.toggle('online', !!match)
  document.body.append(loading)
  el('gap').hidden = el('cancelLoad').hidden = !match
  el('signal').hidden = true
  scene = null
  progress(0, 'Starting up')
  forecast = config.weather
  weather = match ? match.weather : resolveWeather(forecast)
  selectCircuit(config.circuit)
  updateCourse(weather)
  setupMap()
  const selectedCar = getCar(config.car).id
  wakeAudio()
  if (!muted) audio?.prepare(selectedCar)
  if (match) {
    heat = match.prepare()
    race = heat.me
    car = vehicle(selectedCar, { alternate: !match.host })
    rival = vehicle(selectedCar, { alternate: match.host, remote: true })
    canvas.setAttribute('aria-label', circuit.name + ' head to head')
  } else {
    car = cars.find((item) => item.carId === selectedCar)
    selectCar()
  }
  try {
    await loadCircuit(token, true)
    if (token !== generation) return
    if (match) {
      heading = at(0).yaw
      changeMode('drive')
    } else {
      restart()
    }
  } catch (err) {
    if (token !== generation) return
    if (match) {
      console.error(err)
      return multiplayer.leave('Unable to load the circuit. Please try again.')
    }
    el('stage').textContent = 'Unable to load the circuit'
    el('percent').textContent = ''
    throw err
  }
}
function resize() {
  if (!scene) return
  scene.resize(innerWidth, innerHeight, graphicsProfile(quality, innerWidth, innerHeight, mode === 'photo'))
}
addEventListener('resize', resize)
for (const panel of document.querySelectorAll('[data-graphics]')) {
  panel.append(el('graphicsOptions').content.cloneNode(true))
  panel.querySelector('[data-graphics-quality]').id = panel.dataset.graphics + 'Quality'
  panel.querySelector('[data-resolution]').id = panel.dataset.graphics + 'Resolution'
}
const resolutionControls = document.querySelectorAll('[data-resolution]')
for (const control of resolutionControls) {
  control.value = initialResolution.mode
  control.onchange = () => {
    const value = control.value === 'auto' ? 'auto' : Number(control.value)
    if (engine) engine.setResolution(value)
    else initialResolution.set(value)
    for (const other of resolutionControls) other.value = value
  }
}
const qualityControls = document.querySelectorAll('[data-graphics-quality]')
let changingQuality, appliedQuality
async function applyQuality() {
  if (!scene || mode === 'loading' || changingQuality === generation || quality === appliedQuality) return
  // Replace only the graphics. Race clocks, controls, ghosts and room state
  // keep running independently of asset loading and GPU setup.
  const token = generation
  changingQuality = token
  canvas.setAttribute('aria-busy', 'true')
  try {
    while (token === generation && (
      graphicsPreset(quality).mode !== engineMode ||
      graphicsPreset(quality).scene !== graphicsPreset(appliedQuality).scene
    )) await loadCircuit(token)
    if (token === generation && appliedQuality !== quality) {
      appliedQuality = quality
      resize()
      scene.reset()
    }
  } catch (error) {
    if (token !== generation) return
    console.error('Unable to switch graphics quality', error)
    quality = appliedQuality
    saveQuality(quality)
    for (const control of qualityControls) control.value = quality
    resize()
  } finally {
    if (changingQuality === token) {
      changingQuality = undefined
      canvas.removeAttribute('aria-busy')
    }
  }
}
for (const control of qualityControls) {
  control.value = quality
  control.onchange = () => {
    quality = control.value
    saveQuality(quality)
    for (const other of qualityControls) other.value = quality
    if (!picker.open) applyQuality()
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
  if (mode !== 'drive' && race) audio?.(race, 0, false)
  if (wasPhoto !== (mode === 'photo')) resize()
  document.body.classList.toggle('paused', mode === 'pause')
  document.body.classList.toggle('photo', mode === 'photo')
  keys.clear()
  document.querySelectorAll('.held').forEach((button) => button.classList.remove('held'))
  previous = 0
  scene?.reset()
}
function restart() {
  boards.reset()
  document.body.classList.remove('finished')
  race.beginRollingStart(rollingStart(race.carId, race.sunny))
  race.best = bestLap(circuit.id, car.carId, weather)
  race.best = Math.min(race.best, timing.best ?? Infinity)
  timing.reset()
  recording = recorder(race.launch.lineOffset)
  heading = at(race.s).yaw + race.heading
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
// Unlock playback on a gesture, including for guests whose start arrives over the network.
function wakeAudio() {
  if (muted) return
  try {
    audio ??= createSound()
    audio.resume()
  } catch (error) {
    // Audio hardware may be unavailable. Let the race start and M retry.
    muted = true
    el('sound').setAttribute('aria-pressed', 'false')
    console.warn('Could not start audio', error)
  }
}
el('multiplayer').addEventListener('click', wakeAudio)
function sound() {
  muted = !muted
  el('sound').setAttribute('aria-pressed', String(!muted))
  if (muted) audio?.(race, 0, false)
  else {
    wakeAudio()
    audio?.prepare(race.carId)
  }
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
const pause = () => (match ? match.pause() : changeMode(mode === 'drive' ? 'pause' : 'drive'))
function switchCar() {
  if (race.started || mode !== 'drive') return
  const next = cars[(cars.indexOf(car) + 1) % cars.length]
  startRace({ ...soloSettings(), car: next.carId })
}
function newGame() {
  if (mode === 'photo' || picker.open) return
  const previousMode = mode
  changeMode('pause')
  setup.show(soloSettings(), () => {
    changeMode(previousMode)
    applyQuality()
  })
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
    scene.renderCapture(seconds)
    const link = document.createElement('a')
    link.download = 'Rainline.png'
    link.href = canvas.toDataURL()
    link.click()
  },
}
const onlineActions = new Set([cycle, toggleGuide, pause, sound])
for (const [id, fn] of Object.entries(actions))
  el(id).onclick = () => {
    if (mode !== 'loading' && !picker.open && (!match || onlineActions.has(fn))) fn()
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
  wakeAudio()
}
addEventListener('keydown', (e) => {
  if (el('records').open || el('invite').open || el('duelMenu').open) return
  if (e.target instanceof HTMLSelectElement) return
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
  if (!match && race?.finished && !['KeyR', 'KeyT', 'KeyB'].includes(e.code)) return
  if (picker.open || mode === 'loading' || e.ctrlKey || e.altKey || e.metaKey) return
  const code = inputs[e.code] || e.code
  if (code.startsWith('Arrow') || shortcuts[code]) e.preventDefault()
  if (e.repeat) return
  if (shortcuts[code] && (!match || onlineActions.has(shortcuts[code]))) shortcuts[code]()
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
  if (!match && race?.started && mode === 'drive') changeMode('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (race) audio?.(race, 0, false)
    match?.pause()
  }
})
addEventListener('pagehide', () => match?.room.leave())
function bindPhotoControls() {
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
}
bindPhotoControls()

function follow(dt) {
  const grid = match && view === 0 ? Math.exp(-race.time * 0.74) : 0
  const road = at(race.s),
    p = point(race.s, race.offset * (1 - grid))
  if (scene.mode === 'hdr') scene.setShadowCenter(p.x, p.y, p.z)
  const speed = Math.max(0, race.speed)
  const intro = !match && view === 0 && race.lap === 1 ? Math.exp(-race.time * 3.35) : 0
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
        : (race.open ? 5.68 : 6.67) -
          intro * 0.45 +
          portrait * 1.65 +
          ride.chase +
          grid * (1.3 + portrait * 2.7)
  const height = orbit
    ? Math.max(0.16, 0.69 + distance * Math.sin(elevation))
    : hood
      ? 1.18 + ride.height + ride.pitch
      : view === 1
        ? 3.4
        : (race.open ? 1.87 : 1.938) - 0.58 * intro + ride.height - ride.chase * 0.23 + grid * 0.8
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

function stepTimeTrial(dt, gas, steer) {
  // At 50 ms, six steps leave a floating-point residue. A seventh step
  // would divide the rolling start's change in heading by almost zero.
  for (let t = 0; dt - t > 1e-9; t += 1 / 120) {
    const lap = race.lap
    const before = { s: race.s, time: race.time, lap, rolling: race.rolling }
    race.step(Math.min(dt - t, 1 / 120), gas, steer)
    timing.update(before, race)
    if (race.lap !== lap || race.finished) {
      const replay = recording.finish(race.last, race.offset)
      timing.finish(replay)
      boards.finish(race.last, replay, race.newBest)
      if (race.finished) break
    } else if (!race.rolling) recording.sample(race)
  }
  if (!el('claim').hidden && race.time > 7) boards.reset()
}

let base, remoteBase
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
    if (match) match.frame(gas, steer)
    else if (!loading.isConnected) stepTimeTrial(dt, gas, steer)
  }
  const other = heat?.opponent()
  if (mode === 'drive' || !base) {
    if (mode === 'drive') seconds += dt
    // Place turbines, observation wheels and fountains once on Low. Moving
    // these meshes requires transforming and uploading their vertices.
    if (!base || engineMode !== 'basic') {
      for (const rotor of rotors) {
        const transform = rotor.position
          ? rotor.position(seconds, new Matrix4())
          : new Matrix4().makeRotationZ(seconds * 0.57 + rotor.offset).setPosition(rotor.x, rotor.y, rotor.z)
        scene.model.updateTransform(rotor, transform)
      }
    }
    base = positionCar(scene, car, race)
    remoteBase = other && positionRival(scene, rival, other, race)
    if (scene.mode === 'hdr') {
      if (tunnels.length) lightGallery(scene, race.s)
      if (circuit.night || circuit.streetlights) floodlights(scene, race.s)
    }
  }
  const brakeIn = guide.update(scene.model, race, guidance && mode !== 'photo' && race.speed >= 0)
  const throttle = race.rolling ? Number(!race.braking) : gas
  if (mode === 'drive') hud(race, brakeIn, match ? null : boards.frames, other, match ? null : timing.view(race), throttle)
  if (!match) {
    el('signal').hidden = mode !== 'drive' || (!race.rolling && race.time >= 1)
    el('signalText').textContent = race.rolling ? 'Rolling start · control at the line' : 'Go!'
    el('lights').hidden = el('leaveGrid').hidden = true
  }
  if (!match && race.finished && mode === 'drive') {
    document.body.classList.add('finished')
    changeMode('pause')
  }
  const audible = mode === 'drive' && !muted && !document.hidden && !loading.isConnected
  audio?.(race, throttle, audible, { view, other, otherGas: heat?.peerGas })
  follow(dt)
  if (match && mode === 'drive') raceDisplay(match, race, other, camera, view)
  if (!match) drawGhost(scene, car, race, mode === 'photo' || race.rolling ? null : boards.frames)
  if (base && plume) plume(scene, base, race, mode === 'drive' ? dt : 0, seconds, remoteBase, other)
  beads?.(scene, race.speed, mode === 'drive' ? dt : 0, mode !== 'photo' && shelter(race.s) < 0.99)
  scene.uniforms.motionBlur.value =
    mode === 'drive' && graphicsPreset(quality).motionBlur ? shutterFraction(race.speed, dt) : 0
  // Keep the grid, countdown, paused views and photo previews out of GPU timing.
  const playing = mode === 'drive' && race.started && !race.finished && (!match || heat.tick > match.base)
  scene.render(seconds, false, playing)
  if (loading.isConnected && loading.querySelector('progress').value < 100) {
    const token = generation
    progress(100, 'Ready')
    requestAnimationFrame(() => {
      if (token !== generation) return
      loading.remove()
      match?.loaded(heat)
    })
  }
}
setup.show(soloSettings())
requestAnimationFrame(frame)
