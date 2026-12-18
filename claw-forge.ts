import { routeGates } from './claw-v2.ts'
import { regionLength } from './claw-arcade.ts'
import type { Journey } from './claw-journey.ts'
import type { Rig, State } from './claw-engine.ts'
import { draftPool } from './claw-nightline.ts'
import { stageKing, lastDragon } from './claw-creatures.ts'
export const plans = ['좁은 자석', '완충 롤러', '분리 스프링', '저속 기어']
export const jobs = [
  '보스 상자 구출',
  '컨베이어 보스 구출',
  '위 인형 2개 연속 구출',
  '파워 그립으로 보스 구출',
]
export const rates = [
  [60, 80, 100],
  [35, 50, 65, 80, 100],
  [20, 35, 50, 65, 80, 100],
]
export const ranks = 'CBAS'
export function newForge() {
  return {
    legacy: 0,
    tickets: 0,
    ride: -1,
    deck: [] as number[],
    cores: 0,
    plans: 0,
    active: -1,
    tiers: [0, 0, 0, 0],
    fails: [0, 0, 0, 0],
    chain: 0,
    records: {} as Record<number, number>,
  }
}
export type Forge = ReturnType<typeof newForge>
export function loadForge(save: Forge | undefined, contract: number) {
  const f = newForge()
  const n = (x: number, max = 1e8) => (Number.isSafeInteger(x) && x >= 0 ? Math.min(x, max) : 0)
  if (!save) {
    if (contract >= 8) {
      // A player who has already left the factory cannot revisit a belt until the next lap.
      if (contract >= 9) f.plans |= 2
      f.tickets = Math.min(3, 1 + Math.floor((contract - 8) / 4))
      f.cores =
        3 +
        (contract - 8) +
        2 *
          (7 * Math.floor(contract / routeGates[routeGates.length - 1]) +
            routeGates.slice(1).filter((g) => contract % routeGates[routeGates.length - 1] >= g).length -
            2)
    }
    return f
  }
  f.legacy = n(save.legacy, 3)
  f.tickets = n(save.tickets, 3)
  f.cores = n(save.cores)
  f.plans = n(save.plans, 15)
  if (
    save.ride === contract &&
    Array.isArray(save.deck) &&
    save.deck.length <= 2 &&
    save.deck.every((id) => draftPool.includes(id)) &&
    new Set(save.deck).size === save.deck.length
  ) {
    f.ride = contract
    f.deck = save.deck.slice()
  }
  f.active =
    Number.isInteger(save.active) && save.active >= 0 && save.active < 4 && f.plans & (1 << save.active)
      ? save.active
      : -1
  f.chain = n(save.chain, 2)
  for (let i = 0; i < 4; i++) {
    const tier = (f.tiers[i] = n(save.tiers?.[i], 3))
    f.fails[i] = n(save.fails?.[i], (rates[tier]?.length ?? 1) - 1)
  }
  for (let i = 1; i <= 99; i++) if (n(save.records?.[i])) f.records[i] = n(save.records[i])
  return f
}
export function express(p: Journey, exhausted: boolean) {
  const f = p.forge,
    stage = (p.contract % routeGates[routeGates.length - 1]) + 1
  if (
    p.trip !== 'road' ||
    p.inFlight ||
    p.offers.length ||
    p.contract < 15 ||
    stage === 16 ||
    (stage - 1) % regionLength === 0
  )
    return false
  if (f.ride === p.contract && f.deck.length === 2) return exhausted || (!p.done && !p.spent)
  return f.tickets > 0 && !p.done && !p.spent && !p.paidSteps && !p.stageFailures
}
export function level(p: Journey, i: number) {
  return i === 3 ? p.motor : p.levels[i]
}
export const forgeReady = (p: Journey) => p.contract >= 27 || p.priorForge
export function installable(p: Journey, i: number) {
  return (
    i >= 0 && i < 4 && forgeReady(p) && !!(p.forge.plans & (1 << i)) && level(p, i) >= (i === 3 ? 5 : 3)
  )
}
// Promotion still opens at the original unlock level, even after further training.
export const promotionLevel = (i: number) => (i === 3 ? 20 : 5)
export function promotion(p: Journey, i: number) {
  const f = p.forge,
    tier = f.tiers[i],
    table = rates[tier],
    tries = f.fails[i]
  const cores = tier + 1,
    parts = 10 + 5 * tier
  return {
    cores,
    parts,
    rate: table?.[tries] ?? 0,
    left: (table?.length ?? 0) - tries,
    ready:
      !!table &&
      installable(p, i) &&
      level(p, i) >= promotionLevel(i) &&
      f.cores >= cores &&
      p.parts >= parts,
  }
}
export function forgeAction(p: Journey, i: number, upgrade: boolean, random = Math.random) {
  if (p.inFlight || !Number.isInteger(i) || !installable(p, i)) return false
  const f = p.forge
  if (!upgrade) {
    if (f.active === i && (i === 3 || p.equipment === i)) f.active = -1
    else {
      f.active = i
      if (i !== 3) p.equipment = i
    }
    return true
  }
  const a = promotion(p, i)
  if (!a.ready) return false
  f.cores -= a.cores
  p.parts -= a.parts
  if (random() * 100 < a.rate) {
    f.tiers[i]++
    f.fails[i] = 0
  } else f.fails[i]++
  return true
}
export function modStats(i: number, t: number) {
  return [
    ['상자 허용 거리 +' + [8, 12, 12, 16][t] + 'mm', '봉제 자석 효과 −' + (t >= 2 ? 25 : 50) + '%'],
    ['집게 이동 지연 −' + [35, 50, 50, 65][t] + '%', '인형 감속 효과 −' + (t >= 2 ? 25 : 50) + '%'],
    [
      '첫 덮개 주변 ' + [2, 3, 3, 4][t] + '개 밀기',
      t >= 2 ? '보스전 추가 부품 절반' : '보스전 추가 부품 포기',
    ],
    [
      '상승 하중 +' + (t ? 35 : 25) + 'g' + (t === 3 ? ' · 운반 첫 0.5초 유지' : ''),
      '상승 시간 +' + (t >= 2 ? '0.2' : '0.35') + '초',
    ],
  ][i]
}
export function assignJob(p: Journey, r: Rig) {
  if (!forgeReady(p) || r.bossIndex === undefined) return -1
  const f = p.forge,
    can = [r.boxed?.[r.bossIndex], r.belt, (r.covers?.length ?? 0) + p.removedLayers >= 2, true]
  return [1, 2, 0, 3].find((i) => can[i] && !(f.plans & (1 << i))) ?? -1
}
export function fit(r: Rig, i: number, t: number) {
  const base = { speed: r.speed, reach: r.reach, boxReach: r.boxReach ?? 0 }
  r.mod = i
  r.tier = t
  const loss = t >= 2 ? 0.25 : 0.5
  if (i === 0) {
    const penalty = 4 * (r.gearLevel ?? 0) * loss
    r.reach = Math.max(0, base.reach - penalty)
    r.boxReach = base.boxReach + penalty + [8, 12, 12, 16][t]
  }
  if (i === 1) {
    const slow = 0.08 * (r.gearLevel ?? 0)
    r.speed = (base.speed * (1 - slow * (1 - loss))) / (1 - slow)
  }
  return r
}
export function configure(p: Journey, r: Rig) {
  const f = p.forge
  const i = f.active === 3 || p.equipment === f.active ? f.active : -1
  r.gearLevel = p.levels[p.equipment] ?? 0
  r.job = assignJob(p, r)
  r.freshCover = r.cover !== undefined && !p.removedLayers
  r.rex = r.freshCover && p.partner === stageKing(20) && !!p.royalBook[p.partner] && !(p.stageUses & 32)
  r.dragon = p.loops > 0 && p.partner === lastDragon && !!p.royalBook[p.partner] && !(p.stageUses & 64)
  fit(r, installable(p, i) ? i : -1, f.tiers[i] ?? 0)
}
export function settleJob(p: Journey, s: State, win: boolean, notes: string[]) {
  const r = s.rig!,
    f = p.forge
  if (s.roar) p.stageUses |= 32
  if (s.wings) p.stageUses |= 64
  if (r.bossIndex === undefined) return
  f.chain = win && s.pick === r.cover ? f.chain + 1 : 0
  const i = r.job ?? -1
  const boss = win && r.bossIndex === s.pick
  if (i >= 0 && !(f.plans & (1 << i)) && [boss, boss, f.chain >= 2, boss && s.powered][i]) {
    f.plans |= 1 << i
    notes.push(plans[i] + ' 도면 획득')
  }
}
export function awardBoss(p: Journey, notes: string[], region: boolean) {
  const f = p.forge
  f.chain = 0
  f.ride = -1
  f.deck = []
  if (p.contract < 15) return
  if ((p.contract - 15) % 4 === 0 && f.tickets < 3) {
    f.tickets++
    notes.push('급행권 +1')
  }
  if (!forgeReady(p)) return
  // Conveyor crowns precede the workshop expansion. Issue its plan now
  // so missing that crown's job cannot lock the record machine for a full lap.
  const opened = p.contract === 27 && !p.priorForge
  if (opened && !(f.plans & 2)) {
    f.plans |= 2
    notes.push(plans[1] + ' 도면 획득')
  }
  const cores = opened || region ? 3 : 1
  f.cores += cores
  notes.push('정밀 코어 +' + cores)
}
