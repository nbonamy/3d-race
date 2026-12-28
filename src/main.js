import './style.css'
import './rally/rally.css'
import { activity } from './activity.js'
import { loadVenue } from './circuits/calendar.js'
import { floodlights } from './circuits/night.js'
import { lightGallery } from './circuits/harbour.js'
import { createEngine, resolutionPreference } from '@nbonamy/3d'
import { Vector3 } from 'three'
import { setupPicker, bestLap, resolveWeather, updateCourse } from './selection.js'
import { isRally, selectCircuit, circuit, shelter, at, point, angle, barrier, bank, project, tunnels } from './track.js'
import { world } from './world.js'
import { mountCockpit } from './cars/cockpit.js'
import { rearView } from './cars/onboard.js'
import { trackVisibility } from './visibility.js'
import { vehicle, positionCar, positionRival, mountPod } from './car.js'
import { shutterFraction } from './ride.js'
import { racingGuide } from './guide.js'
import { createCoDriver } from './rally/codriver.js'
import { slipAngle } from './rally/physics.js'
import { landHeight } from './rally/ground.js'
import { afterFinish, runoutTime } from './rally/finish.js'
import { Race, clamp, formatTime } from './race.js'
import { steeringAt, steeringDirection } from './steering-input.js'
import { rollingStart, stageStart } from './rolling-start.js'
import { el, hud, label, setupMap } from './hud.js'
import { createSound } from './sound.js'
import { lens } from './lens.js'
import { scoreboards } from './arcade.js'
import { drawGhost } from './ghost.js'
import { TimeTrial } from './time-trial.js'
import { garage, getCar } from './vehicles.js'
import { spray } from './spray.js'
import { multiplayerUI, raceDisplay } from './multiplayer/ui.js'
import { graphicsPreset, graphicsProfile, graphicsWorld, readQuality, saveQuality } from './graphics.js'

