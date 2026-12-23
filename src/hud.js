import { isOffTrack } from './track-limits.js'
import { frameAt } from './records.js'
import { brakeNow } from './guide.js'
import { outline } from './selection.js'
import { circuit, length, at, isOther, point } from './track.js'
import { formatTime, gear, rpm } from './race.js'
import { formatDelta } from './timing.js'

export const el = (id) => document.getElementById(id)
let map
export function setupMap() {
  el('map').setAttribute('viewBox', '0 0 680 795')
  el('dot').setAttribute('r', circuit.gravel ? 5 : circuit.stage ? 8 : 28)
  el('ghostDot').setAttribute('r', circuit.gravel ? 4 : circuit.stage ? 7 : 24)
  el('mapHeading').removeAttribute('transform')
  const result = outline(circuit)
  map = result.map
  const { path } = result
  for (const id of ['route', 'done']) el(id).setAttribute('d', path)
  const line = at(circuit.stage ? length : 0)
  el('line').setAttribute(
    'transform',
    'translate(' + map(line).join(' ') + ') rotate(' + (line.yaw * 180) / Math.PI + ')',
  )
  el('done').setAttribute('pathLength', length)
}
const ticks = Array.from({ length: 49 }, (_, i) => {
  const bar = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  bar.setAttribute('d', i % 6 ? 'M101 8v10' : 'M101 5v17')
  bar.setAttribute('transform', 'rotate(' + (i * 4.5 - 108) + ' 101 101)')
  bar.setAttribute('stroke-width', 4.5)
  el('ticks').append(bar)
  return bar
})
let litTicks
export function label(id, value) {
  const node = el(id)
  if (node.textContent !== value) node.textContent = value
}
function deltaTone(id, delta) {
  const node = el(id)
  const tone = delta === null || Math.abs(delta) < 0.005 ? 'neutral' : delta < 0 ? 'ahead' : 'behind'
  if (node.dataset.tone !== tone) node.dataset.tone = tone
}
function timingHud(timing, practice) {
  if (el('lapTiming').hidden !== !timing) el('lapTiming').hidden = !timing
  if (!timing) return
  label('liveDelta', formatDelta(timing.delta))
  deltaTone('liveDelta', timing.delta)
  label('deltaLabel', circuit.gravel ? timing.label.replace('a lap', 'a stage').replace('best lap', 'best stage') : timing.label)
  const previous = timing.completed?.practice ? 'Practice sectors' : circuit.gravel ? 'Stage sectors' : 'Last lap sectors'
  label('sectorLabel', timing.lastLap ? previous : practice ? 'Practice · No records' : 'Sector splits')
  for (let i = 0; i < 3; i++) {
    const sector = timing.sectors[i]
    label('sectorTime' + i, sector ? formatTime(sector.time) : '—')
    label('sectorDelta' + i, sector ? formatDelta(sector.delta) : '—')
    deltaTone('sector' + i, sector?.delta ?? null)
    el('sector' + i).classList.toggle('active', timing.active === i)
  }
  if (timing.completed) {
    label('finishSectors', timing.completed.sectors.map((sector, i) =>
      'S' + (i + 1) + '  ' + formatTime(sector.time) +
      (sector.delta === null ? '' : ' (' + formatDelta(sector.delta) + ')'),
    ).join(' · '))
  } else label('finishSectors', '')
}
export function hud(race, brakeIn, frames, other, timing, throttle, driver = race) {
  timingHud(timing, race.practice)
  const ghost = other ? [other.s, other.offset] : !race.rolling && frames && frameAt(frames, race.time * 1000)
  const visibility = ghost ? 'visible' : 'hidden'
  if (el('ghostDot').getAttribute('visibility') !== visibility) el('ghostDot').setAttribute('visibility', visibility)
  if (ghost) {
    const [x, y] = map(isOther(circuit) ? at(ghost[0]) : point(ghost[0], ghost[1]))
    el('ghostDot').setAttribute('cx', x)
    el('ghostDot').setAttribute('cy', y)
  }
  const braking = race.speed > 4 && brakeIn <= race.speed * 2.35
  const now = brakeNow(race.speed, brakeIn)
  label('braking', !braking ? '' : now ? 'Brake' : 'Brake in ' + Math.ceil(brakeIn / 5) * 5 + ' m')
  el('braking').classList.toggle('now', now)
  const pos = at(race.s)
  const [x, y] = map(isOther(circuit) ? pos : point(race.s, race.offset))
  if (circuit.gravel) {
    // Keep the road ahead in view as the stage winds east and west.
    el('mapHeading').setAttribute('transform', 'rotate(' + (-pos.yaw * 180 / Math.PI) + ' ' + x + ' ' + y + ')')
    el('map').setAttribute('viewBox', [x - 51, y - 86, 102, 119].join(' '))
  } else if (circuit.stage) el('map').setAttribute('viewBox', [x - 95, y - 162, 190, 222].join(' '))
  el('dot').setAttribute('cx', x)
  el('dot').setAttribute('cy', y)
  el('done').setAttribute('stroke-dasharray', Math.max(0, race.s) + ' ' + length)
  const n = Math.min(ticks.length, Math.max(0,
    Math.floor((rpm(driver.speed, race.carId, throttle) * ticks.length) / race.spec.redline)))
  // Only repaint bars that crossed the needle since the previous frame.
  const start = litTicks === undefined ? 0 : Math.min(litTicks, n)
  const end = litTicks === undefined ? ticks.length : Math.max(litTicks, n)
  for (let i = start; i < end; i++) {
    const t = ticks[i]
    t.setAttribute('stroke', i > 40 ? '#ff5257' : i < n ? '#deff3d' : 'white')
    t.style.opacity = i < n ? 1 : 0.4
  }
  litTicks = n
  label('speed', String(Math.round(Math.abs(driver.speed) * 3.6)))
  label('gear', String(gear(driver.speed, race.carId)))
  label('time', formatTime(race.time))
  label('best', formatTime(race.best))
  if (circuit.stage) el('runProgress').value = race.s / length
  if (!other)
    label(
      'lap',
      circuit.stage ? Math.ceil(length - race.s) + ' M' : 'LAP ' + String(race.lap).padStart(2, '0'),
    )
  if (!other && (race.finished || race.newBest)) {
    label('result', race.practice ? 'Practice complete' : race.newBest ? 'New personal best' : 'Stage complete')
    label('finishTime', formatTime(race.last))
    label('finishBest', race.newBest ? circuit.name : 'Best  ' + formatTime(race.best))
  }
  let notice = ''
  if (race.last && !race.newBest && race.time < 4)
    notice = (timing?.completed?.practice ? 'Practice  ' : 'Lap  ') + formatTime(race.last)
  else if (race.speed < -1) notice = 'Reverse'
  else if (isOffTrack(race)) notice = 'Off track'
  const lever = driver.handbrake > 0.18
  if (el('rallyStatus').hidden !== !lever) el('rallyStatus').hidden = !lever
  if (lever) label('rallyStatus', 'Handbrake')
  label('notice', notice)
  document.body.classList.toggle('driving', race.started || race.rolling || !!other)
}
