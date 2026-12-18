import { v3 } from './claw-v3.ts'
import type { State, Rig } from './claw-engine.ts'
import { clamp, mound, sizeOf, type Slot } from './claw-pile.ts'

// A signature move replaces one lane attack.
const actions = {
  12: 'stomp',
  22: 'gust',
  39: 'alien',
  42: 'puff',
  55: 'haunt',
  ...(v3
    ? ({ 63: 'gust', 69: 'haunt', 76: 'stomp', 82: 'sweep' } as const)
    : ({ 64: 'sweep' } as const)),
} as const
export type Action = keyof typeof moves
export const actionFor = (stage: number) => (actions as Partial<Record<number, Action>>)[stage]
export const moves = {
  stomp: ['발 구르기', '발을 구르면 인형이 날아올라!', '#ffb444'],
  gust: ['얼음 돌풍', '날개 바람에 인형이 밀려!', '#65eaff'],
  alien: ['외계인 염력', '눈이 빛나면 인형이 올라가!', '#81ffac'],
  puff: ['몸통 밀기', '커진 몸으로 인형을 밀어!', '#ffc65f'],
  haunt: ['악몽의 손길', '기계가 앞뒤로 기울어!', '#d591ff'],
  sweep: ['꼬리 돌풍', '꼬리가 인형을 밀어내!', '#ff86c9'],
} as const
// Projectile silhouette and name share the same attack type as the boss.
export function shotOf(r: Rig) {
  const e = r.event
  if (v3 && e?.stage === 63) return 'feather'
  if (v3 && e?.stage === 69) return 'shard'
  if (v3 && e?.stage === 76) return 'hammer'
  if (e?.motion === 'attack') return e.stage === 50 ? 'void' : 'ink'
  return e?.action
}
export const shots = {
  feather: ['바람 깃털', '#58ffd9'],
  shard: ['거울 조각', '#ffabff'],
  hammer: ['불꽃 망치', '#ffb04e'],
  stomp: ['바위', '#ffac62'],
  gust: ['얼음 창', '#7beaff'],
  ink: ['먹물', '#ae95ff'],
  alien: ['염력 구체', '#81ffac'],
  puff: ['운석', '#ff925a'],
  void: ['소용돌이', '#5fffe6'],
  haunt: ['악몽의 눈', '#ff93ee'],
  sweep: ['여우불', '#fe81c5'],
} as const
export function moveTitle(stage: number, action: Action) {
  if (v3 && stage === 63) return '날개 돌풍'
  if (v3 && stage === 69) return '거울 뒤집기'
  if (v3 && stage === 76) return '모루 찍기'
  return moves[action][0]
}
export const crownFlight = (lean?: number) => (lean ? 52 : 46)
const ease = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export function reaction(r: Rig, i: number) {
  return clamp(650 / (r.weights?.[i] || 650), 0.48, 1.5)
}
export function actionPose(s: State, reduced = false) {
  const a = s.shake,
    e = s.rig?.event
  if (!a?.action || !e || e.chill || e.frozen || e.sealed || !(s.phase === 'roll' || s.phase === 'down'))
    return
  const kind = a.action
  const age = s.ticks - a.since - a.windup
  const fade = (s.phase === 'down' ? 1 - ease(s.t / 12) : 1) * (1 - ease((age - 37) / 31))
  if (!fade) return
  const side = a.direction!
  const charge = ease((age + a.windup) / (a.windup * 0.8)) * fade
  const prep = charge * (1 - ease((age + 8) / 12))
  const hit = ease((age + 5) / 12) * fade
  const thump = age < 0 || reduced ? 0 : Math.sin(age * 0.32) * Math.exp(-age / 15) * fade
  const roll =
    side *
    (kind === 'sweep'
      ? -0.35 * prep + 0.34 * hit
      : kind === 'haunt'
        ? 0.47 * charge
        : kind === 'stomp'
          ? -0.24 * prep
          : 0.12 * charge)
  const swell = kind === 'puff' ? charge * 0.3 : kind === 'alien' ? charge * 0.06 : 0
  const squash =
    kind === 'stomp' || kind === 'gust' ? 0.22 * hit * (1 - ease((age - 7) / 15)) - 0.09 * prep : 0
  const force = kind === 'alien' ? 0.148 : kind === 'sweep' ? 0.108 : kind === 'gust' ? 0.085 : 0.035
  const tilt = 1.16 * side * (force * hit * (1 - ease((age - 18) / 40)) + 0.063 * thump - 0.024 * prep)
  const pitch = kind === 'haunt' ? side * (0.26 * hit - 0.1 * prep) : kind === 'stomp' ? 0.14 * thump : 0
  return { kind, age, side, charge, prep, hit, roll, swell, squash, tilt, pitch, color: moves[kind][2] }
}
export type Pose = NonNullable<ReturnType<typeof actionPose>>

