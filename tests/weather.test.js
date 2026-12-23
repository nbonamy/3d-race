import test from 'node:test'
import assert from 'node:assert/strict'
import { resolveWeather, recordKey } from '../src/selection.js'
import { Race } from '../src/race.js'
import { world } from '../src/world.js'
import { createGuide } from '../src/guide.js'
import { selectCircuit } from '../src/track.js'

test('new races default to sunny for missing or unknown weather', () => {
  for (const choice of [undefined, null, '', 'unknown'])
    assert.equal(resolveWeather(choice, () => assert.fail()), 'sunny')
})

test('random draws once and explicit weather is deterministic', () => {
  assert.equal(
    resolveWeather('random', () => 0),
    'sunny',
  )
  assert.equal(
    resolveWeather('random', () => 0.999),
    'rain',
  )
  for (const w of ['rain', 'sunny'])
    assert.equal(
      resolveWeather(w, () => assert.fail()),
      w,
    )
  assert.equal(recordKey('brume', false, 'rain'), 'sillage:brume:best')
  assert.notEqual(recordKey('monaco', true, 'rain'), recordKey('monaco', true, 'sunny'))
})
test('sunny sessions use a dry road, a brighter sky, more grip and later braking', () => {
  selectCircuit('monza')
  const wet = world([], [], null, false),
    dry = world([], [], null, true)
  assert.equal(wet.rendering.asphalt.wetness, 1)
  assert.equal(dry.rendering.asphalt.wetness, 0)
  assert.ok(dry.lighting.sunlight[0] > wet.lighting.sunlight[0])
  assert.notEqual(dry.sky, wet.sky)
  for (const open of [false, true]) {
    const speeds = [false, true].map((sunny) => {
      const race = new Race(Infinity, open, sunny)
      race.speed = 60
      race.step(0.1, -1, 0)
      return race.speed
    })
    assert.ok(speeds[1] < speeds[0])
    assert.ok(createGuide(true).predict(410, 60, open) > createGuide(false).predict(410, 60, open))
  }
})
