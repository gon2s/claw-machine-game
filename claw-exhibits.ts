import { v3, encounterMoves, reprises } from './claw-v3.ts'
import type { State, Rig } from './claw-engine.ts'
import type { Journey } from './claw-journey.ts'
import { stageKing } from './claw-creatures.ts'
import { clamp, mound, driftSurface, random, type Slot } from './claw-pile.ts'

// One table drives the station sign, cabinet, help and practice deep links.
const originals = [
  {
    id: 'sand',
    stage: 7,
    round: 3,
    source: 9,
    title: '모래 늪',
    goal: '모래 밖으로 꺼내기',
    tip: '머리를 잡아 끌어올린 뒤 몸통을 한 번 더 잡아!',
  },
  {
    id: 'bridge',
    stage: 12,
    round: 2,
    source: 20,
    title: '브릿지 뽑기',
    goal: '두 봉 사이로 상자 넣기',
    tip: '상자가 두 봉 사이로 떨어지면 성공이야.',
  },
  {
    id: 'hedgehog',
    stage: 21,
    round: 2,
    source: 30,
    title: '얼음 고슴도치',
    goal: '가시가 접힐 때 뽑기',
    tip: v3 ? '가시가 접히고 얼굴이 보이면 뽑아!' : '가까이 가면 몸을 말아. 얼굴이 보이면 뽑아!',
  },
  {
    id: 'cliff',
    stage: 25,
    round: 1,
    source: 37,
    title: '절벽 뽑기',
    goal: '출구로 밀어 넣기',
    tip: '집게로 인형을 밀어서 절벽 너머 출구로 보내!',
  },
  {
    id: 'water',
    stage: 27,
    round: 2,
    source: 39,
    title: '수중 뽑기',
    goal: '물속 인형 건지기',
    tip: '물속에 둥둥 뜬 인형의 몸통을 잡아!',
  },
  {
    id: 'puffer',
    stage: 33,
    round: 2,
    source: 48,
    title: '복어',
    goal: '작아질 때 뽑기',
    tip: '몸이 커지면 집게가 벌어져. 작아지면 뽑아!',
  },
  {
    id: 'slime',
    stage: 45,
    round: 2,
    source: 67,
    title: '삼눈 슬라임',
    goal: '부드럽게 잡기',
    tip: '충전하지 말고 뽑기를 짧게 눌러!',
  },
  {
    id: 'chameleon',
    stage: 52,
    round: 2,
    source: 100,
    title: '카멜레온',
    goal: '숨은 인형 찾기',
    tip: '다른 인형으로 변신해. 분홍 혀가 나오는 자리를 기억해!',
  },
  {
    id: 'ghost',
    stage: 56,
    round: 3,
    source: 81,
    title: '꼬마 유령',
    goal: '몸이 보일 때 뽑기',
    tip: '투명할 때는 집게가 통과해. 몸이 돌아오면 뽑아!',
  },
] as const
export type Exhibit = {
  id: (typeof originals)[number]['id']
  source: number
  stage: number
  round: number
  title: string
  goal: string
  tip: string
  medium?: 'sand' | 'snow'
  variant?: 1 | 2
}
export const exhibits: readonly Exhibit[] = v3
  ? originals.map((item) => {
      if (item.id === 'sand')
        return {
          ...item,
          medium: 'sand' as const,
          title: '모래밭 구출',
          goal: '머리 한 번 → 몸통',
          tip: '모래에 묻힌 목표의 머리를 한 번 당겨. 몸통이 나오면 다시 잡아!',
        }
      const n = encounterMoves[item.id]
      return n ? { ...item, stage: Math.floor(n / 10), round: n % 10 } : item
    })
  : originals
export const returningExhibits: Exhibit[] = v3
  ? Object.entries(reprises).map(([key, [id, variant, title, goal, tip]]) => ({
      ...exhibits.find((x) => x.id === id)!,
      ...(id === 'sand' ? { medium: 'snow' as const, source: 21 } : {}),
      stage: Math.floor(Number(key) / 10),
      round: Number(key) % 10,
      variant,
      title,
      goal,
      tip,
    }))
  : []
