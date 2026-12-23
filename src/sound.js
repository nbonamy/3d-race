import { circuit, shelter } from './track.js'
import { rpm } from './race.js'
import { motorEngaged } from './dynamics.js'

// Each cylinder fires once per two crank revolutions. Mix the firing
// frequency with the off-beat V8 pulses or the sixes' higher harmonics.
export function engineNote(race, throttle) {
  const revs = rpm(race.speed, race.carId, throttle)
  const setup = race.spec.performance
  if (!setup) {
    const hz = revs / (race.open ? 49 : 60)
    return { frequencies: [hz, hz * 2.01, hz * 3, hz * 6.03], gains: [0.36, 0.18, 0.17, 0.045], cutoff: 990 }
  }
  const fire = (revs * setup.cylinders) / 120
  if (race.spec.rally) {
    return {
      frequencies: [fire / 2, fire, fire * 2.013, fire * 4],
      gains: [.261, .397, .116, throttle > 0 ? .074 : .035],
      cutoff: 710 + revs * .205,
    }
  }
  if (setup.cylinders === 8) {
    return {
      frequencies: [fire * 0.375, fire * 0.625, fire, fire * 2],
      gains: [0.225, 0.17, 0.31, 0.038],
      cutoff: 690 + revs * 0.067,
    }
  }
  if (setup.hybrid) {
    // The front motor has a fixed reduction and never follows a V6 shift.
    const motor = motorEngaged(race.spec, race.speed) && throttle > 0
    return {
      frequencies: [fire / 2, fire, fire * 2, Math.abs(race.speed) * 21],
      gains: [0.186, 0.335, 0.078, motor ? 0.026 : 0],
      cutoff: 620 + revs * 0.11,
    }
  }
  return {
    frequencies: [fire / 2, fire, fire * 2, fire * 3],
    gains: [0.18, 0.35, 0.13, 0.041],
    cutoff: 720 + revs * 0.16,
  }
}

// Sixteen ridges in ten metres. Replaying a short physical knock per
// ridge keeps the rhythm continuous even when frames arrive unevenly.
export function createKerbSound(ctx, output) {
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate * 0.4), ctx.sampleRate)
  const samples = buffer.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    const t = ((i * 16) / samples.length) % 1
    const knock = Math.sin(t * 13.4) + 0.47 * Math.sin(t * 30)
    const grit = 0.45 * (Math.random() - 0.5)
    samples[i] = (knock + grit) * Math.exp(-5 * t) * (1 - Math.exp(-90 * t))
  }
  const wheels = Array.from({ length: 4 }, (_, i) => {
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      pan = ctx.createStereoPanner()
    source.buffer = buffer
    source.loop = true
    gain.gain.value = 0
    pan.pan.value = i < 2 ? -0.52 : 0.52
    source.connect(gain).connect(pan).connect(output)
    source.start(0, i * 0.083)
    return { source, gain }
  })
  return (speed, contacts) => {
    const v = Math.abs(speed)
    for (const [i, { source, gain }] of wheels.entries()) {
      source.playbackRate.setTargetAtTime(Math.max(0.12, v / 25), ctx.currentTime, 0.018)
      gain.gain.setTargetAtTime(0.62 * contacts[i] * Math.min(1, v / 15), ctx.currentTime, 0.011)
    }
  }
}

// Gravel strikes under the floor and a separate, low landing thump.
// Keep the engine audible during flight while tyre noise drops away.
function gravelAudio(ctx, output) {
  const grit = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = grit.getChannelData(0)
  for (let k = 0; k < 136; k++) {
    const start = Math.floor(Math.random() * (data.length - 360))
    const f = .039 + Math.random() * .176
    const a = Math.random() ** 2 * .362
    for (let j = 0; j < 360; j++) data[start + j] += a * Math.sin(j * f) * Math.exp(-j * .013)
  }
  const source = ctx.createBufferSource(), gain = ctx.createGain()
  source.buffer = grit
  source.loop = true
  gain.gain.value = 0
  source.connect(gain).connect(output)
  source.start()
  let previous = 0
  return (race, speed) => {
    const amount = circuit.gravel && !race.ride.airborne ? Math.min(1, speed / 14) * (.59 + (race.skid ?? 0)) : 0
    source.playbackRate.setTargetAtTime(.62 + speed * .023, ctx.currentTime, .052)
    gain.gain.setTargetAtTime(amount, ctx.currentTime, .024)
    const impact = circuit.gravel ? race.ride.landing ?? 0 : 0
    if (impact > previous + .11) {
      const knock = ctx.createOscillator(), envelope = ctx.createGain(), now = ctx.currentTime
      knock.frequency.setValueAtTime(116, now)
      knock.frequency.exponentialRampToValueAtTime(37, now + .16)
      envelope.gain.setValueAtTime(impact * .66, now)
      envelope.gain.exponentialRampToValueAtTime(.001, now + .221)
      knock.connect(envelope).connect(output)
      knock.start()
      knock.stop(now + .226)
    }
    previous = impact
  }
}

