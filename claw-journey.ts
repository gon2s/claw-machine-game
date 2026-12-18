import { armorCount, equipArmor } from './claw-armor.ts'
import { v3, newStops, floorAt, callStages, cloneAt } from './claw-v3.ts'
import { exhibitAt, exhibitToy, extraPull } from './claw-exhibits.ts'
import { actionFor } from './claw-impulse.ts'
import { crystalCount } from './claw-boss.ts'
import { special, pairStart } from './claw-special.ts'
import {
  newForge,
  loadForge,
  express,
  configure,
  settleJob,
  awardBoss,
  forgeAction,
} from './claw-forge.ts'
import {
  buddyRole,
  buddyIds,
  natives,
  nativeOf,
  stageKing,
  kingStage as artStage,
  lastDragon,
} from './claw-creatures.ts'
import { formTitles, formMask } from './claw-costumes.ts'
import { restoreTicket, ticketsEarned } from './claw-bonus.ts'
import { machine, paints, prizes, dailyLimit, regionLength } from './claw-arcade.ts'
import {
  cardLoad,
  deal,
  draftPool,
  openingHand,
  cleaner,
  restoreOffers,
  passes,
  drawGrade,
  gradeWeight,
  towerGrade,
} from './claw-nightline.ts'
import { spreadStacks, coveredSlots, pack, refillBox, random as seeded, type Ball } from './claw-pile.ts'
import {
  ready,
  prize,
  slot,
  liftReading,
  powerGain,
  type Slot,
  type Rig,
  type State,
} from './claw-engine.ts'

export const names = [
  '햇살 병아리',
  '졸린 곰',
  '줄무늬 고양이',
  '연못 개구리',
  '황제 펭귄',
  '정비사 너구리',
  '서리꼬리 여우',
  '그림자 늑대',
  ...natives.map((n) => n.name),
]
export { formTitles } from './claw-costumes.ts'
const species = ['병아리', '곰', '고양이', '개구리', '펭귄', '너구리', '여우', '개구리']
export function toyName(id: number, form = 0) {
  if (!form || id >= 8) return names[id]
  const title = form === 3 && id === 7 ? '별빛' : formTitles[form]
  return title + ' ' + (id === 7 && form !== 3 ? '별 개구리' : species[id])
}
// Older collected costumes remain selectable in the companion room only.
export const stations = [
  '야간 승강장',
  '시간 계곡',
  '빙하기',
  '극광 설원',
  '빙하 해안',
  '심해 왕국',
  '궤도 기지',
  '은하 중심',
  '황혼 숲',
  '망령 성채',
  ...(v3 ? newStops : []),
  '용의 왕국',
]
export const modules = ['자석', '롤러', '스프링']
export const mods = ['집게의 성공 범위 확대', '이동 속도를 늦춰 정밀 조작', '성공 보상에 부품 추가']
export const cars = ['오락실', '정비소', '연구소', '창고', '숙소', '전시관', '제작소', '탐험칸']
export const carSkills = [
  '손님 수익 발생',
  '개조 비용 20% 절약',
  '인형 이동 폭 25% 감소',
  '오프라인 수익 8시간 보관',
  '펫 효과 강화',
  '수집 종류마다 분당 1코인',
  '개조할 때마다 15코인 회수',
  '스테이지 완료 시 부품 5개 추가',
]
export const perks = [
  '자석 고리',
  '시간 왜곡',
  '정밀 집게',
  '보험 솜',
  '황금 단추',
  '부품 자석',
  '안정 장치',
  '여분의 목숨',
]
export const perkSkills = [
  '중심에서 4mm 더 벗어나도 깊게 잡아요',
  '인형 속도 15% 감소',
  '중심에서 9mm 더 벗어나도 깊게 잡아요',
  '낙하 1회 방어',
  '층마다 코인 +20개',
  '층마다 부품 +2개',
  '인형 이동 폭 40% 감소',
  '실패 1회 방어',
]
// Fixed equipment milestones, also used to migrate older saves.
import {
  diversion,
  blankRun,
  resetStep,
  setupEvent,
  eventOutcome,
  v2,
  sourceStop,
  stops,
  routeGates,
} from './claw-v2.ts'
export const gates = routeGates
export const regions = stations.map((name, area) => ({
  name,
  area,
  number: String(area + 1).padStart(2, '0'),
  first: area * regionLength + 1,
  last: (area + 1) * regionLength,
}))
export const upgrades = [
  '자석 팁 · 허용 거리 +4mm',
  '고무 패드 · 미끄럼 20% 감소',
  '안정기 · 흔들림 25% 감소',
  '회수기 · 구출 부품 +1',
  '왕관 팁 · 보스 하중 +40g',
  '황금 기어 · 구출 코인 +15',
  '용의 심장 · 구출 부품 +2',
]
export const evolution = (p: Journey) => gates.slice(1).filter((g) => p.contract >= g).length
export const routeLength = stations.length * regionLength
export const stepsPerStage = 4
export type Board = { name: string; code: string; plays: number; wins: number; best: number }
export type Trip = 'road' | 'tower' | 'test' | 'visit'
// Rank is derived from successful route plays, never clicks, elapsed time or spending.
// Each rank introduces one primary action. The previous build's thresholds are only
// used during migration, so returning players keep features they could already use.
export const ranks = [
  { wins: 0, key: 'play', title: '인형뽑기', tab: -1, legacy: 0, guide: '' },
  {
    wins: 12,
    key: 'gear',
    title: '정비소',
    tab: 0,
    legacy: 2,
    guide: '부품 4개로 자석을 달면 조준이 쉬워져요.',
  },
  {
    wins: 20,
    key: 'buddy',
    title: '펫',
    tab: 5,
    legacy: 2,
    guide: '펫은 한 마리만 선택해요. 해제할 때까지 효과가 이어져요. 일부 왕관 인형은 구출하면 펫이 돼요.',
  },
  {
    wins: 52,
    key: 'evolve',
    title: '펫 고급 강화',
    tab: 5,
    legacy: 2,
    guide: '부품으로 펫을 5레벨까지 강화할 수 있어요. 뽑기 펫은 같은 펫도 필요해요.',
  },
  {
    wins: 68,
    key: 'train',
    title: '구조 열차',
    tab: 1,
    legacy: 4,
    guide: '오락실을 무료로 연결해 보세요. 게임을 꺼도 코인이 쌓여요.',
  },
  {
    wins: 69,
    key: 'visit',
    title: '친구 기계',
    tab: 3,
    legacy: 6,
    guide: '코드가 없으면 연습 기계로 시작하세요.',
  },
  {
    wins: 76,
    key: 'order',
    title: '승객 요청',
    tab: 1,
    legacy: 4,
    guide: '목표 인형을 구하면 10코인, 세 번 구할 때마다 부품 5개를 더 받아요.',
  },
  {
    wins: 82,
    key: 'test',
    title: '기계 제작',
    tab: 2,
    legacy: 6,
    guide: '인형과 배치를 정하고 구출에 성공하면 공유할 수 있어요.',
  },
  {
    wins: 102,
    key: 'tower',
    title: '무한 타워',
    tab: 3,
    legacy: 9,
    guide: '10층마다 특수 기계 · 장비와 펫은 적용되지 않아요.',
  },
  {
    wins: 122,
    key: 'lab',
    title: '연구소',
    tab: 1,
    legacy: 4,
    guide: '연구소를 연결하면 인형의 이동 폭이 줄어요.',
  },
  {
    wins: 147,
    key: 'storage',
    title: '창고',
    tab: 1,
    legacy: 4,
    guide: '창고를 연결하면 자리를 비운 동안 최대 8시간까지 수익이 쌓여요.',
  },
  {
    wins: 177,
    key: 'lounge',
    title: '숙소',
    tab: 1,
    legacy: 4,
    guide: '숙소를 연결하면 선택한 펫의 효과가 커져요.',
  },
  {
    wins: 212,
    key: 'gallery',
    title: '전시관',
    tab: 1,
    legacy: 4,
    guide: '전시관을 연결하면 모은 인형 종류가 많을수록 수익이 늘어요.',
  },
  {
    wins: 247,
    key: 'shop',
    title: '제작소',
    tab: 1,
    legacy: 4,
    guide: '제작소를 연결하면 장비를 개조할 때마다 코인을 돌려받아요.',
  },
  {
    wins: 287,
    key: 'expedition',
    title: '탐험칸',
    tab: 1,
    legacy: 4,
    guide: '탐험칸을 연결하면 스테이지를 끝낼 때마다 부품 5개를 더 받아요.',
  },
] as const
type Feature = (typeof ranks)[number]['key']
export const carKeys: Feature[] = [
  'train',
  'order',
  'lab',
  'storage',
  'lounge',
  'gallery',
  'shop',
  'expedition',
]
export const modKeys: Feature[] = ['gear', 'buddy', 'evolve']
export const tabKeys: Feature[] = ['gear', 'train', 'test', 'visit', 'play', 'buddy']
export const tabOpen = (p: Journey, tab: number) =>
  (tab === 5 && p.priorPetBook) || available(p, tabKeys[tab])
export const available = (p: Journey, key: Feature) =>
  ranks.some((r) => r.key === key && (p.road >= r.wins || p.retained.includes(key)))
// The challenge hub and its editor are parked. Preserve their rank thresholds for weight and old saves.
export const campaignTab = (tab: number) => tab !== 2 && tab !== 3
export function progress(p: Journey, campaignOnly = false) {
  const level = ranks.filter((r) => p.road >= r.wins).length
  const current = ranks[level - 1]
  const next = ranks.find((r) => (!campaignOnly || campaignTab(r.tab)) && !available(p, r.key))
  return {
    level,
    current,
    next,
    remaining: next ? next.wins - p.road : 0,
    percent: next ? (100 * (p.road - current.wins)) / (next.wins - current.wins) : 100,
  }
}
export const campaignProgress = (p: Journey) => progress(p, true)
export function latest(p: Journey, tab?: number) {
  return [...ranks]
    .reverse()
    .find(
      (r) =>
        r.tab >= 0 &&
        (tab === undefined || r.tab === tab) &&
        available(p, r.key) &&
        !p.seen.includes(r.key),
    )
}
const crownEffects = [
  '첫 별 구출 뒤 다음 인형에도 별',
  '파워 그립 구출 · 코인 +20',
  '덮개 구출 · 하트 +1',
  '정밀 구출 · 코인 +20',
  '인형 흔들림 20% 추가 감소',
  '보스 구출 · 부품 +3',
  '상자 옆 미끄럼 1회 방지',
  v2 ? '회전 속도 −35% · 뽑을 때 벨트 정지' : '16~20스테이지 · 집게가 내려갈 때 벨트 정지',
]
export const royalSkills = names.map((_, i) => crownEffects[buddyRole(i)])
royalSkills[stageKing(20)] = '첫 덮개를 들면 포효로 주변 인형 2개 밀기'
royalSkills[lastDragon] = '2회차 보스 · 1~40g 초과 시 첫 상승 +40g'
export function bossParts(p: Journey) {
  const stage = stageNo(p)
  const bonus = stage < 3 ? 0 : stage === 3 ? 3 : stage === 4 ? 5 : stage <= 6 ? 7 : stage === 7 ? 9 : 12
  return bonus + (royalActive(p, 5) ? 3 : 0)
}
export const royalActive = (p: Journey, id: number) =>
  buddyRole(p.partner) === id && crowned(p, p.partner)
