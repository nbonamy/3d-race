import { writeFile } from 'node:fs/promises'

export const calibrationFile = 'docs/lap-runs/calibration.json'

export async function saveCalibration(data) {
  // Ship just the driving settings. Telemetry and search results stay out of
  // the browser bundle and remain available alongside the saved replays.
  const settings = Object.fromEntries(Object.entries(data).map(([id, weather]) => [
    id,
    Object.fromEntries(Object.entries(weather).map(([name, cars]) => [
      name, cars.map(({ width, shift, pace, braking }) => ({ width, shift, pace, braking })),
    ])),
  ]))
  await writeFile(calibrationFile, JSON.stringify(data) + '\n')
  await writeFile('src/circuits/lap-tuning.json', JSON.stringify(settings, null, 2) + '\n')
}
