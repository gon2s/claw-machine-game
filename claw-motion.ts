import { v3, floorAt } from './claw-v3.ts'
import { actionPose } from './claw-impulse.ts'
import type { Rig, State } from './claw-engine.ts'
import { clamp, mound, sizeOf } from './claw-pile.ts'

const modes = {
  82: 'quarter',
  152: 'rotate',
  253: 'tilt',
  344: 'attack',
  402: 'orbit',
  504: 'attack',
  553: 'double',
} as const
export type Motion = (typeof modes)[keyof typeof modes]
export function motionFor(stage: number, done: number) {
  if (v3 && done !== 3) {
    const mode = floorAt(stage, done)
    return mode === 'quarter' ||
      mode === 'tilt' ||
      mode === 'rotate' ||
      mode === 'orbit' ||
      mode === 'double'
      ? mode
      : undefined
  }
  return (modes as Partial<Record<number, Motion>>)[10 * stage + done + 1]
}
const smooth = (x: number) => {
  const u = clamp(x, 0, 1)
  return u * u * (3 - 2 * u)
}
export function motionTime(r: Rig, ticks: number) {
  const e = r.event!
  return e.chill || e.frozen || e.sealed ? 0 : ticks * (e.rate ?? 1)
}
// Clock stops when the clutch engages. The rail, prize bed and chute stay in
// one local frame throughout the physics simulation.
export function cabinetPose(s: State) {
  const r = s.rig,
    kind = r?.event?.motion
  let yaw = 0,
    tilt = 0
  if (r?.event?.exhibit?.item.id === 'bridge') return { yaw, tilt, pitch: 0.34, scale: 0.9 }
  if (r?.event?.action) {
    const pose = actionPose(s)
    return { yaw, tilt: pose?.tilt ?? 0, pitch: pose?.pitch ?? 0, scale: 0.87 }
  }
  if (!r || !kind) return { yaw, tilt, scale: 1 }
  const t = motionTime(r, s.ticks) + (r.event?.turnStart ?? 0)
  if (t > 0) {
    switch (kind) {
      case 'quarter':
        yaw = ((Math.floor(t / 330) + smooth(((t % 330) - 90) / 110)) * Math.PI) / 2
        break
      case 'rotate':
        yaw = (t * Math.PI) / 900
        break
      case 'double':
        yaw = (t * Math.PI) / 760
        break
      case 'orbit':
        yaw = (-t * Math.PI) / 680
        break
      case 'tilt':
        // Flat stretches between sweeps give a full second to line up a drop.
        if (t % 250 < 190)
          tilt = 0.125 * Math.sin(Math.PI * smooth((t % 250) / 190)) * (Math.floor(t / 250) % 2 ? -1 : 1)
        break
      case 'attack': {
        if (!s.shake?.lean) break
        const age = s.ticks - s.shake.since - s.shake.windup
        if (age <= 0 || age >= 86) break
        const pull = smooth(age / 25) * (1 - smooth((age - 37) / 34))
        const rebound = smooth((age - 64) / 9) * (1 - smooth((age - 73) / 13))
        tilt = s.shake.lean * (0.195 * pull - 0.032 * rebound)
        break
      }
    }
  }
  return { yaw, tilt, scale: kind === 'attack' || kind === 'tilt' ? 0.87 : 0.81 }
}
export type Pose3 = ReturnType<typeof cabinetPose>
export function cabinetPoint({ yaw, tilt, scale, pitch = 0 }: Pose3, x: number, y: number, z: number) {
  const u = (x - 405) * scale,
    v = ((y - 720) * Math.cos(pitch) + (z + 128) * Math.sin(pitch)) * scale,
    w = ((z + 128) * Math.cos(pitch) - (y - 720) * Math.sin(pitch)) * scale
  const a = u * Math.cos(yaw) + w * Math.sin(yaw)
  return {
    x: 405 + a * Math.cos(tilt) - v * Math.sin(tilt),
    y: 720 + a * Math.sin(tilt) + v * Math.cos(tilt),
    z: -128 + w * Math.cos(yaw) - u * Math.sin(yaw),
  }
}
export function localStick(yaw: number, x: number, z: number) {
  return [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw)]
}
// At 60 Hz integrate downhill force and rolling friction on the foam bed.
// Resolve pairs along the slope only, preserving depth lanes and chute clearance.
export function slidePile(s: State) {
  const r = s.rig!,
    kind = r.event?.motion
  if (kind !== 'tilt') return
  const tilt = cabinetPose(s).tilt
  if (!tilt) {
    s.drift = undefined
    return
  }
  const old = r.slots!,
    velocities = s.drift
  const drift = old.map((_, i) => {
    const speed = (velocities?.[i] ?? 0) * 0.87 + Math.sin(tilt) * 0.82
    return Math.abs(speed) < 0.01 ? 0 : speed
  })
  const slots = old.map((p, i) => ({ ...p, x: p.x + drift[i] }))
  const radii = slots.map((_, i) => sizeOf(i, r.toys[i], r.giant) * 45)
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 0; i < slots.length; i++) {
      const a = slots[i]
      for (let j = 0; j < i; j++) {
        const b = slots[j],
          dz = a.z - b.z,
          dy = a.y - b.y,
          reach = radii[i] + radii[j]
        // Keep a clear approach to the upper prize even when two levels overlap.
        const span = reach * reach - dz * dz - Math.min(dy * dy, (reach * 0.78) ** 2)
        if (span <= 0) continue
        const dir = old[i].x >= old[j].x ? 1 : -1
        const gap = Math.min(Math.sqrt(span), Math.abs(old[i].x - old[j].x))
        const overlap = gap - (a.x - b.x) * dir
        if (overlap <= 0) continue
        a.x += dir * overlap * 0.5
        b.x -= dir * overlap * 0.5
      }
    }
    slots.forEach((p, i) => {
      p.x = clamp(
        p.x,
        Math.min(old[i].x, r.wide ? 106 : 131),
        Math.max(old[i].x, p.z > -106 ? 477 : r.wide ? 698 : 673),
      )
    })
  }
  slots.forEach((p, i) => {
    const q = old[i]
    drift[i] = p.x - q.x
    p.a += drift[i] / (radii[i] * 1.6)
    p.y += mound(p.x, p.z) - mound(q.x, q.z)
  })
  s.drift = drift.some((v) => Math.abs(v) > 0.01) ? drift : undefined
  s.rig = { ...r, slots }
}