export const onceFlags = { refund: 4, fox: 8, star: 16 }
type Landing = {
  key: string
  slots: Slot[]
  toys: number[]
  bonus?: number
  rotations?: Rig['rotations']
}
function landingKey(p: Journey) {
  return p.trip === 'tower' ? 'tower:' + p.floor : p.contract + ':' + p.done
}
function validLanding(value: Landing) {
  return (
    typeof value?.key === 'string' &&
    (value.bonus === undefined ||
      (Number.isInteger(value.bonus) && value.bonus >= 0 && value.bonus < 14)) &&
    Array.isArray(value.slots) &&
    value.slots.length === 14 &&
    value.slots.every((v) => v && [v.x, v.y, v.z, v.a].every(Number.isFinite)) &&
    Array.isArray(value.toys) &&
    value.toys.length === 14 &&
    value.toys.every((id) => Number.isInteger(id) && id >= 0 && id < names.length) &&
    (!value.rotations ||
      (Array.isArray(value.rotations) &&
        value.rotations.length === 14 &&
        value.rotations.every(
          (q) => q == null || (Array.isArray(q) && q.length === 4 && q.every(Number.isFinite)),
        )))
  )
}
function rememberLanding(p: Journey, s: State) {
  const r = s.rig!
  if (s.outcome === 'escape' || !s.live || !r.slots) delete p.landings[p.trip]
  else
    p.landings[p.trip] = {
      key: landingKey(p),
      slots: s.live.map(({ x, y, z, a }) => ({ x, y, z, a })),
      toys: r.toys.map((id, i) => (s.decoyPop && i === s.pick ? r.toys[s.decoyPop.copy] : id)),
      bonus: r.bonus,
      rotations: s.cartonRotations,
    }
}
function resumePile(p: Journey, rig: Rig) {
  const saved = p.landings[p.trip]
  if (!saved || saved.key !== landingKey(p)) return rig
  // Apply last, after special cabinets, stacked covers and prize selection.
  return {
    ...rig,
    resumed: true,
    slots: saved.slots.map((v) => ({ ...v })),
    // Old 39-4 saves seated a whale here. Keep the landing and update the crown only.
    toys: saved.toys.map((id, i) =>
      v2 && p.trip !== 'tower' && stageNo(p) === 39 && rig.bossIndex === i ? rig.toys[i] : id,
    ),
    rotations: saved.rotations,
  }
}
export function fresh(now = Date.now()) {
  return {
    version: 2,
    run: blankRun(),
    forge: newForge(),
    retained: [] as Feature[],
    legacyBuddies: [] as number[],
    deliveries: 0,
    direct: true,
    coins: 0,
    parts: 0,
    wins: 0,
    attempts: 0,
    road: 0,
    stageVersion: 1,
    bonusGames: restoreTicket(undefined, 0),
    bonusDecks: {} as Record<number, number[]>,
    bonusStep: -1,
    paint: 0,
    claimed: 0,
    rewardDay: rewardDate(Date.now()),
    dailyMs: 0,
    paintMask: 0,
    redraws: 0,
    redrawCost: 0,
    challenge: { centres: 0, stars: 0, kinds: 0, run: 0, best: 0 },
    firstSessionMs: 0,
    sessionKey: '',
    lastActivity: 0,
    sessionOver: false,
    support: 0,
    uncovered: false,
    removedLayers: 0,
    logbook: [] as { buddy: number; cards: number[]; boxed: boolean; boss: boolean; win: boolean }[],
    inFlight: false,
    spent: 0,
    paidSteps: 0,
    stageFailures: 0,
    stageUses: 0,
    paidSupport: 0,
    restarts: 0,
    heartsSpent: 0,
    contract: 0,
    done: 0,
    escapes: 0,
    fleet: 0,
    last: now,
    bank: 0,
    formBook: names.map(() => 1),
    outfit: names.map(() => 0),
    crew: names.map(() => 0),
    pets: names.map(() => 0),
    petTickets: 0,
    crowns: 0,
    royalBook: names.map(() => false),
    partner: -1,
    evolved: names.map(() => false),
    crewLevels: names.map(() => 1),
    levels: [0, 0, 0],
    equipment: -1,
    motor: 0,
    design: '011200',
    proof: 0,
    proofX: 0,
    proofZ: 0,
    bin: [] as (Slot & { id: number })[],
    landings: {} as Partial<Record<Trip, Landing>>,
    binDistrict: -1,
    pileVersion: 1,
    legacyStack: -1,
    bumpers: [] as Ball[],
    stars: 0,
    fever: 0,
    started: false,
    coached: false,
    progression: 4,
    priorCrew: false,
    priorForge: false,
    priorMotor: false,
    priorGrip: false,
    priorPetBook: false,
    gripTrained: false,
    ultraTrained: false,
    openingChoice: false,
    tips: [] as string[],
    lessonAt: -1,
    boarded: 0,
    rescues: 0,
    medals: 0,
    lastToy: -1,
    letters: stations.map(() => -1),
    offers: [] as number[],
    stageCards: [] as number[],
    installed: '',
    staff: -1,
    exhibit: 0,
    trip: 'road' as Trip,
    visitor: '',
    personal: {} as Record<string, number>,
    floor: 1,
    record: 0,
    buffs: perks.map(() => 0),
    cards: [] as number[],
    shields: 0,
    stats: {
      ms: 0,
      firstPress: -1,
      firstWin: -1,
      retries: 0,
      failures: 0,
      visits: 0,
      opened: 0,
      interest: [] as number[],
      milestones: [] as number[],
    },
    seen: [] as string[],
    losses: 0,
    loops: 0,
  }
}
export type Journey = ReturnType<typeof fresh>
export function restore(raw: string | null, now = Date.now()): Journey {
  try {
    const x = JSON.parse(raw || 'null'),
      base = fresh(now)
    if (
      !x ||
      ![1, 2].includes(x.version) ||
      !Number.isSafeInteger(x.road) ||
      x.road < 0 ||
      !Array.isArray(x.seen)
    )
      return base
    delete x.fusion
    delete x.merge
    if (x.version === 1) {
      x.version = 2
      x.retained = ranks
        .filter(
          (r) =>
            r.tab >= 0 &&
            (x.road >= r.legacy ||
              (r.key === 'visit' && (x.stats?.visits || x.trip === 'visit')) ||
              (r.key === 'buddy' && x.partner >= 0)),
        )
        .map((r) => r.key)
      x.seen.push(...x.retained)
    }
    if (!Number.isInteger(x.crowns) || x.crowns < 0 || x.crowns > 255) x.crowns = 0
    x.royalBook = names.map((_, i) => i >= 8 && x.royalBook?.[i] === true)
    const expanded = Array.isArray(x.crew) && x.crew.length === 74
    const oldRoster = Array.isArray(x.crew) && x.crew.length === 8
    if (oldRoster || expanded || (v2 && Array.isArray(x.crew) && x.crew.length === 99))
      x.crew = names.map((_, i) => x.crew[i] ?? 0)
    if (!Number.isInteger(x.motor) || x.motor < 0 || x.motor > motorMax) x.motor = 0
    if (![0, 1, 2, 3, 4].includes(x.support)) x.support = 0
    x.uncovered = x.done === 3 && x.uncovered === true
    x.removedLayers = x.done === 3 && [1, 2, 3].includes(x.removedLayers) ? x.removedLayers : 0
    x.logbook = Array.isArray(x.logbook)
      ? x.logbook
          .slice(-200)
          .filter(
            (row: any) =>
              Array.isArray(row?.cards) &&
              row.cards.length <= 3 &&
              row.cards.every((id: number) => Number.isInteger(id) && passes[id]) &&
              Number.isInteger(row.buddy) &&
              row.buddy >= -1 &&
              row.buddy < names.length &&
              typeof row.win === 'boolean' &&
              typeof row.boxed === 'boolean' &&
              typeof row.boss === 'boolean',
          )
      : []
    for (const row of x.logbook) row.cards = row.cards.filter((id: number) => id !== 15)
    const interrupted = x.inFlight === true
    x.inFlight = false
    if (!Number.isInteger(x.spent) || x.spent < 0 || x.spent > 16) x.spent = 0
    if (![0, 1, 2, 3, 4].includes(x.paidSupport) || x.paidSupport < x.support) x.paidSupport = x.support
    x.restarts ??= 0
    // Old saves charged on a miss, current saves charge before the descent.
    if (!Number.isInteger(x.heartsSpent) || x.heartsSpent < 0 || x.heartsSpent > 7)
      x.heartsSpent =
        (Number.isInteger(x.missed) && x.missed > 0 ? Math.min(2, x.missed) : 0) +
        Number(interrupted && x.trip === 'road')
    delete x.missed
    if (!Number.isInteger(x.paint) || !paints[x.paint]) x.paint = 0
    if (!Number.isInteger(x.claimed) || x.claimed < 0 || x.claimed > 255) x.claimed = 0
    if (!Number.isInteger(x.rewardDay)) {
      // The old track was lifetime-based. Retain permanent unlocks and do not replay old claims.
      x.paintMask = (x.claimed & 8 ? 2 : 0) | (x.claimed & 128 ? 4 : 0)
      x.rewardDay = base.rewardDay
      x.claimed =
        rewardDate(x.lastActivity) === x.rewardDay
          ? (x.claimed & 4 ? 1 : 0) | (x.claimed & 8 ? 2 : 0) | (x.claimed & 128 ? 4 : 0)
          : 0
      x.dailyMs = 0
    }
    x.paintMask = (x.paintMask & 6) | ((1 << x.paint) & 6)
    x.claimed &= 7
    if (!Number.isFinite(x.dailyMs) || x.dailyMs < 0) x.dailyMs = 0
    x.dailyMs = Math.min(x.dailyMs, dailyLimit)
    refreshRewards(x)
    if (!Number.isSafeInteger(x.redraws) || x.redraws < 0) x.redraws = 0
    if (!x.challenge || !Object.keys(base.challenge).every((k) => Number.isInteger(x.challenge[k])))
      x.challenge = base.challenge
    x.firstSessionMs ??= 0
    x.lastActivity ??= 0
    x.sessionKey ??= ''
    x.sessionOver ??= false
    x.boarded ??= Math.max(0, x.road - (x.escapes || 0))
    // Historical boarding and roster counts overlap. Take the larger, never their sum.
    if (v3) {
      const tally = x.crew.reduce(
        (n: number, v: number) => n + (Number.isSafeInteger(v) && v > 0 ? v : 0),
        0,
      )
      x.rescues = Math.max(tally, x.boarded, Number.isSafeInteger(x.rescues) ? x.rescues : 0)
      x.medals = Number.isSafeInteger(x.medals)
        ? Math.max(0, Math.min(x.medals, Math.floor(x.rescues / 50)))
        : 0
    }
    x.lastToy ??= -1
    if (Array.isArray(x.letters) && [6, 7].includes(x.letters.length)) {
      // Preserve every collected letter and its income exactly once.
      const letters = stations.map(() => -1)
      const stops = [0, 1, 2, 3, 5, 6, 10]
      x.letters.forEach((id: number, i: number) => {
        letters[stops[i]] = id
      })
      x.letters = letters
    }
    if (
      !Array.isArray(x.letters) ||
      x.letters.length !== stations.length ||
      !x.letters.every((i: number) => Number.isInteger(i) && i >= -1 && i < names.length)
    )
      x.letters = base.letters
    if (
      !Array.isArray(x.offers) ||
      new Set(x.offers).size !== 3 ||
      x.offers.length !== 3 ||
      !x.offers.every((i: number) => Number.isInteger(i) && passes[i])
    )
      x.offers = []
    if (
      !Number.isSafeInteger(x.contract) ||
      x.contract < 0 ||
      !Number.isSafeInteger(x.done) ||
      x.done < 0
    )
      return base
    if (x.stageVersion !== 1) {
      // Migrate the old 53 orders proportionally within the same station.
      const old = [0, 3, 9, 19, 31, 43, 53],
        at = x.contract % 53
      const place = old.filter((v) => v <= at).length - 1
      const fraction =
        (at - old[place] + x.done / [2, 4, 5, 6, 6, 7][place]) / (old[place + 1] - old[place])
      const index = Math.floor(fraction * (gates[place + 1] - gates[place]) * stepsPerStage)
      x.contract =
        Math.floor(x.contract / 53) * routeLength + gates[place] + Math.floor(index / stepsPerStage)
      x.done = index % stepsPerStage
      x.stageVersion = 1
    }
    if (x.done >= stepsPerStage) return base
    if ((oldRoster || expanded) && x.contract >= 74) {
      // Cleared the old line: continue from 75. Keep retries on later laps at their original stop.
      const previous = x.contract
      if (previous !== 74 || x.done || x.spent) x.contract += Math.floor(previous / 74) * 25
      x.loops = Math.floor(x.contract / routeLength)
      if (x.landings?.road?.key === previous + ':' + x.done)
        x.landings.road.key = x.contract + ':' + x.done
    }
    // Preserve what was already usable without advancing a returning save.
    const prior = ![2, 3, 4].includes(x.progression)
    if (!Array.isArray(x.retained)) x.retained = []
    if (x.progression === 2) {
      if (x.road >= 2 && !x.retained.includes('gear')) x.retained.push('gear')
      if (x.road >= 5 && !x.retained.includes('buddy')) x.retained.push('buddy')
      if (x.road >= 6) x.priorMotor = true
    }
    x.priorCrew = prior ? x.road >= 10 || x.staff >= 0 : x.priorCrew === true
    x.priorForge = prior ? x.contract >= 8 : x.priorForge === true
    x.priorGrip = prior ? x.contract > 0 : x.priorGrip === true
    x.priorMotor = prior ? x.road >= 2 : x.priorMotor === true
    x.priorPetBook = prior ? x.road >= 2 : x.priorPetBook === true
    if (prior && Array.isArray(x.retained)) {
      for (const [key, at] of [
        ['train', 10],
        ['order', 16],
        ['visit', 36],
      ] as const)
        if (x.road >= at && !x.retained.includes(key)) x.retained.push(key)
    }
    const migratePets = x.progression !== 4
    if (migratePets && !prior) {
      for (const r of ranks) {
        const old = ({ gear: 8, buddy: 12, evolve: 24 } as Record<string, number>)[r.key] ?? r.wins - 32
        if (x.road >= old && x.road < r.wins && !x.retained.includes(r.key)) x.retained.push(r.key)
      }
      if (x.contract >= 4) x.priorGrip = true
      if (x.contract >= 14) x.priorCrew = true
      if (x.contract >= 19) x.priorForge = true
    }
    x.progression = 4
    const oldForge = !x.forge
    const replaceGlasses = (cards: number[]) =>
      cards.map((id) => (id === 15 ? [1, 11, 9].find((next) => !cards.includes(next))! : id))
    if (Array.isArray(x.forge?.deck) && x.forge.deck.includes(15))
      x.forge.deck = replaceGlasses(x.forge.deck)
    x.forge = loadForge(x.forge, x.contract)
    if (oldForge) x.forge.legacy = Number(x.crew[6] > 0) + 2 * Number(x.crew[7] > 0)
    x.bonusGames = restoreTicket(x.bonusGames, x.contract)
    x.bonusDecks = Object.fromEntries(
      Object.entries(x.bonusDecks ?? {}).filter(
        ([key, list]) =>
          Number(key) >= x.bonusGames.played &&
          Number(key) < ticketsEarned(x.contract) &&
          Array.isArray(list) &&
          list.length <= 3 &&
          list.every((id) => Number.isInteger(id) && passes[id]),
      ),
    )
    for (const key of Object.keys(x.bonusDecks)) x.bonusDecks[key] = replaceGlasses(x.bonusDecks[key])
    const legacy =
      Number.isInteger(x.pass) && passes[x.pass] && x.rides > 0 && x.rides <= 3 ? [x.pass] : []
    const cards: number[] = Array.isArray(x.stageCards) ? x.stageCards : legacy
    x.stageCards = [...new Set(cards.filter((id) => Number.isInteger(id) && passes[id]))].slice(0, x.done)
    // Preserve the number of upgrades without restoring the retired wolf card.
    x.stageCards = replaceGlasses(x.stageCards)
    // Older saves counted only the current step. Count earlier clears once.
    if (x.paidSteps === undefined) x.spent = x.done
    x.paidSteps =
      Number.isInteger(x.paidSteps) && x.paidSteps >= x.done && x.paidSteps <= 3 ? x.paidSteps : x.done
    if (!Number.isSafeInteger(x.stageFailures) || x.stageFailures < 0) x.stageFailures = 0
    const used = x.stageUses ?? x.defense?.used
    x.stageUses = Number.isInteger(used)
      ? used & (32 | 64 | onceFlags.refund | onceFlags.fox | onceFlags.star)
      : 0
    delete x.defense
    delete x.growthVersion
    delete x.legacyGate
    delete x.vaultTaken
    if (![1, 2, 3].includes(x.bonusStep)) x.bonusStep = -1
    // Retired cabinet: keep earned currency and the pending campaign hand.
    if (x.trip === 'salvage') x.trip = 'road'
    delete x.job
    delete x.pass
    delete x.rides
    if (x.stageCards.length >= x.done) x.offers = []
    else x.offers = restoreOffers(x.offers, x.stageCards, cleanerAvailable(x))
    if (!x.offers.length || ![0, 1, 2, 3].includes(x.redrawCost)) x.redrawCost = 0
    x.openingChoice =
      x.openingChoice === true ||
      (prior && x.contract === 0 && x.done === 1 && x.road === 1 && !x.stageFailures)
    if (openingDraft(x) && x.offers.join(',') !== '6,1,7') x.offers = [...openingHand]
    x.deliveries ??= 0
    x.proofX ??= 0
    x.proofZ ??= 0
    x.landings = Object.fromEntries(
      ['road', 'tower'].filter((k) => validLanding(x.landings?.[k])).map((k) => [k, x.landings[k]]),
    )
    // A paid attempt keeps its landed poses and original hearts until clear or restart.
    const oldAttempt =
      x.legacyStack === undefined &&
      (x.landings.road?.key === x.contract + ':3' ||
        x.heartsSpent > 0 ||
        x.removedLayers > 0 ||
        x.support > 0)
    x.legacyStack = x.done === 3 && (oldAttempt || x.legacyStack === x.contract) ? x.contract : -1
    x.binDistrict ??= -1
    if (x.pileVersion !== 1) {
      x.pileVersion = 1
      // Re-seat prizes from the old shelves, retaining species and inventory.
      if (Array.isArray(x.bin))
        x.bin = x.bin.map((o: any, i: number) => ({ ...slot(i, x.binDistrict), id: o?.id }))
      x.bumpers = []
    }
    if (
      !Array.isArray(x.bumpers) ||
      !x.bumpers.every((b: any) => b && [b.x, b.y, b.z, b.a, b.radius].every(Number.isFinite))
    )
      x.bumpers = []
    x.stars ??= 0
    x.fever ??= 0
    // Old saves recorded a single evolution. Keep that upgrade and its original bonus.
    x.formBook = names.map((_, i) => 1 | ((x.formBook?.[i] ?? 0) & formMask))
    x.outfit = names.map((_, i) => {
      const form = x.outfit?.[i]
      return Number.isInteger(form) && form > 0 && form < formTitles.length && x.formBook[i] & (1 << form)
        ? form
        : 0
    })
    x.crewLevels = names.map((_, i) => {
      const saved = x.crewLevels?.[i]
      return Math.max(x.evolved?.[i] ? 2 : 1, Number.isInteger(saved) && saved <= crewMax ? saved : 1)
    })
    x.legacyBuddies = names
      .map((_, i) => i)
      .filter(
        (i) =>
          !buddyIds.includes(i) &&
          x.crew?.[i] > 0 &&
          (x.partner === i ||
            (Array.isArray(x.legacyBuddies) ? x.legacyBuddies.includes(i) : x.crewLevels[i] > 1)),
      )
    // Only migrate previously usable companions once. A normal rescue is never a pet drop.
    x.pets = names.map((_, i) => {
      if (!canAccompany(x, i)) return 0
      const count = migratePets ? (available(x, 'buddy') || x.partner === i ? x.crew[i] : 0) : x.pets?.[i]
      return Number.isSafeInteger(count) && count > 0 ? count : 0
    })
    if (migratePets && x.contract >= 11 && !x.petTickets && x.road >= 44) x.petTickets = 1
    if (!x.pets[x.partner]) x.partner = -1
    x.petTickets = Number.isSafeInteger(x.petTickets) && x.petTickets > 0 ? x.petTickets : 0
    x.evolved = x.crewLevels.map((level: number) => level > 1)
    // Older pilots queued automatic coaching for all four rounds.
    if (x.contract === 0 && x.done >= 2) x.coached = true
    else x.coached ??= false
    x.lessonAt = x.lessonAt === x.road ? x.lessonAt : -1
    x.tips = Array.isArray(x.tips) ? x.tips.filter((v: unknown) => typeof v === 'string') : []
    x.ultraTrained =
      x.ultraTrained === true ||
      x.contract > ultraUnlock - 1 ||
      (x.contract === ultraUnlock - 1 && x.done > 0)
    x.gripTrained =
      x.gripTrained === true ||
      (prior && x.contract > 0) ||
      x.contract > gripUnlock - 1 ||
      (x.contract === gripUnlock - 1 && x.road > x.contract * 4)
    x.started ??= x.road > 0 || x.spent > 0 || x.coached === true
    if (
      !Array.isArray(x.bin) ||
      x.bin.length !== 14 ||
      !x.bin.every(
        (o: any) =>
          o &&
          Number.isInteger(o.id) &&
          o.id >= 0 &&
          o.id < names.length &&
          [o.x, o.y, o.z, o.a].every(Number.isFinite),
      )
    )
      x.bin = []
    for (const [key, val] of Object.entries(base)) {
      const v = x[key]
      if (typeof v !== typeof val || v === null || (Array.isArray(val) && !Array.isArray(v))) return base
    }
    if (
      !valid(x.design) ||
      !['road', 'visit', 'test', 'tower'].includes(x.trip) ||
      (x.trip === 'visit' && !valid(x.visitor)) ||
      (x.installed && !valid(x.installed)) ||
      !Array.isArray(x.stats.milestones) ||
      !Array.isArray(x.stats.interest) ||
      x.crew.length !== names.length ||
      x.levels.length !== 3 ||
      x.buffs.length !== 8
    )
      return base
    if (x.trip !== 'road' && !available(x, x.trip)) {
      x.trip = 'road'
      x.cards = []
    }
    // Keep old retries in place, but use the local species for the same slots.
    if (
      ((oldRoster && stageNo(x) >= 9) || (expanded && stageNo(x) === 74)) &&
      (x.bin.length || x.landings.road)
    ) {
      const freshRig = mission({ ...x, trip: 'road', bin: [], landings: {} }).rig!
      const landing = x.landings.road
      if (landing?.key === x.contract + ':' + x.done) {
        if (landing.bonus !== undefined) {
          const a = landing.bonus,
            b = freshRig.bonus!
          ;[freshRig.toys[a], freshRig.toys[b]] = [freshRig.toys[b], freshRig.toys[a]]
        }
        landing.toys = freshRig.toys.slice()
      }
      x.bin.forEach((slot: { id: number }, i: number) => {
        slot.id = freshRig.toys[i]
      })
    }
    x.run = { ...blankRun(), ...(v2 ? x.run : {}) }
    x.run.supportCleared = callForHelp(x) && x.run.supportCleared === true
    if (
      !Array.isArray(x.run.armorHp) ||
      x.run.armorHp.length > 3 ||
      x.run.armorHp.some((v: number) => !Number.isInteger(v) || v < 0 || v > 100)
    )
      x.run.armorHp = []
    if (!Number.isFinite(x.run.exhibitProgress)) x.run.exhibitProgress = 0
    delete x.run.stars
    if (v3) x.run.sealed = false
    if (![0, 1, 2].includes(x.run.rune)) x.run.rune = 0
    if (![0, 1, 2].includes(x.run.phase)) x.run.phase = 0
    x.direct = true
    return x
  } catch {
    return fresh(now)
  }
}
export const district = (p: Journey) => Math.floor((p.contract % routeLength) / regionLength)
// Existing cabinets retain their original gravity, friction, layout and upgrade timing.
const cabinetProfile = (p: Journey) => gates.filter((g) => g <= p.contract % routeLength).length - 1
export const goal = (_p: Journey) => stepsPerStage
export const stageNo = (p: Journey) => 1 + (p.contract % routeLength)
// Each paid step advances the same unlock schedule, including express rides.
// Equipment already earned in an earlier build remains available.
export const motorReady = (p: Journey) => available(p, 'gear') || p.motor > 0 || p.priorMotor
export const crewReady = (p: Journey) => p.road >= 88 || p.staff >= 0 || p.priorCrew
export const gripUnlock = 8
export const ultraUnlock = 12
export const hasBumpers = (p: Journey) => stageNo(p) >= 10
// The obstacle layer is independent of the cabinet. Only use the suspended
// ball when following a target cannot reveal a hidden answer.
export function bumperAt(stage: number, done: number) {
  if (
    !v3 ||
    stage < 10 ||
    done >= 3 ||
    cloneAt(stage, done) ||
    callStages.some(([n, r]) => stage === n && done + 1 === r)
  )
    return
  if (stage === 10) return done === 0 ? 'loose' : undefined
  const item = exhibitAt(stage, done)
  if (item) {
    if (!item.variant || ['bridge', 'cliff', 'sand', 'chameleon'].includes(item.id)) return
    return stage % 5 !== 0 ? 'swing' : undefined
  }
  const floor = floorAt(stage, done)
  if (floor) {
    if (stage < 24 || floor === 'pair' || floor === 'rail') return
    // Keep the first fast cabinet clear while the player learns its speed.
    if (stage === 71 && floor === 'rotate') return
    let repeat = false
    for (let n = 1; n < stage && !repeat; n++) repeat = [0, 1, 2].some((d) => floorAt(n, d) === floor)
    if (!repeat) return
    return stage % 3 !== 0 ? 'swing' : undefined
  }
  if (done === 1 && stage % 2 === 0) return 'loose'
  if (done === 2 && stage >= 28 && stage % 4 === 1) return 'swing'
}
export function cleanerAvailable(p: Journey) {
  if (!v3) return hasBumpers(p)
  return [0, 1, 2].some((d) => d >= p.done && !!bumperAt(stageNo(p), d))
}
export const openingDraft = (p: Journey) =>
  p.contract <= 1 && p.done === 1 && p.openingChoice && !p.redrawCost && p.offers.length === 3
