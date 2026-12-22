import { circuits, circuit } from './track.js'
import { formatTime } from './race.js'
import { getCar, carId, vehicles } from './vehicles.js'

export const weatherName = (weather, track = circuit) =>
  track.night && weather === 'sunny' ? 'clear' : weather

export function resolveWeather(choice, draw = Math.random) {
  if (choice === 'random') return draw() < 0.5 ? 'sunny' : 'rain'
  return choice === 'sunny' ? 'sunny' : 'rain'
}
export const recordKey = (id, open, weather = 'rain') =>
  weather === 'sunny'
    ? 'rainline:' + id + ':' + carId(open) + ':sunny'
    : id === 'brume' && !getCar(open).performance
      ? getCar(open).open
        ? 'sillage:brume:formula'
        : 'sillage:brume:best'
      : 'rainline:' + id + ':' + carId(open)
export function bestLap(id, open, weather = 'rain') {
  return readBest(recordKey(id, open, weather))
}

function readBest(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    // Earlier versions stored just the elapsed seconds.
    return (typeof saved === 'number' ? saved : saved?.time) || Infinity
  } catch {
    return Infinity
  }
}

export function saveBest(key, time, name) {
  if (!/^[A-Z0-9]{3}$/.test(name) || time >= readBest(key)) return
  try {
    localStorage.setItem(key, JSON.stringify({ name, time }))
  } catch {}
}

// All maps use the same metre-to-viewBox transform, including the moving dot.
export function outline(track, preview = false) {
  const { stage, survey } = track
  const pts = preview && survey ? survey.points.map(([x, z]) => ({ x, z })) : track.route.getSpacedPoints(650)
  const xs = pts.map((p) => p.x),
    zs = pts.map((p) => p.z)
  const x = Math.min(...xs),
    z = Math.min(...zs)
  const w = Math.max(...xs) - x,
    h = Math.max(...zs) - z
  const scale = Math.min(585 / w, 696 / h)
  const map = (p) => [340 + (p.x - x - w / 2) * scale, 397 + (p.z - z - h / 2) * scale]
  const path = 'M' + pts.map((p) => map(p).map(Math.round).join(',')).join('L') + (stage ? '' : 'Z')
  return { path, map }
}
const km = (c) => (c.length / 1000).toFixed(c.id === 'brume' ? 2 : 3) + ' km'
export function updateCourse(weather) {
  document.title = 'Rainline — ' + circuit.name
  document.body.dataset.track = circuit.id
  document.body.dataset.weather = weather
  document.querySelector('canvas').setAttribute('aria-label', circuit.name + ' time trial')
  document.querySelector('#course').innerHTML =
    '<i></i>' + circuit.name + '<span>' + km(circuit) + ' · ' + weatherName(weather) + '</span><b>⌄</b>'
}

