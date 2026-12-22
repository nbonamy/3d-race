import { getCar } from './vehicles.js'
import { circuit } from './track.js'
import { formatTime } from './race.js'
import { checkedTrail, eventFor } from './records.js'
import { el } from './hud.js'
import { recordKey, saveBest, weatherName } from './selection.js'
import { readAutoSave, saveAutoSave, validInitials } from './auto-save.js'

// A failed module fetch is cached by the browser. Use a fresh URL on retry.
let client,
  attempts = 0
function connect() {
  if (!client) {
    const url = '/api/client.js' + (attempts ? '?retry=' + attempts : '')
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
    signature = el('signature'),
    claim = el('claim'),
    submit = el('saveRecord'),
    feedback = el('recordStatus'),
    list = el('scores')
  const sessions = new Map()
  const saving = readAutoSave()
  let record,
    autoName,
    active,
    scope = 'all',
    request = 0,
    ghost
  function select(open, weather) {
    reset()
    const event = eventFor(circuit.id, open, weather)
    if (event.board !== active?.board) {
      ghost = null
      initials.value = ''
    }
    if (!sessions.has(event.board))
      sessions.set(event.board, { ...event, key: recordKey(circuit.id, open, weather), queue: [], name: '' })
    active = sessions.get(event.board)
    active.name = saving.enabled ? saving.name : ''
    initials.value = saving.name
    el('eventName').textContent = [circuit.name, getCar(open).name, weatherName(weather)].join(
      ' · ',
    )
  }
  function status() {
    const { name, sending, error, message } = active
    initials.disabled = !!name
    if (name) initials.value = name
    el('saveRuns').textContent = name ? 'Stop saving' : 'Save runs'
    el('retrySave').hidden = !error
    el('saveState').textContent = sending
      ? 'Saving…'
      : error
        ? 'Save failed'
        : message || (name ? 'Saving enabled' : '')
  }

  // Only signed runs enter the retry queue. Keep each name paired with its
  // original replay and run ID even if the driver changes initials later.
  function sign(run, name) {
    if (!/^[A-Z0-9]{3}$/.test(name) || run.name) return
    run.name = name
    saveBest(active.key, run.value / 1000, name)
    const { queue, sending } = active
    if (queue.length === 20) queue.splice(sending ? 1 : 0, 1)
    queue.push(run)
    void publish(active)
  }
  async function publish(session) {
    if (record && session.queue.includes(record)) {
      submit.disabled = signature.disabled = true
      submit.textContent = 'Saving…'
      feedback.textContent = ''
    }
    if (session.sending || !session.queue.length) return
    session.sending = true
    session.error = false
    status()
    try {
      const api = await connect()
      while (session.queue.length) {
        const run = session.queue[0]
        run.runId ??= crypto.randomUUID()
        const result = await api.save({ board: session.board, metric: session.metric, ...run })
        session.queue.shift()
        if (active === session && !session.name) initials.value = run.name
        if (record === run) {
          claim.hidden = true
          el('victory').classList.add('saved')
          const rank = result.rank ? 'All-time #' + result.rank : 'Personal #' + result.personalRank
          feedback.textContent = result.id ? run.name + ' · ' + rank : 'Outside personal top 20'
          record = null
        }
        session.message = result.id ? 'Saved · Personal #' + result.personalRank : 'Outside personal top 20'
      }
    } catch {
      session.error = true
      if (session.queue.includes(record)) {
        feedback.textContent = 'Could not upload. Your best is kept locally.'
        submit.textContent = 'Retry'
        submit.disabled = false
      }
    } finally {
      session.sending = false
      if (active === session) {
        status()
        if (dialog.open) refresh()
      }
    }
  }
  // An unsigned replay exists only during the current record prompt.
  function reset() {
    claim.hidden = true
    if (record && autoName && active.name) sign(record, autoName)
    record = null
    document.body.classList.remove('celebrating')
  }
  function finish(seconds, ghost, newBest) {
    reset()
    const value = Math.round(seconds * 1000)
    if (value < 1000 || value > 3600000) return
    const run = { value, ghost }
    if (!newBest) {
      if (active.name) sign(run, active.name)
      return
    }
    record = run
    autoName = active.name
    document.body.classList.add('celebrating')
    el('victory').classList.remove('saved')
    feedback.textContent = ''
    submit.textContent = 'Save record'
    signature.disabled = submit.disabled = false
    signature.value = active.name || (/^[A-Z0-9]{3}$/.test(initials.value) ? initials.value : '')
    if (!signature.value) {
      connect()
        .then((api) => {
          if (run === record && !signature.value && document.activeElement !== signature)
            signature.value = api.name
        })
        .catch(() => {})
    }
    el('lapRecord').textContent = formatTime(seconds)
    el('claimAction').textContent = active.name ? 'Edit initials ↵' : 'Save record ↵'
    claim.hidden = circuit.stage
  }
  for (const input of [initials, signature]) {
    input.oninput = () => {
      input.value = input.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
    }
  }
  el('victory').onsubmit = (e) => {
    e.preventDefault()
    if (!record) return
    if (record.name) return publish(active)
    if (!validInitials(signature.value)) return
    claim.hidden = true
    saving.name = signature.value
    saveAutoSave(saving)
    if (active.name) active.name = signature.value
    sign(record, signature.value)
  }
  el('publish').onsubmit = (e) => {
    e.preventDefault()
    if (!active.name && !validInitials(initials.value)) return
    active.name = active.name ? '' : initials.value
    saving.enabled = !!active.name
    if (active.name) saving.name = active.name
    saveAutoSave(saving)
    active.message = ''
    status()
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
    reset,
    show,
    finish,
    get frames() {
      return ghost?.frames
    },
  }
}
