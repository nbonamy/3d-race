import { circuit } from './track.js'
import { formatTime } from './race.js'
import { checkedTrail, eventFor } from './records.js'
import { el } from './hud.js'

// A failed module fetch is cached by the browser. Use a fresh URL on retry.
let client,
  attempts = 0
function connect() {
  if (!client) {
    const url = '/3d-games/api/client.js' + (attempts ? '?retry=' + attempts : '')
    attempts++
    client = import(/* @vite-ignore */ url)
      .then((module) => module.arcade('rainline'))
      .catch((err) => {
        client = null
        throw err
      })
  }
  return client
}

export function scoreboards() {
  const dialog = el('records'),
    initials = el('initials'),
    list = el('scores')
  const sessions = new Map()
  let active,
    scope = 'all',
    request = 0,
    ghost
  function select(open, weather) {
    const event = eventFor(circuit.id, open, weather)
    if (event.board !== active?.board) {
      ghost = null
      initials.value = ''
    }
    if (!sessions.has(event.board)) sessions.set(event.board, { ...event, queue: [], name: '' })
    active = sessions.get(event.board)
    el('eventName').textContent = [circuit.name, open ? 'Formula 53' : 'GT 27', weather].join(' · ')
  }
  function status() {
    const { name, sending, error, queue, message } = active
    initials.disabled = !!name
    if (name) initials.value = name
    el('saveRuns').textContent = name ? 'Stop saving' : 'Save runs'
    el('retrySave').hidden = !(name && error)
    el('saveState').textContent = sending
      ? 'Saving…'
      : name
        ? error
          ? 'Save failed'
          : message || 'Saving enabled'
        : queue.length
          ? queue.length + ' recent ' + (queue.length === 1 ? 'run' : 'runs') + ' ready to save'
          : ''
  }
  async function publish(session) {
    if (session.sending || !session.name) return
    session.sending = true
    session.error = false
    if (active === session) status()
    try {
      const api = await connect()
      while (session.name && session.queue.length) {
        const run = session.queue[0]
        run.runId ??= crypto.randomUUID()
        const result = await api.save({
          board: session.board,
          metric: session.metric,
          name: session.name,
          ...run,
        })
        session.queue.shift()
        session.message = result.id ? 'Saved · Personal #' + result.personalRank : 'Outside personal top 20'
      }
    } catch {
      session.error = true
    } finally {
      session.sending = false
      if (active === session) {
        status()
        if (dialog.open) refresh()
      }
    }
  }
  function finish(seconds, ghost) {
    const value = Math.round(seconds * 1000)
    if (value < 1000 || value > 3600000) return
    // Bound offline storage to a session's most recent 20 runs per board.
    if (active.queue.length === 20) active.queue.splice(active.sending ? 1 : 0, 1)
    active.queue.push({ value, ghost })
    if (active.name) void publish(active)
  }
  initials.oninput = () => {
    initials.value = initials.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
  }
  el('publish').onsubmit = (e) => {
    e.preventDefault()
    active.name = active.name ? '' : initials.value
    active.message = ''
    status()
    if (active.name && active.queue.length) void publish(active)
  }
  el('retrySave').onclick = () => publish(active)
  function row(score) {
    const li = document.createElement('li')
    const rank = document.createElement('span'),
      name = document.createElement('b'),
      time = document.createElement('time')
    rank.textContent = score.rank
    name.textContent = score.name
    if (score.mine) name.className = 'mine'
    time.textContent = formatTime(score.value / 1000)
    li.append(rank, name, time)
    if (score.hasGhost) {
      const button = document.createElement('button')
      button.textContent = ghost?.id === score.id ? 'Selected' : 'Race ghost'
      button.disabled = ghost?.id === score.id
      button.onclick = async () => {
        const token = ++request
        for (const item of list.querySelectorAll('button')) item.disabled = true
        button.textContent = 'Loading…'
        try {
          const result = await (await connect()).ghost(score.id)
          if (token !== request) return
          ghost = { id: score.id, frames: checkedTrail(result.ghost, score.value) }
          refresh()
        } catch {
          if (token === request) {
            button.textContent = 'Retry ghost'
            for (const item of list.querySelectorAll('button'))
              item.disabled = item.textContent === 'Selected'
          }
        }
      }
      li.append(button)
    }
    return li
  }
  async function refresh() {
    const token = ++request
    el('clearGhost').hidden = !ghost
    for (const id of ['mine', 'all']) el(id).setAttribute('aria-pressed', String(scope === id))
    list.textContent = 'Loading…'
    try {
      const api = await connect()
      if (token !== request) return
      if (!initials.value && document.activeElement !== initials) initials.value = api.name
      const { scores } = await api.list({ board: active.board, metric: active.metric, scope, limit: 20 })
      if (token !== request) return
      if (scores.length) list.replaceChildren(...scores.map(row))
      else list.textContent = 'No times yet'
    } catch {
      if (token !== request) return
      const retry = document.createElement('button')
      retry.textContent = 'Retry'
      retry.onclick = refresh
      list.replaceChildren('Records unavailable  ', retry)
    }
  }
  for (const id of ['mine', 'all'])
    el(id).onclick = () => {
      scope = id
      refresh()
    }
  el('clearGhost').onclick = () => {
    ghost = null
    refresh()
  }
  el('closeRecords').onclick = () => dialog.close()
  function show(onClose) {
    dialog.onclose = () => {
      request++
      onClose()
    }
    status()
    dialog.showModal()
    refresh()
  }
  return {
    select,
    show,
    finish,
    get frames() {
      return ghost?.frames
    },
  }
}
