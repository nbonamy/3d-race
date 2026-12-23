import { lakes } from '../src/circuits/water.js'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { circuits, selectCircuit, at, angle, barrier, escapeAt, halfWidthAt, length, point } from '../src/track.js'
import { outline } from '../src/selection.js'

test('Spa climbs from Eau Rouge over the blind Raidillon crest before Kemmel', () => {
  selectCircuit('spa')
  assert.equal(length, 7004)
  assert.ok(at(1170).y - at(900).y > 30)
  assert.ok(at(1030).pitch > 0.145)
  assert.ok(at(2250).y - at(5000).y > 95)
  assert.ok(at(250).curve > 0.025)
  assert.ok(barrier(1780, 1) < barrier(2270, -1))
})

test('Silverstone starts at Hamilton Straight and threads Maggotts and Becketts', () => {
  selectCircuit('silverstone')
  assert.equal(length, 5891)
  assert.ok(at(300).curve > 0.01 && at(785).curve > 0.03 && at(928).curve < -0.03)
  assert.deepEqual(
    [3503, 3607, 3791, 3934, 4081].map((s) => Math.sign(at(s).curve)),
    [-1, 1, -1, 1, -1],
  )
})

test('Red Bull Ring gains 65 metres including a 12 percent ramp to turn three', () => {
  selectCircuit('spielberg')
  assert.equal(length, 4326)
  assert.ok(at(1278).y > 64 && at(1120).pitch > 0.117)
  assert.ok(at(1274).curve > 0.05 && at(2750).pitch < -0.06)
})

test('Suzuka crosses the Degner exit on the back straight before 130R', () => {
  selectCircuit('suzuka')
  assert.equal(length, 5807)
  const lower = point(2317),
    upper = point(4692)
  assert.ok(Math.hypot(lower.x - upper.x, lower.z - upper.z) < 1)
  assert.ok(upper.y - lower.y > 8 && upper.y - lower.y < 12)
  assert.ok(at(2678).curve < -0.035 && at(4744).curve < -0.008)
})

test('Albert Park sweeps along the lake to the left-right at Turns 9 and 10', () => {
  selectCircuit('melbourne')
  assert.equal(length, 5278)
  // The old Lakeside Drive chicane is gone. Keep this gentle sweep
  // separate from the much tighter left-right further around the lake.
  for (let s = 2510; s <= 2760; s++) assert.ok(Math.abs(at(s).curve) < 0.005)
  assert.ok(at(3283).curve < -0.018 && at(3406).curve > 0.019)
  assert.ok(at(4110).curve > 0.04 && at(4617).curve < -0.04)
})

test('Montréal pairs a 180 degree hairpin with the narrow Wall of Champions exit', () => {
  selectCircuit('montreal')
  assert.equal(length, 4361)
  assert.ok(at(2889).curve > 0.05)
  assert.ok(at(4107).curve > 0.038 && at(4135).curve < -0.032)
  assert.ok(barrier(4160, 1) < 9)
})

test('Interlagos plunges down the Senna S then climbs over 29 m out of Junção', () => {
  selectCircuit('interlagos')
  assert.equal(length, 4309)
  assert.ok(at(315).curve < -0.022 && at(420).curve > 0.022)
  assert.ok(at(440).y - at(248).y < -13)
  assert.ok(at(3770).y - at(3220).y > 29)
  assert.ok(at(1614).y < -42)
})

test('Barcelona has the unbroken 2026 right-hand finish after the stadium', () => {
  selectCircuit('barcelona')
  assert.equal(length, 4657)
  assert.ok(at(565).curve > 0.02 && at(681).curve < -0.014)
  assert.ok(at(3600).y - at(2230).y > 28)
  for (let s = 4000; s < 4150; s += 5) assert.ok(at(s).curve > 0.001)
})

test('Austin climbs Big Red into a blind left and brakes hard again at the end of the back straight', () => {
  selectCircuit('austin')
  assert.equal(length, 5513)
  assert.ok(at(336).y - at(0).y > 36)
  assert.ok(at(338).curve < -0.04 && at(3475).curve < -0.046)
  assert.ok(at(225).pitch > 0.13 && at(480).pitch < -0.091)
})