// Cross-fade firing harmonics, intake growl and filtered tyre noise.
export function createSound() {
  const ctx = new AudioContext()
  const master = ctx.createGain(),
    tone = ctx.createBiquadFilter()
  master.gain.value = 0
  master.connect(ctx.destination)
  tone.connect(master)
  const delay = ctx.createDelay(),
    echo = ctx.createGain()
  delay.delayTime.value = 0.089
  echo.gain.value = 0
  tone.connect(delay).connect(echo).connect(master)
  echo.connect(delay)
  const voices = ['triangle', 'sawtooth', 'triangle', 'sine'].map((type) => {
    const source = ctx.createOscillator(),
      amp = ctx.createGain()
    source.type = type
    source.connect(amp).connect(tone)
    amp.gain.value = 0
    source.start()
    return { source, amp }
  })
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const road = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    hiss = ctx.createGain()
  road.buffer = buffer
  road.loop = true
  road.connect(filter).connect(hiss).connect(master)
  road.start()
  const kerbs = createKerbSound(ctx, master)
  let rival, gravel
  return (race, gas, enabled, other) => {
    const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.045)
    const cover = shelter(race.s)
    set(echo.gain, cover * 0.39)
    set(master.gain, enabled && (race.started || race.rolling || other?.started) ? 0.27 : 0)
    const { frequencies, gains, cutoff } = engineNote(race, gas)
    set(tone.frequency, gas > 0 ? cutoff : 360)
    for (const [i, { source, amp }] of voices.entries()) {
      set(source.frequency, frequencies[i])
      set(amp.gain, gains[i])
    }
    if (other && !rival) {
      const motor = ctx.createOscillator(),
        gain = ctx.createGain(),
        pan = ctx.createStereoPanner()
      motor.type = 'sawtooth'
      gain.gain.value = 0
      motor.connect(gain).connect(pan).connect(tone)
      motor.start()
      rival = { motor, gain, pan }
    }
    if (rival) {
      if (other) {
        const side = other.offset - race.offset,
          gap = other.s - race.s
        const distance = Math.hypot(gap, side, 2)
        const closing = ((race.speed - other.speed) * gap) / distance
        const cylinders = other.spec.performance?.cylinders
        const pitch = rpm(other.speed, other.carId) * (cylinders ? cylinders / 120 : 1 / (other.open ? 46 : 57))
        set(rival.motor.frequency, pitch * (1 + closing / 343))
        set(rival.pan.pan, side / distance)
        set(rival.gain.gain, 0.19 / (1 + (distance / 12) ** 2))
      } else set(rival.gain.gain, 0)
    }
    const speed = Math.abs(race.speed)
    kerbs(speed, race.ride.kerbs)
    if (circuit.gravel) gravel ??= gravelAudio(ctx, master)
    gravel?.(race, speed)
    if (circuit.gravel) {
      const skid = race.skid ?? 0
      set(filter.frequency, 410 + speed * 29 + skid * 1250)
      const gravelHiss = Math.min(1, speed / 9) * (.041 + speed * .0019 + .144 * skid)
      set(hiss.gain, (race.ride.airborne ? 0 : gravelHiss) + race.impact * .63)
      return
    }
    set(filter.frequency, 900 + speed * 24)
    set(
      hiss.gain,
      (race.sunny ? 0.0016 : 0.003) * speed * (1 - 0.82 * cover) +
        (race.braking ? 0.09 : 0) +
        race.impact * 0.63,
    )
  }
}
