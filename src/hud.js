import { brakeNow } from './guide.js'
import { outline } from './selection.js'
import { circuit, length, at, halfWidth } from './track.js'
import { formatTime, gear, rpm } from './race.js'

export const el = (id) => document.getElementById(id)
let map
export function setupMap() {
  const result = outline(circuit)
  map = result.map
  const { path } = result
  for (const id of ['route', 'done']) el(id).setAttribute('d', path)
  el('line').setAttribute(
    'transform',
    'translate(' + map(at(0)).join(' ') + ') rotate(' + (at(0).yaw * 180) / Math.PI + ')',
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
export function hud(race, brakeIn) {
  const braking = race.speed > 4 && brakeIn <= race.speed * 2.35
  const now = brakeNow(race.speed, brakeIn)
  label('braking', !braking ? '' : now ? 'Brake' : 'Brake in ' + Math.ceil(brakeIn / 5) * 5 + ' m')
  el('braking').classList.toggle('now', now)
  const pos = at(race.s)
  const [x, y] = map(pos)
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
  label('lap', 'LAP ' + String(race.lap).padStart(2, '0'))
  let notice = ''
  if (race.last && race.time < 4)
    notice = (race.last === race.best ? 'New best  ' : 'Lap  ') + formatTime(race.last)
  else if (race.speed < -1) notice = 'Reverse'
  else if (Math.abs(race.offset) > halfWidth + 0.55) notice = 'Off track'
  label('notice', notice)
  document.body.classList.toggle('driving', race.started)
}