test('Zandvoort banks progressively across Hugenholtz and uniformly through the final turn', async () => {
  selectCircuit('zandvoort')
  const { bank, bankAssist } = await import('../src/track.js')
  assert.equal(length, 4259)
  assert.ok(at(884).curve < -0.022 && at(3860).curve > 0.004)
  for (const [s, x, degrees] of [
    [884, -6.14, 4.5],
    [884, 6.14, 19],
    [3860, -5, -18],
    [3860, 5, -18],
  ]) {
    const tilt = bank(s, x).roll
    assert.ok(Math.abs((tilt * 180) / Math.PI - degrees) < 1e-5)
    const rise = point(s, x + 0.005).y - point(s, x - 0.005).y
    assert.ok(Math.abs(Math.atan(rise / 0.01) - tilt) < 0.001)
    assert.ok(bankAssist(s, x, at(s).curve) > 0)
  }
  assert.ok(bankAssist(884, 4, -1) > bankAssist(884, -4, -1))
  assert.equal(bank(1), null)
  for (let s = 1; s < length; s++) assert.ok(Math.abs(point(s, 6).y - point(s - 1, 6).y) < 0.13)
})

test('Hungaroring runs downhill to Turn 3 before cresting at Turn 4 and threading the chicane', () => {
  selectCircuit('hungaroring')
  assert.equal(length, 4381)
  assert.ok(at(1175).y < -25 && at(1512).y - at(1175).y > 11)
  assert.ok(at(2117).curve > 0.026 && at(2149).curve < -0.022)
  assert.ok(at(3746).curve > 0.014 && at(3821).curve > 0.014)
})

test('Mexico City runs from a kilometre of pit straight through the two stadium stands', async () => {
  selectCircuit('mexico')
  assert.equal(length, 4304)
  assert.ok(Math.abs(angle(at(950).yaw - at(0).yaw)) < 0.035)
  assert.deepEqual(
    [1164, 1249, 1297, 3791, 3845, 3890, 3968].map((s) => Math.sign(at(s).curve)),
    [1, -1, 1, -1, 1, -1, 1],
  )
  const { buildings } = JSON.parse(await readFile('public/maps/mexico.json'))
  const [south, north] = buildings.map((f) => f.points)
  const exit = at(3920)
  assert.ok(exit.z > north[9][1] + 9 && exit.z < south[9][1] - 9)
})

test('Miami crests at the Turn 14–15 chicane then straightens for the long run to 17', () => {
  selectCircuit('miami')
  assert.equal(length, 5412)
  assert.ok(at(3335).y - at(3242).y > 2.8 && at(3335).y - at(3431).y > 3)
  assert.ok(at(3328).curve < -0.052 && at(3356).curve > 0.038)
  assert.ok(Math.abs(angle(at(4600).yaw - at(3580).yaw)) < 0.035 && at(4765).curve < -0.045)
})

test('Shanghai tightens through the first spiral and opens onto the kilometre straight', () => {
  selectCircuit('shanghai')
  assert.equal(length, 5451)
  assert.ok(at(538).y - at(754).y > 8)
  assert.ok(at(424).curve > 0 && at(699).curve > at(423).curve * 2 && at(768).curve < -0.02)
  assert.ok(at(3260).curve > 0 && at(4698).curve > 0.05)
  assert.ok(Math.cos(at(3598).yaw - at(4523).yaw) > 0.999)
})

test('Singapore runs anticlockwise from the pits, across Anderson Bridge to the Fullerton hairpin', () => {
  selectCircuit('singapore')
  assert.equal(length, 4927)
  assert.ok(Math.cos(at(0).yaw) > 0.98)
  assert.deepEqual(
    [298, 337, 448, 852, 1673, 1883, 2077, 2508, 2660, 2927, 3496, 4216, 4275].map((s) =>
      Math.sign(at(s).curve),
    ),
    [-1, 1, -1, 1, -1, 1, -1, -1, 1, -1, 1, 1, -1],
  )
  assert.ok(at(2800).y > at(2917).y + 1 && at(3136).y > at(3496).y + 3)
  // The northbound leg stays west of the Esplanade Bridge divider.
  // It crosses towards the other carriageway before the right at Turn 14.
  assert.ok(at(3150).x < -1114)
  assert.ok(at(3370).yaw - at(3150).yaw > 0.12)
  assert.ok(at(3465).curve > 0.041)
  assert.ok(Math.cos(at(3800).yaw - at(4115).yaw) > 0.996)
})

