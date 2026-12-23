// On a rally car the driver can hold the turn and briefly tap the other
// key to catch the slide. Set iteration follows key-down order, so letting
// go of the newer key immediately gives the original one control again.
export function steeringDirection(keys, rally) {
  if (!rally) return Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))
  let direction = 0
  for (const key of keys) {
    if (key === 'ArrowLeft') direction = -1
    if (key === 'ArrowRight') direction = 1
  }
  return direction
}

// Most frames have one steering value. When a key or touch changes between
// frames, sample its state at the midpoint of each physics step. Event and
// animation timestamps are in milliseconds on the same browser clock.
export function steeringAt(input, secondsAgo) {
  if (typeof input === 'number') return input
  const time = input.now - secondsAgo * 1000
  for (const change of input.changes) {
    if (time < change.time) return change.before
  }
  return input.current
}
