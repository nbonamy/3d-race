import { readFile, writeFile } from 'node:fs/promises'
import { circuits, selectCircuit } from '../src/track.js'
import { createGuide } from '../src/guide.js'
import { driveLap } from './lap-driver.js'

import { calibrationCars, calibrationFile, saveCalibration } from './lap-data.js'

const target = calibrationFile
const cars = calibrationCars()
const data = JSON.parse(await readFile(target, 'utf8'))
const round = (n, digits = 3) => Number(n.toFixed(digits))
let failures = 0
const selected = process.argv.find((arg) => arg.startsWith('--track='))?.split('=')[1]
for (const course of circuits.filter((c) => !selected || c.id === selected)) {
  selectCircuit(course.id)
  for (const sunny of [true, false]) for (const open of cars) {
    const weather = sunny ? 'dry' : 'wet', car = open ? 'formula' : 'gt'
    const entries = data[course.id][weather], original = entries[Number(open)]
    let standingChecks = 0, attempts = 0, rejected = 0
    function guide(settings) {
      const settingsByCar = [...entries]
      settingsByCar[Number(open)] = settings
      return createGuide(sunny, settingsByCar)
    }
    function standing(settings) {
      standingChecks++
      return driveLap(open, guide(settings), sunny, false, true)
    }
    const first = standing(original)
    if (first.clean) {
      original.standingLap = round(first.race.last)
      original.standingChecks = standingChecks
      console.log(JSON.stringify({ track: course.id, car, weather, standingClean: true }))
      continue
    }
    let best
    function attempt(settings) {
      const grid = standing(settings)
      if (!grid.clean) return
      const run = driveLap(open, guide(settings), sunny, true, true)
      attempts++
      if (!run.clean) rejected++
      if (run.clean && (!best || run.race.last < best.run.race.last)) best = { run, settings, grid }
    }
    const { width, shift, pace, braking } = original
    for (const p of [1, 0.99, 0.97, 0.94, 0.9]) for (const b of [1, 0.97, 0.92])
      attempt({ width, shift, pace: round(pace * p), braking: round(braking * b) })
    if (!best) for (const w of [0.9, 0.8, 0.7])
      attempt({ width: round(width * w), shift: 0, pace: round(pace * 0.85), braking: 1 })
    if (!best) {
      console.log(JSON.stringify({ track: course.id, car, weather, failed: true }))
      failures++
      continue
    }
    const { run, settings, grid } = best
    const entry = {
      ...original, ...settings,
      lap: round(run.race.last), standingLap: round(grid.race.last), standingChecks,
      attempts: original.attempts + attempts, rejected: original.rejected + rejected,
      tyreMargin: round(run.minTyreMargin), clearance: round(run.minClearance),
      brakes: run.brakes.map((zone) => zone.map((n) => round(n, 1))),
    }
    entries[Number(open)] = entry
    await writeFile(`docs/lap-runs/${course.id}-${car}-${weather}.json`, JSON.stringify({
      track: course.id, car, weather, lap: entry.lap, inputStepMs: 50,
      inputs: run.inputs, samples: run.trace.map((row) => row.map((n) => round(n))),
    }) + '\n')
    console.log(JSON.stringify({ track: course.id, car, weather, refined: true, lap: entry.lap, standingChecks }))
  }
  await saveCalibration(data)
}
if (failures) process.exitCode = 1
