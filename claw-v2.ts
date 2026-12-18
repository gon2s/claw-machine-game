import { v3, extension, finale, floorAt, cloneAt } from './claw-v3.ts'
// Kept out of the original save namespace. The flag belongs to the standalone
// build, not to a query parameter that could reinterpret an old campaign.
import { exhibitAt, setupExhibit, type ExhibitState } from './claw-exhibits.ts'
import { actionFor, type Action } from './claw-impulse.ts'
import { motionFor, motionTime, type Motion } from './claw-motion.ts'
import { pairStart, setupSpecial, special } from './claw-special.ts'
import { bossTrial, crystalGrab, setupTrial, type Trial } from './claw-boss.ts'
import type { Rig, State } from './claw-engine.ts'
import type { Journey } from './claw-journey.ts'
import { mound, clamp, type Slot } from './claw-pile.ts'
export const v2 = v3 || (globalThis as typeof globalThis & { __CLAW_V2__?: boolean }).__CLAW_V2__ === true
// Source numbers are permanent art and species IDs. Campaign numbers are not.
export const stops = [
  1,
  2,
  3,
  6,
  5,
  8,
  10,
  11,
  13,
  14,
  17,
  20,
  21,
  22,
  23,
  24,
  26,
  27,
  28,
  29,
  31,
  32,
  34,
  35,
  37,
  39,
  41,
  42,
  44,
  45,
  46,
  47,
  49,
  50,
  53,
  54,
  55,
  57,
  58,
  60,
  62,
  63,
  64,
  65,
  67,
  68,
  70,
  71,
  73,
  74,
  77,
  78,
  80,
  81,
  82,
  83,
  85,
  86,
  88,
  89,
  ...(v3 ? extension : []),
  91,
  92,
  94,
  95,
  98,
  99,
]
export const sourceStop = (no: number) => (v2 ? (stops[no - 1] ?? no) : no)
export const routeGates = v2 ? [0, 2, 6, 12, 24, 36, 48, finale] : [0, 2, 8, 20, 38, 56, 74, 99]
export const trials = ['wheel', 'wolf', 'cat', 'ultra'] as const
export function trialStart(p: Journey, route: string) {
  const step =
    route === 'cat' ? 11 : route === 'wheel' ? 16 : route === 'wolf' ? 23 : route === 'ultra' ? 44 : 0
  if (!step) return
  Object.assign(p, {
    road: step,
    contract: Math.floor(step / 4),
    done: step % 4,
    paidSteps: step % 4,
    coached: true,
    coins: 200,
    parts: 32,
    gripTrained: step === 44,
    petTickets: step === 44 ? 3 : 0,
    motor: step === 44 ? 7 : step > 12 ? 4 : 0,
    equipment: step > 12 ? 0 : -1,
    levels: [step > 12 ? 1 : 0, 0, 0],
    stageCards: step % 4 ? [9, 7, 10] : [],
    tips: ['cards', 'stack', 'motor', 'magnet', 'pets', 'crown'],
  })
  if (step === 23 || step === 44) {
    p.crew[0] = 1
    p.pets[0] = 1
    p.partner = 0
    p.crowns = 1
  }
}

export const gifts = [
  ['황금 곰', '코인 +60', 1, '#ffcd45'],
  ['태엽 너구리', '부품 +5', 5, '#6ceaff'],
  ['얼음 펭귄', '이번 판 이동 정지', 4, '#97efff'],
  ['번개 병아리', '다음 뽑기 +80g', 0, '#fff29c'],
  ['달빛 여우', '이번 보스 봉인', 6, '#eca8ff'],
] as const
export type Encounter = {
  armor?: import('./claw-armor.ts').Armor
  exhibit?: ExhibitState
  special?: ReturnType<typeof special>
  trial?: Trial
  stage: number
  action?: Action
  motion?: Motion
  rate?: number
  turnStart?: number
  phase: number
  wheel: boolean
  ring?: number[]
  frozen: boolean
  sealed: boolean
  charge: boolean
  shadows?: number[]
  gift?: { index: number; id: number }
  rewind: boolean
  chill: boolean
}
export const blankRun = () => ({
  supportCleared: false,
  armorSide: 0,
  armorHp: [] as number[],
  exhibitProgress: 0,
  sandSpot: null as { x: number; z: number } | null,
  turn: 0,
  lastCarrier: -1,
  rune: 0,
  phase: 0,
  taken: 0,
  frozen: false,
  charge: false,
  sealed: false,
  rewound: false,
  banished: 0,
  wolfLane: -1,
  slot: -1,
})
export function resetStep(p: Journey) {
  p.run.supportCleared = false
  p.run.armorSide = 0
  p.run.armorHp = []
  p.run.exhibitProgress = 0
  p.run.sandSpot = null
  p.run.turn = 0
  p.run.slot = -1
  p.run.lastCarrier = -1
  p.run.rune = 0
  p.run.phase = 0
  p.run.banished = 0
  p.run.wolfLane = -1
  p.run.frozen = false
  p.run.charge = false
}
export const wolf = (r?: Rig) =>
  v3 ? r?.event?.shadows !== undefined : r?.event?.stage === 6 && r.bossIndex !== undefined