const nextRewards: [number, string][] = [
  [5, '강화 카드'],
  [12, '정비소 · 자석과 모터'],
  [20, '첫 펫'],
  [28, '파워 그립'],
  [36, '방해 공 · 점보 인형'],
  [44, '펫 뽑기 · 울트라 그랩'],
  [52, '펫 고급 강화'],
  [60, '컨베이어 · 급행권'],
  [68, '열차'],
  [76, '승객 요청'],
  [88, '승무원'],
  [108, '개조 · 승급'],
]
export function stageUnlock(cleared: number) {
  return nextRewards.find(([wins]) => wins === cleared * 4)?.[1]
}
export function nextReward(p: Journey) {
  const reward = nextRewards.find(([at]) => at > p.road)
  if (!reward) return ''
  const [at, title] = reward
  return Math.ceil(at / 4) + '-' + (((at - 1) % 4) + 1) + ' 완료 · ' + title
}
export const stageLabel = (p: Journey) => stageNo(p) + '-' + (p.done + 1)
// Parts become more plentiful at later depots. Each ramp keeps permanent
// upgrades relevant even after the player earns the automatic crown tip.
function freightGrowth(n: number) {
  return (
    Math.min(24, Math.max(0, n - 8) * 2) + Math.max(0, n - 20) + Math.max(0, n - 56) + Math.max(0, n - 80)
  )
}
function overloadLimit(n: number) {
  return n < 4 ? undefined : n < 9 ? 120 : n < 21 ? 100 : n < 39 ? 90 : n < 57 ? 80 : n < 75 ? 75 : 70
}
export const stageExtra = (p: Journey) =>
  Math.round(10 * Math.log2(stageNo(p))) +
  Math.max(0, stageNo(p) - 2) * 5 +
  Math.max(0, stageNo(p) - 39) +
  freightGrowth(stageNo(p)) +
  [0, 12, 25, 38][p.done]