test('Baku squeezes to 7.6 metres uphill at the castle before descending to the flat waterfront', () => {
  selectCircuit('baku')
  assert.equal(length, 6003)
  assert.ok(at(3352).y - at(2412).y > 29 && at(3627).y - at(3978).y > 20)
  assert.deepEqual(
    [181, 519, 1390, 1624, 2402, 2604, 2626, 2701, 2768, 3978].map((s) => Math.sign(at(s).curve)),
    [-1, -1, -1, 1, 1, -1, 1, 1, -1, -1],
  )
  assert.ok(Math.abs((barrier(2620, 1) - 0.165) * 2 - 7.6) < 0.001)
  assert.ok(halfWidthAt(2620) < 3 && halfWidthAt(2500) > 5.5)
  assert.ok(Math.cos(at(5055).yaw - at(5897).yaw) > 0.998)
})

test('Las Vegas drops into the Sphere chicane and climbs the Strip to Turn 14', () => {
  selectCircuit('vegas')
  assert.equal(length, 6201)
  assert.ok(at(1900).y < at(0).y - 1 && at(5027).y > at(3073).y + 10)
  assert.ok(Math.cos(at(930).yaw) > 0.99 && Math.cos(at(4680).yaw) < -0.99)
  assert.deepEqual(
    [134, 354, 531, 1423, 1690, 1890, 1930, 2079, 2554, 2831, 3073, 5027, 5062, 5139].map((s) =>
      Math.sign(at(s).curve),
    ),
    [-1, 1, 1, 1, -1, -1, 1, -1, 1, -1, -1, -1, 1, -1],
  )
})

test('Madrid rises to Las Cárcavas and banks at 24 percent through La Monumental', () => {
  selectCircuit('madrid')
  assert.equal(length, 5414)
  assert.ok(at(1900).y - at(495).y > 25.4 && at(1795).pitch > 0.073 && at(2072).pitch < -0.045)
  assert.deepEqual(
    [
      456, 501, 593, 1270, 1545, 1570, 1916, 1981, 2090, 2248, 2367, 2640, 3308, 3480, 3650, 3940, 4003, 4219,
      4428, 4787, 4940, 5240,
    ].map((s) => Math.sign(at(s).curve)),
    [-1, 1, 1, 1, -1, 1, 1, -1, 1, 1, -1, 1, -1, 1, -1, -1, 1, -1, 1, -1, 1, 1],
  )
  assert.ok(Math.abs((point(2700, -5).y - point(2700, 5).y) / 10 - 0.24) < 0.001)
  assert.equal(point(3000, 6).y, point(3000, -6).y)
})

test('Lusail winds through three consecutive fast rights before Turn 15', () => {
  selectCircuit('lusail')
  assert.equal(length, 5419)
  assert.ok(Math.cos(at(4880).yaw - at(357).yaw) > 0.999)
  assert.deepEqual(
    [507, 827, 1072, 1446, 1620, 1931, 2325, 2499, 2675, 2885, 3230, 3503, 3728, 3916, 4254, 4694].map((s) =>
      Math.sign(at(s).curve),
    ),
    [1, -1, 1, 1, 1, -1, 1, -1, 1, -1, -1, 1, 1, 1, -1, 1],
  )
  for (const s of [3503, 3728, 3916]) assert.ok(barrier(s, -1) > 40 && barrier(s, 1) < 12)
  assert.ok(Math.abs(at(1931).curve) > Math.abs(at(3916).curve) * 1.6)
})

