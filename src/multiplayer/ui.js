import './style.css'
import { el } from '../hud.js'
import { length, circuit, point } from '../track.js'
import { formatTime } from '../race.js'
import { result } from './heat.js'
import { connect, Match } from './match.js'

const errors = {
  'not-found': 'No room with that code. Check it and try again.',
  full: 'Both seats are taken.',
  locked: 'That race has already started.',
  busy: 'The server is busy. Try again shortly.',
}
const mine = (m) => m.room.players.find((p) => p.id === m.room.id)?.name || 'You'
const theirs = (m) => m.peer?.name || (m.host ? 'Guest' : 'Host')
const invite = el('invite')
const menu = el('duelMenu')
const driver = el('driver')
const input = el('roomInput')
const feedback = el('roomError')

function busy(value) {
  for (const field of el('enterRoom').elements) field.disabled = value
}
function promptRoom(error = '') {
  busy(false)
  feedback.textContent = error
  input.value = ''
  invite.showModal()
}

export function multiplayerUI(setup, changed) {
  let active,
    attempt = 0,
    copyTimer
  function leave(reason = '') {
    const previous = active
    active = null
    previous?.room.leave()
    menu.close()
    lobby()
    changed(null)
    if (reason) promptRoom(reason)
  }
  async function enter(join) {
    const code = join ? input.value : ''
    if (driver.value && driver.value.length !== 3) {
      feedback.textContent = 'Enter three letters or numbers, or leave initials blank.'
      return driver.focus()
    }
    if (join && !/^[A-HJ-NP-Z2-9]{6}$/.test(code)) {
      feedback.textContent = 'Enter a six-character room code.'
      return input.focus()
    }
    const token = ++attempt
    busy(true)
    feedback.textContent = join ? 'Joining…' : 'Creating room…'
    let room
    try {
      room = await connect(code, driver.value)
    } catch (error) {
      if (token !== attempt || !invite.open) return
      busy(false)
      feedback.textContent =
        errors[error.message] || 'Unable to connect. Check your connection and try again.'
      return
    }
    if (token !== attempt || !invite.open) return room.leave()
    invite.close()
    const match = new Match(room, setup.read(), () => {
      if (active !== match) return
      if (match.phase === 'closed')
        return leave(
          match.reason === 'host-left'
            ? 'The host left the room.'
            : 'The room closed. Start a new race to play again.',
        )
      if (match.phase === 'lobby') {
        menu.close()
        lobby(match)
        setup.show(match.settings, null, !match.host)
      } else {
        el('picker').close()
        showMenu(match)
      }
      changed(match)
    })
    active = match
    match.open()
  }

  el('multiplayer').onclick = () => promptRoom()
  el('backSolo').onclick = () => {
    attempt++
    invite.close()
  }
  invite.oncancel = () => attempt++
  for (const field of [input, driver]) {
    field.oninput = () => {
      field.value = field.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
      feedback.textContent = ''
    }
  }
  el('enterRoom').onsubmit = (event) => {
    event.preventDefault()
    enter(true)
  }
  driver.onkeydown = (e) => {
    if (e.key === 'Enter' && !input.value) {
      e.preventDefault()
      enter(false)
    }
  }
  el('createRoom').onclick = () => enter(false)
  for (const id of ['quitRace', 'leaveRoom', 'cancelLoad', 'leaveGrid']) el(id).onclick = () => leave()
  el('roomCode').onclick = async () => {
    const match = active
    try {
      await navigator.clipboard.writeText(match.room.code)
      if (active !== match) return
      const label = el('roomCode').querySelector('span')
      label.textContent = 'Copied'
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => (label.textContent = 'Room'), 1600)
    } catch {
      const range = document.createRange()
      range.selectNodeContents(el('code'))
      const selection = getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
    }
  }
  el('continueRace').onclick = () => (active.phase === 'finished' ? active.start() : active.resume())
  el('changeEvent').onclick = () => active.lobby()
  menu.oncancel = (e) => {
    e.preventDefault()
    if (active.phase === 'paused') active.resume()
  }
  return { leave }
}