const repeatMap = new Map(returningExhibits.map((item) => [item.stage * 10 + item.round, item]))
export type Feature = Exhibit['id']
export const fixture = (id?: Feature) => id === 'bridge' || id === 'cliff'
export const exhibitAt = (stage: number, done: number) =>
  exhibits.find((x) => x.stage === stage && x.round === done + 1) ??
  (v3 ? repeatMap.get(stage * 10 + done + 1) : undefined)
export const exhibitToy = (item: Exhibit) => stageKing(item.source)
export type ExhibitState = {
  item: Exhibit
  progress: number
  slow: number
  mimic?: number
  sand?: { x: number; y: number; z: number }
}
export const extraPull = (item?: Exhibit) =>
  (item?.id === 'sand' && !!item.variant) || (item?.id === 'bridge' && item.variant === 2)
const pullHeight = (item: Exhibit) => (item.medium === 'snow' ? 102 : 72)
// Keep the front of each head visible. The tallest bank is at the back.
// Rebuild the same pockets on retry, but preserve a freed toy's actual landing.
function placeBank(r: Rig) {
  const f = r.event!.exhibit!,
    snow = f.item.medium === 'snow',
    target = r.bonus!
  const rand = random((r.seed ?? 0) + 271)
  const pockets = [
    [123, -291],
    [265, -308],
    [392, -276],
    [527, -301],
    [669, -274],
    [148, -145],
    [280, -162],
    [416, -128],
    [549, -164],
    [685, -151],
    [116, 18],
    [232, -2],
    [353, 31],
    [469, 4],
  ].map(([x, z]) => ({ x: x + rand() * 12 - 6, z: z + rand() * 16 - 8 }))
  const center = snow ? 6 : 7
  ;[pockets[center], pockets[target]] = [pockets[target], pockets[center]]
  r.rotations = undefined
  for (const [i, q] of r.slots!.entries()) {
    const { x, z } = pockets[i],
      y = driftSurface(x, z)
    if (i === target) {
      f.sand = { x, y, z }
      if (!r.resumed || f.progress < 1)
        Object.assign(q, { x, z, y: y + (snow ? 26 : 11) - pullHeight(f.item) * f.progress, a: 0 })
    } else Object.assign(q, { x, z, y: y + (snow ? 17 : 9) + rand() * 10, a: (rand() - 0.5) * 0.75 })
  }
}

export const tactics: Record<Feature, string> = {
  bridge: '상자가 내려앉아도 마지막 각도는 유지돼.',
  cliff: '중심이 절벽을 넘으면 인형이 굴러가. 움직인 만큼 다음 뽑기가 쉬워져.',
  sand: v3
    ? '당긴 높이는 다음 뽑기에도 유지돼. 머리를 당길 때도 하트 하나를 써.'
    : '몸통이 드러나면 다시 잡아서 꺼내!',
  water: '위에서 보기로 앞뒤를 맞추고, 정면에서 인형 가운데에 집게를 내려 봐.',
  hedgehog: v3
    ? '몸을 말았다 펴기를 반복해. 가시가 접히고 얼굴이 보일 때 뽑아!'
    : '집게가 다가오면 몸을 말았다 펴기를 반복해. 얼굴이 보일 때 뽑아!',
  puffer: '복어는 커졌다 작아지기를 반복해. 넓은 집게가 있으면 부풀어도 잡을 수 있어.',
  ghost: '보라색 불꽃이 사라지고 몸이 선명해지면 뽑아. 버튼에서 손을 뗄 때 모습이 중요해.',
  slime: '파워 그립과 울트라 그랩은 너무 세서 흘러내려. 하중이 부족하면 모터를 강화해.',
  chameleon: '겉모습은 옆 인형과 똑같아. 가끔 분홍 혀를 내미는 인형을 잡으면 변신이 풀려!',
}
export type Attempt =
  | 'rotate'
  | 'push'
  | 'dig'
  | 'wide'
  | 'center'
  | 'miss'
  | 'curl'
  | 'inflate'
  | 'phase'
  | 'squeeze'