export function formatAt(p: Journey) {
  const stage = stageNo(p)
  if (cloneAt(stage, p.done) || (v3 && exhibitAt(stage, p.done)?.medium)) return '봉제'
  if (v3 && p.done === 3 && armorCount(stage)) return '봉제'
  if (v3 && (floorAt(stage, p.done) === 'pair' || (stage === 44 && p.done === 1))) return '상자'
  if (stage === 1 || (v2 && [2, 5, 6].includes(stage))) return '봉제'
  return ['봉제', '상자', '혼합'][stage % 3]
}
export function cabinetKind(p: Journey) {
  const stage = stageNo(p)
  return stage % 4 === 3 ? 'wide' : stage >= 10 && stage % 4 === 2 ? 'giant' : 'normal'
}
export function cabinetLabel(p: Journey) {
  const kind = cabinetKind(p)
  if (v2 && !v3 && stageNo(p) === 5) return '태엽 회전판'
  if (kind === 'giant') return '점보 인형'
  return (kind === 'wide' ? '와이드 ' : '') + (formatAt(p) === '혼합' ? '인형 + 상자' : formatAt(p))
}
// The boss schedule repeats each lap. The starting count funds the entire attempt,
// even after a cover has rolled away. Jumbo cabinets always have a clear target.
const coverEvents = new Map([
  [3, 1],
  [8, 1],
  [13, 2],
  [21, 1],
  [27, 2],
  [37, 1],
  [47, 1],
  [57, 3],
  [65, 1],
  [73, 2],
  [85, 1],
  [99, 3],
])
const callForHelp = (p: Journey) =>
  v3 &&
  p.trip === 'road' &&
  callStages.some(([stage, round]) => stage === stageNo(p) && round === p.done + 1)
export function coverCount(p: Journey) {
  const n = stageNo(p)
  if (v3)
    return p.done === 3 && [3, 15, 27, 45, 57, 81].includes(n) ? Math.min(3, 1 + Math.floor(n / 24)) : 0
  if (v2 && actionFor(n)) return 0
  if (v2 && p.done === 3 && n % 6 === 3 && cabinetKind(p) !== 'giant')
    return Math.min(3, 1 + Math.floor(n / 24))
  if (p.done !== 3 || n < 3 || cabinetKind(p) === 'giant') return 0
  if (p.legacyStack === p.contract) return n >= 39 ? 3 : n >= 9 ? 2 : 1
  return v2 ? 0 : (coverEvents.get(n) ?? 0)
}
export const layersLeft = (p: Journey) => (p.uncovered ? 0 : Math.max(0, coverCount(p) - p.removedLayers))
const supportLimit = (p: Journey) => Math.max(2, coverCount(p) + 1)
export const stacked = (p: Journey) => layersLeft(p) > 0
function clearLayer(p: Journey) {
  p.removedLayers++
  p.uncovered = p.removedLayers >= coverCount(p)
}
// The map, card preview and actual crane all use the same encounter.
export const royalToy = (n: number) => stageKing(sourceStop(n))
export function kingStage(id: number) {
  const source = artStage(id)
  if (!v2) return source
  const idx = stops.indexOf(source)
  return idx < 0 ? Math.ceil((source * 2) / 3) : idx + 1
}
export const crowned = (p: Journey, id: number) =>
  id >= 0 && id < names.length && (id < 8 ? !!(p.crowns & (1 << id)) : !!p.royalBook[id])
const crewCosts = [8, 14, 24, 40]
export const crewMax = crewCosts.length + 1
// Stable catalogue IDs. Ownership, enhancement and crowns never change rarity.
const toyGrades = [0, 0, 1, 1, 2, 2, 1, 2, ...natives.map((n) => n.grade)]
// Draw per available species, not per frame. Reopening the same machine cannot reroll it.
// One eligible cabinet per group of four prevents a run of adjacent legendary machines.
function legendaryCandidate(contract: number) {
  const group = Math.floor(contract / 4)
  return contract % 4 === Math.floor(seeded(group * 7919 + 71)() * 4)
}
// A cabinet draws from one habitat. Its featured species changes with each
// stage. The final dragon is reserved for the last crown encounter.
export function habitat(stage: number) {
  if (v2) stage = sourceStop(stage)
  if (v3 && stage >= 101) {
    const first = 101 + Math.floor((stage - 101) / 3) * 3
    return [first, first + 1, first + 2].map(stageKing)
  }
  if (stage === 99) return [14, 32, 56, 98, 99].map(stageKing)
  if (stage <= 2) return stage === 1 ? [0, 1, 2, 3] : [4, 3, 1, 0]
  if (stage <= 5) return [2, 0, 1, 6]
  if (stage <= 8) return [5, 3, 4, 7]
  const first = Math.floor(Math.min(stage, 98) / 3) * 3
  const pool = [first, first + 1, first + 2].map(stageKing)
  return pool
}
function drawToy(stage: number, rand: () => number, exclude = -1, legendaryAlready = false) {
  const pool = habitat(stage).filter(
    (id) =>
      id !== exclude && id !== lastDragon && (toyGrades[id] !== 3 || (stage > 20 && !legendaryAlready)),
  )
  return drawGrade(pool, toyGrades, rand)
}
const equipmentGrades = [0, 1, 3, 2] as const
export const canAccompany = (p: Journey, i: number) => buddyIds.includes(i) || p.legacyBuddies.includes(i)
export const crewGrade = (p: Journey, i: number) =>
  (i === 6 || i === 7) && p.forge.legacy & (1 << (i - 6)) ? 3 : toyGrades[i]
export const gearGrade = (_p: Journey, i: number) => equipmentGrades[i]
export const drawReady = (p: Journey) => p.road >= 44 && available(p, 'buddy')
// A plush can be available as crew before it joins as a pet. Its pet source never changes.
// Use source stops so both campaigns award the same species at the same pet tier.
const stagePetGrades: Partial<Record<number, number>> = {
  5: 0,
  8: 1,
  14: 0,
  21: 0,
  32: 0,
  39: 0,
  50: 1,
  57: 0,
  68: 1,
  77: 1,
  83: 1,
  92: 1,
  99: 2,
}
export function recruitAt(stage: number) {
  return stagePetGrades[sourceStop(stage)] !== undefined
}
// The machine reveals the boss at the encounter. Its book stays sealed until rescue.
export function secretBoss(p: Journey, stage: number) {
  return recruitAt(stage) && !p.pets[royalToy(stage)] && !(stage === stageNo(p) && p.done === 3)
}
export const stagePets = buddyIds
  .filter((i) => recruitAt(kingStage(i)) && royalToy(kingStage(i)) === i)
  .sort((a, b) => kingStage(a) - kingStage(b))
export const ticketPets = buddyIds.filter((i) => !stagePets.includes(i))
// A pet's acquisition source determines its rarity independently of train pay.
export function petGrade(i: number) {
  if (ticketPets.includes(i)) return Math.max(1, toyGrades[i])
  return stagePetGrades[artStage(i)] ?? Math.min(2, toyGrades[i])
}
// Sort only the displayed catalogue. Revealing or equipping a pet never moves its slot.
export function petBookOrder(a: number, b: number) {
  return petGrade(b) - petGrade(a) || kingStage(a) - kingStage(b)
}
// The first ticket has a small chance at a legendary even before the
// T. rex station. Once reached it joins the ordinary weighted pool.
const firstLegend = stageKing(20)
const nativeTicket = (p: Journey, i: number) => kingStage(i) <= p.contract || crowned(p, i)
export const petPool = (p: Journey) =>
  ticketPets.filter((i) => nativeTicket(p, i) || (i === firstLegend && drawReady(p)))
export const petTicketAt = (cleared: number) => cleared >= 11 && (cleared - 11) % 2 === 0

// Use the same 10,000 discrete outcomes for the UI and the draw. Distribute
// leftover basis points by largest remainder so the displayed total is 100%.
export function petOdds(p: Journey) {
  const pool = petPool(p)
  if (!pool.length) return []
  const rare = pool.includes(firstLegend) && !nativeTicket(p, firstLegend)
  const weights = pool.map((i) => (rare && i === firstLegend ? 0 : gradeWeight(petGrade(i))))
  const total = weights.reduce((a, b) => a + b, 0)
  const raw = weights.map((w) => (w ? ((rare ? 9970 : 10000) * w) / total : 30))
  const units = raw.map(Math.floor)
  const order = pool.map((_, i) => i).sort((a, b) => raw[b] - units[b] - (raw[a] - units[a]))
  const rest = 10000 - units.reduce((a, b) => a + b, 0)
  for (let i = 0; i < rest; i++) units[order[i]]++
  return pool.map((id, i) => ({ id, units: units[i], percent: (units[i] / 100).toFixed(2) }))
}
export function drawPet(p: Journey, random = Math.random) {
  if (!drawReady(p) || !p.petTickets) return
  let ticket = Math.floor(random() * 10000)
  for (const row of petOdds(p)) {
    ticket -= row.units
    if (ticket >= 0) continue
    p.petTickets--
    p.pets[row.id]++
    return row.id
  }
}
export function crewUpgrade(p: Journey, i: number) {
  const level = p.crewLevels[i]
  const cost = crewCosts[level - 1]
  const pet = canAccompany(p, i)
  const copies = pet ? p.pets[i] : p.crew[i]
  const required = pet ? (ticketPets.includes(i) ? level : 1) : level + 1
  const lock = 'evolve'
  const unlock = available(p, lock) ? 0 : ranks.find((r) => r.key === lock)!.wins
  const ready = Number.isInteger(i) && !!cost && !unlock && copies >= required && p.parts >= cost
  return { level, cost, required, copies, unlock, ready }
}
export const royalLoad = 20
export const crownBoost = (p: Journey) =>
  p.trip === 'road' && p.done === 3 && crowned(p, p.partner) ? royalLoad : 0
