import { rpm } from './race.js'

// Cross-fade firing harmonics, intake growl and filtered tyre noise.
export function createSound() {
  const ctx = new AudioContext()
  const master = ctx.createGain(),
    tone = ctx.createBiquadFilter()
  master.gain.value = 0
  master.connect(ctx.destination)
  tone.connect(master)
  const voices = [1, 2.01, 3, 6.03].map((multiple, i) => {
    const source = ctx.createOscillator(),
      amp = ctx.createGain()
    source.type = ['triangle', 'sawtooth', 'triangle', 'sine'][i]
    source.connect(amp).connect(tone)
    source.start()
    amp.gain.value = [0.36, 0.18, 0.17, 0.045][i]
    return { source, multiple }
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
  return (race, gas, enabled) => {
    const set = (p, v) => p.setTargetAtTime(v, ctx.currentTime, 0.045)
    set(master.gain, enabled && race.started ? 0.27 : 0)
    set(tone.frequency, gas > 0 ? 990 : 360)
    const hz = rpm(race.speed) / (race.open ? 39 : 60)
    for (const { source, multiple } of voices) set(source.frequency, hz * multiple)
    const speed = Math.abs(race.speed)
    set(filter.frequency, 900 + speed * 24)
    set(hiss.gain, 0.003 * speed + (race.braking ? 0.09 : 0) + race.impact * 0.63)
  }
}
