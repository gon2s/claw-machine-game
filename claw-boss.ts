import { v3, finale, pacing } from './claw-v3.ts'
import { landing, type Action } from './claw-impulse.ts'
import type { Rig, State } from './claw-engine.ts'
import type { Journey } from './claw-journey.ts'

// Stages, names and required physical crystal rescues. Deep links stay stable.
const trials = {
  24: ['crystal', '극광 보석', 1],
  30: ['cargo', '산호 배송', 0],
  36: ['crystal', '해파리 보석', 1],
  48: ['cargo', '태양 배송', 0],
  54: ['crystal', '가시 결계', 2],
  60: ['cargo', '유성 배송', 1],
  ...(v3
    ? ({
        66: ['crystal', '천공 보석', 1],
        72: ['cargo', '축제 배송', 1],
        78: ['crystal', '별빛 결계', 2],
      } as const)
    : {}),
  [finale]: ['dragon', '암흑 드래곤', 2],
} as const
export const bossTrial = (stage: number) => trials[stage as keyof typeof trials]
export const crystalCount = (stage: number) => bossTrial(stage)?.[2] ?? 0
export type Trial = {
  kind: NonNullable<(typeof trials)[keyof typeof trials]>[0]
  name: string
  checkpoint: number
  carrier?: number
}
export const crystalGrab = (s: State) => s.rig?.event?.trial?.carrier === s.pick
// The seal is attached to the king, while the active crystal stays on a different plush.
export function wardLayers(s: State) {
  const event = s.rig?.event
  const trial = event?.trial
  if (!trial || trial.carrier === undefined) return 0
  return Math.max(0, crystalCount(event!.stage) - trial.checkpoint)
}
export function setupTrial(p: Journey, r: Rig) {
  const e = r.event!,
    stage = e.stage,
    trial = bossTrial(stage)
  if (!trial) return
  const [kind, name, total] = trial
  const q: Trial = {
    kind,
    name,
    checkpoint: p.run.rune,
  }
  e.trial = q
  r.barrier = 0
  r.sweep = r.patrol = false
  r.sway = 0
  r.trait = undefined
  r.belt = false
  if (q.checkpoint < total) {
    // A visible, uncovered plush carries the gem. Keep its identity on misses.
    const slots = r.slots!
    const score = (i: number) => {
      const a = slots[i]
      const above = slots.some(
        (b, j) => j !== i && b.y < a.y - 40 && Math.hypot(a.x - b.x, a.z - b.z) < 94,
      )
      return (above ? 1200 : 0) + Math.hypot(a.x - (q.checkpoint ? 465 : 202), a.z + 176)
    }
    const candidates = slots.map((_, i) => i).filter((i) => i !== r.bossIndex && i !== p.run.lastCarrier)
    q.carrier = candidates.includes(p.run.slot)
      ? p.run.slot
      : candidates.sort((a, b) => score(a) - score(b))[0]
    return
  }
  if (total) {
    if (total === 2) r.capacity! += 80
    else if (stage === 24) r.capacity! += 40
    else r.magnet = (r.magnet ?? 0) + 18
  }
  if (kind === 'cargo') e.special = 'delivery'
}
// Fixed simulation ticks. Each impact leads to the next warning at the same cadence.
export function attackPattern(stage: number) {
  if (stage <= 10) return
  if (v3) return pacing(stage)
  const tier = stage <= 20 ? 0 : stage <= 35 ? 1 : stage <= 50 ? 2 : stage <= 65 ? 3 : 4
  return {
    windup: [104, 93, 84, 76, 72][tier],
    interval: [42, 41, 35, 30, 28][tier],
    width: [70, 77, 83, 90, 98][tier],
  }
}
export function warningTicks(windup: number, pace = 1) {
  return Math.round(windup * (1 + (1 - pace) * 0.6))
}
export type Strike = {
  action?: Action
  direction?: number
  origin?: Rig['slots']
  end?: Rig['slots']
  lean?: number
  kind: 'warn' | 'hit' | 'miss' | 'shift'
  impact?: { x: number; z: number }
  axis: 'x' | 'z'
  x: number
  z: number
  since: number
  index: number
  windup: number
  width: number
}
export const outsideLane = (s: State, a: Strike) =>
  Math.abs(a.axis === 'x' ? s.cx - a.x : s.cz - a.z) > a.width

// Landing is part of the attack. Never telegraph the next lane over a moving crown.
export const landingTicks = 68
export function attackRail(s: State) {
  const r = s.rig,
    e = r?.event
  if (!r || !e || r.bossIndex === undefined || s.phase !== 'roll' || e.chill || e.frozen || e.sealed)
    return
  const pattern = attackPattern(e.stage)
  if (!pattern) return
  const broken = e.armor?.hp.filter((n) => n === 0).length ?? 0
  const a = s.strike
  const age = s.ticks - (a?.since ?? 0)
  if (!a || a.kind !== 'warn') {
    if (
      age <
      (!a ? (v3 ? pacing(e.stage).first : 100) : a.kind === 'shift' ? landingTicks : pattern.interval)
    )
      return
    const index = (a?.index ?? 0) + 1
    const shakeEvery = v3 ? pacing(e.stage).shakeEvery : e.stage <= 35 ? 2 : e.stage <= 50 ? 3 : 4
    const shake = v3
      ? Math.floor((index - 1) / shakeEvery) > Math.floor((index - 2) / shakeEvery)
      : (index - 1) % shakeEvery === 0
    const axis = Math.random() < 0.5 ? 'x' : 'z'
    const action = shake ? e.action : undefined
    const center = r.slots?.[r.bossIndex]
    // When pinned against a side, pull the opposite post so the jump has room.
    const lean =
      e.motion === 'attack' && shake
        ? center && center.x < 274
          ? 1
          : center && center.x > 536
            ? -1
            : s.cx < 405
              ? -1
              : 1
        : undefined
    const direction =
      lean ?? (center && (action === 'haunt' ? center.z < -145 : center.x < 405) ? 1 : -1)
    s.strike = {
      kind: 'warn',
      ...(action || lean
        ? { action, direction, origin: r.slots, end: landing(r, action ?? 'tug', direction, index) }
        : {}),
      lean,
      axis,
      x: s.cx,
      z: s.cz,
      since: s.ticks,
      index,
      windup: warningTicks(pattern.windup, r.pace),
      width: Math.round(pattern.width * (axis === 'x' ? 1 : 0.74) * Math.max(0.62, 1 - broken * 0.13)),
    }
    if (action || s.strike.lean) s.shake = s.strike
    return
  }
  if (age < a.windup) return
  if (a.action || a.lean) {
    s.strike = { ...a, kind: 'shift', since: s.ticks }
    return
  }
  const miss = outsideLane(s, a)
  s.strike = { ...a, kind: miss ? 'miss' : 'hit', since: s.ticks }
  if (miss) return
  s.strike.impact = { x: s.cx, z: s.cz }
  // Push toward the centre, with enough room on either side of the chosen lane.
  const push = a.width + 25
  s.rail =
    a.axis === 'x'
      ? { x: s.cx + (s.cx < 400 ? push : -push), z: s.cz }
      : { x: s.cx, z: s.cz + (s.cz < -128 ? push : -push) }
}