export const stageHint = (p: Journey) => ['첫 뽑기', '움직이는 인형', '정밀 조준', '왕관 구출'][p.done]
export const has = (p: Journey, n: number) => !!(p.fleet & (1 << n))
export const price = (i: number) => [0, 80, 130, 160, 230, 290, 350, 460][i]
export const cost = (p: Journey, i: number) =>
  Math.ceil([4, 15, 38, 85, 160][p.levels[i]] * (has(p, 1) ? 0.8 : 1))
export const training = (p: Journey) => p.contract < 2
// Every launch spends one heart. Only advancing the step refills the tray.
export const maxLives = (p: Journey) =>
  3 +
  (v2 && !v3 && stageNo(p) === 6 && p.done === 3 ? 2 : 0) +
  Number(v2 && special(stageNo(p), p.done) === 'pair') +
  Number(v3 && extraPull(exhibitAt(stageNo(p), p.done))) +
  Number(v3 && ['bridge', 'cliff', 'sand'].includes(exhibitAt(stageNo(p), p.done)?.id ?? '')) +
  (v2 && p.done === 3 ? crystalCount(stageNo(p)) + Number(stageNo(p) === 12) : 0) +
  Number(callForHelp(p)) +
  coverCount(p) +
  (v3 && p.done === 3 && !coverCount(p) && !crystalCount(stageNo(p)) ? armorCount(stageNo(p)) : 0) +
  Number(p.stageCards.includes(8)) +
  Number(p.stageCards.includes(6))
export const remainingLives = (p: Journey) => Math.max(0, maxLives(p) - p.heartsSpent)
export function nextPlayLabel(p: Journey) {
  if (!remainingLives(p)) return stageNo(p) + '-1 재도전'
  if (p.offers.length) return '카드 선택'
  return stageLabel(p) + ' 시작'
}
export const bossGain = (cleared: number) => Math.min(cleared, 4) * 8 + Math.min(cleared, routeLength) * 2
// Korea midnight, independent of the browser's current time zone.
const dayLength = 86400000
const korea = 9 * 3600000
const rewardDate = (now: number) => Math.floor((now + korea) / dayLength)
export function refreshRewards(p: Journey, now = Date.now()) {
  const today = rewardDate(now)
  if (p.rewardDay === today) return false
  p.rewardDay = today
  p.dailyMs = 0
  p.claimed = 0
  return true
}
export function trackPlay(p: Journey, ms: number, session: string, now: number) {
  refreshRewards(p, now)
  p.dailyMs = Math.min(dailyLimit, p.dailyMs + Math.min(ms, now + korea - p.rewardDay * dayLength))
  if (!p.sessionKey) p.sessionKey = session
  if (p.sessionKey !== session || (p.lastActivity && now - p.lastActivity > 1800000)) p.sessionOver = true
  if (!p.sessionOver) p.firstSessionMs += ms
  p.lastActivity = now
  p.stats.ms += ms
}

// Numbers here are final gameplay units (g, mm, %, coins or parts).
// The player's level and carriage affect only the primary stat.
const petStats = [
  { name: '구출 코인', unit: '개', base: [6, 9, 12, 18], step: [0, 6, 12, 18, 24], car: 6 },
  { name: '집게 하중', unit: 'g', base: [20, 30, 40, 55], step: [0, 10, 15, 20, 25], car: 5 },
  { name: '인형 감속', unit: '%', base: [10, 15, 22, 30], step: [0, 5, 9, 12, 15], car: 3 },
  { name: '허용 거리', unit: 'mm', base: [3, 5, 9, 14], step: [0, 2, 4, 6, 8], car: 1 },
  { name: '흔들림 감소', unit: '%', base: [20, 30, 45, 60], step: [0, 6, 11, 16, 20], car: 5 },
  { name: '구출 부품', unit: '개', base: [1, 2, 3, 4], step: [0, 1, 2, 3, 4], car: 1 },
  { name: '상자 허용 거리', unit: 'mm', base: [5, 8, 16, 20], step: [0, 4, 8, 12, 16], car: 3 },
  { name: '허용 거리', unit: 'mm', base: [3, 5, 9, 14], step: [0, 2, 4, 6, 8], car: 1 },
] as const
// Legendary secondaries apply even outside a crown encounter. They do not
// trigger a second royal skill.
const legendaryTraits: Partial<Record<number, readonly [role: number, value: number]>> = {
  19: [3, 6], // 강철 티라노
  28: [5, 1], // 매머드
  37: [2, 15], // 빙하 거인
  46: [1, 25], // 범고래
  55: [6, 12], // 해룡
  64: [0, 12], // 화염 불사조
  70: [3, 7], // 태양 그리핀
  74: [2, 15], // 공허 크라켄
  80: [4, 25], // 고목 거인
  86: [3, 7], // 수정 기린
  89: [6, 16], // 지옥 사냥개
  95: [1, 25], // 월식 구미호
}
function legendaryTrait(i: number) {
  return petGrade(i) === 3 ? legendaryTraits[i] : undefined
}
const sharedAim = (stability: number, box: number, card: boolean) =>
  Math.round(stability / 10) + Math.floor(box / 2) + (card ? 4 : 0)
export function petAssist(p: Journey, i: number) {
  if (!v3 || i < 0) return ''
  const role = buddyRole(i)
  const extra = legendaryTrait(i)
  const stat = (k: number) => (role === k ? primaryStat(p, i) : extra?.[0] === k ? extra[1] : 0)
  const lines = []
  if (stat(6)) lines.push('인형 조준 +' + sharedAim(0, stat(6), false) + 'mm · 파츠에도 적용')
  if (stat(4)) lines.push('조준 여유 +' + sharedAim(stat(4), 0, false) + 'mm')
  if (stat(2)) lines.push('보스 공격 예고 +' + Math.round(stat(2) * 0.6) + '%')
  return lines.join(' · ')
}
function primaryStat(p: Journey, i: number, level = p.crewLevels[i]) {
  const stat = petStats[buddyRole(i)]
  return (
    stat.base[petGrade(i)] +
    stat.step[level - 1] +
    (has(p, 4) ? stat.car : 0) +
    (i === lastDragon ? 10 : 0)
  )
}
function abilityPower(p: Journey, role: number) {
  const i = p.partner
  if (i < 0) return 0
  if (buddyRole(i) === role) return primaryStat(p, i)
  const extra = legendaryTrait(i)
  return extra?.[0] === role ? extra[1] : 0
}
export function companionEffect(p: Journey, i: number, level = p.crewLevels[i]) {
  const stat = petStats[buddyRole(i)]
  return [stat.name, primaryStat(p, i, level) + stat.unit]
}
export function petExtra(_p: Journey, i: number) {
  const extra = legendaryTrait(i)
  if (!extra) return ''
  const [role, value] = extra
  return petStats[role].name + ' +' + value + petStats[role].unit
}
export const loadLimit = (p: Journey, boost = true) =>
  270 + abilityPower(p, 1) + bossGain(p.contract) + 30 * p.motor + (boost ? cardLoad(p.stageCards) : 0)
// A ticket keeps only the deck earned on its own route. Permanent upgrades stay live.
export function bonusKit(p: Journey) {
  const cards = p.bonusDecks[p.bonusGames.played] ?? []
  const card = (id: number) => Number(cards.includes(id))
  const gear = (id: number) => (p.equipment === id ? p.levels[id] : 0)
  const skill = (id: number) => abilityPower(p, id)
  const motor = loadLimit(p, false) - 270 - bossGain(p.contract) + cardLoad(cards)
  return {
    reach: Math.round(
      4 * gear(0) +
        motor / 15 +
        skill(3) +
        skill(7) +
        skill(6) / 4 +
        12 * card(1) +
        6 * card(11) +
        8 * card(9) +
        6 * card(0),
    ),
    speed: (1 - 0.25 * card(12)) * (1 - 0.08 * gear(1)) * (1 - skill(2) / 100),
    sway:
      (1 - skill(4) / 100) * (card(7) ? 0.5 : 1) * (has(p, 2) ? 0.75 : 1) * (royalActive(p, 4) ? 0.8 : 1),
    parts: 5 + gear(2) + skill(5) + card(3) * 3,
    coins: 10 + skill(0),
    tries: 3 + card(8),
    clear: !!card(4),
  }
}
export const roundCapacity = (p: Journey) =>
  loadLimit(p) + (p.done === 3 && evolution(p) >= 5 ? 40 : 0) + crownBoost(p)
const motorPrices = [
  4, 8, 14, 22, 34, 48, 65, 90, 98, 108, 118, 128, 138, 148, 158, 168, 178, 188, 198, 208, 218, 228, 238,
  248, 258, 268,
]
export const motorMax = motorPrices.length
export const motorCost = (p: Journey) =>
  Math.ceil((motorPrices[p.motor] ?? Infinity) * (has(p, 1) ? 0.8 : 1))
export const weight = (level: number, toy: number) =>
  240 + 18 * (nativeOf(toy)?.mass ?? toy % 4) + 12 * (level - 1)
export const staffBonus = (p: Journey, i: number, level = p.crewLevels[i]) =>
  level + Math.min(3, p.crew[i]) + [0, 1, 2, 4][crewGrade(p, i)]