// Solve one bounded landing per shake. Interpolate from the snapshot so a
// long idle cannot amplify a single kick, even after a missed grab.
export function landing(r: Rig, kind: Action | 'tug', side: number, index: number) {
  const old = r.slots!,
    boss = r.bossIndex!,
    center = old[boss]
  const radius = old.map((_, i) => 45 * sizeOf(i, r.toys[i], r.giant))
  const slots = old.map((p, i) => {
    const dx = p.x - center.x,
      dz = p.z - center.z,
      d = Math.max(1, Math.hypot(dx, dz))
    const f = 1.2 * reaction(r, i),
      radial = kind === 'puff' || kind === 'stomp'
    const push = radial
      ? (kind === 'puff' ? 72 : 42) * clamp(1 - d / 480, 0.2, 1)
      : kind === 'alien'
        ? 67
        : kind === 'sweep'
          ? 63
          : 49
    // A small crosswise roll breaks up the rows without consuming attack RNG.
    const roll = Math.sin(i * 2.4 + index * 1.77) * f * (i === boss ? 7 : 13)
    const depth = kind === 'haunt'
    const x =
      p.x + (depth ? roll : f * push * (radial && i !== boss ? dx / d : side * (i === boss ? 0.68 : 1)))
    const z = p.z + (depth ? f * push * side : (radial ? (f * push * dz) / d : 0) + roll)
    return { ...p, x, z }
  })
  for (let pass = 0; pass < 8; pass++) {
    slots.forEach((p, i) => {
      const a = old[i]
      for (let j = 0; j < i; j++) {
        const q = slots[j],
          b = old[j]
        const dx = p.x - q.x,
          dz = p.z - q.z,
          d = Math.hypot(dx, dz)
        const gap = Math.min(radius[i] + radius[j], Math.hypot(a.x - b.x, a.z - b.z))
        if (d >= gap || d < 0.001) continue
        const k = ((gap - d) * 0.5) / d
        p.x += dx * k
        p.z += dz * k
        q.x -= dx * k
        q.z -= dz * k
      }
    })
    slots.forEach((p, i) => {
      const a = old[i]
      // Both ends of the slide must clear the same side of the chute corner.
      p.z = clamp(p.z, Math.min(a.z, r.wide ? -358 : -312), Math.max(a.z, a.x > 477 ? -106 : 49))
      p.x = clamp(
        p.x,
        Math.min(a.x, r.wide ? 106 : 131),
        Math.max(a.x, a.z > -106 || p.z > -106 ? 477 : r.wide ? 698 : 673),
      )
    })
  }
  // The crowned toy vaults over the pile while another rolls into its wake.
  // Use actual occupied pockets instead of dropping it on top of a neighbour.
  const depth = kind === 'haunt'
  const clear = (a: Slot, b: Slot) => Math.max(a.x, b.x) <= 477 || Math.max(a.z, b.z) <= -106
  let best = -Infinity,
    other = -1
  for (const [i, p] of slots.entries()) {
    if (i === boss || !clear(center, p) || !clear(old[i], slots[boss])) continue
    const dx = p.x - center.x,
      dz = p.z - center.z,
      distance = Math.hypot(dx, dz)
    const forward = (depth ? dz : dx) * side
    const room = Math.min(
      ...slots.map((q, j) => (j === i ? Infinity : Math.hypot(q.x - p.x, q.z - p.z))),
    )
    const score =
      -Math.abs(distance - (kind === 'alien' ? 265 : 223)) +
      0.38 * forward -
      0.22 * Math.abs(depth ? dx : dz) -
      (distance < 155 ? 500 : 0) -
      (room < 64 ? 180 : 0) +
      21 * Math.sin(index * 2.3 + i)
    if (score > best) {
      best = score
      other = i
    }
  }
  if (other >= 0) {
    const dest = slots[other]
    slots[other] = slots[boss]
    slots[boss] = { ...dest, y: mound(dest.x, dest.z) }
  }
  return slots
}
export function impulsePile(s: State) {
  const pose = actionPose(s),
    a = s.shake!
  if (!a.origin || !a.end) return
  const kind = pose?.kind ?? 'tug'
  const age = s.ticks - a.since - a.windup
  if (!pose && (!a.lean || age < 0 || age > 60)) return
  const charge = pose?.charge ?? 0
  const r = s.rig!,
    boss = r.bossIndex!,
    center = a.origin[boss]
  const levitate = kind === 'alien'
  if (age < 0 && !levitate) return
  const heights: number[] = []
  const slots = a.origin.map((p: Slot, i) => {
    const q = a.end![i]
    const delay =
      i === boss
        ? kind === 'tug'
          ? 6
          : 0
        : kind === 'sweep'
          ? (a.direction! > 0 ? p.x : 810 - p.x) * 0.023
          : kind === 'stomp' || kind === 'puff'
            ? Math.hypot(p.x - center.x, p.z - center.z) * 0.029
            : 0
    const vault = i === boss || Math.hypot(q.x - p.x, q.z - p.z) > 106
    const u = clamp((age - delay) / (i === boss ? crownFlight(a.lean) - delay : 37), 0, 1),
      t = vault ? ease(u) : 1 - (1 - u) ** 2
    const x = p.x + (q.x - p.x) * t,
      z = p.z + (q.z - p.z) * t
    const lift = levitate
      ? charge * (1 - ease((age - 6) / 29)) * (i === boss ? 88 : 63 + 11 * Math.cos(i * 4 + age * 0.11))
      : (i === boss
          ? 0
          : kind === 'stomp'
            ? 75
            : kind === 'puff'
              ? 36
              : kind === 'gust'
                ? 45
                : kind === 'sweep'
                  ? 28
                  : 6) *
        4 *
        u *
        (1 - u)
    const arc = 4 * u * (1 - u)
    heights[i] =
      i === boss
        ? (levitate ? 1.1 * lift * reaction(r, i) : 0) +
          arc * (kind === 'stomp' ? 186 : kind === 'haunt' ? 136 : 154)
        : Math.max(1.1 * lift * reaction(r, i), vault ? arc * 61 : 0)
    // The rear row of a jumbo pile can already be just under the open jaws.
    // Seat jumping prizes in the new pocket without carrying the old stack height.
    const floor = mound(x, z)
    const y = floor + (p.y - mound(p.x, p.z)) * (vault ? 1 - t : 1)
    heights[i] = Math.min(heights[i], Math.max(0, y - 660))
    return {
      x,
      z,
      y,
      a: i === boss ? p.a + arc * 0.46 * a.direction! : p.a + (x - p.x) / 135 + (z - p.z) / 165,
    }
  })
  s.rig = { ...r, slots, heights }
}