test('Yas Marina uses the current single hairpin and sweeping Turn 9', () => {
  selectCircuit('yas')
  assert.equal(length, 5281)
  assert.deepEqual(
    [261, 510, 720, 982, 1339, 2534, 2592, 2779, 3562, 3979, 4111, 4244, 4356, 4468, 4769, 4992].map((s) =>
      Math.sign(at(s).curve),
    ),
    [-1, -1, 1, -1, -1, -1, 1, -1, -1, 1, 1, 1, -1, -1, 1, 1],
  )
  assert.ok(at(621).y > at(242).y + 7.5)
  assert.ok(point(3620, 5).y > point(3620, -5).y + 0.5)
  for (let s = 1555; s < 2410; s += 10) assert.ok(Math.abs(at(s).curve) < 0.0026)
})

test('Yas Marina wraps around the hotel island with the bridge between turns 13 and 14', async () => {
  const { hotel } = await import('../src/circuits/venues/yas-hotel.js')
  const { coast } = await import('../src/circuits/venues/yas-marina.js')
  const { createModelBuilder } = await import('@nbonamy/3d')
  const { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } = await import('three')
  selectCircuit('yas')
  const water = coast.water()
  for (const s of [3890, 4030, 4173, 4290]) {
    const p = point(s, 46)
    assert.ok(water.contains(p.x, p.z))
  }
  for (let s = 0; s < length; s++) {
    for (const side of [-1, 1]) {
      const p = point(s, side * barrier(s, side))
      assert.ok(!water.contains(p.x, p.z), 'shore reached the track at ' + s)
    }
  }
  const builder = createModelBuilder(1)
  hotel(builder)
  const mesh = new Mesh(builder.finish().geometry, new MeshBasicMaterial({ side: DoubleSide }))
  const overhead = (s, x) => new Raycaster(point(s, x), new Vector3(0, 1, 0)).intersectObject(mesh)
  for (const offset of [-6, 0, 6]) {
    const [bridge] = overhead(4410, offset)
    assert.ok(bridge?.distance > 7 && bridge.distance < 20)
  }
  for (const s of [4356, 4468]) assert.equal(overhead(s, 0).length, 0)
})

for (const track of circuits.filter((c) => c.load)) {
  test(track.name + ' has a continuous course, safe corners and a usable map', () => {
    selectCircuit(track.id)
    assert.deepEqual(at(0), at(length))
    assert.equal(track.levels.at(-1)[0], length)
    assert.ok(!outline(track).path.includes('NaN'))
    assert.ok(track.stops.length)
    for (const side of [-1, 1]) {
      const zones = track.runoffs.filter(([sign]) => sign === side).sort((a, b) => a[1] - b[1])
      for (let i = 1; i < zones.length; i++) {
        assert.ok(zones[i - 1][4] <= zones[i][1], 'overlapping runoffs at ' + zones[i][1])
      }
    }
    for (let s = 0; s < length; s++) {
      const p = at(s),
        q = at(s + 1)
      assert.ok(Math.abs(point(s).distanceTo(point(s + 1)) - 1) < 0.05, 'step at ' + s)
      assert.ok(Math.abs(p.pitch) < 0.19, 'grade at ' + s)
      for (const sign of [-1, 1]) {
        const wall = barrier(s, sign)
        assert.ok(wall >= halfWidthAt(s) + 0.63, 'no verge at ' + s)
        const lane = escapeAt(s, sign)
        if (lane) {
          // The escape runs on a different bearing. Measure the actual
          // wall in that frame, and the kerb in the corner's own frame.
          const step = point(s, sign * wall).sub(point(s - 1, sign * barrier(s - 1, sign)))
          const yaw = lane.direction(s)
          assert.ok(step.length() < 2.3, 'escape wall jumps at ' + s)
          assert.ok(step.x * Math.sin(yaw) - step.z * Math.cos(yaw) > 0.1, 'escape folds at ' + s)
        } else {
          assert.ok(Math.abs(wall - barrier(s - 1, sign)) < 0.75, 'wall jumps at ' + s)
        }
        const normal = lane ? Math.min(wall, lane.edge(s)) : wall
        assert.ok(Math.max(sign * p.curve, sign * angle(q.yaw - p.yaw)) * normal < 0.91, 'wall folds at ' + s)
      }
    }
  })
}