const boards = scoreboards()
const coDriver = createCoDriver()
let trial, runout, rivalRunout
if (['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
  for (const id of ['selection', 'gameSelection']) el(id).href = 'http://127.0.0.1:8787/'
}
const cars = garage.map((spec) => vehicle(spec.id))
const picker = el('picker')
const options = new URLSearchParams(location.search)
const backend = !options.has('webgl2') && navigator.gpu ? 'webgpu' : 'webgl2'
const initialCar = getCar(options.get('car') ?? (isRally() ? 'yaris' : 'gt'))
let car = cars.find((item) => item.carId === initialCar.id)
let engine, engineMode, scene, camera, race, venue, guide, plume, beads, updateVisibility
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
    activity.end()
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
  if (match.phase === 'finished') activity.end(true)
  const nextMode = match.connected && ['running', 'loading'].includes(match.phase) ? 'drive' : 'hold'
  if (mode !== nextMode) changeMode(nextMode)
}
function selectCar() {
  race = new Race(bestLap(circuit.id, car.carId, weather), car.carId, weather === 'sunny')
  trial = new TimeTrial(race, weather, boards.finish)
  boards.select(car.carId, weather)
  el('car').textContent = car.spec.name
}
const loading = el('loading')
let canvas = document.querySelector('canvas')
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
  // Building the cockpit installs new joints. The live scene keeps its
  // original rig until the replacement pipelines are ready.
  const drivers = match ? [car, rival] : [car]
  const grid = initial ? drivers : drivers.map((item) => vehicle(item.carId, item))
  const nextGuide = racingGuide()
  const nextRotors = []
  const reduced = preset.scene === 'reduced'
  const sky = backend === 'webgpu' && !reduced
    ? await import('./horizon.wgsl.js').then((m) => m.skyWGSL, () => undefined)
    : undefined
  if (token !== generation) return
  const course = graphicsWorld(world(grid, nextRotors, nextGuide, race.sunny, venue, reduced, sky), selected)
  if (initial) {
    progress(18, 'Loading circuit')
    await paint()
    if (token !== generation) return
  }

  if (!engine) {
    engine = createEngine(canvas, {
      mode: preset.mode,
      resolutionKey,
      backend,
      onCanvasChange(next) {
        canvas = next
        bindPhotoControls()
      },
    })
    // The pre-race choice also works when the browser blocks storage.
    engine.setResolution(initialResolution.mode)
  }
  const loaded = await engine.load(course, {
    mode: preset.mode,
    // Low and a missing native sky use the existing WebGL 2 colour pipeline.
    backend: sky ? undefined : 'webgl2',
    onProgress({ completed, total }) {
      if (!initial || token !== generation) return
      if (completed === total) progress(66, 'Building circuit')
      else progress(18 + Math.round((48 * completed) / total), 'Loading circuit')
    },
  })
  if (token !== generation) return
  engineMode = preset.mode
  appliedQuality = selected
  if (!initial) drivers.forEach((item, i) => Object.assign(item, grid[i]))
  scene = loaded
  camera = scene.camera
  updateVisibility = trackVisibility(scene.model, nextRotors, scene)
  guide = nextGuide
  const rain = !race.sunny && engineMode !== 'basic'
  plume = rain || circuit.gravel ? spray(circuit.gravel, race.sunny, reduced) : null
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
  activity.end()
  const token = ++generation
  if (race) audio?.(race, 0, false)
  picker.close()
  boards.reset()
  trial = runout = rivalRunout = null
  coDriver.reset()
  showCheckpoint()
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
  document.body.classList.toggle('rally', isRally())
  setupMap()
  const selectedCar = getCar(config.car).id
  document.body.classList.toggle('has-handbrake', !!getCar(selectedCar).rally)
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
      setView(isRally() ? 0 : view)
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
let stillFrames = 0
function resize() {
  if (!scene) return
  stillFrames = 0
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
    // Wake a settled pause view after changing the render resolution.
    stillFrames = 0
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
const steeringChanges = [], handbrakeChanges = []
const leverKey = code => code === 'ShiftLeft' || code === 'ShiftRight'
const lever = () => Number(keys.has('ShiftLeft') || keys.has('ShiftRight'))
const direction = () => steeringDirection(keys, race?.spec.rally)
const views = ['Chase', 'Wide', 'Hood', 'TV Pod', 'Cockpit']
const rear = rearView()
const defaultView = 3
function startingView() {
  if (options.get('view') === 'cockpit' && !car.open) return 4
  return isRally() ? 0 : defaultView
}
let muted = false,
  audio,
  view = defaultView,
  previous = 0,
  seconds = 0
let azimuth = 0.5,
  elevation = 0.16,
  distance = 6,
  heading = at(0).yaw
function releaseControls() {
  keys.clear()
  steeringChanges.length = handbrakeChanges.length = 0
  document.querySelectorAll('.held').forEach((button) => button.classList.remove('held'))
}
function changeMode(next, keepInput = false) {
  trial?.cancelPendingCheckpoint()
  stillFrames = 0
  const wasPhoto = mode === 'photo'
  mode = next
  if (mode !== 'drive') {
    activity.pause()
    coDriver.reset()
    if (race) audio?.(race, 0, false)
  }
  if (wasPhoto !== (mode === 'photo')) resize()
  document.body.classList.toggle('paused', mode === 'pause')
  document.body.classList.toggle('photo', mode === 'photo')
  if (keepInput) steeringChanges.length = handbrakeChanges.length = 0
  else releaseControls()
  previous = 0
  scene?.reset()
}
function restart() {
  activity.end()
  coDriver.reset()
  runout = null
  boards.reset()
  document.body.classList.remove('finished')
  trial.restart(isRally() ? stageStart() : rollingStart(race.carId, race.sunny), bestLap(circuit.id, car.carId, weather))
  showCheckpoint()
  heading = at(race.s).yaw + race.heading
  setView(startingView())
  changeMode('drive')
}
function showCheckpoint() {
  const saved = trial?.checkpoint
  el('checkpoint').hidden = el('restartLap').hidden = !saved
  el('restart').textContent = saved ? 'Return to checkpoint' : 'Restart'
  if (!saved) return
  const time = formatTime(saved.state.time)
  el('checkpointTime').textContent = time
  el('checkpoint').setAttribute('aria-label', 'Return to checkpoint at ' + time)
  el('checkpointLabel').textContent = race.practice ? 'Practice' : 'Checkpoint'
}
function savePoint() {
  if (mode !== 'drive' || !trial?.saveCheckpoint({ view, heading, seconds })) return
  showCheckpoint()
}
function retry() {
  const saved = trial.rewind()
  if (!saved) return restart()
  activity.end()
  coDriver.reset()
  heading = saved.heading
  seconds = saved.seconds
  setView(saved.view)
  // Keep the driver's currently held keys, never replay the old inputs.
  changeMode('drive', mode === 'drive')
  plume?.reset()
  if (beads) beads = lens()
  showCheckpoint()
}
function recover() {
  if (mode !== 'drive' || loading.isConnected || (match && (match.phase !== 'running' || match.countdown))) return
  const driver = match ? heat : trial
  if (!driver.recover()) return
  // Don't carry a held brake into reverse, or a slide into the next start.
  releaseControls()
  heading = at(race.s).yaw
  plume?.reset()
  scene.reset()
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
const paceKey = 'rainline:pace'
let showPace = true
try {
  // Both the former spoken and visual modes now show the same symbols.
  showPace = localStorage.getItem(paceKey) !== 'off'
} catch {}
function syncPace() {
  el('paceOption').querySelector('b').textContent = showPace ? 'On' : 'Off'
  el('paceOption').setAttribute('aria-pressed', String(showPace))
}
function togglePace() {
  if (!isRally()) return
  showPace = !showPace
  coDriver.reset()
  syncPace()
  try { localStorage.setItem(paceKey, showPace ? 'on' : 'off') } catch {}
}
syncPace()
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
  stillFrames = 0
  scene.reset()
}
function setView(index) {
  view = car.open && index === 4 ? defaultView : index
  const label = 'Change camera (C) · ' + views[view]
  el('view').title = label
  el('view').setAttribute('aria-label', label)
}
setView(startingView())
function cycle() {
  setView((view + 1) % (car.open ? 4 : views.length))
  stillFrames = 0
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
  paceOption: togglePace,
  course: newGame,
  tracks: newGame,
  car: switchCar,
  pause,
  photo,
  sound,
  view: cycle,
  savePoint,
  checkpoint: retry,
  restart: retry,
  restartLap: restart,
  resume: pause,
  back: photo,
  save() {
    scene.renderCapture(seconds)
    stillFrames = 0
    const link = document.createElement('a')
    link.download = 'Rainline.png'
    link.href = engine.canvas.toDataURL()
    link.click()
  },
}
const onlineActions = new Set([cycle, toggleGuide, togglePace, pause, sound, recover])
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
  KeyM: sound,
  KeyN: togglePace,
  KeyC: cycle,
  KeyR: retry,
  KeyZ: recover,
}
const shiftedShortcuts = { KeyP: photo, KeyR: restart }
const inputs = {
  KeyW: 'ArrowUp',
  KeyS: 'ArrowDown',
  KeyA: 'ArrowLeft',
  KeyD: 'ArrowRight',
  Space: 'ArrowDown',
}
function setKey(code, down, time) {
  if (keys.has(code) === down) return
  if (race?.spec.rally && leverKey(code)) handbrakeChanges.push({ time, before: lever() })
  if (race?.spec.performance && (code === 'ArrowLeft' || code === 'ArrowRight')) {
    steeringChanges.push({ time, before: direction() })
  }
  if (down) keys.add(code)
  else keys.delete(code)
}
function press(code, time) {
  if (mode !== 'drive') return
  setKey(code, true, time)
  wakeAudio()
}
const commandKey = e => e.key === 'Meta' || e.code === 'MetaLeft' || e.code === 'MetaRight'
function cancelCommand() {
  trial?.cancelPendingCheckpoint()
}
addEventListener('keydown', (e) => {
  // A held driving key may repeat during a tap. Only a new key makes
  // Command part of a shortcut. Leave the shortcut itself to the browser.
  if (!e.repeat && trial?.pendingCheckpoint) {
    cancelCommand()
    if (commandKey(e)) return
  }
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
  if (picker.open || mode === 'loading' || e.ctrlKey || e.altKey) return
  if (commandKey(e)) {
    if (!e.repeat && !e.shiftKey && mode === 'drive' && !match) trial?.beginCheckpoint({ view, heading, seconds })
    return
  }
  if (e.metaKey) return
  const code = inputs[e.code] || e.code
  const action = (e.shiftKey && shiftedShortcuts[code]) || shortcuts[code]
  if (code.startsWith('Arrow') || action) e.preventDefault()
  if (e.repeat) return
  if (action && (!match || onlineActions.has(action))) action()
  else if (code.startsWith('Arrow') || (race?.spec.rally && leverKey(code))) press(code, e.timeStamp)
})
addEventListener('keyup', (e) => {
  if (commandKey(e)) {
    if (!match && mode === 'drive' && trial?.confirmCheckpoint()) showCheckpoint()
    return
  }
  setKey(inputs[e.code] || e.code, false, e.timeStamp)
})
addEventListener('pointerdown', cancelCommand, true)
for (const btn of document.querySelectorAll('[data-key]')) {
  btn.onpointerdown = (e) => {
    btn.setPointerCapture(e.pointerId)
    btn.classList.add('held')
    press(btn.dataset.key, e.timeStamp)
  }
  btn.onlostpointercapture = (e) => {
    setKey(btn.dataset.key, false, e.timeStamp)
    btn.classList.remove('held')
  }
}
addEventListener('blur', () => {
  cancelCommand()
  releaseControls()
  if (!match && race?.started && mode === 'drive') changeMode('pause')
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    cancelCommand()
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
    stillFrames = 0
    azimuth += e.movementX * 0.008
    elevation = clamp(elevation + e.movementY * 0.006, -0.07, 1.43)
  }
  canvas.onwheel = (e) => {
    if (mode !== 'photo') return
    stillFrames = 0
    distance = clamp(distance * Math.exp(e.deltaY * 0.0015), 3.7, 10)
  }
}
bindPhotoControls()

