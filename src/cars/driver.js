import { createRig, solveTwoBoneIK } from '@nbonamy/3d'
import { Matrix4, Quaternion, SkinnedMesh, Vector3 } from 'three'

const up = new Vector3(0, 1, 0)
export const column = new Matrix4().makeRotationX(-0.48).setPosition(0, 0.768, -0.332)
const fingers = ['index', 'middle', 'ring', 'little']

export function armFrame(wrist, elbow, matrix = new Matrix4()) {
  const aim = elbow.clone().sub(wrist).normalize()
  return matrix.makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(up, aim)).setPosition(wrist)
}

function makeArm(side) {
  const grip = new Vector3(side * 0.167, -0.025, 0.049)
  const wrist = grip.clone().applyMatrix4(column)
  const elbow = new Vector3(side * 0.215, 0.544, -0.154)
  const shoulder = new Vector3(side * 0.175, 0.695, 0.09)
  const frame = armFrame(wrist, elbow)
  const digit = (x, y, z) => new Vector3(x * side, y, z).applyMatrix4(column).sub(wrist).toArray()
  const bones = [
    { name: side + 'shoulder', position: shoulder.toArray() },
    { name: side + 'elbow', parent: side + 'shoulder', position: elbow.clone().sub(shoulder).toArray() },
    { name: side + 'wrist', parent: side + 'elbow', position: wrist.clone().sub(elbow).toArray() },
    { name: side + 'thumb', parent: side + 'wrist', position: digit(0.146, -0.007, 0.043) },
    ...fingers.map((name, i) => ({
      name: side + name,
      parent: side + 'wrist',
      position: digit(0.171, 0.034 - 0.022 * i, 0.019),
    })),
  ]
  return { side, grip, wrist, elbow, shoulder, frame, bones, weights: [] }
}

function actor(bones, arms) {
  const rig = createRig(bones)
  const wheel = rig.bone('wheel')
  const spin = new Quaternion(),
    local = new Quaternion(),
    normal = new Vector3(0, 0, 1).transformDirection(column)
  const target = new Vector3(),
    upper = new Vector3()
  const links = arms.map((arm) => {
    const get = (name) => rig.bone(arm.side + name)
    const shoulder = get('shoulder'),
      elbow = get('elbow'),
      wrist = get('wrist')
    const digits = ['thumb', ...fingers].map(get)
    return { arm, shoulder, elbow, wrist, digits }
  })
  // Solve in the driver's own frame. Absolute steering and body transforms
  // are applied afterwards so a replay cannot accumulate wrist twist.
  function pose(body, cockpit, angle, braking, update) {
    rig.root.position.set(0, 0, 0)
    rig.root.quaternion.identity()
    wheel.position.setFromMatrixPosition(cockpit)
    wheel.quaternion.setFromRotationMatrix(cockpit)
    spin.setFromAxisAngle(normal, angle)
    for (const { arm, shoulder, elbow, wrist, digits } of links) {
      shoulder.quaternion.identity()
      elbow.quaternion.identity()
      target.copy(arm.grip).applyMatrix4(cockpit)
      solveTwoBoneIK(shoulder, elbow, wrist, target, arm.elbow)
      // Cancel the forearm rotation, then rotate the palm with the grip.
      wrist.quaternion.copy(elbow.getWorldQuaternion(local)).invert().multiply(spin)
      const pressure = angle * arm.side
      digits[0].rotation.set(0.05 * pressure, -0.055 * angle, -0.035 * angle)
      digits[1].rotation.y = arm.side * (braking && arm.side < 0 ? -0.14 : -0.027 * pressure)
      for (let i = 2; i < digits.length; i++) digits[i].rotation.y = arm.side * 0.018 * pressure
      upper.setFromMatrixPosition(elbow.matrixWorld)
      update(arm, armFrame(target, upper).premultiply(body))
    }
    body.decompose(rig.root.position, rig.root.quaternion, rig.root.scale)
    rig.root.updateMatrixWorld(true)
  }
  return { rig, pose }
}

// The wheel is a rigid joint on the same skeleton as the sleeves and gloves.
// The translucent driver shares the vertices but has an independent palette.
export function makeDriver() {
  const arms = [-1, 1].map(makeArm)
  const bones = [{ name: 'wheel' }, ...arms.flatMap((arm) => arm.bones)]
  const live = actor(bones, arms)
  let echo
  const replay = () => (echo ??= actor(bones, arms))
  const steering = {}
  for (const item of [steering, ...arms]) {
    item.bind = (geometry) => {
      const arm = item !== steering
      const mesh = live.rig.bind(geometry, arm ? (x, y, z, i) => item.weights[i] : 'wheel')
      if (arm) mesh.geometry.applyMatrix4(item.frame)
      item.mesh = mesh
      item.copy = null
      return mesh
    }
    if (item !== steering)
      item.replay = () => {
        if (!item.copy) {
          item.copy = new SkinnedMesh(item.mesh.geometry, null)
          item.copy.bind(replay().rig.skeleton, new Matrix4())
        }
        return item.copy
      }
  }
  return { ...live, steering, arms, replay }
}
