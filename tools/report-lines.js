import { readFile, writeFile } from 'node:fs/promises'
import { circuits } from '../src/track.js'
import { formatTime } from '../src/race.js'

const data = JSON.parse(await readFile('docs/lap-runs/calibration.json', 'utf8'))
const entries = circuits.flatMap((c) => ['dry', 'wet'].flatMap((w) => data[c.id][w]))
const gains = entries.filter((e) => e.baseline).map((e) => (1 - e.lap / e.baseline) * 100).sort((a, b) => a - b)
const attempts = entries.reduce((sum, e) => sum + e.attempts, 0)
const standingChecks = entries.reduce((sum, e) => sum + (e.standingChecks ?? 0), 0)
const rejected = entries.reduce((sum, e) => sum + e.rejected, 0)
const lines = [
  '# Clean-lap racing-line calibration',
  '',
  `${circuits.length} tracks × two cars × dry/wet conditions = ${entries.length} saved clean runs.`,
  `${attempts} rolling-start attempts (${rejected} rejected) plus ${standingChecks} standing-start checks. The median improvement over clean untuned rolling-start runs was ${gains[Math.floor(gains.length / 2)].toFixed(1)}%.`,
  '',
  '## Method',
  '',
  'The automated driver uses the actual Race physics at 120 Hz, with discrete throttle, brake and steering taps at 20 Hz. It follows the displayed guide and reacts to the same brake prompt as a player. In the game the driver takes full control at the start line.',
  '',
  'The search varies line width, apex placement, corner speed and braking timing for each car and weather combination. It keeps a fast lap that also works from the grid. Each result is a clean simulated time from a limited set of candidates.',
  '',
  'A clean run must finish, make no wall contact, keep the car centre at least 1.05 m inside the road edge, and keep each outer tyre edge within 15 cm of the asphalt edge (kerb tolerance). The wheel checks account for steering direction and front/rear track widths at every physics step.',
  '',
  'Braking cues adapt to speed. The saved parameters reproduce the selected run’s braking inputs at its approach speed. A faster approach brings the cue forward, while a slower approach lets you brake later. The two cars have separate paths, including on the fictional tracks.',
  '',
  '## Best clean runs',
  '',
  '| Track | GT dry | Formula dry | GT wet | Formula wet |',
  '| --- | ---: | ---: | ---: | ---: |',
]
for (const course of circuits) {
  const row = []
  for (const weather of ['dry', 'wet']) for (const [i, car] of ['gt', 'formula'].entries()) {
    const e = data[course.id][weather][i]
    row.push(`[${formatTime(e.lap)}](lap-runs/${course.id}-${car}-${weather}.json)`)
  }
  lines.push(`| ${course.name} | ${row.join(' | ')} |`)
}
lines.push('', '## Reproduce', '',
  'Run `node --test tests/lap-tuning.test.js` to replay the saved keyboard inputs and check every brake cue and track limit. Run `node tools/tune-lines.js --verify` to drive the published settings again.',
  '', 'To replace the recordings, run `node tools/tune-lines.js` followed by `node tools/stabilize-lines.js` for standing starts. Both accept `--track=monza` and either `--car=formula` or `--car=gt` to narrow the search. Run `node tools/report-lines.js` to refresh this table.',
  '', 'Each linked recording contains 50 ms keyboard inputs. Telemetry samples record elapsed seconds, distance along the track, lateral offset, speed in m/s, pedal and steering. The calibration JSON stores each braking zone as [start metres, end metres, entry km/h].', '')
await writeFile('docs/lap-calibration.md', lines.join('\n'))
console.log(JSON.stringify({ tracks: circuits.length, runs: entries.length, attempts, standingChecks, rejected, medianGain: gains[Math.floor(gains.length / 2)] }))