function follow(dt, race) {
  const grid = match && view === 0 ? Math.exp(-race.time * 0.74) : 0
  const road = at(race.s),
    p = point(race.s, race.offset * (1 - grid))
  const ground = circuit.gravel ? landHeight(race.s, race.offset) : 0
  if (scene.mode === 'hdr') scene.setShadowCenter(p.x, p.y + ground, p.z)
  const speed = Math.max(0, race.speed)
  const intro = !match && view === 0 && race.lap === 1 ? Math.exp(-race.time * 3.35) : 0
  const portrait = Math.max(0, 1.28 - camera.aspect)
  const orbit = mode === 'photo',
    hood = view === 2 && !orbit
  const target = road.yaw + race.heading
  const trail = race.spec.rally ? target - 0.53 * clamp(slipAngle(race), -0.85, 0.85) : target
  if (mode === 'drive') heading += angle(trail - heading) * (1 - Math.exp(-dt * 8))
  if (view === 3 && !orbit) return mountPod(camera, car)
  if (view === 4 && !orbit) return mountCockpit(camera, car)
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
    ? Math.max(0.16, 0.69 + distance * Math.sin(elevation)) + (isRally() ? ride.height : 0)
    : hood
      ? (isRally() ? 1.27 : 1.18) + ride.height + ride.pitch
      : view === 1
        ? 3.4 + (isRally() ? ground + (ride.height - ground) * 0.6 : 0)
        : (isRally() ? 2.566 : race.open ? 1.87 : 1.938) - 0.58 * intro + ride.height - ride.chase * 0.23 + grid * 0.8
  const back = new Vector3(-Math.sin(yaw), 0, Math.cos(yaw))
  camera.position.copy(p).addScaledVector(back, d)
  const sway = hood || orbit ? 0 : ride.sway
  camera.position.x -= sway * Math.cos(road.yaw)
  camera.position.z -= sway * Math.sin(road.yaw)
  // Account for the corner's sagitta behind the car, especially on the hairpin.
  const cameraS = isRally()
    ? project(race.s, camera.position.x, camera.position.z).s
    : race.s - d * Math.cos(yaw - road.yaw)
  const behind = at(cameraS)
  const lateral =
    (camera.position.x - behind.x) * Math.cos(behind.yaw) +
    (camera.position.z - behind.z) * Math.sin(behind.yaw)
  const correction = clamp(lateral, -barrier(cameraS, -1) + 0.6, barrier(cameraS, 1) - 0.6) - lateral
  camera.position.x += correction * Math.cos(behind.yaw)
  camera.position.z += correction * Math.sin(behind.yaw)
  const slope = isRally()
    ? (hood ? 0 : (at(cameraS + 2).pitch + at(cameraS - 2).pitch) * 0.5)
    : road.pitch
  camera.position.y += height - slope * d * Math.cos(yaw - road.yaw)
  const cant = bank(race.s, race.offset)
  if (circuit.banks || isRally()) {
    // Stay above the banking even when orbiting uphill from the car.
    const surface = circuit.gravel
      ? behind.y + landHeight(cameraS, lateral + correction)
      : point(cameraS, lateral + correction).y
    const clearance = isRally() ? (hood ? 0.87 : 1.16) : height * 0.78
    camera.position.y = Math.max(camera.position.y, surface + (orbit ? 0.18 : clearance))
  }
  if (orbit && shelter(race.s)) camera.position.y = Math.min(camera.position.y, p.y + 4.4)
  camera.position.y += race.impact * 0.05 * Math.sin(seconds * 93)
  if (hood) {
    p.addScaledVector(back, -12)
    const pitch = race.spec.rally ? ride.pitch * 0.91 : road.pitch + ride.pitch * 0.47
    p.y += 1 + pitch * 12 + ride.height
  } else p.y += orbit ? 0.69 : view === 1 ? 1.08 : (race.open ? 1.11 : 1.151) - 0.04 * intro
  if (isRally() && !hood) {
    if (!orbit) p.y += view === 1 ? .24 : .375
    p.y += ground + (ride.height - ground) * (orbit ? 1 : 0.8)
    if (!orbit && ride.landing) camera.position.y += 0.06 * ride.landing * Math.sin(seconds * 49)
  }
  camera.fov = (orbit ? 43 : hood ? 68 : 41.5 + speed * 0.09 + intro * 3) + portrait * 41
  if (circuit.stage && !orbit && !hood) camera.fov += 6
  camera.updateProjectionMatrix()
  camera.lookAt(p)
  if (!orbit)
    camera.rotateZ((cant?.roll ?? 0) * (hood ? 0.91 : 0.31) + (hood ? ride.roll * 0.7 : -ride.sway * 0.042))
}

