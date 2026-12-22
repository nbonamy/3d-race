import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { circuits, selectCircuit } from '../src/track.js'
import { createGuide } from '../src/guide.js'
import { driveLap } from './lap-driver.js'

import { calibrationCars, calibrationFile, saveCalibration } from './lap-data.js'

const target = calibrationFile
const cars = calibrationCars()
const selected = process.argv.find((arg) => arg.startsWith('--track='))?.split('=')[1]
const verify = process.argv.includes('--verify')
const data = JSON.parse(await readFile(target, 'utf8'))
const round = (n, digits = 3) => Number(n.toFixed(digits))
await mkdir('docs/lap-runs', { recursive: true })
let failures = 0
for (const course of circuits.filter((c) => !selected || c.id === selected)) {
  selectCircuit(course.id)
  data[course.id] ??= {}
  for (const sunny of [true, false]) {
    const weather = sunny ? 'dry' : 'wet'
    data[course.id][weather] ??= []
    for (const open of cars) {
      const car = open ? 'formula' : 'gt'
      if (verify) {
        const run = driveLap(open, createGuide(sunny), sunny, true, true)
        const saved = data[course.id][weather][Number(open)]
        const ok = run.clean && Math.abs(run.race.last - saved.lap) < 0.002
        if (!ok) failures++
        console.log(JSON.stringify({ track: course.id, car, weather, verified: ok, lap: run.race.last, saved: saved?.lap, margin: run.minTyreMargin }))
        continue
      }
      let attempts = 0, rejected = 0, best
      function attempt(settings) {
        const overrides = [{}, {}]
        overrides[Number(open)] = settings
        const run = driveLap(open, createGuide(sunny, overrides), sunny, true, true)
        attempts++
        if (!run.clean) rejected++
        if (run.clean && (!best || run.race.last < best.run.race.last)) best = { settings, run }
        return run
      }
      const baseline = attempt({ width: 1, shift: 0, pace: 1, braking: 1 })
      // Disjoint width families keep the cars' paths distinct on fictional
      // tracks that previously shared the same rubber trace.
      best = undefined
      for (const width of open ? [0.9, 1, 1.12] : [0.82, 0.94, 1.06])
        for (const shift of [0, -6, 6]) attempt({ width, shift, pace: 1, braking: 1 })
      if (!best) {
        for (const pace of [0.94, 0.88, 0.82]) {
          for (const width of open ? [0.9, 1] : [0.82, 0.94]) attempt({ width, shift: 0, pace, braking: 0.95 })
          if (best) break
        }
      }
      if (!best) {
        console.log(JSON.stringify({ track: course.id, car, weather, failed: true, attempts }))
        failures++
        continue
      }
      const shape = best.settings
      for (const pace of [0.97, 1.03, 1.06, 1.09, 1.12, 1.16, 1.22, 1.3, 1.4, 1.5])
        attempt({ ...shape, pace: round(shape.pace * pace) })
      const pace = best.settings
      for (const braking of [0.94, 1.04, 1.08, 1.12, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.2]) attempt({ ...pace, braking })
      const refined = best.settings
      for (const adjustment of [0.98, 1.02, 1.04]) attempt({ ...refined, pace: round(refined.pace * adjustment) })
      const { run, settings } = best
      const entry = {
        ...settings,
        lap: round(run.race.last),
        baseline: baseline.clean ? round(baseline.race.last) : null,
        attempts, rejected,
        tyreMargin: round(run.minTyreMargin),
        clearance: round(run.minClearance),
        brakes: run.brakes.map((zone) => zone.map((n) => round(n, 1))),
      }
      data[course.id][weather][Number(open)] = entry
      await saveCalibration(data)
      await writeFile(`docs/lap-runs/${course.id}-${car}-${weather}.json`, JSON.stringify({
        track: course.id, car, weather, lap: entry.lap,
        // Full keyboard replay: one [pedal, steering] pair per 50 ms.
        inputStepMs: 50, inputs: run.inputs,
        // Telemetry: elapsed s, station m, offset m, speed m/s, pedal, steering.
        samples: run.trace.map((row) => row.map((n) => round(n))),
      }) + '\n')
      console.log(JSON.stringify({ track: course.id, car, weather, lap: entry.lap, baseline: entry.baseline, attempts, rejected, settings, margin: entry.tyreMargin }))
    }
  }
}
if (failures) process.exitCode = 1