// Use the same clues for practice, the main route and retries after a decoy disappears.
export function wolfHint(e: Encounter, overhead = false) {
  if (v3) return e.shadows?.length ? '분신은 들어 올리면 터져! 본체를 찾아봐' : '남은 본체를 구출해!'
  if (e.shadows?.length)
    return overhead ? '발 아래 그림자로 앞뒤를 맞춰 봐!' : '금빛 눈과 그림자가 있는 본체를 뽑아!'
  if (e.phase === 0)
    return e.sealed ? '분신 봉인! 왕관 늑대를 뽑아!' : '분신이 사라졌어! 왕관 늑대를 뽑아!'
  if (e.phase === 1)
    return e.sealed || e.chill || e.frozen
      ? '정지한 늑대를 한 번 더 뽑아!'
      : '왕관 늑대가 집게 아래로 오면 뽑아!'
  return '마지막 한 번! 왕관 늑대를 뽑아!'
}
export const isGift = (s: State) => s.rig?.event?.gift?.index === s.pick
export const phaseWin = (s: State) =>
  !v3 && wolf(s.rig) && s.rig!.event!.phase < 2 && s.pick === s.rig!.bossIndex
export const liftedSupport = (s: State) => !!s.rig?.reinforcement && s.pick === s.rig.cover
export const diversion = (s: State) =>
  s.outcome === 'escape' &&
  (liftedSupport(s) || crystalGrab(s) || isGift(s) || phaseWin(s) || pairStart(s))
export const rotating = (stage: number, done: number) =>
  v3 ? floorAt(stage, done) === 'wheel' : (stage % 6 === 5 && done !== 0) || stage === 5
