// Physical attachments are independent of prize weight, species and collectible IDs.
import { v3 } from './claw-v3.ts'
import { clamp, type Slot } from './claw-pile.ts'
import type { Rig, State } from './claw-engine.ts'

const themes = {
  38: ['달토끼 귀걸이', 'bell', 0xc6eaff],
  40: ['벌집 방패', 'shield', 0xffbe35],
  42: ['운석 등가시', 'thorn', 0xff6847],
  43: ['유성 꼬리핀', 'comet', 0xff944b],
  44: ['불꽃 깃', 'wing', 0xff5038],
  45: ['점액 캡슐', 'orb', 0x68f1a9],
  46: ['성운 지느러미', 'fin', 0x68caff],
  47: ['태양 갈기', 'sun', 0xffad28],
  48: ['그리핀 날개', 'wing', 0xffde57],
  49: ['심연 송곳니', 'fang', 0x9b8aff],
  50: ['심해 닻', 'hook', 0x48f7cc],
  51: ['황혼 날개', 'wing', 0xeab4ff],
  52: ['가시 갓', 'thorn', 0x91f45e],
  53: ['뿌리 걸쇠', 'hook', 0xbade52],
  54: ['영혼 등불', 'orb', 0x7ffaff],
  55: ['악몽 단추', 'dial', 0xff81c1],
  56: ['기사 견갑', 'shield', 0xe4caff],
  57: ['보석 등갑', 'shield', 0xec8aff],
  58: ['수정 뿔', 'gem', 0x9af8ff],
  59: ['잿불 비늘', 'fin', 0xff8154],
  60: ['지옥 사슬', 'hook', 0xff382a],
  61: ['물방울 촉수', 'orb', 0x4bbfff],
  62: ['구름 뿔', 'hook', 0xffd2ee],
  63: ['공작 깃눈', 'wing', 0x25ffc4],
  64: ['종추', 'bell', 0xffca54],
  65: ['안개 뿔', 'thorn', 0xcaf8fc],
  66: ['천공 수정', 'gem', 0x89ceff],
  67: ['유리 나선', 'dial', 0x86f8eb],
  68: ['프리즘 날개', 'wing', 0xea82ff],
  69: ['거울 조각', 'gem', 0x72eeff],
  70: ['목마 고삐', 'hook', 0xffa6da],
  71: ['광대 방울', 'bell', 0xff7992],
  72: ['달빛 갈기', 'sun', 0xaca6ff],
  73: ['운석 등갑', 'shield', 0xff8944],
  74: ['채굴 발톱', 'fang', 0xffff79],
  75: ['수정 독침', 'thorn', 0xe583ff],
  76: ['모루 장갑', 'shield', 0xff642e],
  77: ['용암 등지느러미', 'fin', 0xff9729],
  78: ['별의 심장', 'sun', 0x64baff],
  79: ['모래시계 추', 'bell', 0xffda85],
  80: ['시계 태엽', 'dial', 0xffca3f],
  81: ['초승달 발톱', 'fang', 0xd6abff],
  82: ['월식 꼬리불', 'comet', 0xfb72dd],
  83: ['히드라 가시', 'thorn', 0x77ef8f],
  84: ['암흑룡 날개', 'wing', 0xc364ff],
} as const
type Theme = (typeof themes)[keyof typeof themes]
export type Armor = {
  name: string
  shape: Theme[1]
  color: number
  kind: 'gear' | 'core' | 'pull' | 'ward' | 'cover'
  hp: number[]
  side: number
  offset: number
}
export type Pull = {
  index: number
  damage: number
  broken: boolean
  closed: boolean
  age: number
  anchor: Slot
  base: Slot
}
export const armorCount = (stage: number) =>
  !v3 || !Object.hasOwn(themes, stage) ? 0 : stage < 57 ? 1 : stage < 79 ? 2 : 3
