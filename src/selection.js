import { circuits, circuit } from './track.js'
import { formatTime } from './race.js'

export const recordKey = (id, open) =>
  id === 'brume'
    ? open
      ? 'sillage:brume:formula'
      : 'sillage:brume:best'
    : 'rainline:' + id + ':' + (open ? 'formula' : 'gt')
export function bestLap(id, open) {
  try {
    return Number(localStorage.getItem(recordKey(id, open))) || Infinity
  } catch {
    return Infinity
  }
}

// All maps use the same metre-to-viewBox transform, including the moving dot.
export function outline({ route }) {
  const pts = route.getSpacedPoints(650)
  const xs = pts.map((p) => p.x),
    zs = pts.map((p) => p.z)
  const x = Math.min(...xs),
    z = Math.min(...zs)
  const w = Math.max(...xs) - x,
    h = Math.max(...zs) - z
  const scale = Math.min(585 / w, 696 / h)
  const map = (p) => [340 + (p.x - x - w / 2) * scale, 397 + (p.z - z - h / 2) * scale]
  const path = 'M' + pts.map((p) => map(p).map(Math.round).join(',')).join('L') + 'Z'
  return { path, map }
}
export function setupPicker() {
  const dialog = document.querySelector('#picker')
  const course = document.querySelector('#course')
  const km = (c) => (c.length / 1000).toFixed(c.id === 'brume' ? 2 : 3) + ' km'
  document.title = 'Rainline — ' + circuit.name
  document.body.dataset.track = circuit.id
  course.innerHTML = '<i></i>' + circuit.name + '<span>' + km(circuit) + '</span><b>⌄</b>'
  const list = dialog.querySelector('section')
  return (open) => {
    list.replaceChildren()
    for (const c of circuits) {
      const link = document.createElement('a')
      const url = new URL(location.href)
      url.searchParams.set('circuit', c.id)
      if (open) url.searchParams.set('car', 'formula')
      else url.searchParams.delete('car')
      link.href = url.href
      if (c === circuit) {
        link.setAttribute('aria-current', 'page')
        link.onclick = (e) => {
          e.preventDefault()
          dialog.close()
        }
      }
      const time = bestLap(c.id, open)
      link.innerHTML =
        '<svg viewBox="0 0 680 795"><path d="' +
        outline(c).path +
        '"/></svg>' +
        '<div><strong>' +
        c.name +
        '</strong><small>' +
        km(c) +
        '</small></div>' +
        (isFinite(time) ? '<em>' + formatTime(time) + '</em>' : '') +
        '<b>›</b>'
      list.append(link)
    }
    dialog.querySelector('small').textContent = open ? 'Formula 53' : 'GT 27'
    dialog.showModal()
  }
}
