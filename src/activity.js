// One optional client for the lifetime of the page. Enqueue only changes
// of state, so even a late module receives the first start before its end.
const url = '/api/analytics.js'
const client = import(/* @vite-ignore */ url).then(({ analytics }) => analytics('rainline')).catch(() => null)

function notify(method, options) {
  client.then((api) => api?.[method](options)).catch(() => {})
}

let state = 'idle'
export const activity = {
  get playing() {
    return state === 'playing'
  },
  play(mode, multiplayer) {
    if (state === 'idle') notify('start', { mode, multiplayer })
    else if (state === 'paused') notify('resume')
    state = 'playing'
  },
  pause() {
    if (state !== 'playing') return
    state = 'paused'
    notify('pause')
  },
  end(finished = false) {
    if (state === 'idle') return
    state = 'idle'
    notify(finished ? 'finish' : 'quit')
  },
}
