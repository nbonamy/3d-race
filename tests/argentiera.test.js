import test from 'node:test'
import assert from 'node:assert/strict'
import { createModelBuilder } from '@nbonamy/3d'
import { Ray, Vector3 } from 'three'
import { angle, at, barrier, circuit, halfWidthAt, length, point, selectCircuit } from '../src/track.js'
import { Race } from '../src/race.js'
import { garage, yaris } from '../src/vehicles.js'
import { validSetup } from '../src/multiplayer/match.js'
import { createGuide } from '../src/guide.js'
import { stageStart } from '../src/rolling-start.js'
import { TimeTrial } from '../src/time-trial.js'
import { checkedTrail, frameAt } from '../src/records.js'
import { callIndex, paceNotes } from '../src/rally/notes.js'
import { gravelAt, roughness, rutCentre } from '../src/rally/gravel.js'
import { root } from '../src/rally/ground.js'
import { grid, seaLevel } from '../src/circuits/argentiera.js'
import { sardegna } from '../src/rally/sardegna.js'
import { slipAngle } from '../src/rally/physics.js'
import { afterFinish } from '../src/rally/finish.js'
import { stageInputs } from '../tools/rally-driver.js'

const stage = 'argentiera', dt = 1 / 120

test('Sassari to Argentiera descends to Porto Palmas and returns past spectator zone 11', () => {
  selectCircuit(stage)
  assert.equal(length, 6960)
  assert.ok(Math.abs(circuit.route.getLength() - length) < 1)
  const heights = circuit.route.getSpacedPoints(1000).map(p => p.y)
  const relief = Math.max(...heights) - Math.min(...heights)
  assert.ok(relief > 206 && relief < 211)
  assert.ok(at(4942).pitch > .21 && at(5456).pitch < -.25)
  assert.ok(at(length).y - seaLevel > 9 && at(length).y - seaLevel < 14)
  assert.ok(point(4414).distanceTo(point(length)) < 70)
  const shore = barrier(6890, 1)
  assert.ok(shore > 22 && shore < 33)
  assert.ok(Math.abs(root(6890, shore).y - seaLevel) < .3)
  assert.ok(halfWidthAt(6300) > halfWidthAt(4600) + .5)
  assert.ok(angle(at(length + 105).yaw - at(length).yaw) > 1)
  for (const spec of garage) assert.ok(validSetup({ car: spec.id, circuit: stage, weather: 'rain' }))
})

test('the co-driver follows the road and switches books and guides between stages', () => {
  selectCircuit('ruuhimaki')
  const finland = paceNotes(), jump = createGuide(true).offset(6040)
  assert.ok(finland.some(n => n.type === 'jump'))
  selectCircuit(stage)
  const notes = paceNotes()
  assert.ok(notes.length > 85 && notes.at(-1).s === length)
  assert.ok(notes.every((n, i) => n.type !== 'jump' && callIndex(n.s, notes) === i))
  for (const apex of [1986, 4257, 4340, 4414, 5394, 5901]) {
    const note = notes[callIndex(apex + 5)]
    assert.equal(note.detail, 'Hairpin', 'Lost the call before the slide ended at ' + apex)
  }
  assert.equal(notes[callIndex(5907)].name, 'right 4')
  for (const [i, note] of notes.entries()) {
    if (!note.grade) continue
    const end = Math.min(note.s + 35, notes[i + 1].s)
    const turn = angle(at(end).yaw - at(note.s).yaw)
    assert.equal(Math.sign(turn), note.type === 'left' ? -1 : 1, note.call + ' at ' + note.s)
  }
  const guide = createGuide(true)
  assert.notEqual(guide.offset(6040), jump)
  assert.ok(guide.target(4414) < 10 && guide.target(6350) > 45)
  selectCircuit('ruuhimaki')
  assert.equal(paceNotes(), finland)
  assert.equal(createGuide(true).offset(6040), jump)
})

test('looser, rougher sand gives way to firmer gravel near the sea', () => {
  selectCircuit(stage)
  for (const sunny of [true, false]) {
    const path = s => gravelAt(s, rutCentre(s) + .79, sunny, {})
    const first = path(3040), sand = path(4980), coast = path(6400)
    assert.ok(sand.grip < first.grip && coast.grip > first.grip)
    assert.ok(sand.drag > first.drag && coast.drag < first.drag)
    assert.ok(sand.loose > coast.loose && roughness(4980) > roughness(6400))
  }
})