export function equipArmor(r: Rig, saved: number[], covers: number, wards: number, savedSide = 0) {
  const e = r.event!
  if (r.bossIndex === undefined || !armorCount(e.stage)) return
  const [name, shape, color] = themes[e.stage as keyof typeof themes]
  const kind = covers
    ? 'cover'
    : wards
      ? 'ward'
      : [55, 63, 69, 76, 82].includes(e.stage)
        ? 'core'
        : ['wing', 'fin', 'hook', 'fang', 'comet'].includes(shape)
          ? 'pull'
          : 'gear'
  const total = covers || wards || armorCount(e.stage)
  const gone = wards ? (e.trial?.checkpoint ?? 0) : covers - (r.covers?.length ?? 0)
  const hp = Array.from({ length: total }, (_, i) =>
    wards || covers ? (i < gone ? 0 : 100) : (saved[i] ?? 100),
  )
  // Attach to the original shoulder, not the current side of the cabinet.
  const x = r.slots![r.bossIndex].x
  const side = savedSide === 1 || savedSide === -1 ? savedSide : x < 405 ? 1 : -1
  const margin = (r.wide ? 94 : 119) + (r.giant !== undefined ? 94 : 76) + 18
  const offset = total > 1 ? clamp(x, margin, 800 - margin) - x : 0
  e.armor = { name, shape, color, kind, hp, side, offset }
}
export const remainingArmor = (a: Armor) => a.hp.reduce((x, y) => x + y, 0)
export function guarded(r?: Rig) {
  const a = r?.event?.armor
  return a && a.kind !== 'cover' && a.kind !== 'ward' && remainingArmor(a) > 0 ? a : undefined
}
export function exposed(s: State) {
  const e = s.rig?.event
  return e?.armor?.kind !== 'core' || e.chill || e.frozen || e.sealed || s.strike?.kind === 'warn'
}
// Coordinates are shared by picking, fallback drawing and the 3D model.
export function mountSide(a: Armor, i: number) {
  return a.hp.length === 1 ? a.side : [-1, 1, 0][i]
}
export function socket(r: Rig, p: Slot, index: number): Slot {
  const a = r.event!.armor!,
    jumbo = r.giant !== undefined
  const side = mountSide(a, index)
  // Offset into the visible front hemisphere, even at the rail stops.
  const lo = r.wide ? 94 : 119,
    hi = r.wide ? 706 : 681
  const spread = jumbo ? 94 : 76
  // The whole rack travels together. Only compress against the physical rail stop.
  const mid = clamp(p.x + a.offset, lo + spread, hi - spread)
  return {
    x: clamp((a.hp.length === 1 ? p.x : mid) + side * spread, lo, hi),
    y: p.y - (side ? (jumbo ? 60 : 48) : jumbo ? 110 : 90),
    z: clamp(p.z + (side ? (jumbo ? 58 : 44) : 4), r.wide ? -355 : -310, 50),
    a: side * 0.24,
  }
}
export function nearestPart(s: State, p: Slot) {
  const r = s.rig!,
    a = r.event!.armor!
  let index = -1,
    dist = Infinity
  a.hp.forEach((hp, i) => {
    if (!hp) return
    const q = socket(r, p, i),
      d = Math.hypot(q.x - s.cx, q.z - s.cz)
    if (d < dist) {
      index = i
      dist = d
    }
  })
  return { index, dist }
}
const ease = (x: number) => {
  const u = clamp(x, 0, 1)
  return u * u * (3 - 2 * u)
}
export const snapAge = 40
// Visuals only. Keep all three views on the same contact, tension and fracture clock.
export function socketLight(s: State, i: number, reduced: boolean) {
  const pull = s.pull?.index === i ? s.pull : undefined
  const holding = !!pull?.damage
  const age = pull?.age ?? 0
  const since = age - snapAge
  const contact = s.phase === 'close' ? ease(s.t / 21) : age > 0 || s.phase === 'lift' ? 1 : 0
  const load = holding ? ease(age / snapAge) * (1 - ease(since / 12)) : 0
  const focus =
    s.phase === 'ready' || s.phase === 'roll' ? 1 : s.phase === 'down' ? 1 - ease((s.t - 7) / 32) : 0
  const alpha = holding ? (1 - 0.25 * contact) * (1 - ease(since / 12)) : focus
  // A slow travelling reflection, offset between adjacent sockets. Never move the target.
  const phase = ((s.ticks + (s.phase === 'down' ? s.t : 0)) * Math.PI) / 84 - i * 1.2
  const gleam = reduced ? 0 : focus * ((1 + Math.cos(phase)) / 2) ** 4
  return { alpha, gleam, load: reduced ? 0 : load, sweep: Math.sin(phase) * 78 }
}
export const partRadius = (assist: number) => 42 + Math.min(14, assist * 0.45)
export function pullArmor(s: State, pile: Slot[], assist: number) {
  const r = s.rig!,
    a = guarded(r)!,
    king = r.bossIndex!,
    base = pile[king]
  const { index, dist } = nearestPart(s, base),
    anchor = socket(r, base, index)
  const closed = !exposed(s)
  const radius = partRadius(assist)
  const contact = dist <= radius && !s.jam
  const torque = (r.capacity ?? 0) - (r.weights?.[king] ?? 0)
  const accuracy = 1 - clamp((dist - Math.min(10, assist * 0.4)) / radius, 0, 1)
  const force = 46 + accuracy * 54 + clamp(torque / 6, -14, 12) + (s.ultra ? 24 : s.powered ? 14 : 0)
  const damage = !contact || closed || s.overloaded ? 0 : Math.min(a.hp[index], Math.round(force))
  const broken = damage > 0 && damage === a.hp[index]
  const pull = { index, damage, broken, closed, anchor, base, age: 0 }
  s.pull = pull
  s.pick = king
  s.hit = { ...s.hit, kind: !damage ? 'miss' : broken ? 'deep' : 'shallow' }
  s.live = pile
  s.p = { ...base }
  s.pz = base.z
  const floor = Math.max(605, (contact ? anchor.y : (s.aimY ?? base.y)) - 17)
  const start = s.cy
  // The hoist loads an elastic mount, then the body springs back under gravity.
  // Use fixed 60 Hz substeps so overshoot and contact are frame-rate independent.
  let lift = 0,
    velocity = 0
  s.simulate = (old) => {
    const t = old.t + 1,
      v: State = { ...old, t }
    const enter = (phase: State['phase']) => {
      v.phase = phase
      v.t = 0
    }
    const age = old.phase === 'lift' ? t : old.phase === 'fall' ? 68 + t : 0
    v.pull = { ...pull, age }
    if (old.phase === 'down') {
      v.cy = start + (floor - start) * ease(t / 39)
      if (t === 39) enter('close')
    } else if (old.phase === 'close') {
      v.grip = ease(t / 21)
      if (t === 21) enter('lift')
    } else if (old.phase === 'lift') {
      const loaded = !!damage && t <= snapAge
      const travel = damage ? Math.min(62, floor - start) * ease(t / snapAge) : 0
      v.cy =
        floor -
        travel +
        (start - floor + travel) * ease((t - (damage ? snapAge : 0)) / (damage ? 28 : 68))
      v.grip = 1 - ease((t - (damage ? (broken ? 55 : 40) : 8)) / 13)
      v.latched = loaded
      if (t === 68) enter('fall')
    } else if (old.phase === 'fall' && t >= 25) {
      v.outcome = 'miss'
      v.failure = damage ? 'contact' : s.overloaded ? 'strain' : 'miss'
      enter('result')
    }
    if (age > 0 && damage) {
      const pullUp = age <= snapAge ? Math.max(0, floor - v.cy) * (a.kind === 'pull' ? 0.91 : 0.57) : 0
      for (let i = 0; i < 2; i++) {
        const acc = age <= snapAge ? 320 * (pullUp - lift) - 25 * velocity : -1640 - 3 * velocity
        velocity += acc / 120
        lift += velocity / 120
        if (lift < 0) {
          lift = 0
          velocity = Math.abs(velocity) > 28 ? -velocity * 0.26 : 0
        }
      }
    }
    const q = { ...base, y: base.y - lift, a: base.a + (base.x - anchor.x) * lift * 0.000052 }
    v.live = pile.slice()
    v.live[king] = q
    v.p = q
    return v
  }
}
// Both renderers sample the resistance on the same frame as the latch snap.
export function barrierState(s: State) {
  const a = s.rig?.event?.armor
  if (!a || a.kind === 'ward' || s.phase === 'result') return
  const before = remainingArmor(a)
  if (!before) return
  const age = s.pull?.damage
    ? s.pull.age - snapAge
    : linkedBreak(
        s,
        a.hp.findIndex((v) => v > 0),
      )
  const left = age >= 0 ? Math.max(0, before - (s.pull?.damage ?? 100)) : before
  if (!left && age >= 20) return
  const flash = age >= 0 ? 1 - ease(age / 15) : 0
  const power = left / (a.hp.length * 100)
  const fade = left ? 1 : 1 - ease(age / 20)
  return { power, flash, fade, age, left }
}
export function linkedBreak(s: State, i: number) {
  const a = s.rig?.event?.armor
  if (!a || !s.releasedAtExit || s.phase !== 'fall' || i !== a.hp.findIndex((h) => h > 0)) return -1
  if (
    (a.kind === 'cover' && s.pick === s.rig!.cover) ||
    (a.kind === 'ward' && s.pick === s.rig!.event!.trial?.carrier)
  )
    return s.t - 3
  return -1
}
export function partPose(s: State, base: Slot, i: number) {
  const r = s.rig!,
    q = socket(r, base, i),
    pull = s.pull
  const side = mountSide(r.event!.armor!, i) || 1
  const t = linkedBreak(s, i)
  if (t >= 0)
    return {
      ...q,
      x: q.x + side * t * 3,
      y: q.y - 8 * t + 0.45 * t * t,
      z: q.z + 2 * t,
      a: q.a + t * 0.14,
      breakTime: t,
    }
  if (!pull || pull.index !== i || !pull.damage) return { ...q, breakTime: -1 }
  const k = pull.age - snapAge
  const hold = s.phase === 'close' ? ease(s.t / 21) : s.phase === 'lift' || pull.age ? 1 : 0
  const blend = hold * (pull.broken ? 1 : 1 - ease(k / 10))
  const fall = pull.broken ? Math.max(0, k - 17) : 0
  return {
    x: q.x + (s.cx - q.x) * blend + fall * side * 1.4,
    y: q.y + (s.cy + 17 - q.y) * blend + 0.57 * fall * fall,
    z: q.z + (s.cz - q.z) * blend + fall * 1.9,
    a: q.a * (1 - blend) + fall * 0.18,
    breakTime: pull.broken ? k : -1,
  }
}
