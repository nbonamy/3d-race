import { rpm } from './race.js'
import { circuit, shelter } from './track.js'
import { createMotor } from './engine-sound.js'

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

// The Rally1 uses its existing four-cylinder model instead of a sample bank.
function rallyMotor(ctx, output) {
  const tone = ctx.createBiquadFilter()
  tone.connect(output)
  const voices = ['triangle', 'sawtooth', 'triangle', 'sine'].map((type) => {
    const source = ctx.createOscillator(),
      amp = ctx.createGain()
    source.type = type
    source.connect(amp).connect(tone)
    amp.gain.value = 0
    source.start()
    return { source, amp }
  })
  let rival
  function update(race, gas, other, otherGas) {
    const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.045)
    const revs = rpm(race.speed, race.carId, gas)
    const fire = (revs * race.spec.performance.cylinders) / 120
    const frequencies = [fire / 2, fire, fire * 2.013, fire * 4]
    const gains = [.261, .397, .116, gas > 0 ? .074 : .035]
    // Match the loaded and coasting levels of the sampled cars.
    const power = race.speed < -0.05 ? gas < 0 : gas > 0
    const level = (0.66 + 0.34 * revs / race.spec.redline) * (power ? 1 : 0.7)
    set(tone.frequency, power ? 710 + revs * .205 : 360)
    for (const [i, { source, amp }] of voices.entries()) {
      set(source.frequency, frequencies[i])
      set(amp.gain, gains[i] * level)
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
        const cylinders = other.spec.performance.cylinders
        const pitch = rpm(other.speed, other.carId, otherGas) * cylinders / 120
        set(rival.motor.frequency, pitch * (1 + closing / 343))
        set(rival.pan.pan, side / distance)
        set(rival.gain.gain, (otherGas > 0 ? 0.36 : 0.24) / (1 + (distance / 12) ** 2))
      } else set(rival.gain.gain, 0)
    }
  }
  function stop() {
    for (const { source } of voices) source.stop(ctx.currentTime + 0.06)
    rival?.motor.stop(ctx.currentTime + 0.06)
  }
  return { update, stop }
}

async function loadBank(ctx, id) {
  const response = await fetch(new URL(`./audio/${id}.flac`, import.meta.url))
  if (!response.ok) throw new Error(`Engine audio unavailable (${response.status})`)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

export function createSound(ctx = new AudioContext()) {
  const master = ctx.createGain(),
    engines = ctx.createGain(),
    tyres = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  tyres.gain.value = 0.6
  tyres.connect(master)
  engines.connect(master)
  const delay = ctx.createDelay(),
    echo = ctx.createGain()
  delay.delayTime.value = 0.089
  echo.gain.value = 0
  engines.connect(delay).connect(echo).connect(master)
  echo.connect(delay)
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const road = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    hiss = ctx.createGain()
  hiss.gain.value = 0
  road.buffer = buffer
  road.loop = true
  road.connect(filter).connect(hiss).connect(tyres)
  road.start()
  const kerbs = createKerbSound(ctx, tyres)

  const banks = new Map()
  let selected, bank, driver, rival, gravel, playing = false
  function release() {
    driver?.stop()
    rival?.stop()
    driver = rival = null
  }

  async function prepare(id) {
    if (selected !== id) {
      selected = id
      release()
      bank = null
    }
    if (id === 'yaris') return
    if (!banks.has(id)) banks.set(id, loadBank(ctx, id))
    try {
      const decoded = await banks.get(id)
      // A late download must never replace a newer car selection.
      if (selected === id) bank = decoded
    } catch (error) {
      banks.delete(id)
      console.warn('Could not load engine audio for', id, error)
    }
  }

  function update(race, gas, enabled, { view, other, otherGas = 0 } = {}) {
    const active = enabled && !!(race.started || race.rolling || other?.started)
    if (active !== playing) {
      playing = active
      master.gain.setTargetAtTime(active ? (race.spec.rally ? 0.27 : 0.45) : 0, ctx.currentTime, active ? 0.045 : 0.014)
      if (!active) release()
    }
    if (!active) return
    if (race.carId === 'yaris' && selected === race.carId) {
      driver ??= rallyMotor(ctx, engines)
      driver.update(race, gas, other, otherGas)
    } else if (bank && selected === race.carId) {
      driver ??= createMotor(ctx, engines, selected, bank)
      driver.update(race, gas, view)
      if (other) {
        // Both players race the same car. Share samples, not playback state.
        rival ??= createMotor(ctx, engines, selected, bank, true)
        rival.update(other, otherGas, view, race)
      } else if (rival) {
        rival.stop()
        rival = null
      }
    }
    const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.045)
    const cover = shelter(race.s)
    set(echo.gain, cover * 0.39)
    const speed = Math.abs(race.speed)
    kerbs(speed, race.ride.kerbs)
    if (circuit.gravel) gravel ??= gravelAudio(ctx, tyres)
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
  update.prepare = prepare
  update.resume = () => {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  }
  return update
}