test('the Suzuka wheel travels a quarter revolution with level cabins', async () => {
  const { observationWheel } = await import('../src/circuits/wheel.js')
  const { Matrix4, Vector3 } = await import('three')
  const { createModelBuilder } = await import('@nbonamy/3d')
  const b = createModelBuilder(1)
  const parts = []
  observationWheel(b, parts, 3, 7, -4, 0.79, 23, { period: 600 })
  const [rim, cabin] = parts
  const p = new Vector3(3 + 23 * Math.cos(0.79), 7 + 23 * 1.17, -4 - 23 * Math.sin(0.79))
  const t = cabin.position(150, new Matrix4())
  const target = p.clone().applyMatrix4(t)
  assert.ok(target.distanceTo(new Vector3(3, 7 + 2.17 * 23, -4)) < 1e-5)
  assert.ok(target.distanceTo(p.clone().applyMatrix4(rim.position(150, new Matrix4()))) < 1e-5)
  assert.equal(new Vector3(0, 1, 0).transformDirection(t).y, 1)
  assert.ok(p.clone().applyMatrix4(cabin.position(600, new Matrix4())).distanceTo(p) < 1e-5)
})

test('Albert Park Lake follows the right shoulder and leaves the road clear', async () => {
  const { water } = JSON.parse(await readFile(new URL('../public/maps/melbourne.json', import.meta.url)))
  const lake = lakes(water, -0.97)
  selectCircuit('melbourne')
  for (const s of [2218, 2690, 2860, 3139]) {
    const { x, z } = point(s, 47)
    assert.ok(lake.contains(x, z))
  }
  for (let s = 0; s < length; s += 5) {
    const { x, z } = at(s)
    assert.ok(!lake.contains(x, z))
  }
})

test('both cars, their ghosts and the TV Pod share the banking at Zandvoort', async () => {
  const { vehicle, positionCar, mountPod, ghostParts } = await import('../src/car.js')
  const { Race } = await import('../src/race.js')
  const { PerspectiveCamera, Vector3, Matrix4 } = await import('three')
  selectCircuit('zandvoort')
  for (const open of [false, true])
    for (const [s, x] of [
      [884, 4],
      [3870, 1],
    ]) {
      const race = new Race(Infinity, open)
      race.s = s
      race.offset = x
      const car = vehicle(open),
        pod = new PerspectiveCamera()
      const shadow = new Matrix4()
      const scene = {
        model: { updateTransform() {} },
        uniforms: { ledIntensity: {}, groundTransform: { value: shadow } },
      }
      positionCar(scene, car, race)
      mountPod(pod, car)
      const ghost = ghostParts(car, race).find((p) => p.item === car.body)
      const right = () => new Vector3(1, 0, 0)
      const lane = point(s, x + 0.1)
        .sub(point(s, x - 0.1))
        .normalize()
      assert.ok(Math.abs(lane.y) > 0.21)
      for (const mat of [shadow, car.pose, ghost.matrix])
        assert.ok(right().transformDirection(mat).dot(lane) > 0.999)
      assert.ok(right().applyQuaternion(pod.quaternion).dot(lane) > 0.999)
    }
})

test('Shanghai paddock lake and route share the modern timing line', async () => {
  const { water, origin } = JSON.parse(
    await readFile(new URL('../public/maps/shanghai.json', import.meta.url)),
  )
  assert.deepEqual(origin, circuits.find((c) => c.id === 'shanghai').survey.origin)
  selectCircuit('shanghai')
  const lake = lakes(water, -2.81)
  const { x, z } = point(63, 132)
  assert.ok(lake.contains(x, z))
  for (let s = 0; s < length; s += 5) assert.equal(lake.contains(at(s).x, at(s).z), false)
})

test('Las Vegas keeps the Bellagio pool on the right, behind the Strip barriers', async () => {
  selectCircuit('vegas')
  const { water } = JSON.parse(await readFile(new URL('../public/maps/vegas.json', import.meta.url)))
  const pool = lakes(water, 8.65)
  const q = point(4520, 62)
  assert.ok(pool.contains(q.x, q.z))
  for (let i = 4250; i < 4910; i++) {
    const p = point(i, barrier(i, 1))
    assert.equal(pool.contains(p.x, p.z), false)
  }
})