export function encounterName(stage: number) {
  if (stage === finale) return '마지막 관문 · 이중 봉인'
  const trial = bossTrial(stage)
  if (trial) return trial[1]
  if (stage === 6) return '그림자 늑대 · 분신의 밤'
  if (stage === 3) return '줄무늬 고양이 · 숨바꼭질'
  if (stage === 5) return '태엽 회전판'
  if (stage % 6 === 0) return '구역 보스'
  if (stage % 6 === 3) return '중간 보스'
  return ''
}
// Surface movement only runs before dropping. The physics engine then takes
// over at the actual position, including the depth component of the orbit.
export function orbit(p: Slot, angle: number) {
  const x = p.x - 312,
    z = p.z + 143,
    cs = Math.cos(angle),
    sn = Math.sin(angle)
  const dx = x * cs - z * sn,
    dz = x * sn + z * cs
  const u = v3 ? 312 + dx : clamp(312 + dx, 128, 495),
    w = v3 ? -143 + dz : clamp(-143 + dz, -311, 38)
  return { ...p, x: u, z: w, y: p.y + mound(u, w) - mound(p.x, p.z), a: p.a + angle * 0.15 }
}
export function setupEvent(p: Journey, r: Rig, stage: number) {
  const boss = r.bossIndex !== undefined,
    mark = r.bonus!,
    run = p.run
  const motion = motionFor(stage, p.done)
  const wheel =
    motion === 'double' ||
    (rotating(stage, p.done) && r.giant === undefined && r.cover === undefined && !r.belt)
  const e: Encounter = {
    stage,
    phase: run.phase,
    wheel,
    motion,
    action: boss ? actionFor(stage) : undefined,
    charge: run.charge,
    frozen: run.frozen,
    chill: p.stageCards.includes(14),
    sealed: !v3 && boss && run.sealed,
    rewind: p.stageCards.includes(16) && !run.rewound,
  }
  r.event = e
  const slots = r.slots!,
    weights = r.weights!,
    boxed = r.boxed!
  if (e.charge) r.capacity! += 80
  if (p.stageCards.includes(17)) weights.forEach((w, i) => (weights[i] = Math.round(w * 0.8)))
  const exhibit = exhibitAt(stage, p.done)
  if (exhibit) {
    setupExhibit(p, r, exhibit)
    return
  }
  if (e.action) {
    r.patrol = r.sweep = false
    r.sway = r.barrier = 0
    r.prior = []
    boxed[mark] = false
    if (!r.resumed) slots[mark] = { ...slots[mark], a: 0 }
  }
  if (motion) {
    // The saved landing already includes the turntable's travel. Only the
    // cabinet needs its absolute angle restored when the next heart starts.
    e.turnStart = Number.isFinite(run.turn) && run.turn >= 0 ? run.turn : 0
    e.rate =
      (v3 ? 0.72 + (0.36 * stage) / 84 : 1) *
      (r.brake ? 0.65 : 1) *
      (r.pace ?? (r.kit?.slow ? 0.82 : 1) * (p.stageCards.includes(12) ? 0.75 : 1)) *
      (p.stageCards.includes(7) ? 0.72 : 1)
    r.patrol = r.sweep = false
    r.sway = r.barrier = 0
    r.prior = []
    r.trait = undefined
  } else if (!boss) setupSpecial(p, r)
  if (v3 && (wheel || e.special || r.belt || (boss && stage >= 11))) {
    r.patrol = r.sweep = false
    r.prior = []
    r.barrier = 0
  }
  if (wheel) {
    // Only the marked slot can win a wheel round. A gift can still freeze it.
    if (v3) {
      if (!boss) r.order = 'exact'
      r.sidePicks = 0
    }
    // Eight prizes ride the rim. The hub and right shelf hold decoys.
    const track = [mark, ...Array.from({ length: 14 }, (_, i) => i).filter((i) => i !== mark)]
    e.ring = track.slice(0, 8)
    if (!r.resumed && !p.heartsSpent) {
      track.forEach((index, j) => {
        const a = (j * Math.PI) / 4 + stage * 0.47 + p.done
        const x = j < 8 ? 312 + 155 * Math.cos(a) : j === 8 ? 312 : j < 12 ? 550 : 664
        const z =
          j < 8
            ? -143 + 155 * Math.sin(a)
            : j === 8
              ? -143
              : j < 12
                ? -304 + (j - 9) * 102
                : -275 + (j - 12) * 112
        slots[index] = { x, z, y: mound(x, z), a: Math.sin(a) * 0.45 }
      })
    }
    // Once physics has moved the pile, the landing determines which objects
    // ride the disk. Never clamp an off-disk prize back onto its old orbit.
    if (v3 && (r.resumed || p.heartsSpent)) {
      e.ring = track.filter((j) => {
        const pos = slots[j]
        return Math.hypot(pos.x - 312, pos.z + 143) <= 180
      })
    }
    if (r.brake) r.speed *= 0.65
    if (p.stageCards.includes(7)) r.speed *= 0.5
    r.sway = 0
  }
  if (wheel || r.belt) r.speed *= v3 ? 0.52 + stage * 0.004 : 0.75
  if (boss) {
    setupTrial(p, r)
    // A successful grab of a decoy must never finish the contract.
    r.sidePicks = r.covers?.length ?? 0
    if (stage === 3 && r.cover === undefined) r.sway = 24
  }
  const clone = cloneAt(stage, p.done)
  if ((boss && stage === 6) || clone) {
    if (clone) {
      r.order = 'exact'
      r.sidePicks = 0
    }
    r.patrol = false
    r.barrier = 0
    r.sweep = false
    r.trait = undefined
    r.sway = run.phase === 1 ? (p.stageCards.includes(7) ? 16 : 32) : 0
    r.speed = run.phase === 1 ? (v3 ? 1.55 * (r.pace ?? 1) : p.stageCards.includes(12) ? 1.12 : 1.55) : 1
    const decoys = [(mark + 4) % 14, (mark + 9) % 14]
    const group = [mark, ...decoys]
    if (v3) {
      if (![0, 1, 2].includes(run.wolfLane)) run.wolfLane = Math.floor(Math.random() * 3)
      r.sway = 0
      boxed[mark] = false
    }
    // Preserve a settled pile, including previously exposed decoys.
    if (!r.resumed) {
      let j = 0
      for (let i = 0; i < 14; i++) {
        const k = group.indexOf(i)
        let x, z
        if (k >= 0) {
          const lane = (k + (v3 ? run.wolfLane : 1 + run.phase + p.stageFailures)) % 3
          x = 210 + lane * 177
          z = clone?.depths[lane] ?? -152
        } else {
          x = j < 6 ? 145 + j * 103 : 139 + (j - 6) * 84
          z = j < 6 ? -290 : 1
          j++
        }
        slots[i] = { x, z, y: mound(x, z), a: k >= 0 ? 0 : Math.sin(i) * 0.4 }
      }
    }
    if (!clone) for (let i = 0; i < 14; i++) if (r.toys[i] === 7 && i !== mark) r.toys[i] = i % 3
    if ((v3 || run.phase === 0) && !e.sealed) {
      e.shadows = decoys.filter((i) => !(run.banished & (1 << i)))
      for (const i of e.shadows) {
        r.toys[i] = r.toys[mark]
        weights[i] = weights[mark]
        boxed[i] = false
      }
    }
  }
  if (e.chill || e.frozen) {
    r.sway = 0
    if (r.belt) r.brake = true
  }
  if (e.frozen || e.sealed) {
    r.sway = 0
    r.patrol = false
    r.barrier = 0
    r.sweep = false
    r.trait = undefined
    r.slick = false
  }
  // Optional prizes never replace the primary target, an order duplicate or
  // a cover. Only the first rescue per step can pay, even after restarting.
  const which =
    stage === 2
      ? [0, 1, 3, -1]
      : stage === 3
        ? [1, 2, -1, -1]
        : stage === 4
          ? [3, -1, 1, -1]
          : stage === 5
            ? [2, 0, 1, -1]
            : stage === 6
              ? [1, 3, 4, -1]
              : [(stage + 1) % 4, -1, stage % 6 === 0 ? 4 : 2, -1]
  // Do not offer a one-round freeze on a floor that is already stopped.
  const id = e.chill && which[p.done] === 2 ? 1 : which[p.done]
  if (
    e.special ||
    (v3 && ![21, 22, 32, 41, 51].includes(10 * stage + p.done + 1)) ||
    stage < 2 ||
    boss ||
    id < 0 ||
    run.taken & (1 << p.done) ||
    r.giant !== undefined ||
    r.parcel !== undefined ||
    r.belt
  )
    return
  const index =
    run.slot >= 0 && run.slot < slots.length && run.slot !== mark
      ? run.slot
      : slots
          .map((_, i) => i)
          .filter((i) => i !== mark && r.toys[i] !== r.toys[mark] && i !== r.parcel)
          .sort((a, b) => Math.abs(slots[b].x - slots[mark].x) - Math.abs(slots[a].x - slots[mark].x))[0]
  if (index === undefined) return
  e.gift = { index, id }
  r.toys[index] = gifts[id][2]
  boxed[index] = false
  weights[index] = Math.min(weights[index], r.capacity!)
}
export function eventOutcome(p: Journey, s: State) {
  const e = s.rig!.event!
  if (e.exhibit?.sand) {
    const { x, z } = e.exhibit.sand
    p.run.sandSpot = { x, z }
  }
  if (e.exhibit && s.progress !== undefined) p.run.exhibitProgress = s.progress
  if (e.motion) p.run.turn = (e.turnStart ?? 0) + motionTime(s.rig!, s.ticks)
  if (e.trial?.carrier !== undefined) p.run.slot = e.trial.carrier
  if (e.gift) p.run.slot = e.gift.index
  if (e.charge) p.run.charge = false
  if (s.outcome !== 'escape') {
    if ((v3 ? !!s.decoyPop : s.failure === 'wrong') && e.shadows?.includes(s.pick))
      p.run.banished |= 1 << s.pick
    if (e.rewind) {
      p.run.rewound = true
      p.heartsSpent = Math.max(0, p.heartsSpent - 1)
    }
    return false
  }
  if (liftedSupport(s)) {
    p.run.supportCleared = true
    return true
  }
  if (crystalGrab(s)) {
    p.run.rune++
    p.run.lastCarrier = s.pick
    p.run.slot = -1
    return true
  }
  if (pairStart(s)) {
    p.run.slot = s.pick
    return true
  }
  if (isGift(s)) {
    const id = e.gift!.id
    p.run.taken |= 1 << p.done
    if (id === 0) p.coins += 60
    if (id === 1) p.parts += 5
    if (id === 2) p.run.frozen = true
    if (id === 3) p.run.charge = true
    if (!v3 && id === 4) p.run.sealed = true
    return true
  }
  if (phaseWin(s)) {
    p.run.phase++
    p.binDistrict = -1
    return true
  }
  return false
}
