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
  `${attempts} rolling-start attempts (${rejected} rejected) plus ${standingChecks} standing-start checks. Median improvement over clean untuned rolling-start runs: ${gains[Math.floor(gains.length / 2)].toFixed(1)}%.`,
  '',
  '## Method',
  '',
  'The automated driver uses the actual Race physics at 120 Hz, with discrete throttle, brake and steering taps at 20 Hz. It follows the displayed guide and reacts to the same brake prompt as a player. Only the untimed rolling approach is automatic; no road-following assistance is added after the line.',
  '',
  'Each car and weather combination searches line width, apex placement, corner-speed allowance and braking timing. The fastest tested candidate that is clean from both rolling and standing starts is retained. These are bounded-search results, not claims of globally optimal laps or human lap times.',
  '',
  'A clean run must finish, make no wall contact, keep the car centre at least 1.05 m inside the road edge, and keep each outer tyre edge within 15 cm of the asphalt edge (kerb tolerance). The wheel checks account for steering direction and front/rear track widths at every physics step.',
  '',
  'Braking cues remain speed-sensitive: the saved parameters reproduce the winning run’s braking inputs at its approach speed, while earlier/later cues are calculated when the player approaches faster/slower. Different cars have separately calibrated paths, including on the fictional tracks.',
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
  '`node tools/tune-lines.js` reruns the search; follow it with `node tools/stabilize-lines.js` to check standing starts; `--track=monza` limits it to one track. `node tools/tune-lines.js --verify` re-drives the published settings. `node --test tests/lap-tuning.test.js` replays the saved keyboard inputs and checks every brake cue and track limit. `node tools/report-lines.js` refreshes this table.',
  '', 'Each linked recording contains 50 ms keyboard inputs and telemetry samples: elapsed seconds, distance along the track, lateral offset, speed in m/s, pedal and steering. The calibration JSON stores each braking zone as [start metres, end metres, entry km/h].', '')
await writeFile('docs/lap-calibration.md', lines.join('\n'))
console.log(JSON.stringify({ tracks: circuits.length, runs: entries.length, attempts, standingChecks, rejected, medianGain: gains[Math.floor(gains.length / 2)] }))
