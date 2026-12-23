import { paceNotes, paceWindow, linkNotes } from './notes.js'

// Draw right-hand corners once and mirror only the arrow for a left.
const paths = {
  Hairpin: 'M10 35V15a10 10 0 0 1 20 0v8 M23 16l7 7 7-7',
  Square: 'M10 35V13H34 M26 5l8 8-8 8',
  1: 'M10 35V25Q10 13 22 13H34 M26 5l8 8-8 8',
  2: 'M11 35Q11 10 33 10 M25 4l8 6-7 8',
  3: 'M12 35Q12 17 31 8 M21 5l10 3-3 10',
  4: 'M13 35Q13 19 29 6 M19 6h10v10',
  5: 'M15 35Q15 17 26 5 M16 7l10-2 2 10',
  6: 'M17 35Q17 18 23 5 M14 10l9-5 5 9',
  jump: 'M3 32l14-10h5 M29 26l8 6 M8 15Q19 3 33 12 M32 5l1 7-7 2',
  crest: 'M3 26C11 26 12 13 20 13S29 26 37 26',
  finish: 'M8 35V6 M9 7H33V23H9 M17 8V22 M25 8V22 M10 15H32',
}
const colours = ['#ffa150', '#ff884b', '#ffb733', '#ffe447', '#cff33f', '#84ee49', '#27e497']
const special = { Hairpin: 'Hp', Square: 'Sq' }

function makeCue(panel) {
  const cue = document.getElementById('paceCue').content.firstElementChild.cloneNode(true)
  panel.append(cue)
  const mark = cue.querySelector('.pace-mark')
  const path = mark.querySelector('path')
  const grade = mark.querySelector('b')
  const caption = mark.querySelector('small')
  const link = cue.querySelector('.pace-link')

  return (note, next) => {
    cue.hidden = !note
    if (!note) return
    const { type, detail } = note
    const danger = detail === 'Big jump' || detail === 'Loose' || detail === 'Steep down'
    const colour = special[detail] ? '#ff4754' : type === 'finish' ? 'white' : colours[note.grade || 0]
    const join = linkNotes(note, next)
    mark.style.setProperty('--call', colour)
    mark.classList.toggle('caution', danger)
    path.setAttribute('d', paths[detail] ?? paths[type] ?? paths[note.grade])
    path.setAttribute('transform', type === 'left' ? 'translate(40 0) scale(-1 1)' : '')
    grade.classList.toggle('named', !!special[detail])
    grade.textContent = special[detail] ?? (note.grade || '')
    caption.textContent = special[detail] || detail === 'Opens' || detail === 'Tightens' ? '' : detail ?? ''
    link.textContent = join
    const suffix = join === '→' ? ', into' : ''
    const label = (danger ? 'Caution, ' : '') + note.call
    cue.setAttribute('aria-label', label + suffix)
  }
}

export function createCoDriver() {
  const panel = document.getElementById('pace')
  const distance = document.getElementById('paceDistance')
  const cues = [makeCue(panel), makeCue(panel)]
  let active
  function reset() {
    active = null
    panel.hidden = true
  }
  function update(race) {
    const notes = paceNotes()
    const upcoming = race.finished ? null : paceWindow(race.s, race.speed, notes, active)
    if (upcoming === active) return
    if (!upcoming) return reset()
    active = upcoming
    panel.hidden = false
    distance.hidden = !active.distance
    if (active.distance) {
      distance.textContent = active.distance
      distance.setAttribute('aria-label', active.distance + ' metres')
    }
    for (let i = 0; i < cues.length; i++) {
      const n = active.first + i
      cues[i](n <= active.last && notes[n], n < active.last && notes[n + 1])
    }
  }
  return { update, reset }
}