const ease = (x: number) => {
  const t = clamp(x, 0, 1)
  return t * t * (3 - 2 * t)
}
export const bridge = { x: 380, y: 801, z: -132, length: 228, width: 80, rail: 75, gap: 128 }
// gap measures the clear distance between the inner faces of both 11-unit rails.
const bridgeRules = [
  { gap: bridge.gap, width: 45, reach: 39, turn: 0.53, rise: 60, delay: 0 },
  { gap: bridge.gap, width: 45, reach: 39, turn: 0.44, rise: 42, delay: 9 },
  { gap: bridge.gap, width: 45, reach: 39, turn: 0.32, rise: 25, delay: 17 },
]
export const bridgeRule = (item: Exhibit) => bridgeRules[item.variant ?? 0]
export const railOffset = (item: Exhibit) => (bridgeRule(item).gap + 22) / 2
const ledgeStart = (item: Exhibit) => (item.variant ? 405 : ledge.start)
export const ledge = { edge: 504, start: 439, y: 831, z: -25 }
export function setupExhibit(p: Journey, r: Rig, item: Exhibit) {
  const e = r.event!,
    i = r.bonus!,
    slots = r.slots!,
    id = item.id
  const progress = clamp(p.run.exhibitProgress || 0, 0, 1)
  e.exhibit = {
    item,
    progress,
    slow:
      e.chill || e.frozen
        ? 0
        : (r.pace ?? (r.kit?.slow ? 0.72 : 1)) *
          ((r.brake || p.stageCards.includes(7)) && (v3 || !r.kit?.slow) ? 0.72 : 1),
  }
  r.sway = r.barrier = 0
  r.sweep = r.belt = r.patrol = false
  r.prior = []
  r.order = 'exact'
  r.toys[i] = exhibitToy(item)
  r.boxed![i] = id === 'bridge'
  if (fixture(id)) {
    r.rotations = undefined
    slots[i] =
      id === 'bridge'
        ? { x: bridge.x, y: bridge.y, z: bridge.z, a: 0 }
        : {
            x: ledgeStart(item) + progress * (ledge.edge - ledgeStart(item)),
            y: ledge.y,
            z: ledge.z,
            a: progress * 1.1,
          }
    return
  }
  if (v3 && id === 'chameleon') {
    // Store a visual reference only. Never change the real toy, weight, or collision body.
    const q = slots[i]
    let nearest = Infinity
    for (const [j, other] of slots.entries()) {
      if (i === j || r.toys[i] === r.toys[j]) continue
      const d = Math.hypot(other.x - q.x, other.z - q.z)
      if (d < nearest) {
        nearest = d
        e.exhibit.mimic = j
      }
    }
    return
  }
  if (item.medium) return placeBank(r)
  if (r.resumed) return
  if (v3 && id === 'ghost') {
    // Use a real front pocket. Only the first layout changes, never a saved landing.
    const front = slots.reduce((a, b, j) => (b.z > slots[a].z ? j : a), 0)
    ;[slots[i], slots[front]] = [slots[front], slots[i]]
    const q = slots[i]
    q.a = 0
    q.z = clamp(q.z, 0, 38)
    q.x = clamp(q.x, 195, 465)
    q.y = Math.min(q.y, 982)
    for (const other of slots) {
      if (other === q) continue
      const dx = Math.abs(other.x - q.x)
      other.z = Math.min(other.z, q.z - (dx < 116 ? Math.sqrt(116 ** 2 - dx ** 2) : 6))
    }
    return
  }
  // Make room for the target without hiding it under a second prize.
  const x = id === 'chameleon' ? slots[i].x : 343,
    z = id === 'chameleon' ? slots[i].z : -92
  const best = slots
    .map((p, j) => ({ j, d: Math.hypot(p.x - x, p.z - z) }))
    .sort((a, b) => a.d - b.d)[0].j
  ;[slots[i], slots[best]] = [slots[best], slots[i]]
  slots[i] = { ...slots[i], a: 0 }
  if (id === 'water') slots[i] = { x: 357, y: v3 ? 788 : 712, z: -156, a: 0 }
  if (id === 'sand') {
    const q = slots[i]
    slots[i] = { ...q, y: mound(q.x, q.z) - (progress >= 1 ? 107 : 47), a: 0 }
  }
}
export function drift(r: Rig, ticks: number, i: number, p: Slot) {
  const f = r.event!.exhibit!
  if (f.sand && !r.resumed && !f.progress && ticks < 46)
    return {
      ...p,
      y:
        p.y -
        (i === r.bonus ? 52 : 36 + (i % 5) * 4) * (1 - ease((ticks - (i % 4) * 2) / 39)) +
        3 * Math.sin(Math.PI * ease((ticks - 32) / 14)),
    }
  if (f.item.id !== 'water' || i !== r.bonus) return p
  if (v3) {
    const t = ticks * (f.item.variant ? 0.013 : 0.011) * f.slow
    // Buoyancy lifts a dropped toy near its landing, with no cross-tank reset.
    const rise = r.resumed ? ease(ticks / 95) : 1
    return {
      ...p,
      x: p.x + (f.item.variant ? 8 : 6) * Math.sin(t) * rise,
      z: p.z + (f.item.variant ? 5 : 4) * Math.sin(t * 0.79) * rise,
      y: p.y + (788 + 12 * Math.sin(t * 1.64) - p.y) * rise,
      a: p.a + (0.045 * Math.sin(t * 1.28) - p.a) * rise,
    }
  }
  const t = ticks * 0.02 * f.slow
  // A dropped prize floats back into the current from its actual landing.
  const u = r.resumed ? ease(ticks / 75) : 1
  return {
    ...p,
    x: p.x + (357 + 116 * Math.sin(t) - p.x) * u,
    z: p.z + (-156 + 55 * Math.sin(t * 1.43) - p.z) * u,
    y: p.y + (712 - 31 * Math.sin(t * 1.7) - p.y) * u,
    a: p.a + (0.19 * Math.sin(t * 1.35) - p.a) * u,
  }
}
export const pufferGrowth = v3 ? 0.78 : 0.58
export const waterFollow = 18
export function guidePoint(id: Feature, p: Slot, progress: number) {
  const angle = (progress * Math.PI) / 2
  if (id === 'bridge') {
    const d = progress === 0 || (v3 && progress >= 0.67) ? 1 : -1
    return { x: p.x + d * 91 * Math.cos(angle), y: p.y - 41, z: p.z - d * 91 * Math.sin(angle) }
  }
  return { x: p.x - 57, y: p.y - 19, z: p.z }
}
export function visualSlot(s: State, i: number) {
  const r = s.rig!
  if (s.decoyPop && s.pick === i) return s.decoyPop.copy
  const other = r.event?.exhibit?.mimic
  if (other === undefined || i !== r.bonus) return i
  return s.pick === i && (s.latched || s.releasedAtExit || s.outcome === 'drop') ? i : other
}
export function tongueAt(ticks: number, item?: Exhibit) {
  const t = ticks % (item?.variant ? 222 : 181)
  if (item?.variant) return ease((t - 12) / 5) * (1 - ease((t - 22) / 6))
  return ease((t - 12) / 7) * (1 - ease((t - 27) / 9))
}
// The grip slides down the same soft body. The rig owns its trajectory, the
// renderer redistributes the volume toward the bottom as the pads let go.
export const slipTick = 30
export const settleGel = 25
export function slimeFlow(s: State, reduced: boolean) {
  const falling = s.phase === 'fall' && s.outcome === 'drop' && !s.releasedAtExit
  const age = falling ? s.t : 0
  const elapsed = falling && s.slimeImpact !== undefined ? Math.max(0, age - s.slimeImpact) : 0
  const contact = ease(elapsed / 7)
  const yielding = s.attempt === 'squeeze' && (falling || s.phase === 'lift')
  const start = yielding
    ? ease(((falling ? (s.releaseTick ?? slipTick) : s.t) - 10) / (slipTick - 10))
    : 0
  const slide = (yielding ? start : falling ? ease(age / 9) : 0) * (1 - ease(age / 21)) * (1 - contact)
  const pressure =
    (s.attempt === 'squeeze' ? 0.13 : 0.065) * (falling ? 1 - ease(age / 8) : s.grip) * (1 - start)
  const settle = contact * (1 - ease((elapsed - 7) / (settleGel - 7)))
  const idle =
    s.phase === 'roll' && !s.rig?.resumed
      ? Math.sin(s.ticks * 0.15) * (1 - ease(s.ticks / 48)) * 0.045
      : 0
  const strength = reduced ? 0.35 : 1
  const height = 1 + strength * (0.22 * slide - pressure - 0.29 * settle - idle)
  return {
    height,
    width: 1 / Math.sqrt(height),
    sink: strength * 16 * settle,
    taper: strength * (0.26 * slide + 0.085 * settle),
  }
}
// During the opening tell, aiming stays live. Only a real drop can cost a heart.
const openingTicks = 48
function defensive(id: string) {
  return id === 'hedgehog' || id === 'puffer' || id === 'ghost'
}
export function openingDefense(s: State) {
  if (!v3 || s.phase !== 'roll' || s.ticks >= openingTicks) return false
  const f = s.rig?.event?.exhibit
  return !!f?.slow && defensive(f.item.id) && !(f.item.id === 'puffer' && s.rig?.kit?.wide)
}
function defenseCover(item: Exhibit, ticks: number, speed: number) {
  const hedge = item.id === 'hedgehog'
  const period = item.variant ? (hedge ? 140 : 196) : hedge ? 168 : 236
  const time = ticks <= openingTicks ? ticks : openingTicks + (ticks - openingTicks) * speed
  const frame = time % period
  const end = time < period ? openingTicks : hedge ? 90 : 124
  return ease(frame / 10) * (1 - ease((frame - end + 12) / 12))
}
export function behavior(s: State) {
  const r = s.rig!,
    f = r.event!.exhibit!,
    id = f.item.id
  const tick = s.ticks * f.slow
  const u = tick % 236
  const cycle = ease((u - 74) / 29) * (1 - ease((u - 179) / 30))
  const near = s.spines === undefined ? 0 : (s.ticks - s.spines) * f.slow
  const curl = ease(near / 16) * (1 - ease((near - 68) / 22))
  const state =
    v3 && defensive(id)
      ? defenseCover(f.item, s.ticks, f.slow)
      : id === 'hedgehog'
        ? curl
        : id === 'chameleon'
          ? 1 - cycle
          : id === 'puffer' || id === 'ghost'
            ? cycle
            : 0
  const cover = f.slow ? state : 0
  const blocked = openingDefense(s) || (cover > 0.5 && !(id === 'puffer' && r.kit?.wide))
  return { id, cover, blocked, tick }
}
export function exhibitHint(s: State) {
  const { id, blocked, cover } = behavior(s)
  const f = s.rig!.event!.exhibit!
  if (f.slow === 0 && ['ghost', 'puffer', 'water', 'hedgehog'].includes(id))
    return '시간 정지 · 지금 뽑아!'
  switch (id) {
    case 'bridge':
      return '상자를 두 봉 사이로 떨어뜨려!'
    case 'cliff':
      return '인형을 절벽 너머로 밀어!'
    case 'sand':
      if (f.progress > 0 && f.progress < 1) return '절반 나왔어! 머리를 한 번 더!'
      return f.progress
        ? '몸통이 보인다! 한 번 더 잡아!'
        : f.item.medium === 'snow'
          ? '눈 위로 보이는 머리를 잡아!'
          : '모래 위로 보이는 머리를 잡아!'
    case 'hedgehog':
      return blocked ? '가시가 열렸어 · 잠깐 기다려!' : '얼굴이 보일 때 뽑아!'
    case 'puffer':
      return blocked
        ? '너무 커! 작아질 때까지 기다려'
        : cover > 0.5
          ? '넓은 집게로 잡을 수 있어!'
          : '작아졌어 · 지금 뽑아!'
    case 'ghost':
      return blocked ? '투명할 때는 집게가 통과해!' : '몸이 돌아왔어 · 지금 뽑아!'
    case 'water':
      return '둥둥 뜬 인형의 몸통을 잡아!'
    case 'slime':
      return '충전 없이 짧게 눌러!'
    case 'chameleon':
      return '잠깐 나오는 분홍 혀를 찾아!'
  }
}
export function guideResult(s: State) {
  const f = s.rig?.event?.exhibit
  if (!f || s.failure === 'strain' || s.failure === 'weight') return
  const messages = {
    rotate: ['상자가 돌았어!', '두 봉 사이로 조금 더!', '두 봉 사이로 떨어뜨려!'],
    push: ['조금 더!', '출구 쪽으로 밀렸어', '조금만 더 밀어 봐!'],
    dig: ['쑥 올라왔어!', '몸통까지 드러났어', '한 번 더 잡아서 꺼내!'],
    center: ['그대로야!', '상자가 다시 봉 위에 놓였어', '두 봉 사이로 떨어뜨려!'],
    wide: ['그대로야!', '인형이 움직이지 않았어', '집게를 다른 위치에 내려 봐!'],
    miss: ['조금 멀었어', '집게가 닿지 않았어', f.item.tip],
    curl: ['가시에 막혔어!', '몸을 말아서 미끄러졌어', '가시가 접히면 바로 뽑아!'],
    inflate: ['너무 커!', '복어가 집게를 밀어냈어', '작아질 때 뽑거나 넓은 집게를 써 봐'],
    phase: ['통과했어!', '유령이 투명해졌어', '몸이 선명할 때 뽑아 봐'],
    squeeze: [
      '너무 세게 잡았어!',
      s.ultra ? '울트라 그랩에 흘러내렸어' : '파워 그립에 흘러내렸어',
      '충전 없이 짧게 눌러!',
    ],
  }
  if (s.attempt === 'dig' && (s.progress ?? 0) < 1)
    return [
      '절반 나왔어!',
      f.item.medium === 'snow' ? '아직 눈 속에 있어' : '모래가 아직 깊어',
      '머리를 한 번 더 잡아!',
    ]
  if (s.attempt === 'rotate')
    return [
      messages.rotate[0],
      '상자 회전 ' + Math.round((s.progress ?? 0) * 90) + '도 · 위치 유지',
      messages.rotate[2],
    ]
  if (s.attempt) return messages[s.attempt]
  if (s.failure === 'wrong' || s.failure === 'miss' || s.failure === 'contact')
    return ['다시 한번!', s.failure === 'wrong' ? '다른 인형이야' : '집게가 빗나갔어', f.item.tip]
}
// Bridge rotation is driven by the lever arm at the actual drop location.
// The carton only clears when its projected cross section fits between bars.
export function fixtureDrop(s: State, bonus: number) {
  const r = s.rig!,
    f = r.event!.exhibit!,
    id = f.item.id,
    i = r.bonus!,
    p = r.slots![i]
  const dx = s.cx - p.x,
    dz = s.cz - p.z
  const tolerance = clamp(bonus * 0.52, 0, 19)
  const power = clamp((r.capacity ?? 300) / r.weights![i], 0.64, 1.2)
  const angle = (f.progress * Math.PI) / 2
  let next = f.progress,
    success = false,
    reason: Attempt = 'miss'
  if (id === 'bridge') {
    const rule = bridgeRule(f.item)
    const along = Math.abs(dx * Math.cos(angle) - dz * Math.sin(angle))
    const lateral = Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle))
    if (along < 128 + tolerance && lateral < rule.width + tolerance) {
      if (along < rule.reach) reason = 'center'
      else {
        reason = 'rotate'
        next = Math.min(1, next + clamp(along / 90, 0.56, 1.08) * power * rule.turn)
        const a = (next * Math.PI) / 2
        success = bridge.length * Math.cos(a) + bridge.width * Math.sin(a) < rule.gap
      }
    }
  } else if (id === 'cliff') {
    if (Math.abs(dz) < (f.item.variant ? 32 : 46) + tolerance && Math.abs(dx) < 94 + tolerance) {
      if (dx >= (f.item.variant ? -28 : -15)) reason = 'wide'
      else {
        reason = 'push'
        next = Math.min(
          1,
          next +
            clamp(1 - Math.abs(dx + 57) / (f.item.variant ? 58 : 80), 0.4, 1) *
              power *
              (f.item.variant ? 0.55 : 0.73),
        )
        success = next >= 1
      }
    }
  } else if (s.pick === i && s.hit.kind === 'deep') {
    reason = 'dig'
    next = Math.min(1, f.progress + (f.item.variant ? 0.5 : 1))
  }
  if (s.overloaded) {
    next = f.progress
    success = false
    reason = 'miss'
  }
  const moving = next > f.progress
  const dig = !!f.sand && reason === 'dig'
  const load = id === 'bridge' ? bridgeRule(f.item) : undefined
  const delay = load?.delay ?? 0
  const liftEnd = dig ? 88 : 42 + delay
  const rest = f.progress
  const before = r.slots!.map((q) => ({ ...q }))
  const floor = f.sand ? p.y - 19 : reason === 'miss' ? Math.min(1040, p.y + 25) : p.y
  const entryY = s.p.y
  s.attempt = reason
  s.pick = i
  s.p = f.sand ? { ...p, y: entryY } : { ...p }
  s.pz = p.z
  s.simulate = (old) => {
    const t = old.t + 1,
      v: State = { ...old, t }
    const enter = (phase: State['phase']) => {
      v.phase = phase
      v.t = 0
    }
    switch (old.phase) {
      case 'down':
        v.cy = 566 + (floor - 566) * ease(t / 39)
        if (t === 39) enter('close')
        break
      case 'close':
        v.grip = ease(t / 18)
        if (t === 22) enter('lift')
        break
      case 'lift':
        const pull = Math.max(0, t - delay)
        v.cy = floor + (566 - floor) * ease(pull / (liftEnd - delay))
        if (delay && moving) v.cy -= 5 * Math.sin(Math.PI * ease(t / delay))
        v.grip = 1 - ease((pull - 12) / 16)
        if (t === liftEnd) enter('fall')
        break
      case 'fall':
        if (t >= 25) {
          v.outcome = success ? 'escape' : 'miss'
          if (success) v.releasedAtExit = true
          else v.failure = s.overloaded ? 'strain' : moving ? 'contact' : 'miss'
          enter('result')
        }
        break
    }
    const age =
      old.phase === 'down'
        ? -1
        : old.phase === 'close'
          ? t
          : old.phase === 'lift'
            ? 22 + Math.max(0, t - delay)
            : 64 + t
    const u = ease((age - (load ? 22 : 10)) / (load ? 32 : 37)),
      amount = rest + (next - rest) * u
    const lift = moving || reason === 'center' ? Math.sin(Math.PI * ease((age - 20) / 30)) : 0
    const drop = success ? clamp((age - 47) / 32, 0, 1) : 0
    const q = { ...p }
    if (id === 'bridge') {
      const height = load!.rise * Math.min(1.1, power)
      const rebound = Math.max(0, age - 50)
      const bounce =
        moving && !success
          ? height * 0.14 * Math.abs(Math.sin(rebound * 0.4)) * Math.exp(-rebound / 7)
          : 0
      q.y -= lift * height + bounce
      q.a = (dx > 0 ? -1 : 1) * lift * height * 0.003
    }
    if (id === 'cliff') {
      q.x = ledgeStart(f.item) + amount * (ledge.edge - ledgeStart(f.item)) + drop * 122
      q.a = amount * 1.1 + drop * 2
      q.y -= lift * 17
    }
    if (f.sand) {
      if (old.phase === 'down') q.y = entryY + (p.y - entryY) * ease(t / 30)
      if (dig) {
        // One committed grab, one continuous pull. Compress, overcome friction,
        // then release the jaws before the plush settles back a few units.
        const frame = old.phase === 'lift' ? t : old.phase === 'fall' ? liftEnd : 0
        const squeeze = old.phase === 'close' ? ease(t / 20) : old.phase === 'down' ? 0 : 1
        const drawn = ease((frame - 3) / 53)
        const distance = pullHeight(f.item) * (next - rest)
        const tension = 6 * (drawn - ease((frame - 58) / 17))
        const raise = (distance + 4) * drawn + tension - 4 * squeeze
        if (old.phase !== 'down') q.y = p.y - raise
        q.a = 0.045 * Math.sin(Math.PI * drawn)
        v.progress = rest + (next - rest) * drawn
        if (old.phase === 'close') v.cy = floor + 4 * squeeze
        if (old.phase === 'lift') {
          const heldY = floor - (frame <= 58 ? raise : distance + 6)
          v.cy = heldY + (566 - heldY) * ease((frame - 58) / 30)
          v.grip = 1 - ease((frame - 58) / 14)
        }
      }
    } else if (id === 'sand') q.y -= 60 * amount + lift * 46
    q.y += drop * drop * 445
    if (!dig) v.progress = amount
    v.live = before.slice()
    v.live[i] = q
    v.p = q
    v.pz = q.z
    return v
  }
}
