import { createRig, solveTwoBoneIK } from '@nbonamy/3d'
import { Matrix4, Quaternion, SkinnedMesh, Vector3 } from 'three'
import { fingers, thumb, wrapGrip, openInset } from './hand.js'

const up = new Vector3(0, 1, 0)
export const column = new Matrix4().makeRotationX(-0.48).setPosition(0, 0.768, -0.332)

export function armFrame(wrist, elbow, matrix = new Matrix4()) {
  const aim = elbow.clone().sub(wrist).normalize()
  return matrix.makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(up, aim)).setPosition(wrist)
}

function makeArm(side, reclined) {
  const grip = new Vector3(side * 0.186, 0.018, 0.015)
  const contact = grip.clone().applyMatrix4(column)
  const wrist = new Vector3(side * 0.162, -0.023, 0.102).applyMatrix4(column)
  const elbow = new Vector3(side * 0.102, -0.192, 0.327).applyMatrix4(column)
  const shoulder = new Vector3(side * 0.19, -0.07, 0.604).applyMatrix4(column)
  const forearm = contact.clone().sub(elbow).normalize()
  const frame = armFrame(wrist, elbow)
  const digits = []
  for (const digit of [thumb, ...fingers]) {
    const { name } = digit
    const points = digit === thumb ? [thumb.base, ...thumb.points] : digit.points
    let base = contact
    let parent = 'grip'
    const labels = digit === thumb ? ['thumbBase', 'thumb', 'pad'] : [name, name + 'PIP', name + 'DIP']
    for (const [j, label] of labels.entries()) {
      const [x, y, z] = wrapGrip(points[j])
      const pos = new Vector3(x * side * 0.001, y * 0.001, z * 0.001).applyMatrix4(column)
      digits.push({ name: side + label, parent: side + parent, position: pos.clone().sub(base).toArray() })
      parent = label
      base = pos
    }
  }
  const bones = [
    { name: side + 'shoulder', position: shoulder.toArray() },
    { name: side + 'elbow', parent: side + 'shoulder', position: elbow.clone().sub(shoulder).toArray() },
    { name: side + 'wrist', parent: side + 'elbow', position: wrist.clone().sub(elbow).toArray() },
    { name: side + 'grip', parent: side + 'elbow', position: contact.clone().sub(elbow).toArray() },
    ...digits,
  ]
  if (reclined) grip.x -= side * openInset * 0.001
  return { side, grip, contact, forearm, wrist, elbow, shoulder, frame, bones, weights: [] }
}

function actor(bones, arms, reclined) {
  const rig = createRig(bones)
  const wheel = rig.bone('wheel')
  const spin = new Quaternion(),
    twist = new Quaternion(),
    aim = new Vector3(),
    direction = new Vector3(),
    local = new Quaternion(),
    fingerAxis = up.clone().transformDirection(column),
    normal = new Vector3(0, 0, 1).transformDirection(column)
  const target = new Vector3(),
    pole = new Vector3(),
    upper = new Vector3()
  const links = arms.map((arm) => {
    const get = (name) => rig.bone(arm.side + name)
    const shoulder = get('shoulder'),
      elbow = get('elbow'),
      wrist = get('wrist'),
      grip = get('grip')
    const digits = fingers.map(({ name }) => [get(name), get(name + 'PIP'), get(name + 'DIP')])
    return { arm, shoulder, elbow, wrist, grip, digits, thumbJoint: get('thumb'), pad: get('pad') }
  })
  // Solve in the driver's own frame. Absolute steering and body transforms
  // are applied afterwards so a replay cannot accumulate wrist twist.
  function pose(body, cockpit, angle, braking, update) {
    rig.root.position.set(0, 0, 0)
    rig.root.quaternion.identity()
    wheel.position.setFromMatrixPosition(cockpit)
    wheel.quaternion.setFromRotationMatrix(cockpit)
    spin.setFromAxisAngle(normal, angle)
    for (const { arm, shoulder, elbow, wrist, grip, digits, thumbJoint, pad } of links) {
      shoulder.quaternion.identity()
      elbow.quaternion.identity()
      target.copy(arm.grip).applyMatrix4(cockpit)
      const reach = arm.side * Math.sin(angle)
      const lift = Math.max(0, reach)
      const pull = Math.max(0, -reach)
      // Raise and advance the shoulder with the outside arm. The lower
      // seat needs more forward travel to keep the forearm in line.
      if (reclined) shoulder.position.set(0.166 * arm.side, 0.816, 0.354)
      else shoulder.position.set(0.19 * arm.side, 0.975, 0.262)
      shoulder.position.y += 0.068 * lift - 0.025 * pull
      shoulder.position.z -= (reclined ? 0.111 : 0.04) * lift - 0.018 * pull
      shoulder.position.x += arm.side * (0.005 * lift - 0.024 * pull)
      pole.copy(arm.elbow)
      pole.x += arm.side * ((reclined ? 0.021 : -0.003) + 0.05 * lift - 0.028 * pull)
      pole.y += 0.1 * lift - 0.06 * pull
      if (reclined) {
        pole.y -= 0.107
        pole.z -= 0.09
      }
      solveTwoBoneIK(shoulder, elbow, grip, target, pole)
      upper.setFromMatrixPosition(elbow.matrixWorld)
      aim.copy(arm.forearm).applyQuaternion(spin)
      direction.subVectors(target, upper).normalize()
      twist.setFromUnitVectors(aim, direction).multiply(spin)
      elbow.quaternion.copy(shoulder.getWorldQuaternion(local)).invert().multiply(twist)
      grip.quaternion.copy(twist).invert().multiply(spin)
      const pressure = angle * arm.side
      thumbJoint.rotation.set(0.004 * pressure, -0.003 * angle, -0.003 * angle)
      pad.quaternion.setFromAxisAngle(fingerAxis, 0.005 * angle)
      for (let i = 0; i < digits.length; i++) {
        const [base, pip, dip] = digits[i]
        const flex = arm.side * (i === 0 && braking && arm.side < 0 ? -0.006 : 0.0015 * pressure)
        base.quaternion.setFromAxisAngle(fingerAxis, -0.4 * flex)
        pip.quaternion.setFromAxisAngle(fingerAxis, flex)
        dip.quaternion.setFromAxisAngle(fingerAxis, 0.55 * flex)
      }
      wrist.getWorldPosition(target)
      update(arm, armFrame(target, upper).premultiply(body))
    }
    body.decompose(rig.root.position, rig.root.quaternion, rig.root.scale)
    rig.root.updateMatrixWorld(true)
  }
  return { rig, pose }
}

// The wheel is a rigid joint on the same skeleton as the sleeves and gloves.
// The translucent driver shares the vertices but has an independent palette.
export function makeDriver(reclined = false) {
  const arms = [-1, 1].map((side) => makeArm(side, reclined))
  const bones = [{ name: 'wheel' }, ...arms.flatMap((arm) => arm.bones)]
  const live = actor(bones, arms, reclined)
  let echo
  const replay = () => (echo ??= actor(bones, arms, reclined))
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
