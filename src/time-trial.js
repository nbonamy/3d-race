import { recorder } from './records.js'
import { LapTiming } from './timing.js'

// Checkpoints belong to one solo lap. The multiplayer heat has its own clock
// and never creates a time trial.
export class TimeTrial {
  constructor(race, weather, onFinish, storage) {
    this.race = race
    this.timing = new LapTiming(race.carId, weather, storage)
    this.onFinish = onFinish
  }

  restart(plan, best) {
    this.race.beginRollingStart(plan)
    this.race.best = Math.min(best, this.timing.best ?? Infinity)
    this.timing.reset()
    this.recording = null
    this.checkpoint = this.pendingCheckpoint = null
  }

  saveCheckpoint(camera) {
    return this.beginCheckpoint(camera) && this.confirmCheckpoint()
  }

  // Capture the press immediately. A modifier may turn into a browser
  // shortcut, so keep the previous save until the key is released alone.
  beginCheckpoint(camera) {
    const { race, timing } = this
    if (!race.started || race.rolling || race.finished) return false
    // Keep the live Race and Ride instances and the immutable vehicle spec.
    // The suspension arrays and sector lists must survive repeated restores.
    const { ride, ...state } = race
    this.pendingCheckpoint = {
      state,
      camera,
      ride: structuredClone(ride),
      crossings: timing.crossings.slice(),
      sectors: timing.sectors.slice(),
    }
    return true
  }

  confirmCheckpoint() {
    if (!this.pendingCheckpoint) return false
    this.checkpoint = this.pendingCheckpoint
    this.pendingCheckpoint = null
    return true
  }

  cancelPendingCheckpoint() {
    this.pendingCheckpoint = null
  }

  recover() {
    const { race, recording } = this
    if (!race.canRecover) return false
    this.cancelPendingCheckpoint()
    // Keep the run and its clock. Record both sides of the jump so the
    // ghost doesn't drive sideways through the scenery between samples.
    const ms = Math.round(race.time * 1000)
    recording?.sample(race, ms - 1)
    race.recover()
    recording?.sample(race, ms)
    return true
  }

  rewind() {
    this.cancelPendingCheckpoint()
    const { checkpoint, race, timing } = this
    if (!checkpoint) return null
    Object.assign(race, checkpoint.state, { practice: true })
    Object.assign(race.ride, structuredClone(checkpoint.ride))
    timing.crossings = checkpoint.crossings.slice()
    timing.sectors = checkpoint.sectors.slice()
    this.recording = null
    return checkpoint.camera
  }

  step(dt, gas, steer, handbrake = false) {
    const { race, timing } = this
    if (race.finished) return
    const launch = race.launch
    const before = { s: race.s, time: race.time, lap: race.lap, rolling: race.rolling }
    race.step(dt, gas, steer, handbrake)
    // Rally cars record speed, attitude and hub positions. Start that pose at
    // the timed line, after the automatic run-up has released the car.
    if (launch && !race.rolling) this.recording = recorder(launch.lineOffset, race)
    timing.update(before, race)
    if (race.lap !== before.lap || race.finished) {
      this.checkpoint = this.pendingCheckpoint = null
      if (race.practice) {
        // Keep the splits, but never replace the local reference or publish
        // a replay that jumps back in time. The next lap starts clean.
        timing.completed.practice = true
        if (!race.finished) {
          race.practice = false
          this.recording = recorder(race.offset, race)
        }
      } else {
        const replay = this.recording.finish(race.last, race.offset)
        timing.finish(replay)
        this.onFinish(race.last, replay, race.newBest)
      }
    } else if (!race.rolling) this.recording?.sample(race)
  }
}