export function rate(p: Journey) {
  if (!has(p, 0)) return 0
  const d = p.installed
  return (
    3 +
    p.letters.filter((i) => i >= 0).length +
    (d ? 2 + Number(d[1]) + Number(d[2]) + Number(d[3]) : 0) +
    (p.staff >= 0 ? staffBonus(p, p.staff) : 0) +
    (has(p, 5) ? p.crew.filter(Boolean).length : 0)
  )
}
export function settle(p: Journey, now = Date.now()) {
  const minutes = Math.min(Math.max(0, now - p.last) / 60000, has(p, 3) ? 480 : 120)
  p.bank = Math.max(p.bank, Math.min(p.bank + rate(p) * minutes, rate(p) * (has(p, 3) ? 480 : 120)))
  p.last = Math.max(now, p.last)
}
export function sideQuest(p: Journey) {
  const c = p.challenge,
    task = (stageNo(p) - 1) % 4
  const score =
    task === 0
      ? c.stars
      : task === 1
        ? c.centres
        : task === 2
          ? c.kinds.toString(2).split('1').length - 1
          : c.best
  const needed = [2, 2, 3, 3][task]
  const text = ['목표 인형 구출', '정밀 구출', '서로 다른 인형', '연속 구출'][task]
  return { met: score >= needed, text: text + ' ' + Math.min(score, needed) + '/' + needed }
}
export const canRide = (p: Journey) => express(p, !remainingLives(p))
export function rescuePrize(index: number) {
  const goal = index * 50
  const style = goal === 100 ? '황금 날개' : goal === 300 ? '별빛 왕관' : ''
  const parts = goal === 300 ? 40 : goal === 100 ? 20 : goal % 100 === 0 ? 12 : 6
  const tickets = goal === 300 ? 3 : goal % 100 === 0 ? 1 : 0
  return { goal, style, parts, tickets }
}
export const unclaimed = (p: Journey) => v3 && p.rescues >= (p.medals + 1) * 50
export function act(p: Journey, a: string, i = 0) {
  settle(p)
  switch (a) {
    case 'medal': {
      if (!unclaimed(p) || !available(p, 'train') || i !== p.medals + 1) return false
      const { parts, tickets } = rescuePrize(i)
      p.medals = i
      p.parts += parts
      p.petTickets += tickets
      return true
    }
    case 'refit':
    case 'promote':
      return forgeAction(p, i, a === 'promote')
    case 'express': {
      if (!canRide(p)) return false
      const f = p.forge
      if (!remainingLives(p)) act(p, 'restart')
      if (f.ride === p.contract) {
        p.stageCards = f.deck.slice()
      } else {
        f.tickets--
        f.ride = p.contract
        f.deck = []
        p.road += 2
        p.lessonAt = p.road
        p.coins += 12
        p.parts += 2
        p.paidSteps = 2
        p.offers = deal(false, Math.random, [], [], !v3 || cleanerAvailable({ ...p, done: 2 }))
      }
      p.done = 2
      p.redrawCost = 0
      break
    }
    case 'drop':
      if (p.trip !== 'road' || p.offers.length || p.inFlight || !remainingLives(p)) return false
      p.inFlight = true
      p.spent++
      p.heartsSpent++
      break
    case 'restart':
      if (p.trip !== 'road' || p.inFlight || remainingLives(p)) return false
      p.forge.chain = 0
      p.restarts++
      if (!p.contract) p.coached = false
      p.run = { ...blankRun(), taken: p.run.taken }
      p.stageFailures++
      p.support = p.challenge.run = p.losses = 0
      p.stageCards = []
      p.redrawCost = 0
      p.offers = []
      p.uncovered = false
      p.removedLayers = 0
      p.legacyStack = -1
      p.binDistrict = -1
      delete p.landings.road
      p.bonusStep = -1
      p.stageUses = 0
      p.done = 0
      p.challenge = { centres: 0, stars: 0, kinds: 0, run: 0, best: 0 }
      p.spent = p.heartsSpent = 0
      break
    case 'ticket':
    case 'redraw': {
      if (p.trip !== 'road' || p.offers.length !== 3 || openingDraft(p) || p.inFlight) return false
      const fee = p.redrawCost
      const ticket = a === 'ticket'
      if (ticket ? !fee || p.redraws < 1 : p.parts < fee) return false
      const hand = deal(false, Math.random, p.stageCards, p.offers, cleanerAvailable(p))
      if (ticket) p.redraws--
      else {
        p.parts -= fee
        p.redrawCost = Math.min(3, fee + 1)
      }
      p.offers = hand
      break
    }
    case 'milestone': {
      const reward = prizes[i]
      refreshRewards(p)
      if (!reward || p.dailyMs < reward.minute * 60000 || p.claimed & (1 << i)) return false
      p.claimed |= 1 << i
      if ('parts' in reward) p.parts += reward.parts
      if ('redraw' in reward) p.redraws += reward.redraw
      if ('paint' in reward) p.paintMask |= 1 << reward.paint
      break
    }
    case 'paint':
      if (!Number.isInteger(i) || !paints[i] || ((i === 1 || i === 2) && !(p.paintMask & (1 << i))))
        return false
      p.paint = i
      break
    case 'exchange':
      if (!available(p, 'gear') || p.coins < 30) return false
      p.coins -= 30
      p.parts += 2
      break
    case 'motor': {
      const fee = motorCost(p)
      if (!motorReady(p) || !Number.isFinite(fee) || fee > p.parts) return false
      p.parts -= fee
      p.motor++
      if (has(p, 6)) p.coins += 15
      break
    }
    case 'pass':
      if (
        p.trip !== 'road' ||
        p.inFlight ||
        p.stageCards.length >= p.done ||
        p.stageCards.includes(i) ||
        !p.offers.includes(i) ||
        (i === cleaner && !cleanerAvailable(p)) ||
        !draftPool.includes(i)
      )
        return false
      p.openingChoice = false
      p.stageCards.push(i)
      p.redrawCost = 0
      if (p.forge.ride === p.contract && p.forge.deck.length < 2 && p.done === 2) {
        p.forge.deck = p.stageCards.slice()
        p.offers =
          p.stageCards.length === 1
            ? deal(false, Math.random, p.stageCards, [], !v3 || cleanerAvailable(p))
            : []
      } else p.offers = []
      break
    case 'equip':
      if (!available(p, modKeys[i]) || !p.levels[i]) return false
      p.equipment = p.equipment === i ? -1 : i
      break
    case 'upgrade': {
      const fee = cost(p, i)
      if (!Number.isFinite(fee) || fee > p.parts || !available(p, modKeys[i])) return false
      p.parts -= fee
      p.levels[i]++
      p.equipment = i
      if (has(p, 6)) p.coins += 15
      break
    }
    case 'car':
      if (!available(p, carKeys[i]) || has(p, i) || p.coins < price(i) || !Number.isFinite(price(i)))
        return false
      p.fleet |= 1 << i
      p.coins -= price(i)
      p.last = Date.now()
      break
    case 'collect': {
      const gain = Math.floor(p.bank)
      if (!gain) return false
      p.coins += gain
      p.bank -= gain
      break
    }
    case 'staff':
      if (!crewReady(p) || !p.crew[i] || !has(p, 0)) return false
      p.staff = i
      if (p.partner === i) p.partner = -1
      break
    case 'outfit': {
      if (!p.crew[i] || !(p.formBook[i] & (formMask ^ 1))) return false
      do {
        p.outfit[i] = (p.outfit[i] + 1) % formTitles.length
      } while (!(p.formBook[i] & (1 << p.outfit[i])))
      break
    }
    case 'partner':
      if (!available(p, 'buddy') || !p.pets[i] || !canAccompany(p, i)) return false
      p.partner = p.partner === i ? -1 : i
      if (p.staff === i) p.staff = -1
      break
    case 'evolve': {
      const growth = crewUpgrade(p, i)
      if (!growth.ready) return false
      p.parts -= growth.cost
      p.crewLevels[i]++
      p.evolved[i] = true
      break
    }
    case 'install':
      if (!available(p, 'test') || !p.proof || !has(p, 0)) return false
      p.installed = p.design
      break
    case 'card':
      if (!available(p, 'tower') || !p.cards.includes(i) || p.trip !== 'tower') return false
      p.buffs[i]++
      if (i === 3 || i === 7) p.shields++
      p.cards = []
      break
    default:
      return false
  }
  return true
}
// Codes describe toy, speed, belt, gate, offset and cabinet palette. No executable data.
export function valid(code: unknown): code is string {
  return typeof code === 'string' && /^[0-7][0-3][0-2][0-2][0-2][0-2]$/.test(code)
}
export function custom(code: string): Rig {
  if (!valid(code)) throw Error('invalid machine')
  const [toy, speed, belt, gate, pos, color] = code.split('').map(Number)
  return {
    toys: Array.from({ length: 14 }, (_, i) => (i === 6 + pos ? toy : (toy + 1 + ((i * 3) % 7)) % 8)),
    target: 6 + pos,
    seed: 0,
    speed: 0.85 + speed * 0.45,
    reach: 0,
    sway: belt * 15,
    barrier: [0, 215, 465][gate],
    gear: -1,
    district: color,
  }
}
export function mission(p: Journey, showcase = false) {
  if (p.trip === 'test' || p.trip === 'visit')
    return ready(0, custom(p.trip === 'test' ? p.design : p.visitor))
  const tower = p.trip === 'tower',
    n = tower ? p.floor - 1 : p.road - Math.max(0, p.paidSteps - p.done)
  const d = tower ? Math.min(5, 1 + Math.floor(n / 5)) : cabinetProfile(p)
  const boss = tower
    ? (n + 1) % 10 === 0
    : p.done === goal(p) - 1 && p.contract % routeLength === gates[d + 1] - 1
  const finale = !tower && p.done === 3
  const gear = tower ? -1 : p.equipment
  const level = gear < 0 ? 0 : p.levels[gear]
  const skill = (i: number) => (tower ? 0 : abilityPower(p, i))
  const buff = (i: number) => (tower ? p.buffs[i] : 0)
  const reach =
    (gear === 0 ? level * 4 : 0) +
    skill(7) +
    skill(3) +
    buff(2) * 9 +
    buff(0) * 4 +
    (!tower && p.stageFailures >= 3 ? 5 : 0)
  const rank = tower ? 0 : evolution(p)
  const seed = tower ? n + 1 : stageNo(p) - 1
  const reuse = !tower && p.binDistrict === d && p.bin.length === 14
  const draw = seeded(p.contract + 7)
  // Adjacent seeds have a correlated first draw. Keep that value out of the prize pool.
  draw()
  let legendaryBlocked = !legendaryCandidate(p.contract)
  const toys = Array.from({ length: 14 }, (_, i) => {
    if (reuse) return p.bin[i].id
    const count = Math.min(8, 4 + d)
    // The opening yard has authored tutorial targets. Tower prizes aren't collected.
    if (tower) return (i * 3 + Math.floor(i / 5) * 2 + seed) % count
    if (!d) return habitat(stageNo(p))[(i * 3 + Math.floor(i / 5) * 2 + seed) % count]
    const id = drawToy(stageNo(p), draw, -1, legendaryBlocked)
    if (toyGrades[id] === 3) legendaryBlocked = true
    return id
  })
  if (!tower && !reuse && d > 0) {
    const featured = royalToy(stageNo(p))
    const companions = habitat(stageNo(p)).filter((i) => toyGrades[i] !== 3)
    // At least two copies for a species order. Never replace a rare draw.
    const availableSlots = toys.map((_, i) => i).filter((i) => i !== 3 && toyGrades[toys[i]] !== 3)
    const focus = toyGrades[featured] === 3 ? companions[stageNo(p) % companions.length] : featured
    const lineup = [focus, focus, ...companions]
    lineup.forEach((id, i) => (toys[availableSlots[i]] = id))
  }
  const slots = toys.map((_, i) => (reuse ? { ...p.bin[i] } : slot(i, seed)))
  if (tower && boss) toys[2] = Math.min(7, d + 3)
  const ramp = tower ? 0 : Math.min(9, Math.log2(stageNo(p)) * 1.5)
  // Belt motion ramps within a machine. The player controls keep the same speed.
  const active = (id: number) => !tower && p.stageCards.includes(id)
  const sway =
    (tower
      ? boss
        ? 52
        : Math.min(50, 10 + d * 7)
      : [0, 8, 17, 26][p.done] + ramp * 0.55 + (boss ? 3 : 0)) *
    (active(7) ? 0.5 : 1) *
    (1 - skill(4) / 100) *
    (!tower && royalActive(p, 4) ? 0.8 : 1) *
    (has(p, 2) && !tower ? 0.75 : 1) *
    0.6 ** buff(6)
  const speed =
    (tower
      ? 1 + d * 0.12 + (boss ? 0.3 : 0) + (n % 5) * 0.035
      : 1 + ramp * 0.035 + [0, 0.13, 0.29, 0.5][p.done]) *
    (gear === 1 ? 1 - 0.08 * level : 1) *
    0.85 ** buff(1)
  // Keep the same prize weight when a new menu unlocks.
  // Keep the established weight curve independent of future menu timing changes.
  const levelNow = [0, 2, 5, 10, 16, 24, 36, 50, 70, 90, 115, 145, 180, 215, 255].filter(
    (w) => w <= 4 * (stageNo(p) - 1) + p.done,
  ).length
  const normalBonus = boss ? 2 : (n * 5 + 2 + Math.floor(p.contract / 2)) % 14
  let bonus = normalBonus
  // A species order should always allow a second choice, even when the rarest toy is unique.
  if (!tower && !training(p) && p.done === 1) {
    const duplicate = (id: number, i: number) => toys.some((v, j) => j !== i && v === id)
    if (!duplicate(toys[bonus], bonus)) bonus = toys.findIndex(duplicate)
  }
  // A full jaw needs space behind the chute partition on a fresh machine.
  // Keep the chosen target fixed once a failed grab has moved the pile.
  const saved = p.landings.road
  if (!tower && saved?.key === landingKey(p) && saved.bonus !== undefined) bonus = saved.bonus
  else if (!tower && d >= 2 && !p.done && !reuse && slots[bonus].x > 477 && slots[bonus].z > -190) {
    const clear = slots.findIndex((v, i) => i !== 3 && v.x < 460 && v.z < -80)
    if (clear >= 0) bonus = clear
  }
  const bossIndex = finale ? bonus : undefined
  if (bossIndex !== undefined) toys[bossIndex] = royalToy(stageNo(p))
  const cabinet = tower ? 'normal' : cabinetKind(p)
  const giant = cabinet === 'giant' ? bonus : undefined
  if (cabinet === 'wide' && !reuse) {
    for (const pos of slots) {
      pos.x = Math.min(pos.z > -106 ? 477 : 697, 405 + (pos.x - 405) * 1.09)
      pos.z += Math.min(0, pos.z) * 0.145
    }
  }
  const format = formatAt(p)
  const boxed = toys.map(
    (_, i) => !tower && (format === '상자' || (format === '혼합' && [3, 6, 8, 11, 13].includes(i))),
  )
  const exhibit = v2 && !tower ? exhibitAt(stageNo(p), p.done) : undefined
  if (exhibit) {
    const target = exhibitToy(exhibit)
    const alt = habitat(stageNo(p)).find((id) => id !== target)!
    for (let i = 0; i < toys.length; i++) if (toys[i] === target) toys[i] = alt
    toys[bonus] = target
    boxed[bonus] = exhibit.id === 'bridge'
    if (exhibit.id === 'chameleon') boxed.fill(false)
  }
  const king = royalToy(stageNo(p))
  const trait = finale && !tower && p.contract > 0 ? (nativeOf(king)?.trait ?? king) : undefined
  if (trait === 6 && !(finale && armorCount(stageNo(p)))) boxed[bonus] = true
  if (finale && (king === lastDragon || (v2 && !tower && actionFor(stageNo(p))))) boxed[bonus] = false
  if (giant !== undefined) {
    boxed.fill(false)
    // Scatter fourteen soft prizes across two layers, clear of the return chute.
    // Keep identities through refills. resumePile restores actual poses on a retry.
    const rand = seeded(47 * seed + 11 * p.done + 129)
    const layout = slots.map((_, i) => {
      const row = Math.floor(i / 5),
        col = i % 5
      const x = (row === 2 ? 144 + col * 88 : 147 + col * 124) + (rand() - 0.5) * 24
      const z = [-288, -148, 9][row] + (rand() - 0.5) * 36 - (row === 1 && col >= 3 ? 42 : 0)
      const y = [861, 953, 1045][row] + (rand() - 0.5) * 44 - (col % 2) * 121
      return { x, y, z, a: (rand() - 0.5) * 3.6 }
    })
    for (let j = layout.length - 1; j > 0; j--) {
      const k = Math.floor(rand() * (j + 1))
      ;[layout[j], layout[k]] = [layout[k], layout[j]]
    }
    // Keep the marked prize within the full opening of the claw.
    const open = layout.findIndex((v) => v.x > 205 && v.x < 462 && v.z < 0 && v.y < 900)
    ;[layout[giant], layout[open]] = [layout[open], layout[giant]]
    for (const [i, pos] of layout.entries()) slots[i] = pos
    const big = slots[giant]
    big.y = Math.min(782, big.y)
    for (const other of slots)
      if (other !== big && Math.hypot(other.x - big.x, other.z - big.z) < 148)
        big.y = Math.min(big.y, other.y - 142)
  }
  for (const [i, v] of slots.entries()) if (boxed[i]) v.a = Math.max(-0.28, Math.min(0.28, v.a))
  // Slot identities stay stable through retries, so the crown is never
  // replaced when a player moves or rescues the prize directly on top.
  const reinforcement = callForHelp(p) && !p.run.supportCleared
  const covers = reinforcement
    ? [bonus === 13 ? 12 : 13]
    : finale
      ? [13, 12, 11, 10].filter((i) => i !== bonus).slice(0, layersLeft(p))
      : []
  const cover = covers.at(-1)
  const multiple = finale && coverCount(p) >= 2
  const retainedPile = multiple && reuse && (p.support > 0 || p.removedLayers > 0)
  if (cover !== undefined) {
    if (reinforcement) boxed[cover] = false
    if (multiple && !retainedPile && covers.length >= 2)
      spreadStacks(slots, toys, boxed, bonus, covers, seed, cabinet === 'wide')
    const base = slots[bonus]
    base.a = 0
    if (covers.length >= 2) base.y = Math.max(base.y, 709 + 111 * covers.length)
    let y = base.y
    for (const [layer, i] of covers.entries()) {
      y -= boxed[layer ? covers[layer - 1] : bonus] ? 103 : 117
      const tilt = (layer % 2 ? -1 : 1) * (base.x > 400 ? -1 : 1)
      slots[i] = { ...base, x: base.x + tilt * 6, y, a: boxed[i] ? tilt * 0.04 : -tilt * 0.12 }
    }
  }
  const order = callForHelp(p)
    ? 'exact'
    : !tower && !training(p)
      ? p.done === 1
        ? 'species'
        : p.done === 2
          ? 'exact'
          : undefined
      : undefined
  // Returning players may have the cat before the new pet draw opens.
  const parcel = !tower && p.contract === 3 && !p.done && royalActive(p, 2) ? 11 : undefined
  if (parcel !== undefined) {
    const under = slots[12]
    slots[parcel] = { ...under, y: under.y - 104, x: under.x + 10, a: 0.04 }
  }
  const layer = v3 && !tower ? bumperAt(stageNo(p), p.done) : undefined
  const bumpers = !active(cleaner) && (v3 && !tower ? !!layer : !showcase && (tower || hasBumpers(p)))
  const general = v3 && !tower ? sharedAim(skill(4), skill(6), active(7)) : 0
  const rig: Rig = {
    forms: undefined,
    wide: cabinet === 'wide',
    giant,
    parcel,
    belt:
      !tower &&
      (v3
        ? floorAt(stageNo(p), p.done) === 'belt'
        : v2
          ? stageNo(p) >= 16 && stageNo(p) <= 20
          : d === 2 && stageNo(p) >= 16),
    ultraReady: !tower && p.contract >= ultraUnlock - 1,
    slick: !tower && p.contract === gripUnlock - 1,
    brake: !tower && royalActive(p, 7),
    fox: !tower && royalActive(p, 6) && !(p.stageUses & onceFlags.fox),
    order,
    trait: showcase && trait === 5 ? undefined : trait,
    inertia: !tower && !training(p),
    patrol: !tower && bumpers && (p.done >= 2 || trait === 5),
    // Snapshot hardware for this round: report() can clear cards while the result is still visible.
    kit: {
      lock: active(0) || rank >= 2,
      magnet: active(1) || rank >= 1 || gear === 0 || !!buff(0),
      magneticCard: active(1),
      pad: active(11),
      coin: active(2) || !!skill(0) || !!buff(4) || rank >= 6,
      parts: active(3) || !!skill(5) || !!buff(5) || gear === 2 || rank >= 4,
      clean: (v3 ? !!layer : hasBumpers(p)) && active(cleaner),
      twin: active(5) && !p.fever,
      motor:
        active(10) ||
        active(13) ||
        active(6) ||
        (finale && rank >= 5) ||
        (!tower && p.motor > 0) ||
        !!skill(1),
      stabilizer:
        active(12) || active(7) || !!skill(4) || (!tower && has(p, 2)) || !!buff(6) || rank >= 3,
      extra: active(8) || active(6),
      wide: active(9),
      slow: gear === 1 || !!skill(2) || !!buff(1) || (v3 && active(12)),
      shield: !!(buff(3) || buff(7)),
      precision: !!(buff(2) || skill(3) || skill(6) || skill(7)),
    },
    evolution: rank,
    theme: !tower ? machine(stageNo(p), d) : undefined,
    paint: !tower ? p.paint : undefined,
    bossIndex,
    reinforcement,
    boxed,
    cover,
    covers,
    boxReach: skill(6) - (v3 ? Math.floor(skill(6) / 2) : 0),
    sidePicks: finale ? supportLimit(p) - p.support : 0,
    weights: !tower
      ? toys.map((id, i) =>
          Math.min(
            p.contract < 3 ? 270 + bossGain(p.contract) - [30, 20, 10, 0][p.done] : Infinity,
            weight(levelNow, id) +
              stageExtra(p) +
              (boxed[i] ? 8 : 0) +
              (giant !== undefined ? 35 : 0) +
              (i === bossIndex
                ? Math.min(95, d * 16) + (trait === 1 ? 35 : 0) + (id === lastDragon ? 50 : 0)
                : 0),
          ),
        )
      : undefined,
    difficulty: !tower ? [0, 3, 6, 9][p.done] + ramp * 0.26 : 0,
    capacity: !tower ? roundCapacity(p) : undefined,
    overload: tower ? undefined : overloadLimit(stageNo(p)),
    toys,
    slots,
    seed,
    prior: bumpers && reuse ? p.bumpers : [],
    gold: !tower && p.fever > 0,
    assisted: !tower && (p.road === 0 || (!p.contract && !p.coached)),
    safety: active(0),
    sweep: bumpers && (boss || (tower ? n >= 5 : p.done >= 2)),
    bonus,
    speed: Math.max(0.55, speed) * (1 - skill(2) / 100) * (active(12) ? 0.75 : 1),
    reach: tower ? Math.min(reach, 40) : reach,
    magnet:
      general + (active(0) ? 18 : 0) + (active(11) ? 6 : 0) + (active(1) ? 12 : 0) + (rank >= 1 ? 4 : 0),
    sway:
      !tower && p.contract === gripUnlock - 1 && finale
        ? sway * 0.64
        : !tower && !p.contract && !p.coached
          ? 0
          : sway * (rank >= 3 ? 0.75 : 1) * (trait === 2 || trait === 7 ? 1.35 : 1),
    barrier: bumpers ? [215, 465, 340, 590][n % 4] : 0,
    gear,
    district: d,
  }
  if (!tower) configure(p, rig)
  const restored = resumePile(p, rig)
  if (v3 && !tower) {
    const gearSlow =
      gear === 1 ? 0.08 * level * (restored.mod === 1 ? (restored.tier! >= 2 ? 0.75 : 0.5) : 1) : 0
    restored.pace = Math.max(0.4, (1 - gearSlow) * (1 - skill(2) / 100) * (active(12) ? 0.75 : 1))
  }
  if (!tower && cloneAt(stageNo(p), p.done)) {
    const other = habitat(stageNo(p)).filter((id) => id !== king)
    restored.toys.forEach((id, i) => {
      if (id === king) restored.toys[i] = other[i % other.length]
    })
    restored.toys[bonus] = king
  }
  if (v2 && !tower) setupEvent(p, restored, stageNo(p))
  if (reinforcement && cover !== undefined) {
    // Size the ballast after all passive bonuses, before the player charges.
    const ballast = Math.min(powerGain, 30 + Math.floor(stageNo(p) / 8))
    restored.weights![cover] = liftReading(restored, cover).limit + ballast
    restored.sway = 0
  }
  // Apply the obstacle layer last, after a special cabinet has arranged its prizes.
  if (v3 && !tower) {
    restored.barrier = bumpers ? [215, 465, 340, 590][n % 4] : 0
    restored.patrol = bumpers && layer === 'swing'
    restored.sweep = false
  }
  if (v3 && finale)
    equipArmor(restored, p.run.armorHp, coverCount(p), crystalCount(stageNo(p)), p.run.armorSide)
  if (multiple) restored.buried = coveredSlots(restored.slots!, bonus, covers)
  return ready(n % 4, restored)
}
export function switchTrip(p: Journey, trip: Trip, code = '') {
  if (p.inFlight) return false
  if ((trip !== 'road' && !available(p, trip)) || (trip === 'visit' && !valid(code))) return false
  delete p.landings.tower
  p.trip = trip
  p.losses = 0
  p.visitor = code
  if (trip === 'visit') p.stats.visits++
  if (trip === 'tower') {
    p.floor = 1
    p.cards = []
    p.shields = 0
    p.buffs.fill(0)
  }
  return true
}
export function requested(p: Journey, s: State) {
  if (p.trip !== 'road' || !available(p, 'order')) return -1
  return s.rig?.bonus ?? -1
}
export function report(p: Journey, s: State, random = Math.random) {
  const win = s.outcome === 'escape',
    toy = s.rig!.toys[s.pick],
    tower = p.trip === 'tower'
  const extras: string[] = []
  p.attempts++
  if (win) p.wins++
  // Credit real prize deliveries including replays. No props, armor or enemies.
  if (v3 && win && (tower || p.trip === 'road') && toy !== undefined && !diversion(s)) {
    p.rescues++
    if (p.rescues % 50 === 0 && available(p, 'train'))
      extras.push('누적 ' + p.rescues + '마리 · 열차에서 보상 받기')
  }
  if (p.trip === 'test' || p.trip === 'visit') {
    if (win) {
      if (p.trip === 'test') {
        p.proof = s.ticks
        p.proofX = s.pivot!
        p.proofZ = s.originZ!
      }
      const code = p.trip === 'test' ? p.design : p.visitor
      if (!p.personal[code]) {
        p.coins += 25
        extras.push('첫 공략 +25코인')
      }
      p.personal[code] = Math.min(p.personal[code] ?? Infinity, s.ticks)
      extras.push('최단 ' + (p.personal[code] / 60).toFixed(2) + '초')
    }
    return extras
  }
  rememberLanding(p, s)
  if (s.rig?.event?.armor) p.run.armorSide = s.rig.event.armor.side
  const limited = !tower && s.rig!.toys.length > 0
  if (limited && !p.inFlight) {
    p.spent++
    p.heartsSpent++
  }
  if (limited && s.pull?.damage && s.rig?.event?.armor) {
    const { index, damage } = s.pull
    const hp = s.rig.event.armor.hp.slice()
    hp[index] = Math.max(0, hp[index] - damage)
    p.run.armorHp = hp
    p.inFlight = false
    return extras
  }
  if (limited) {
    settleJob(p, s, win, extras)
    if (s.foxSaved) {
      p.stageUses |= onceFlags.fox
      extras.push(names[p.partner] + ' · 미끄럼 방지')
    }
    if (
      win &&
      (s.pick === s.rig!.cover || s.pick === s.rig!.parcel) &&
      royalActive(p, 2) &&
      !(p.stageUses & onceFlags.refund)
    ) {
      p.stageUses |= onceFlags.refund
      p.heartsSpent = Math.max(0, p.heartsSpent - 1)
      extras.push(names[p.partner] + ' · 하트 +1')
    }
  }
  p.inFlight = false
  if (!tower && s.rig?.slots?.length) {
    const r = s.rig
    p.logbook.push({
      buddy: p.partner,
      cards: [...p.stageCards],
      boxed: !!r.boxed?.[s.pick],
      boss: r.bossIndex === s.pick,
      win,
    })
    if (p.logbook.length > 200) p.logbook.shift()
    p.binDistrict = r.district
    // Remove the conveyor offset so it does not accumulate between grabs.
    const landed = s.live?.map((q, i) => ({
      ...q,
      x: q.x - (prize(r, s.ticks, i).x - r.slots![i].x),
    }))
    if (!win && s.outcome === 'drop' && s.pick === r.cover && s.live && r.bossIndex !== undefined) {
      const top = s.live[s.pick],
        base = s.live[r.bossIndex]
      if (Math.hypot(top.x - base.x, top.z - base.z) > 105) {
        clearLayer(p)
        extras.push('위 경품이 옆으로 굴러갔어!')
      }
    }
    const next =
      win && pairStart(s)
        ? refillBox(landed ?? r.slots!, s.pick, p.road + 31 * r.district)
        : win
          ? pack(
              landed ?? r.slots!,
              s.pick,
              p.road + 31 * r.district,
              r.wide,
              r.buried !== undefined && s.pick !== r.bossIndex,
            )
          : (s.live ?? r.slots!)
    p.bin = next.map((pos, i) => ({
      ...pos,
      id:
        win && i === s.pick
          ? drawToy(
              stageNo(p),
              seeded(31 * p.contract + 7 * p.done + p.support + 79),
              toy,
              !legendaryCandidate(p.contract) || r.toys.some((v, j) => j !== i && toyGrades[v] === 3),
            )
          : r.toys[i],
    }))
    p.bumpers = s.balls ?? []
    if (win) p.coached = true
  }
  if (limited && s.rig?.event && eventOutcome(p, s)) return extras
  if (!win) {
    if (limited) p.challenge.run = 0
    p.stats.failures++
    p.losses++

    if (tower) {
      if (p.shields && (p.buffs[7] || s.outcome === 'drop')) {
        const id = p.buffs[3] && s.outcome === 'drop' ? 3 : 7
        p.buffs[id]--
        p.shields--
        extras.push('보호 1회 사용')
      } else {
        extras.push(p.floor + '층에서 종료 · 최고 ' + p.record + '층')
        switchTrip(p, 'road')
      }
    } else if (limited && !remainingLives(p) && p.stageFailures === 2) extras.push('다음 도전 조준 +5mm')
    return extras
  }
  p.losses = 0
  if (p.stats.firstWin < 0) p.stats.firstWin = p.stats.ms
  const delivery = requested(p, s) === s.pick
  if (!tower && s.rig!.bossIndex !== undefined && s.pick !== s.rig!.bossIndex) {
    // A cleared top prize stays off the crown across reloads and retries.
    if (s.pick === s.rig!.cover) clearLayer(p)
    if (p.support < supportLimit(p)) {
      p.support++
      if (p.support > p.paidSupport) {
        p.paidSupport = p.support
        p.boarded++
        p.lastToy = toy
        p.crew[toy]++
        p.parts++
      }
    }
    return extras
  }
  if (limited) {
    p.heartsSpent = 0
    resetStep(p)
  }
  // Replayed steps deal fresh cards but do not unlock levels or pay twice.
  if (limited && p.done < p.paidSteps) {
    p.done++
    if (!p.contract) {
      p.coached = p.done >= 2
      p.offers = []
      return []
    }
    p.offers = remainingLives(p) ? deal(false, random, p.stageCards, [], cleanerAvailable(p)) : []
    return ['카드 다시 선택']
  }
  if (limited) p.paidSteps = p.done + 1
  if (!tower) p.lessonAt = ++p.road
  const factor = (i: number) => (tower ? 0 : abilityPower(p, i))
  let coins = 12 + (tower ? 20 * p.buffs[4] : factor(0)),
    parts = 2 + (tower ? p.buffs[5] * 2 : factor(5) + (p.equipment === 2 ? p.levels[2] : 0))
  const rush = !tower && toy !== undefined && p.fever > 0
  if (toy !== undefined && !tower) {
    p.boarded++
    if (s.rig?.mod === 2 && p.done === 3)
      parts -= s.rig.tier! >= 2 ? Math.ceil(p.levels[2] / 2) : p.levels[2]
    if (evolution(p) >= 4) parts++
    if (evolution(p) >= 6) coins += 15
    if (evolution(p) >= 7) parts += 2
    p.lastToy = toy
    const quest = p.challenge
    quest.best = Math.max(quest.best, ++quest.run)
    quest.kinds |= 1 << (toy < 8 ? toy : 8 + (toy % 3))
    if (s.rig!.bonus === s.pick) {
      quest.stars++
      if (royalActive(p, 0) && !(p.stageUses & onceFlags.star) && p.done < 3) {
        p.stageUses |= onceFlags.star
        p.bonusStep = p.done + 1
        extras.push(names[p.partner] + ' · 다음 구출에 별')
      }
    }
    const start = prize(s.rig!, s.ticks, s.pick)
    const precise = Math.hypot(start.x - s.pivot!, start.z - s.originZ!) <= 15
    if (precise) quest.centres++
    if ((royalActive(p, 1) && s.powered) || (royalActive(p, 3) && precise)) coins += 20
    if ((s.rig!.bonus === s.pick || (v3 && !p.contract && !p.done)) && p.letters[district(p)] < 0) {
      p.letters[district(p)] = toy
    }
    if (p.stageCards.includes(2)) coins += 20
    if (p.stageCards.includes(3)) parts += 3
    if (rush) p.fever--
    else if (
      p.contract > 0 &&
      (s.rig!.bonus === s.pick || p.bonusStep === p.done) &&
      (p.stars += p.stageCards.includes(5) ? 2 : 1) >= 3
    ) {
      p.stars = 0
      p.fever = 3
    }
  }
  if (toy !== undefined) {
    const first = p.crew[toy]++ === 0
    if (tower) extras.push('구출 ' + names[toy])
    if (first) coins += 15
    if (!delivery && s.rig?.bonus === s.pick) coins += 5
    if (delivery) {
      p.deliveries++
      coins += 10
      if (p.deliveries % 3 === 0) parts += 5
      if (p.deliveries % 3 === 0) extras.push('목표 인형 3개 달성 · 부품 5개 포함')
    }
  } else p.escapes++
  if (tower) {
    p.record = Math.max(p.floor, p.record)
    if (p.floor % 10 === 0) {
      parts += 10
      coins += 100
      extras.push('특수 기계 돌파')
    }
    p.floor++
    // Never offer an accuracy card that cannot increase the tower's capped range.
    const capped = p.buffs[0] * 4 + p.buffs[2] * 9 >= 17
    const pool = perks.map((_, i) => i).filter((i) => !capped || (i !== 0 && i !== 2))
    p.cards = Array.from({ length: 3 }, () => {
      const pick = drawGrade(pool, towerGrade, random)
      pool.splice(pool.indexOf(pick), 1)
      return pick
    })
  } else {
    if (toy !== undefined && ++p.done >= goal(p)) {
      if (s.rig?.bossIndex === s.pick && toy >= 0 && toy < names.length) {
        if (toy < 8) p.crowns |= 1 << toy
        else p.royalBook[toy] = true
        if (recruitAt(stageNo(p)) && toy === royalToy(stageNo(p)) && !p.pets[toy]) p.pets[toy] = 1
        if (petTicketAt(p.contract + 1)) {
          p.petTickets++
          extras.push('펫 뽑기권 +1')
        }
      }
      if (p.contract > 0 && sideQuest(p).met) {
        p.redraws++
        extras.push('추가 목표 달성 · 카드 교체권 +1')
      }
      p.challenge = { centres: 0, stars: 0, kinds: 0, run: 0, best: 0 }
      const ticket = ticketsEarned(p.contract)
      if (ticketsEarned(p.contract + 1) > ticket) p.bonusDecks[ticket] = p.stageCards.slice()
      p.stageCards = []
      p.redrawCost = 0
      p.offers = []
      const previousLoad = loadLimit(p, false)
      parts += bossParts(p)
      p.bonusStep = -1
      p.heartsSpent = p.stageFailures = p.paidSteps = p.spent = 0
      p.run = blankRun()
      p.contract++
      awardBoss(p, extras, gates.includes(((p.contract - 1) % routeLength) + 1))
      p.stageUses = 0
      p.binDistrict = -1
      if (gates.includes(p.contract)) extras.unshift('집게 진화! ' + upgrades[evolution(p) - 1])
      if (previousLoad < loadLimit(p, false))
        extras.unshift('영구 강화 · ' + previousLoad + 'g → ' + loadLimit(p, false) + 'g')
      p.uncovered = false
      p.removedLayers = 0
      p.legacyStack = -1
      p.support = p.paidSupport = 0
      p.done = 0
      coins += 30
      parts += has(p, 7) ? 7 : 2
      if (p.contract % routeLength === 0) {
        p.loops++
        extras.push(
          v3 ? '0번 승강장 도착 · 유리 너머에서 톡, 톡' : '궤도 기지 오락실 개장! 다음 막차가 출발해요',
        )
      }
    }
    if (!p.contract) p.coached = p.done >= 2
    if (p.contract > 0 && p.done > 0 && remainingLives(p) > 0) {
      p.openingChoice = p.contract === 1 && p.done === 1 && p.road === 5
      p.offers = deal(p.openingChoice, random, p.stageCards, [], cleanerAvailable(p))
    }
    const { level, current } = progress(p)
    if (current.wins === p.road && !p.retained.includes(current.key))
      extras.push('Lv.' + level + ' · ' + current.title + ' 열림')
  }
  if (rush) coins *= 2
  p.coins += coins
  p.parts += parts
  if (!limited) extras.push('코인 +' + coins + ' · 부품 +' + parts)
  return extras
}