function stepTimeTrial(dt, gas, steer, handbrake) {
  if (race.finished) return
  // At 50 ms, six steps leave a floating-point residue. A seventh step
  // would divide the rolling start's change in heading by almost zero.
  for (let t = 0; dt - t > 1e-9; t += 1 / 120) {
    const lap = race.lap
    const step = Math.min(dt - t, 1 / 120)
    const age = dt - t - step / 2
    trial.step(step, gas, steeringAt(steer, age), steeringAt(handbrake, age))
    if (race.lap !== lap || race.finished) {
      showCheckpoint()
      if (race.finished) break
    }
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
  const steer = steeringChanges.length ? { now, current: direction(), changes: steeringChanges } : direction()
  const handbrake = handbrakeChanges.length ? { now, current: lever(), changes: handbrakeChanges } : lever()
  if (mode === 'drive') {
    if (match) match.frame(gas, steer, handbrake)
    else if (!loading.isConnected) stepTimeTrial(dt, gas, steer, handbrake)
    if (race.finished && activity.playing) activity.end(true)
  }
  steeringChanges.length = handbrakeChanges.length = 0
  const other = heat?.opponent()
  const landing = isRally() && race.spec.rally && match?.phase === 'finished' &&
    ((runout?.elapsed ?? 0) < runoutTime || (rivalRunout?.elapsed ?? 0) < runoutTime)
  // Let temporal antialiasing settle, then stop redrawing a frozen frame.
  // A paused tab shouldn't keep competing with an active game for the GPU.
  if (mode !== 'drive' && !landing && !loading.isConnected) {
    if (stillFrames >= 16) return
    stillFrames++
  }
  if (isRally() && race.spec.rally && (mode === 'drive' || landing)) {
    runout = afterFinish(race, runout, dt)
    // Only the confirmed opponent can finish, never a predicted pose.
    rivalRunout = afterFinish(heat?.other, rivalRunout, dt)
  }
  const driver = runout ?? race
  const opponent = rivalRunout ?? other
  const inside = view === 4 && mode !== 'photo'
  const mirrors = scene.mode === 'hdr' && quality === 'high' && mode !== 'photo' &&
    (inside || (car.open && view === 3))
  if (mode === 'drive' || landing || !base || (car.cabin && car.cabin.active !== inside)) {
    if (mode === 'drive') seconds += dt
    base = positionCar(scene, car, driver, inside, seconds)
    remoteBase = opponent && positionRival(scene, rival, opponent, driver, mirrors)
    if (scene.mode === 'hdr') {
      if (tunnels.length) lightGallery(scene, race.s)
      if (circuit.night || circuit.streetlights) floodlights(scene, race.s)
    }
  }
  const brakeIn = guide.update(scene.model, race, guidance && !race.finished && mode !== 'photo' && race.speed >= 0)
  // Standing starts hold the car still but leave the revs to the driver.
  const throttle = runout ? 0 : race.rolling && !isRally() ? Number(!race.braking) : gas
  if (mode === 'drive') hud(race, brakeIn, match ? null : boards.frames, other, match ? null : trial.timing.view(race), throttle, driver)
  if (!match) {
    const disabled = !race.started || race.finished
    if (el('savePoint').disabled !== disabled) el('savePoint').disabled = disabled
    const hidden = mode !== 'drive' || race.practice || (!race.rolling && race.time >= 1)
    if (el('signal').hidden !== hidden) el('signal').hidden = hidden
    if (!hidden) label('signalText', race.rolling
      ? isRally() ? 'Stage starts in ' + Math.ceil(race.countdown) : 'Rolling start · control at the line'
      : 'Go!')
    if (!el('lights').hidden) el('lights').hidden = true
    if (!el('leaveGrid').hidden) el('leaveGrid').hidden = true
  }
  if (isRally() && mode === 'drive' && showPace && (!match || match.phase === 'running'))
    coDriver.update(race)
  if (!match && race.finished && mode === 'drive' && (!runout || runout.elapsed >= runoutTime)) {
    document.body.classList.add('finished')
    changeMode('pause')
  }
  const audible = mode === 'drive' && !muted && !document.hidden && !loading.isConnected && runout?.elapsed !== runoutTime
  audio?.(driver, throttle, audible, { view, other: opponent, otherGas: heat?.peerGas })
  follow(dt, driver)
  if (match && mode === 'drive') raceDisplay(match, race, other, camera, view)
  if (!match) drawGhost(scene, car, race, mode === 'photo' || race.rolling || race.finished ? null : boards.frames)
  if (base && plume) plume(scene, base, driver, mode === 'drive' ? dt : 0, seconds, remoteBase, opponent, inside)
  beads?.(scene, race.speed, mode === 'drive' ? dt : 0, mode !== 'photo' && shelter(race.s) < 0.99, inside ? car.cabin : null)
  scene.uniforms.motionBlur.value =
    mode === 'drive' && graphicsPreset(quality).motionBlur ? shutterFraction(race.speed, dt) : 0
  const shadow = scene.uniforms.shadowAtlas?.value && scene.uniforms.lightMatrix.value
  const mirror = mirrors ? rear(car.pose) : null
  scene.setCameraFeed?.(mirror)
  updateVisibility(camera, shadow, quality !== 'high' && mode !== 'photo', seconds, mirror)
  // Keep the grid, countdown, paused views and photo previews out of GPU timing.
  const playing = mode === 'drive' && race.started && !race.finished && (!match || heat.tick > match.base)
  // The timed start belongs to the local driver. Laps, recovery, opponents
  // and countdowns (including the one after reconnecting) don't start runs.
  if (playing && !activity.playing)
    activity.play(isRally() ? 'rally' : circuit.stage ? 'downhill' : match ? 'race' : 'time-trial', !!match)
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
