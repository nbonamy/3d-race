import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { circuits, selectCircuit, halfWidthAt, length } from '../src/track.js'
import { Race } from '../src/race.js'
import { createGuide, brakeNow } from '../src/guide.js'
import { rollingStart } from '../src/rolling-start.js'
import { axleZ, halfTrack, tyreWidth } from '../src/ride.js'
import tuning from '../docs/lap-runs/calibration.json' with { type: 'json' }

for (const course of circuits) for (const sunny of [true, false]) {
  const weather = sunny ? 'dry' : 'wet'
  test(`${course.id} ${weather}: both saved clean laps replay with the published lines and brake cues`, async () => {
    selectCircuit(course.id)
    const guide = createGuide(sunny)
    let distinct = 0
    for (let s = 0; s < length; s += 10)
      distinct = Math.max(distinct, Math.abs(guide.offset(s, false) - guide.offset(s, true)))
    assert.ok(distinct > 0.05, 'the cars need distinct paths')
    for (const open of [false, true]) {
      const car = open ? 'formula' : 'gt'
      const entry = tuning[course.id][weather][Number(open)]
      const replay = JSON.parse(await readFile(`docs/lap-runs/${course.id}-${car}-${weather}.json`, 'utf8'))
      const race = new Race(Infinity, open, sunny)
      race.beginRollingStart(rollingStart(open, sunny, guide))
      for (const [gas, steer] of replay.inputs) {
        assert.ok([-1, 0, 1].includes(gas) && [-1, 0, 1].includes(steer))
        if (!race.rolling) {
          const brake = brakeNow(race.speed, guide.predict(race.s, race.speed, open, race.brakeEntry))
          assert.equal(gas < 0, brake, 'published prompt must match the saved driver braking')
        }
        for (let j = 0; j < 6; j++) {
          race.step(1 / 120, gas, steer)
          assert.equal(race.impact, 0, 'no wall contact')
          assert.ok(halfWidthAt(race.s) - Math.abs(race.offset) >= 1.05, 'keep the car on the road')
          const sn = Math.sin(race.bodyHeading), cs = Math.cos(race.bodyHeading)
          for (const z of axleZ(open)) for (const side of [-1, 1]) {
            const x = side * (halfTrack(open, z < 0) + (open ? tyreWidth(z < 0) / 2 : 0.15))
            const s = race.s - x * sn - z * cs
            const lateral = race.offset + x * cs - z * sn
            assert.ok(halfWidthAt(s) - Math.abs(lateral) >= -0.15, 'no wheel beyond the kerb tolerance')
          }
          if (race.finished || race.lap === 2) break
        }
        if (race.finished || race.lap === 2) break
      }
      assert.ok(race.finished || race.lap === 2, 'complete the course')
      assert.ok(Math.abs(race.last - entry.lap) < 0.001, 'reproduce the saved best clean time')
      assert.equal(entry.lap, replay.lap)
    }
  })
}
