import { guarded, pullArmor, snapAge, type Pull } from './claw-armor.ts'
import { v3 } from './claw-v3.ts'
import {
  slipTick,
  fixture,
  fixtureDrop,
  behavior,
  openingDefense,
  drift,
  waterFollow,
  type Attempt,
} from './claw-exhibits.ts'
import type { machine } from './claw-arcade.ts'
import { slot, clamp, backLimit, blockers, mound, type Slot, type Ball } from './claw-pile.ts'
export { slot, clamp, project, type Slot } from './claw-pile.ts'
import { crane, wrongPrize, type Transform } from './claw-physics.ts'
// Fixed-tick game model. World coordinates are independent of the screen and skin.
export const W = 810,
  H = 1440,
  STEP = 1000 / 60
export const R = 70,
  EAR = 170,
  GRIP = 60,
  MIN_CATCH = 8,
  DEEP = 96,
  RATE = 1.2
export const HOME = 566,
  EXIT = 652,
  FLOOR = 1180
export const layouts = [
  { x: 412, y: 960, start: 277, floor: 1110, angle: -0.65251 },
  { x: 471, y: 991, start: 277, floor: 1110, angle: -0.5919 },
  { x: 368, y: 956, start: 277, floor: 1110, angle: -0.71727 },
  { x: 495, y: 1026, start: 265, floor: 1117, angle: -0.56861 },
]
export type Pose = { x: number; y: number; a: number }
export type Phase = 'ready' | 'roll' | 'down' | 'close' | 'lift' | 'carry' | 'fall' | 'result'
export type Result = 'miss' | 'drop' | 'escape'
const sin = Math.sin,
  cos = Math.cos
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
export function smooth(t: number) {
  t = Math.min(1, Math.max(0, t))
  return t * t * (3 - 2 * t)
}
export function roll(i: number, ticks: number): Pose {
  const l = layouts[i],
    limit = 1.45 - l.angle
  // Reverse at the rim, so a long hold never leaves the player stuck.
  const travel = ((ticks * RATE) / 60) % (2 * limit + 1.2)
  const change = Math.max(0, Math.min(limit, travel, 2 * limit + 0.6 - travel))
  return { x: l.start + R * change, y: l.floor, a: l.angle + change }
}
export function onEar(p: Pose, s: number) {
  return { x: p.x + sin(p.a) * s, y: p.y - cos(p.a) * s }
}
export function classify(depth: number) {
  return depth < MIN_CATCH ? 'miss' : depth < DEEP ? 'shallow' : 'deep'
}
// Intersect the shared ear spine [R,R+EAR] with the circular claw aperture.
export function measure(p: Pose, x: number, y: number) {
  const dx = x - p.x,
    dy = y - p.y
  const dist = cos(p.a) * dx + sin(p.a) * dy
  const mid = sin(p.a) * dx - cos(p.a) * dy
  const half = Math.sqrt(Math.max(0, GRIP ** 2 - dist ** 2))
  const lo = Math.max(R, mid - half),
    hi = Math.min(R + EAR, mid + half)
  const depth = Math.max(0, hi - lo)
  return { depth, kind: classify(depth), lo, hi, dist, mid: (lo + hi) * 0.5 }
}
import { impulsePile, crownFlight } from './claw-impulse.ts'
import { cabinetPose, localStick, motionTime, slidePile } from './claw-motion.ts'
import { scan, scanning } from './claw-special.ts'
import { attackRail, type Strike } from './claw-boss.ts'
import { orbit, type Encounter } from './claw-v2.ts'
export type Rig = {
  event?: Encounter
  slick?: boolean
  pace?: number
  ultraReady?: boolean
  mod?: number
  tier?: number
  gearLevel?: number
  job?: number
  freshCover?: boolean
  rex?: boolean
  dragon?: boolean
  wide?: boolean
  // Featured slot in a cabinet where every plush is jumbo.
  giant?: number
  kit?: {
    lock: boolean
    magnet: boolean
    magneticCard?: boolean
    pad?: boolean
    coin: boolean
    parts: boolean
    clean: boolean
    twin: boolean
    motor: boolean
    stabilizer: boolean
    extra: boolean
    wide: boolean
    slow: boolean
    shield: boolean
    precision: boolean
  }
  toys: number[]
  forms?: number[]
  seed?: number
  slots?: Slot[]
  resumed?: boolean
  rotations?: (Transform['q'] | undefined)[]
  prior?: Ball[]
  parcel?: number
  fox?: boolean
  belt?: boolean
  brake?: boolean
  order?: 'species' | 'exact'
  trait?: number
  patrol?: boolean
  inertia?: boolean
  target?: number
  evolution?: number
  assisted?: boolean
  safety?: boolean

  theme?: ReturnType<typeof machine>
  paint?: number
  bossIndex?: number
  boxed?: boolean[]
  covers?: number[]
  buried?: number[]
  overload?: number
  reinforcement?: boolean
  cover?: number
  boxReach?: number
  sidePicks?: number
  difficulty?: number
  magnet?: number
  heights?: number[]
  weights?: number[]
  capacity?: number
  sweep?: boolean
  bonus?: number
  gold?: boolean
  speed: number
  reach: number
  sway: number
  barrier: number
  gear: number
  district: number
}
export type State = {
  pull?: Pull
  spines?: number
  decoyPop?: { copy: number; x: number; y: number; z: number }
  slimeImpact?: number
  attempt?: Attempt
  progress?: number
  rig?: Rig
  crownIntro?: boolean
  brokeWard?: boolean
  drift?: number[]
  // The shake keeps its original warning clock through the following attack.
  shake?: Strike
  strike?: Strike
  powered?: boolean
  ultra?: boolean
  rail?: { x: number; z: number }
  pivot?: number
  cz: number
  pz: number
  originZ?: number
  frozenZ?: number
  axis?: number
  scanStart?: number
  unload?: boolean
  sent?: boolean
  jam?: boolean
  cartonRotations?: (Transform['q'] | undefined)[]
  live?: Slot[]
  balls?: Ball[]
  cleanup?: Ball[]
  aimY?: number
  aimRadius?: number
  assistedBy?: number
  releaseTick?: number
  latched?: boolean
  peakTorque?: number
  gripForce?: number
  contacts?: number
  claws?: Transform[]
  simulate?: (v: State) => State
  crowded?: boolean
  slip?: number
  slipCause?: 'edge' | 'weight' | 'slip' | 'offset' | 'crowd'
  foxSaved?: boolean
  wings?: boolean
  roar?: boolean
  liftBonus?: number
  burst?: boolean
  boostNow?: number
  overloaded?: boolean
  failure?: State['slipCause'] | 'strain' | 'contact' | 'jam' | 'wrong' | 'miss' | 'lost' | 'rim'
  releasedAtExit?: boolean
  landing?: Slot
  pick: number
  i: number
  phase: Phase
  t: number
  ticks: number
  p: Pose
  cx: number
  cy: number
  grip: number
  hit: ReturnType<typeof measure>
  outcome?: Result
  launch?: Pose
  vx: number
  vy: number
}
export function ready(i = 0, rig?: Rig): State {
  const l = layouts[i],
    p = roll(i, 0)
  const s: State = {
    rig,
    cartonRotations: rig?.rotations,
    balls: rig?.toys.length ? obstacles(rig, 0) : [],
    pick: 0,
    i,
    phase: 'ready',
    t: 0,
    ticks: 0,
    p,
    cx: rig?.toys.length ? 340 : l.x,
    cz: rig?.toys.length ? -48 : 0,
    pz: 0,
    cy: HOME,
    grip: 0,
    hit: measure(p, l.x, l.y),
    vx: 0,
    vy: 0,
  }
  return rig ? aim(s, rig) : s
}
export function prize(r: Rig, ticks: number, i: number): Slot {
  const p = r.slots?.[i] ?? slot(i, r.seed ?? 0)
  if (r.reinforcement && i === r.cover && !r.resumed && ticks < 56) {
    const drop = Math.max(0, (ticks - 14) / 25)
    const bounce = Math.max(0, ticks - 39)
    const h =
      ticks < 39 ? 344 * (1 - drop * drop) : 27 * Math.sin((Math.PI * bounce) / 17) * (1 - bounce / 17)
    return { ...p, y: p.y - h, a: p.a + h * 0.001 }
  }
  // Stop programmed travel only. The live physics poses still take over on contact.
  if (r.event?.exhibit) return drift(r, ticks, i, p)
  if (r.event?.action || r.event?.motion === 'attack')
    return r.heights?.[i] ? { ...p, y: p.y - r.heights[i] } : p
  if (r.event?.chill || r.event?.frozen) return p
  // A retry starts at the physical landing pose. Ease the moving floor back in.
  if (r.resumed && !ticks) return p
  const blend = r.resumed ? smooth(ticks / 32) : 1
  if (r.event?.motion) {
    const t = motionTime(r, ticks)
    if (r.event.motion === 'double' && r.event.ring?.includes(i)) return orbit(p, t * 0.008 * blend)
    if (r.event.motion === 'orbit')
      return { ...p, y: p.y - blend * 28 * (1 - Math.cos(t * 0.025 + i)) * Math.min(1, t / 50) }
    return p
  }
  if (r.event?.ring?.includes(i)) return orbit(p, ticks * 0.009 * r.speed * blend)
  if (v3 && r.event?.wheel) return p
  const phase = ticks * 0.038 * r.speed
  const belt =
    (r.belt ? 16 * sin(phase * 1.25) : 0) +
    r.sway * sin(phase) +
    (r.trait === 7 ? r.sway * 0.38 * sin(phase * 2.4) : 0)
  const bob = r.inertia && r.district === 4 ? Math.sin(phase + i) * 9 : 0
  const shift = clamp(belt, -32, 32) * (p.z > -55 ? 0.45 : 1)
  return {
    ...p,
    y: p.y + bob * blend,
    x: mix(
      p.x,
      clamp(
        p.x + shift,
        Math.min(r.resumed ? p.x : Infinity, r.wide ? 106 : 131),
        Math.max(r.resumed ? p.x : -Infinity, p.z > -106 ? 477 : r.wide ? 698 : 673),
      ),
      blend,
    ),
  }
}
export function obstacles(r: Rig, ticks = 0) {
  if (!r.barrier || !r.toys.length) return []
  return blockers(
    r.toys.map((_, i) => prize(r, ticks, i)),
    r.barrier,
    !!r.sweep,
    r.seed ?? 0,
    r.prior,
  )
}
// The objective never follows the nearest physical contact or a covering prize.
export const objectiveSlot = (r: Rig) =>
  r.event?.special === 'pair' || (v3 && r.event?.shadows?.length)
    ? undefined
    : (r.bossIndex ?? r.target ?? r.bonus)