function lobby(match) {
  el('multiplayer').hidden = el('personal').hidden = !!match
  el('picker-title').textContent = match ? 'Head to head' : 'Time trial'
  for (const id of ['roomCode', 'leaveRoom', 'roster']) el(id).hidden = !match
  const start = el('start')
  start.disabled = !!match && (!match.host || !match.connected)
  el('startLabel').textContent = !start.disabled
    ? 'Start race'
    : !match.connected
      ? 'Waiting…'
      : 'Host starts'
  if (!match) return
  el('code').textContent = match.room.code
  el('myName').textContent = mine(match)
  el('theirName').textContent = match.connected
    ? theirs(match)
    : !match.room.connected || match.peer
      ? 'Reconnecting…'
      : 'Open seat'
  el('roster').classList.toggle('ready', match.connected)
}

function showMenu(match) {
  const done = match.phase === 'finished'
  const disconnected = !match.connected
  if (!done && match.phase !== 'paused' && !disconnected) {
    menu.close()
    return
  }
  const { me, other } = match.heat || {}
  el('duelTitle').textContent = done ? result(me, other) : disconnected ? 'Reconnecting' : 'Paused'
  el('eventCode').textContent = match.room.code
  el('duelInfo').textContent = disconnected
    ? 'Holding the grid until both drivers return.'
    : !match.host && !done
      ? 'Waiting for the host'
      : circuit.name
  el('standings').hidden = !done
  if (done) {
    const gap = Math.abs(Math.round(me.time * 1000) - Math.round(other.time * 1000))
    if (gap) el('duelInfo').textContent = circuit.name + ' · ' + (gap / 1000).toFixed(3) + ' s gap'
    const order = [
      { time: me.time, name: mine(match), you: true },
      { time: other.time, name: theirs(match) },
    ]
    order.sort((a, b) => a.time - b.time)
    for (const [index, row] of [...el('standings').children].entries()) {
      const { time, name, you } = order[index]
      row.classList.toggle('mine', !!you)
      row.querySelector('b').textContent = index === 0 || result(me, other) === 'Tie' ? '01' : '02'
      row.querySelector('span').textContent = name + (you && name !== 'You' ? ' · You' : '')
      row.querySelector('time').textContent = formatTime(time)
    }
  }
  const primary = el('continueRace')
  primary.hidden = !match.host || disconnected
  primary.textContent = done ? 'Rematch' : 'Resume'
  el('changeEvent').hidden = !match.host
  if (!menu.open) {
    menu.showModal()
    if (primary.hidden) el('duelTitle').focus()
  }
}

const lamps = [...el('lights').children]
function label(id, text) {
  if (el(id).textContent !== text) el(id).textContent = text
}

function marker(id, car, camera, visible) {
  const tag = el(id)
  tag.hidden = true
  if (!visible) return
  const p = point(car.s, car.offset, car.open ? 1.52 : 1.75).project(camera)
  if (p.z < 0 || p.z >= 1 || Math.abs(p.x) > 0.92 || Math.abs(p.y) > 0.82) return
  tag.style.left = (p.x + 1) * 50 + '%'
  tag.style.top = (1 - p.y) * 50 + '%'
  tag.hidden = false
}

export function raceDisplay(match, me, other, camera, view) {
  const distance = me.s - other.s
  const gap = Math.round(Math.abs(distance))
  camera.updateMatrixWorld()
  const onGrid = me.time < 1.6 && view < 2
  label('rival', theirs(match))
  marker('you', me, camera, onGrid)
  marker('rival', other, camera, onGrid || (distance < -5.5 && distance > -110))
  label('lap', gap < 1 ? '1 v 1' : distance > 0 ? 'P1 / 2' : 'P2 / 2')
  label('opponent', theirs(match))
  label(
    'interval',
    other.finished ? 'Finished' : gap < 1 ? 'Alongside' : gap + ' m ' + (distance > 0 ? 'behind' : 'ahead'),
  )
  const waiting = match.phase === 'loading'
  const ms = waiting ? Infinity : match.at - match.room.now()
  const staging = ms > 0 && !waiting
  el('leaveGrid').hidden = !waiting
  el('lights').hidden = !staging
  if (staging) for (const [i, lamp] of lamps.entries()) lamp.classList.toggle('red', ms <= 3000 - i * 500)
  const signal = waiting
    ? 'Waiting for ' + theirs(match)
    : staging
      ? String(Math.ceil(ms / 1000))
      : me.finished
        ? 'Finished · ' + Math.ceil(length - other.s) + ' m to go for ' + theirs(match)
        : ms > -750
          ? 'Go!'
          : ''
  el('signal').hidden = !signal
  label('signalText', signal)
}
