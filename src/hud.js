import { frameAt } from './records.js'
import { brakeNow } from './guide.js'
import { outline } from './selection.js'
import { circuit, length, at, halfWidthAt } from './track.js'
import { formatTime, gear, rpm } from './race.js'

export const el = (id) => document.getElementById(id)
let map
export function setupMap() {
  el('map').setAttribute('viewBox', '0 0 680 795')
  el('dot').setAttribute('r', circuit.stage ? 8 : 28)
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
function label(id, value) {
  if (el(id).textContent !== value) el(id).textContent = value
}
export function hud(race, brakeIn, frames, other) {
  const ghost = other ? [other.s] : frames && frameAt(frames, race.time * 1000)
  el('ghostDot').setAttribute('visibility', ghost ? 'visible' : 'hidden')
  if (ghost) {
    const [x, y] = map(at(ghost[0]))
    el('ghostDot').setAttribute('r', circuit.stage ? 7 : 24)
    el('ghostDot').setAttribute('cx', x)
    el('ghostDot').setAttribute('cy', y)
  }
  const braking = race.speed > 4 && brakeIn <= race.speed * 2.35
  const now = brakeNow(race.speed, brakeIn)
  label('braking', !braking ? '' : now ? 'Brake' : 'Brake in ' + Math.ceil(brakeIn / 5) * 5 + ' m')
  el('braking').classList.toggle('now', now)
  const pos = at(race.s)
  const [x, y] = map(pos)
  if (circuit.stage) el('map').setAttribute('viewBox', [x - 95, y - 162, 190, 222].join(' '))
  el('dot').setAttribute('cx', x)
  el('dot').setAttribute('cy', y)
  el('done').setAttribute('stroke-dasharray', Math.max(0, race.s) + ' ' + length)
  const n = Math.floor((rpm(race.speed, race.open) * ticks.length) / (race.open ? 12500 : 8500))
  for (const [i, t] of ticks.entries()) {
    const color = i > 40 ? '#ff5257' : i < n ? '#deff3d' : 'white'
    if (t.getAttribute('stroke') !== color) t.setAttribute('stroke', color)
    t.style.opacity = i < n ? 1 : 0.4
  }
  label('speed', String(Math.round(Math.abs(race.speed) * 3.6)))
  label('gear', String(gear(race.speed, race.open)))
  label('time', formatTime(race.time))
  label('best', formatTime(race.best))
  if (circuit.stage) el('runProgress').value = race.s / length
  if (!other)
    label(
      'lap',
      circuit.stage ? Math.ceil(length - race.s) + ' M' : 'LAP ' + String(race.lap).padStart(2, '0'),
    )
  if (!other && (race.finished || race.newBest)) {
    label('result', race.newBest ? 'New personal best' : 'Stage complete')
    label('finishTime', formatTime(race.last))
    label('finishBest', race.newBest ? circuit.name : 'Best  ' + formatTime(race.best))
  }
  let notice = ''
  if (race.last && !race.newBest && race.time < 4) notice = 'Lap  ' + formatTime(race.last)
  else if (race.speed < -1) notice = 'Reverse'
  else if (Math.abs(race.offset) > halfWidthAt(race.s) + 0.55) notice = 'Off track'
  label('notice', notice)
  document.body.classList.toggle('driving', race.started || !!other)
}