test('a wire fence and stone wall stop the Yaris while an open pasture stays usable', () => {
  function crossing(id, s, side) {
    selectCircuit(id)
    const race = new Race(Infinity, 'yaris', true)
    Object.assign(race, { started: true, s, heading: Math.PI / 2 * side, speed: 12 })
    race.ride.sample(s, 0, race.heading, true)
    for (let k = 0; k < 195 && !race.impact; k++) race.step(dt, 1, 0)
    return race
  }
  const fence = crossing(stage, 120, -1), open = crossing(stage, 120, 1)
  assert.ok(fence.impact && fence.offset > -3 && fence.offset < -2)
  assert.ok(!open.impact && open.offset > 20)
  const wall = crossing(stage, 530, 1)
  assert.ok(wall.impact && wall.offset > 3 && wall.offset < 4)
  assert.ok(crossing('ruuhimaki', 88, -1).impact)
  assert.equal(crossing(stage, 530, 1).offset, wall.offset)
})

test('the distant hill mesh stays beneath the open fields and the beach', () => {
  selectCircuit(stage)
  let hills
  const b = createModelBuilder(1, { seed: 67 })
  const emit = b.emit
  b.emit = (mesh, material) => {
    if (material[3] === 21 && mesh.attributes.position.getX(0) === -grid.col * grid.step) hills = mesh
    emit(mesh, material)
  }
  sardegna(b, true)
  assert.ok(hills)
  const untrimmed = hills.parameters.widthSegments * hills.parameters.heightSegments * 2
  assert.ok(untrimmed - hills.index.count / 3 > 10000, 'Submerged terrain should be trimmed')
  const cols = hills.parameters.widthSegments + 1
  const vertex = i => new Vector3().fromBufferAttribute(hills.attributes.position, i)
  const hit = new Vector3()
  for (const [s, x] of [[120, 22], [4785, 67], [5539, 48], [5957, 108], [6890, 25]]) {
    const p = root(s, x)
    const i = grid.col + Math.floor(p.x / grid.step) + cols * (grid.row + Math.floor(p.z / grid.step))
    const ray = new Ray(p, new Vector3(0, -1, 0))
    assert.ok(ray.intersectTriangle(vertex(i), vertex(i + cols), vertex(i + 1), false, hit) ||
      ray.intersectTriangle(vertex(i + 1), vertex(i + cols), vertex(i + cols + 1), false, hit))
    assert.ok(hit.y < p.y - .2, 'Hill clipping at ' + s + ' m')
  }
})

for (const sunny of [true, false]) {
  const weather = sunny ? 'sunny' : 'rain'
  test(weather + ' full stage with two handbrake turns, three splits and a valid replay', () => {
    selectCircuit(stage)
    const guide = createGuide(sunny), race = new Race(Infinity, 'yaris', sunny)
    const finishes = []
    const trial = new TimeTrial(race, weather, (...args) => finishes.push(args), { getItem() {}, setItem() {} })
    trial.restart(stageStart(), Infinity)
    trial.step(3, 0, 0)
    const pulls = [5899, 5961]
    let frame = Infinity, peak = 0, margin = Infinity, impact = 0
    // Give each tight left 400 ms of throttle, Shift and lock followed by
    // 200 ms of opposite steering. Use ordinary digital inputs elsewhere.
    while (!race.finished && race.time < 380) {
      if (race.s >= pulls[0]) {
        pulls.shift()
        frame = 0
      }
      const input = frame < 8 ? [1, -1, true] : frame < 12 ? [1, 1] : stageInputs(race, guide)
      for (let k = 0; k < 6; k++) {
        trial.step(dt, ...input)
        if (frame < 30) peak = Math.max(peak, Math.abs(slipAngle(race)))
        impact = Math.max(impact, race.impact)
        const sn = Math.sin(race.heading), cs = Math.cos(race.heading)
        for (const wheel of race.ride.wheels) {
          const x = race.offset + wheel.x * cs + wheel.z * sn
          const s = race.s + wheel.z * cs - wheel.x * sn
          margin = Math.min(margin, halfWidthAt(s) - Math.abs(x) - yaris.tyres[0] / 2)
        }
      }
      frame++
    }
    assert.ok(pulls.length === 0 && peak > .26 && peak < .52)
    assert.ok(race.finished && race.s === length && margin > 0 && impact === 0)
    assert.equal(finishes.length, 1)
    assert.equal(trial.timing.completed.sectors.length, 3)
    const ms = Math.round(race.last * 1000)
    const frames = checkedTrail(finishes[0][1], ms)
    assert.ok(Math.abs(frameAt(frames, ms)[0] - length) < .1)
    const copy = afterFinish(race, afterFinish(race, null, 0), 2)
    assert.ok(copy.s > length && copy.speed < race.speed && !copy.impact)
    assert.equal(race.s, length)
  })
}