// One clock for the plush, the gripping arm, the impact and the cabinet.
// Releasing the claw interrupts the attack and retracts the arm during descent.
export function bossTug(s: State, reduced = false) {
  const e = s.rig?.event,
    a = s.shake
  if (
    e?.motion !== 'attack' ||
    e.chill ||
    e.frozen ||
    e.sealed ||
    !a?.lean ||
    !(s.phase === 'roll' || s.phase === 'down')
  )
    return
  const side = a.lean
  const age = s.ticks - a.since - a.windup
  const reach =
    smooth((age + a.windup) / (a.windup * 0.66)) *
    (1 - smooth((age - 31) / 24)) *
    (s.phase === 'down' ? 1 - smooth(s.t / 12) : 1)
  if (!reach) return
  const tension = smooth((age + 26) / 26) * (1 - smooth(age / 22))
  const recoil = smooth(age / 12) * (1 - smooth((age - 12) / 30))
  const load = reduced ? 0 : reach * (tension - recoil * 0.87)
  const shake = reduced
    ? 0
    : reach *
      (age < 0
        ? Math.sin(age * 0.45) * tension * 0.08
        : Math.sin(age * 0.39) * Math.exp(-age / 14) * 0.21)
  return {
    side,
    age,
    reach,
    load,
    roll: side * (load * 0.34 + shake),
    arms: e.stage === 50 ? 2 : 1,
    color: e.stage === 50 ? '#633fab' : '#cc386a',
    accent: e.stage === 50 ? '#44ffde' : '#ffca96',
  }
}
export type Tug = NonNullable<ReturnType<typeof bossTug>>
// Extend along an arch from the plush to the near post, then coil around
// the post. The upper and lower arms tighten in opposing directions.
export function tugPoint(boss: { x: number; y: number; z: number }, tug: Tug, arm: number, u: number) {
  const { side, reach, load } = tug
  const endX = 405 + 374 * side,
    endY = arm ? 749 : 535,
    endZ = 161
  const rootX = boss.x + side * 39,
    rootY = boss.y + (arm ? 50 : 22)
  const progress = u * reach
  const span = Math.min(1, progress / 0.72)
  const sweep = Math.sin(Math.PI * span)
  const curl = Math.max(0, (progress - 0.72) / 0.28)
  const angle = curl * 2.45 * Math.PI
  const lift = (arm ? 1 : -1) * (100 - 58 * load)
  return {
    x: rootX + (endX - rootX) * span - side * span * 24 * Math.cos(angle),
    y: rootY + (endY - rootY) * span + sweep * lift + (arm ? 1 : -1) * curl * 62,
    z: boss.z + 38 + (endZ - boss.z - 38) * span + 23 * Math.sin(angle),
    radius: (24 - 12 * progress) * Math.min(1, reach * 5),
  }
}