export function setupPicker(start, choose) {
  const dialog = document.querySelector('#picker')
  const form = document.querySelector('#setup')
  const back = document.querySelector('#cancelSetup')
  const carList = form.querySelector('#cars .options')
  carList.replaceChildren(...vehicles.map((car) => {
    const label = document.createElement('label')
    label.innerHTML = '<input type="radio" name="car" value="' + car.id + '"/><b>' + car.name + '</b><small>' + car.label + '</small>'
    return label
  }))
  const list = form.querySelector('#circuits .options')
  const maps = new Map()
  const groups = [
    { title: 'F1', tracks: circuits.filter((c) => !['brume', 'alpine'].includes(c.id) && c.category !== 'other') },
    { title: 'Others', tracks: circuits.filter((c) => ['brume', 'alpine'].includes(c.id) || c.category === 'other') },
  ]
  const ordered = groups.flatMap((group) => group.tracks)
  const rows = new Map()
  const tabs = document.createElement('div')
  tabs.className = 'circuit-tabs'
  tabs.setAttribute('role', 'tablist')
  tabs.setAttribute('aria-label', 'Track category')
  list.append(tabs)
  for (const [index, group] of groups.entries()) {
    const section = document.createElement('section')
    section.className = 'circuit-group'
    section.id = 'circuit-panel-' + index
    section.setAttribute('role', 'tabpanel')
    section.setAttribute('aria-labelledby', 'circuit-tab-' + index)
    const tab = document.createElement('button')
    tab.type = 'button'
    tab.id = 'circuit-tab-' + index
    tab.setAttribute('role', 'tab')
    tab.setAttribute('aria-controls', section.id)
    tab.innerHTML = group.title + ' <span>' + group.tracks.length + '</span>'
    tabs.append(tab)
    Object.assign(group, { tab, section, last: group.tracks[0].id })
    tab.onclick = () => rows.get(group.last).querySelector('input').click()
    tab.onkeydown = (event) => {
      const direction = { ArrowLeft: -1, ArrowRight: 1, Home: -index, End: groups.length - 1 - index }[event.key]
      if (direction === undefined) return
      event.preventDefault()
      const next = groups[(index + direction + groups.length) % groups.length].tab
      next.click()
      next.focus()
    }
    const tracks = document.createElement('div')
    tracks.className = 'circuit-tracks'
    section.append(tracks)
    list.append(section)
    for (const c of group.tracks) {
      const label = document.createElement('label')
      label.innerHTML =
        '<input type="radio" name="circuit" value="' +
        c.id +
        '"/>' +
        (c.shortName ?? c.name) +
        '<small>' +
        km(c) +
        '</small>'
      tracks.append(label)
      rows.set(c.id, label)
      maps.set(c.id, outline(c, true).path)
    }
  }
  const fields = form.elements
  const selected = () => ordered.findIndex((c) => c.id === fields.circuit.value)
  function reveal() {
    const row = rows.get(fields.circuit.value)
    const tracks = row.parentElement
    const dy = row.getBoundingClientRect().top - tracks.getBoundingClientRect().top
    if (dy < 0) tracks.scrollTop += dy
    else if (dy + row.offsetHeight > tracks.clientHeight)
      tracks.scrollTop += dy + row.offsetHeight - tracks.clientHeight
  }
  new ResizeObserver(() => {
    if (dialog.open) reveal()
  }).observe(list)
  for (const arrow of form.querySelectorAll('[data-step]')) {
    arrow.onclick = () => {
      const index = (selected() + Number(arrow.dataset.step) + circuits.length) % circuits.length
      fields.circuit[index].click()
    }
  }
  function sync() {
    const track = fields.circuit.value
    for (const group of groups) {
      const active = group.tracks.some((c) => c.id === track)
      group.tab.setAttribute('aria-selected', String(active))
      group.tab.tabIndex = active ? 0 : -1
      group.section.hidden = !active
      if (active) group.last = track
    }
    const selectedCar = getCar(fields.car.value)
    const choice = fields.weather.value
    const course = ordered[selected()]
    const dry = document.getElementById('dryLabel')
    dry.textContent = course.night ? 'Clear' : 'Sunny'
    dry.parentElement.classList.toggle('night', !!course.night)
    for (const [key, value] of [
      ['cars', fields.car.value],
      ['circuits', track],
      ['weather', choice],
    ]) {
      const poster = document.querySelector('#' + key + ' .poster')
      const preview = key === 'weather' && course.night && value !== 'rain'
        ? 'night'
        : value === 'random' ? 'sunny' : value
      const suffix = key === 'cars' ? selectedCar.poster : '.webp'
      poster.style.backgroundImage = `url("./setup/${preview}${suffix}")`
      poster.classList.toggle('shuffle', value === 'random')
      poster.classList.toggle('landscape', key === 'cars' && selectedCar.id !== 'gt')
    }
    form.querySelector('#attribution').hidden = !course.geography && !course.mapCredit
    form.querySelector('#position').textContent = selected() + 1 + ' / ' + circuits.length
    if (dialog.open) reveal()
    form.querySelector('#circuits h3').lastChild.textContent = course.stage
      ? ' Downhill'
      : ' Circuit'
    form.querySelector('#circuits path').setAttribute('d', maps.get(track))
    const best =
      choice === 'random'
        ? Math.min(bestLap(track, selectedCar.id, 'sunny'), bestLap(track, selectedCar.id))
        : bestLap(track, selectedCar.id, choice)
    document.querySelector('#record').textContent = formatTime(best)
  }
  const read = () => ({
    car: fields.car.value,
    circuit: fields.circuit.value,
    weather: fields.weather.value,
  })
  form.onchange = (event) => {
    if (event.target.type !== 'radio') return
    sync()
    choose(read())
  }
  form.onsubmit = (e) => {
    e.preventDefault()
    if (!form.querySelector('#start').disabled) start(read())
  }
  back.onclick = () => dialog.requestClose()
  function show(settings, cancel, spectating = false) {
    back.hidden = !cancel
    form.querySelector('#gameSelection').hidden = !!cancel || form.querySelector('#multiplayer').hidden
    fields.car.value = settings.car
    fields.weather.value = ['sunny', 'rain', 'random'].includes(settings.weather) ? settings.weather : 'rain'
    fields.circuit.value = settings.circuit
    for (const field of form.querySelectorAll('fieldset')) field.disabled = spectating
    sync()
    dialog.oncancel = (e) => {
      if (!cancel) e.preventDefault()
      else cancel()
    }
    if (dialog.open) return
    dialog.showModal()
    reveal()
    form.querySelector('#start').focus({ preventScroll: true })
  }
  return { show, read }
}