export function piece(s: State, i: number): Slot {
  if (s.live) return s.live[i]
  if (i === s.pick) return { ...s.p, z: s.pz }
  return prize(s.rig!, s.ticks, i)
}
// The rail follows the stick immediately. The suspended claw lags and settles.
export function driveClaw(s: State, dx: number, dz: number) {
  if (s.rig?.event?.motion) [dx, dz] = localStick(cabinetPose(s).yaw, dx, dz)
  if (!s.rig?.inertia || s.phase !== 'roll') return moveClaw(s, dx, dz)
  const rail = (s.rail ??= { x: s.cx, z: s.cz })
  rail.x = clamp(rail.x + dx, s.rig?.wide ? 94 : 119, s.rig?.wide ? 706 : 681)
  rail.z = clamp(rail.z + dz, s.rig?.wide ? -358 : backLimit, 56)
}
function settleHead(s: State) {
  const a = s.rail
  if (!a) return
  // Monotone follow: braking never sends the head past the parked rail.
  const lag = s.rig?.kit?.stabilizer ? 0.15 : 0.4
  const follow = 1 - lag * (s.rig?.mod === 1 ? [0.65, 0.5, 0.5, 0.35][s.rig.tier ?? 0] : 1)
  s.cx = Math.abs(a.x - s.cx) < 0.05 ? a.x : mix(s.cx, a.x, follow)
  s.cz = Math.abs(a.z - s.cz) < 0.05 ? a.z : mix(s.cz, a.z, follow)
}
export function moveClaw(s: State, x: number, z: number) {
  if (!s.rig?.toys.length || s.phase !== 'roll') return
  s.cx = clamp(s.cx + x, s.rig?.wide ? 94 : 119, s.rig?.wide ? 706 : 681)
  s.cz = clamp(s.cz + z, s.rig?.wide ? -358 : backLimit, 56)
  aim(s, s.rig)
}
export function landingHeight(z: number) {
  return 866 + clamp((z + 282) / 156, 0, 2) * 117
}
// Bonus offset from the claw axis. The base radius still depends on the
// prize and surrounding pile, so the HUD reports the added margin only.
export const wideMargin = (box: boolean) => (box ? 24 : 16)
export function aimBonus(r: Rig, box: boolean) {
  return (
    (r.capacity ? r.reach : Math.min(17, r.reach)) +
    (r.magnet ?? 0) +
    (r.kit?.wide ? wideMargin(box) : 0) +
    (box ? (r.boxReach ?? 0) : 0)
  )
}
export function aim(s: State, r: Rig) {
  const n = s.ticks,
    l = layouts[s.i]
  if (!r.toys.length) {
    s.cx = l.x + r.sway * Math.sin(n * 0.043)
    s.p = roll(s.i, n * r.speed)
    s.hit = measure(s.p, s.cx, l.y)
    if (s.hit.depth >= Math.max(42, DEEP - r.reach)) s.hit.kind = 'deep'
    return s
  }
  let nearest = Infinity
  const pile = r.toys.map((_, j) => prize(r, n, j))
  for (const [i, p] of pile.entries()) {
    if (
      (fixture(r.event?.exhibit?.item.id) && i !== r.bonus) ||
      (r.cover !== undefined &&
        (i === (r.reinforcement ? r.bonus : r.bossIndex) || (i !== r.cover && r.covers?.includes(i)))) ||
      r.buried?.includes(i) ||
      (r.parcel !== undefined && i === 12)
    )
      continue
    const d = Math.hypot(p.x - s.cx, p.z - s.cz)
    // In water, the floating toy touches the jaws before the bed below.
    if (i === r.bonus && r.event?.exhibit?.item.id === 'water' && d < 38) {
      s.pick = i
      nearest = d
      break
    }
    if (d < nearest) {
      s.pick = i
      nearest = d
    }
  }
  const p = pile[s.pick],
    dist = s.cx - p.x
  s.p = { x: p.x, y: p.y, a: p.a }
  s.pz = p.z
  // A suspended bumper sweeps across the prize, then drops into Cannon on release.
  if (r.patrol && s.balls?.length && r.bonus !== undefined) {
    const anchor = r.cover ?? r.bonus
    const q = pile[anchor]
    // Choose the rail direction once in cabinet coordinates, independent of the swaying prize.
    const home = r.slots?.[anchor] ?? slot(anchor, r.seed ?? 0)
    const sign = home.x > 400 ? -1 : 1
    const rate =
      r.pace === undefined
        ? (r.trait === 5 ? 0.077 : 0.048) * r.speed
        : (0.042 + (r.event?.stage ?? 0) * 0.00019) * Math.max(0.6, r.pace)
    const slide = (1 - Math.cos(n * rate)) * 0.5
    const radius = 32
    const ball = {
      x: q.x + sign * slide * 148,
      z: q.z,
      y: q.y - 103,
      a: slide * 5,
      radius,
    }
    s.balls = [ball, ...s.balls.slice(1)]
  }
  const obstacle = s.balls?.find((g) => Math.hypot(s.cx - g.x, s.cz - g.z) < g.radius + 12)
  s.jam = !!obstacle
  s.aimY = obstacle ? obstacle.y : mix(p.y, mound(s.cx, s.cz), smooth((nearest - 17) / 70))
  s.crowded = pile.some(
    (o, i) =>
      i !== s.pick &&
      !(
        s.pick === r.cover &&
        (i === (r.reinforcement ? r.bonus : r.bossIndex) || r.covers?.includes(i))
      ) &&
      !r.buried?.includes(i) &&
      !(s.pick === r.parcel && i === 12) &&
      Math.hypot(o.x - s.cx, o.z - s.cz) < 94,
  )
  const blocked =
    s.jam ||
    (!r.order && wrongPrize(r, s.pick) && !(v3 && r.event?.shadows?.includes(s.pick))) ||
    (r.target !== undefined && s.pick !== r.target)
  const tolerance =
    (r.giant !== undefined ? 36 : 30) -
    (r.toys[s.pick] % 4) * 2 +
    aimBonus(r, !!r.boxed?.[s.pick]) -
    (r.difficulty ?? 0) -
    (s.pick === r.bossIndex && r.trait === 0 ? 5 : 0) -
    (s.crowded ? 7 : 0)
  s.aimRadius = tolerance
  const depth = blocked ? 0 : clamp(96 + (tolerance - nearest) * 3.6, 0, 120)
  s.hit = { depth, dist, lo: 0, hi: 0, mid: 0, kind: classify(depth) }
  return s
}
export function press(s: State): State {
  if (s.phase === 'ready' || (s.phase === 'result' && s.outcome !== 'escape'))
    return { ...ready(s.i, s.rig), phase: 'roll' }
  return s
}
// One integer-gram calculation for the preview, motor cutoff and result.
// Preview assumes a deep grip. On release, use the actual contact grade.
export function liftReading(r: Rig, index: number, deep = true) {
  const mass = r.weights?.[index]
  const base = r.capacity ?? 0
  const wings =
    !!r.dragon &&
    (index === r.bossIndex || (v3 && r.bossIndex !== undefined && r.event?.shadows?.includes(index))) &&
    deep &&
    mass !== undefined &&
    mass > base &&
    mass <= base + 40
  const bonus = (r.mod === 3 ? (r.tier ? 35 : 25) : 0) + (wings ? 40 : 0)
  const limit = base + bonus
  const gap = mass === undefined ? 0 : mass - limit
  // Reinforcement ballast needs a full lift. Only regular toys allow a marginal grip.
  const needed =
    r.reinforcement && index === r.cover
      ? Math.max(0, gap)
      : r.overload
        ? Math.max(0, gap - r.overload + 1)
        : 0
  return { mass, limit, gap, needed, bonus, wings }
}
// The HUD and the actual roll use the same conditional slip probability.
// It applies after physical contact. A blocked claw cannot grip in the first place.
export function slipRisk(v: State) {
  return riskBands(v).total
}
export const slickRisk = 0.8
function riskBands(v: State) {
  const bands = physicalRisk(v)
  if (!v.ultra || !v.rig || v.hit.kind !== 'deep' || liftReading(v.rig, v.pick).needed) return bands
  return {
    total: bands.total * 0.5,
    base: bands.base * 0.5,
    offset: bands.offset * 0.5,
    crowd: bands.crowd * 0.5,
  }
}
function physicalRisk(v: State) {
  const r = v.rig
  if (!r || v.hit.kind !== 'deep') return { total: 1, base: 1, offset: 1, crowd: 1 }
  const { gap: load, needed } = liftReading(r, v.pick)
  if (needed) return { total: 1, base: 0, offset: 0, crowd: 0 }
  if (r.assisted || r.target !== undefined) return { total: 0, base: 0, offset: 0, crowd: 0 }
  // Slick fabric in the grip lesson needs pressure even with a strong motor.
  if (r.slick && !v.powered)
    return { total: slickRisk, base: slickRisk, offset: slickRisk, crowd: slickRisk }
  const gap = Math.hypot(v.cx - v.p.x, v.cz - v.pz)
  const penalty = load > 0 ? Math.min(0.61, load * 0.0045) : Math.max(-0.035, load * 0.00038)
  // Heavy loads test the motor independently of pad grip and safety loops.
  const stress = r.overload && load > 0 ? Math.min(0.96, (load / r.overload) ** 1.35) : 0
  // A safety loop stops sideways slip. The lift motor still carries the load.
  if (r.safety)
    return {
      base: 0,
      offset: 0,
      crowd: 0,
      total: Math.max(stress, Math.max(0, penalty) * ((r.evolution ?? 0) >= 2 ? 0.8 : 1)),
    }
  // Partition the same roll by the marginal increase from each source.
  const base =
    0.035 + 0.04 * Math.abs(v.p.a) - r.reach * 0.002 + (r.difficulty ?? 0) * 0.009 + Math.min(0, penalty)
  const offset =
    base +
    (r.trait === 3 ? 0.28 : 0.14) * (gap / 32) ** 2 +
    (v.pick === r.bossIndex && r.trait === 4 ? 0.09 : 0)
  const crowd = offset + (v.crowded ? 0.16 : 0)
  const scale = (n: number) => clamp(n, 0.01, 0.83) * ((r.evolution ?? 0) >= 2 ? 0.8 : 1)
  return {
    base: scale(base),
    offset: scale(offset),
    crowd: scale(crowd),
    total: Math.max(stress, scale(crowd + Math.max(0, penalty))),
  }
}
export const ultraGain = 70
export const powerGain = 40
export const powerBand = 0.75
export const powerLevel = (ms: number) => 1 - Math.abs((Math.max(0, ms) % 1600) / 800 - 1)
// Both legs of the advanced meter take 1.2s. Never wrap from red to empty.
// Both the UI and release read the same wall clock, independent of FPS.
export function chargeMeter(ms: number, advanced = false) {
  const elapsed = 1200 - Math.abs((Math.max(0, ms) % 2400) - 1200)
  const level = advanced ? elapsed / 1200 : powerLevel(ms)
  const ultra = advanced && elapsed >= 1000
  const gold = advanced ? elapsed >= 600 && !ultra : level >= powerBand
  return { level, ultra, gold }
}
// Snapshot the boost before both the slip roll and construction of the
// physical hinge motors. Never carry the boosted rig into the next try.
export function chargeGrip(s: State, ms: number): State {
  const { gold, ultra } = chargeMeter(ms, s.rig?.ultraReady)
  if (s.phase !== 'roll' || s.powered || !s.rig?.capacity || !(gold || ultra)) return s
  return {
    ...s,
    powered: true,
    ultra,
    rig: {
      ...s.rig,
      capacity: s.rig.capacity + (ultra ? ultraGain : powerGain),
      kit: s.rig.kit ? { ...s.rig.kit, motor: true } : undefined,
    },
  }
}
// On a boss entrance, let the first dodge or landing play out before a
// charged grab can pause it. Re-aiming after a failed grab stays immediate.
export function openingMove(s: State) {
  if (!v3 || s.phase !== 'roll') return ''
  if (s.rig?.reinforcement && !s.rig.resumed && s.ticks < 56) return '보스의 지원군'
  if (openingDefense(s)) return '방어 중'
  const e = s.rig?.event
  if (!s.rig?.resumed && e?.exhibit && s.ticks < 48) {
    const f = e.exhibit
    if (f.item.id === 'sand' && !f.progress && s.ticks < 46) return '잠기는 중'
    if (f.item.id === 'chameleon' && s.ticks < 36) return '위장 중'
    if (f.item.id === 'slime') return '등장 중'
  }
  if (
    !s.crownIntro ||
    s.rig?.bossIndex === undefined ||
    !e ||
    e.stage <= 10 ||
    e.chill ||
    e.frozen ||
    e.sealed
  )
    return ''
  const a = s.strike
  if (!a) return '등장 중'
  if (a.index !== 1) return ''
  if (a.kind === 'shift' && s.ticks - a.since < crownFlight(a.lean)) return '착지 대기'
  if (a.kind === 'warn') return a.action || a.lean ? '흔들기' : '공격 중'
  return ''
}
export function release(s: State, random = Math.random): State {
  if (s.phase !== 'roll' || scanning(s) || openingMove(s)) return s
  let v = s.ticks === 0 ? step(s) : s
  // The tide carries the target until the descending jaws enter the water.
  if (v.rig?.event?.exhibit?.item.id === 'water') {
    const shot = aim({ ...v, ticks: v.ticks + waterFollow }, v.rig)
    v = { ...shot, ticks: v.ticks }
  }
  const out: State = { ...v, pivot: v.cx, phase: 'down', t: 0, originZ: v.cz, frozenZ: v.pz }
  const r = v.rig
  // Only celebrate a correction after the player commits. Never reveal
  // live alignment, and never claim the prize has already been won.
  if (r?.capacity && v.hit.kind === 'deep' && v.aimRadius !== undefined && !wrongPrize(r, v.pick)) {
    const offset = Math.hypot(v.cx - v.p.x, v.cz - v.pz)
    const extra = aimBonus(r, !!r.boxed?.[v.pick])
    if (offset > v.aimRadius - extra)
      out.assistedBy = Math.min(extra, Math.ceil(offset - (v.aimRadius - extra)))
  }
  if (guarded(r)) {
    const rig = r!,
      i = rig.bossIndex!
    out.overloaded = !!liftReading(rig, i, true)?.needed
    pullArmor(
      out,
      rig.toys.map((_, j) => prize(rig, v.ticks, j)),
      aimBonus(rig, false),
    )
    return out
  }
  const reading = r && liftReading(r, v.pick, v.hit.kind === 'deep')
  out.wings = reading?.wings ?? false
  out.liftBonus = reading?.bonus ?? 0
  out.overloaded = !!reading?.needed
  if (r?.event?.exhibit) {
    const f = r.event.exhibit,
      { id, blocked } = behavior(v)
    if (fixture(id) || (id === 'sand' && f.progress < 1 && v.pick === r.bonus)) {
      fixtureDrop(out, aimBonus(r, id === 'bridge'))
      return out
    }
    if (v.pick === r.bonus && v.hit.kind !== 'miss' && !out.overloaded) {
      if (blocked && (id === 'ghost' || id === 'puffer' || id === 'hedgehog')) {
        out.attempt = id === 'ghost' ? 'phase' : id === 'puffer' ? 'inflate' : 'curl'
        out.hit = { ...out.hit, kind: 'miss' }
      } else if (id === 'slime' && (v.ultra || (v3 && v.powered))) {
        out.attempt = 'squeeze'
        out.slip = v3 ? slipTick : 19
        out.slipCause = 'slip'
      }
    }
  }
  if (!out.attempt && r?.toys.length && out.hit.kind !== 'miss' && !out.overloaded) {
    const risk = riskBands(v),
      roll = random()
    if (roll < risk.total) {
      out.slipCause =
        v.hit.kind === 'shallow'
          ? 'edge'
          : roll < risk.base
            ? 'slip'
            : roll < risk.offset
              ? 'offset'
              : roll < risk.crowd
                ? 'crowd'
                : 'weight'
      if (r.fox && r.boxed?.[v.pick] && out.slipCause === 'slip') {
        out.foxSaved = true
        out.slipCause = undefined
      } else
        out.slip =
          v.hit.kind === 'shallow' ? 25 + Math.floor(random() * 17) : 51 + Math.floor(random() * 9)
    }
  }
  if (r?.toys.length)
    out.simulate = crane(
      out,
      r.toys.map((_, i) => prize(r, v.ticks, i)),
      v.balls ?? [],
    )
  return out
}
export function next(s: State) {
  return s.phase === 'result' && s.outcome === 'escape' ? ready((s.i + 1) % layouts.length) : s
}
function attached(s: State, a: number) {
  // Rigid attachment preserves the grip's local offset, even on a glancing hit.
  const { mid, dist } = s.hit
  return { x: s.cx - mid * sin(a) - dist * cos(a), y: s.cy + mid * cos(a) - dist * sin(a), a }
}
function falling(s: State, prev: Pose, win: boolean): State {
  return {
    ...s,
    t: 0,
    phase: 'fall',
    launch: s.p,
    vx: win ? 0 : (s.p.x - prev.x) * 60,
    vy: win ? 0 : (s.p.y - prev.y) * 60 * 0.35,
    outcome: win ? 'escape' : 'drop',
  }
}
export function step(s: State): State {
  if (s.phase === 'result' || s.phase === 'ready') return s
  if (s.simulate) return s.simulate(s)
  const l = layouts[s.i],
    t = s.t + 1,
    v = { ...s, t },
    initial = roll(s.i, s.ticks * (s.rig?.speed ?? 1)).a
  function enter(phase: Phase) {
    v.t = 0
    v.phase = phase
  }
  switch (s.phase) {
    case 'roll':
      if (v.rig) {
        v.ticks++
        attackRail(v)
        if (v.rig.event?.motion === 'tilt') slidePile(v)
        if (v.shake) impulsePile(v)
        settleHead(v)
        if (!v3 && v.rig.event?.exhibit?.item.id === 'hedgehog') {
          const p = v.rig.slots![v.rig.bonus!]
          if (Math.hypot(p.x - v.cx, p.z - v.cz) < 62) v.spines ??= v.ticks
          else v.spines = undefined
        }
        scan(v)
        return aim(v, v.rig)
      }
      v.p = roll(s.i, ++v.ticks)
      v.hit = measure(v.p, l.x, l.y)
      break
    case 'down':
      v.cy = mix(HOME, l.y, smooth(t / 45))
      if (t === 45) enter('close')
      break
    case 'close':
      v.grip = smooth(t / 12)
      if (t === 12) enter('lift')
      break
    case 'lift': {
      const k = t / 50
      v.cy = mix(l.y, HOME, smooth(k))
      if (v.hit.kind === 'miss') {
        v.grip = 1 - smooth((t - 24) / 20)
        if (t === 50) {
          v.outcome = 'miss'
          enter('result')
        }
      } else {
        const weak = v.hit.kind === 'shallow'
        const a =
          initial * (1 - smooth(k * 1.45)) +
          (weak ? 0.18 * k * 1.66 * sin(t * 0.45) : 0.09 * sin(3 * Math.PI * k) * sin(Math.PI * k))
        v.p = attached(v, a)
        if (weak && t === 30) return falling(v, s.p, false)
        if (t === 50) enter('carry')
      }
      break
    }
    case 'carry': {
      const k = t / 50
      v.cx = mix(s.pivot ?? l.x, EXIT, smooth(t / 40))
      v.grip = 1 - smooth((t - 40) / 10)
      v.p = attached(v, 0.23 * sin(k * 2 * Math.PI) * sin(k * Math.PI))
      if (t === 50) return falling(v, s.p, true)
      break
    }
    case 'fall': {
      const k = t / 60,
        p = v.launch!,
        win = v.outcome === 'escape'
      // The chute guides a released rabbit toward its centre.
      // A loose plush loses lateral speed as it falls. Avoid snapping to a wall
      // on release or clipping its ears against the left edge.
      const x = win ? mix(p.x, EXIT, smooth(t / 18)) : p.x + (s.vx * (1 - Math.exp(-6 * k))) / 6
      const y = p.y + s.vy * k + 1300 * k * k
      v.p = { x, y, a: win ? p.a : p.a - 0.95 * k }
      v.grip = win ? 0 : 1 - smooth(t / 7)
      if (win) {
        if (y > H + 2 * R) enter('result')
      } else {
        v.cy = mix(mix(l.y, HOME, smooth(0.6)), HOME, smooth(t / 22))
        if (y >= l.floor) {
          v.p.y = l.floor
          v.cy = HOME
          enter('result')
        }
      }
      break
    }
  }
  return v
}
// Interpolate on the short arc even when Cannon returns the opposite quaternion sign.
function blendRotation(a: Transform['q'], b: Transform['q'], k: number): Transform['q'] {
  if (a === b) return b
  const sign = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1
  const x = mix(a[0], sign * b[0], k),
    y = mix(a[1], sign * b[1], k)
  const z = mix(a[2], sign * b[2], k),
    w = mix(a[3], sign * b[3], k)
  const length = Math.hypot(x, y, z, w)
  return [x / length, y / length, z / length, w / length]
}
export function blend(a: State, b: State, k: number): State {
  const point = (u: Slot | Transform, v: Slot | Transform) => ({
    x: mix(u.x, v.x, k),
    y: mix(u.y, v.y, k),
    z: mix(u.z, v.z, k),
  })
  function item<T extends Slot>(u: T, v: T) {
    const da = v.a - u.a
    return { ...v, ...point(u, v), a: u.a + k * Math.atan2(Math.sin(da), Math.cos(da)) }
  }
  return {
    ...b,
    ...(a.pull && b.pull && a.phase === b.phase
      ? { pull: { ...b.pull, age: mix(a.pull.age, b.pull.age, k) } }
      : {}),
    live: a.live && b.live ? b.live.map((v, i) => item(a.live![i], v)) : b.live,
    balls: a.balls && b.balls ? b.balls.map((v, i) => item(a.balls![i], v)) : b.balls,
    t: a.phase === b.phase ? mix(a.t, b.t, k) : b.t,
    claws:
      a.claws && b.claws
        ? b.claws.map((v, i) => ({ ...point(a.claws![i], v), q: blendRotation(a.claws![i].q, v.q, k) }))
        : b.claws,
    cartonRotations:
      a.cartonRotations && b.cartonRotations
        ? b.cartonRotations.map((q, i) => {
            const prev = a.cartonRotations![i]
            return prev && q ? blendRotation(prev, q, k) : q
          })
        : b.cartonRotations,
    cx: mix(a.cx, b.cx, k),
    cz: mix(a.cz, b.cz, k),
    pz: mix(a.pz, b.pz, k),
    cy: mix(a.cy, b.cy, k),
    grip: mix(a.grip, b.grip, k),
    p: { x: mix(a.p.x, b.p.x, k), y: mix(a.p.y, b.p.y, k), a: mix(a.p.a, b.p.a, k) },
  }
}
// Advance to each input's timestamp before applying it. Quantisation never depends on rAF.
export class Clock {
  current = ready()
  prev = this.current
  time = 0
  origin = 0
  count = 0
  speed = 1
  onImpact?: () => void
  onChange: (s: State) => void
  constructor(cb: (s: State) => void = () => {}) {
    this.onChange = cb
  }
  set(s: State, now: number) {
    this.current = this.prev = s
    this.time = this.origin = now
    this.count = 0
    this.onChange(s)
  }
  // Change playback rate at a phase boundary without replaying earlier physics ticks.
  setSpeed(speed: number) {
    this.origin = this.time - ((this.time - this.origin) * this.speed) / speed
    this.speed = speed
  }
  // A charged drop on the grip lesson boss holds the exact pose shown at
  // pointer-down. The power meter still follows wall time. No catch-up tick.
  hold(now: number) {
    if (now > this.time) {
      this.origin += now - this.time
      this.time = now
    }
    return this.current
  }
  advance(now: number) {
    if (now < this.time) return this.current
    if (now - this.time > 250) this.origin += now - this.time - 250
    this.time = now
    const end = Math.floor(((now - this.origin) * this.speed) / STEP + 1e-7)
    while (this.count < end) {
      this.count++
      this.prev = this.current
      this.current = step(this.current)
      if (this.onImpact && this.current.latched && !this.prev.latched) {
        this.onImpact()
        this.origin += 48
        this.prev = this.current
        return this.current
      }
      if (
        this.current.phase !== this.prev.phase ||
        this.current.unload !== this.prev.unload ||
        this.current.strike !== this.prev.strike ||
        (this.current.rig?.reinforcement && this.current.ticks === 39 && this.prev.ticks !== 39) ||
        (this.current.pull?.age === snapAge && this.prev.pull?.age !== snapAge) ||
        openingMove(this.current) !== openingMove(this.prev)
      )
        this.onChange(this.current)
    }
    // Show the exact pose a release would use, including boundary frames.
    if (end < this.count || this.prev === this.current || this.current.phase === 'roll')
      return this.current
    return blend(this.prev, this.current, Math.max(0, ((now - this.origin) * this.speed) / STEP - end))
  }
}
