import { clamp, gear, rpm } from './race.js'
import { motorEngaged } from './dynamics.js'

// Each mono bank has four loaded loops, an overrun loop and (on the TR010)
// a front motor. Roots are reference firing frequencies in Hz, cut is in seconds.
export const engines = {
  gt:       { roots: [55, 135, 235, 375, 270], cut: 0.091 },
  formula:  { roots: [190, 290, 457.5, 570, 460], cut: 0.036 },
  'amg-gt3': { roots: [1450 / 15, 200, 340, 440, 354], cut: 0.067 },
  'gt3-rs': { roots: [47.5, 132.5, 245, 400, 335], cut: 0.047 },
  tr010:    { roots: [102.5, 185, 290, 395, 287.5, 974], cut: 0.055 },
  yaris:    { roots: [1700 / 30, 110, 160, 7100 / 30, 180], cut: 0.072 },
  a110:     { roots: [51, 94.595, 162.162, 227.027, 175.676], cut: 0.081 },
  a526:     { roots: [195, 302.7, 448.65, 581.08, 440.54], cut: 0.032 },
}
const smooth = (x) => x * x * (3 - 2 * x)

export function engineNote(race, throttle, blip = 0) {
  const { speed, carId, spec } = race
  const { roots } = engines[carId]
  const revs = rpm(speed, carId, throttle)
  const fire = revs * (spec.performance?.cylinders ?? 6) / 120
  const fraction = revs / spec.redline
  const load = Math.max(blip, speed < -0.05 ? -throttle : throttle, 0)
  const rates = roots.map((root) => clamp(fire / root, 0.35, 2))
  const gains = roots.map(() => 0)

  // Equal-power blend between the two adjacent recordings in log pitch.
  let lo = 0
  while (lo < 2 && fire > roots[lo + 1]) lo++
  const span = Math.log(roots[lo + 1] / roots[lo])
  // Keep the idle loop within one octave even on a wide first interval.
  const half = Math.min(0.39, Math.LN2 / span - 0.5)
  const blend = (Math.log(fire / roots[lo]) / span - 0.5) / (2 * half) + 0.5
  const angle = smooth(clamp(blend, 0, 1)) * Math.PI / 2
  const lift = (1 - load) * smooth(clamp((fraction - 0.33) / 0.32, 0, 1))
  const level = (0.66 + 0.34 * fraction) * (0.7 + 0.3 * load)
  const body = level * Math.cos(lift * 0.81)
  gains[lo] = body * Math.cos(angle)
  gains[lo + 1] = body * Math.sin(angle)
  gains[4] = level * Math.sin(lift * 0.81)
  if (spec.performance?.hybrid) {
    // The front axle runs through a fixed reduction, independent of shifts.
    rates[5] = clamp(Math.abs(speed) * 21 / roots[5], 0.35, 2.2)
    gains[5] = motorEngaged(spec, speed) && throttle > 0 ? 0.092 : 0
  }
  return { rates, gains, load, fraction }
}

const slot = 1.5
const guard = 0.01 // the wrap is padded on both ends for sample-rate conversion

export function createMotor(ctx, output, id, bank, remote = false) {
  const { roots, cut } = engines[id]
  const gate = ctx.createGain()
  const tone = ctx.createBiquadFilter()
  const volume = ctx.createGain()
  const pan = remote ? ctx.createStereoPanner() : null
  gate.connect(tone).connect(volume)
  if (pan) volume.connect(pan).connect(output)
  else volume.connect(output)
  tone.Q.value = -3
  volume.gain.value = 0
  const loops = roots.map((_, i) => {
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    gain.gain.value = 0
    source.buffer = bank
    source.loopStart = i * slot + guard
    source.loopEnd = (i + 1) * slot - guard
    source.loop = true
    source.connect(gain).connect(gate)
    source.start(ctx.currentTime, source.loopStart + (remote ? 0.56 : 0))
    return { source, gain }
  })
  // The two short cues at the end of the bank play once per event.
  function cue(offset, duration, level) {
    const sound = ctx.createBufferSource(), gain = ctx.createGain()
    sound.buffer = bank
    gain.gain.value = level
    sound.connect(gain).connect(volume)
    sound.start(ctx.currentTime, roots.length * slot + offset, duration)
  }

  let previousGear, previousSpeed, onPower
  let last = -1, shift = -1, blip = -1, lifted = -1
  function update(race, throttle, camera, listener) {
    const t = ctx.currentTime
    const { speed } = race
    const ratio = gear(speed, id)
    const power = speed < -0.05 ? throttle < 0 : throttle > 0
    const continuous = t - last < 0.22 && Math.abs(speed - previousSpeed) < 12
    const changed = continuous && t - shift > 0.09 && Math.abs(ratio - previousGear) === 1
    if (changed) {
      shift = t
      const up = ratio > previousGear
      if (up) {
        // Ignition cut, timed on the audio clock even at low frame rates.
        gate.gain.setValueAtTime(1, t)
        gate.gain.linearRampToValueAtTime(0.13, t + 0.007)
        gate.gain.linearRampToValueAtTime(0.26, t + cut * 0.65)
        gate.gain.linearRampToValueAtTime(1, t + cut)
      } else blip = t
      cue(0, 0.2, up ? 0.2 : 0.12)
    }
    const note = engineNote(race, throttle, 0.78 * clamp(1 - (t - blip) / 0.14, 0, 1))
    if (continuous && onPower && !power && note.fraction > 0.48 && t - lifted > 0.34) {
      cue(0.2, 0.6, 0.3 * note.fraction)
      lifted = t
    }
    let doppler = 1, level = 1
    if (remote) {
      const side = race.offset - listener.offset, gap = race.s - listener.s
      const distance = Math.hypot(gap, side, 2)
      doppler += ((listener.speed - speed) * gap) / (343 * distance)
      level = 0.6 / (1 + (distance / 12) ** 2)
      pan.pan.setTargetAtTime(side / distance, t, 0.04)
    }
    const close = !remote && (camera === 3 || camera === 4) && !race.open
    const cutoff = (1550 + note.fraction * 4100 + note.load * 5500) * (close ? (camera === 4 ? 0.46 : 0.62) : remote ? 0.47 : 1)
    tone.frequency.setTargetAtTime(cutoff, t, 0.035)
    volume.gain.setTargetAtTime(level, t, 0.025)
    for (let i = 0; i < loops.length; i++) {
      const { source, gain } = loops[i]
      const rate = note.rates[i] * doppler
      if (continuous) source.playbackRate.setTargetAtTime(rate, t, changed ? 0.012 : 0.024)
      else source.playbackRate.setValueAtTime(rate, t)
      gain.gain.setTargetAtTime(note.gains[i], t, changed ? 0.012 : 0.033)
    }
    previousGear = ratio
    previousSpeed = speed
    onPower = power
    last = t
  }
  function stop() {
    volume.gain.setTargetAtTime(0, ctx.currentTime, 0.009)
    for (const { source } of loops) source.stop(ctx.currentTime + 0.06)
  }
  return { update, stop }
}
