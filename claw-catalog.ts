import { v3, encounterMoves, callStages, cloneStages } from './claw-v3.ts'
import { exhibitAt, exhibits, exhibitToy, returningExhibits } from './claw-exhibits.ts'
import { attackPattern } from './claw-boss.ts'
import { gifts } from './claw-v2.ts'
import {
  fresh,
  names,
  bumperAt,
  gripUnlock,
  ultraUnlock,
  mission,
  motorMax,
  routeLength,
  royalToy,
  stagePets,
  ticketPets,
} from './claw-journey.ts'

export type Practice = {
  id: string
  stage: number
  round: number
  title?: string
  hint?: string
  face?: number
  tile?: number
  tab?: number
  hand?: number[]
  expanded?: boolean
}
function cabinet(id: string, stage: number, round: number, title: string, hint: string): Practice {
  return { id, stage, round, title, hint, face: royalToy(stage) }
}
const presets: Practice[] = [
  ...exhibits.map((item) => ({
    id: item.id,
    stage: item.stage,
    round: item.round,
    title: item.title,
    hint: item.goal,
    face: exhibitToy(item),
  })),
  { id: 'parts', stage: 2, round: 2, title: '태엽 너구리', hint: '특수 인형 · 부품 +5', face: 5 },
  { id: 'penguin', stage: 3, round: 2, title: '얼음 펭귄', hint: '이번 판 이동 정지', face: 4 },
  cabinet('large', 3, 3, '와이드 기계', '넓은 판에서 목표 찾기'),
  { id: 'box', stage: 4, round: 2, title: '상자 뽑기', hint: '같은 종류의 상자 구출', tile: 11 },
  cabinet('slick', 2, 4, '미끄러운 왕관', '몸통 안쪽을 깊게 잡기'),
  cabinet('tiny', 5, 4, '작은 왕관', v3 ? '병아리 왕관 구출' : '회전판 위 정밀 조준'),
  cabinet('heavy', 7, 4, '무거운 왕관', '하중을 보고 조준'),
  cabinet('mixed', 11, 1, '혼합 기계', '인형과 상자 속 목표'),
  cabinet('balance', 17, 4, '무게중심', '움직이는 왕관의 중심'),
  cabinet('turn', 25, 4, '방향 전환', '왕관이 돌아올 때 조준'),
  ...(!v3 ? [cabinet('wheelbox', 11, 2, '와이드 회전판', '인형과 상자가 회전')] : []),
  cabinet('firstStrike', 11, 4, '첫 보스 공격', '공격을 피해 상자 구출'),
  cabinet('erratic', 12, 4, '강철 티라노', '발 구르기 뒤에 조준'),
  cabinet('boxbelt', 16, 2, '상자 컨베이어', '움직이는 상자 뽑기'),
  cabinet('bigbelt', 18, 2, '점보 컨베이어', '움직이는 점보 인형'),
  cabinet('widebelt', 19, 1, '와이드 컨베이어', '넓은 판에서 이동'),
  cabinet('volley', 22, 4, '빙정 와이번', '날개 바람에 인형이 밀려'),
  cabinet('alien', 39, 4, '외계인 염력', '인형이 뜨면 기계가 기울어'),
  cabinet('puff', 42, 4, '운석 두꺼비', '커진 몸으로 인형 밀기'),
  cabinet('haunt', 55, 4, '악몽 인형', '앞뒤로 기울어지는 기계'),
  cabinet('sweep', 64, 4, '월식 구미호', '꼬리로 인형 밀어내기'),
  ...(!v3 ? [cabinet('cartons', 41, 3, '상자 회전판', '회전하는 목표 상자')] : []),
  cabinet('boxrail', 44, 2, '상자 레일', '빠른 집게로 상자 조준'),
  cabinet('fastRail', 38, 2, '고속 자동 레일', '빠른 집게로 점보 인형'),
  cabinet('sun', 48, 4, '태양 배송', '왕관을 잡고 직접 배송'),
  cabinet('kraken', 50, 4, '공허 크라켄', '기계 흔들기와 연속 공격'),
  cabinet('barrage', 52, 4, '상자 보스', '연속 공격 속 상자 구출'),
  {
    id: 'quarter',
    stage: 8,
    round: 2,
    title: '90도 회전',
    hint: '기계가 멈추면 조준',
    face: royalToy(8),
  },
  {
    id: 'rotate',
    stage: 15,
    round: 2,
    title: '회전 기계',
    hint: '화면 기준으로 이동',
    face: royalToy(15),
  },
  {
    id: 'tilt',
    stage: 25,
    round: 3,
    title: '빙판 기계',
    hint: '인형이 좌우로 이동',
    face: royalToy(25),
  },
  {
    id: 'squid',
    stage: 34,
    round: 4,
    title: '대왕오징어',
    hint: '기둥을 잡고 흔들기',
    face: royalToy(34),
  },
  { id: 'orbit', stage: 40, round: 2, title: '달 기지', hint: '저중력 · 반대 회전', face: royalToy(40) },
  ...(v3
    ? [cabinet('round-71-2', 71, 2, '달빛 회전 기계', '기계가 도는 동안 화면 기준으로 이동')]
    : [
        {
          id: 'double',
          stage: 55,
          round: 3,
          title: '이중 회전',
          hint: '기계와 반대로 도는 판',
          face: royalToy(55),
        },
      ]),
  { id: 'gold', stage: 2, round: 1, title: '황금 곰', hint: '특수 인형 · 코인 +60', face: 1 },
  { id: 'bolt', stage: 4, round: 1, title: '번개 병아리', hint: '다음 뽑기 하중 +80g', face: 0 },
  ...(!v3
    ? [{ id: 'wheel', stage: 5, round: 1, title: '태엽 회전판', hint: '얼음 펭귄으로 정지', face: 4 }]
    : []),
  {
    id: 'ice',
    stage: 5,
    round: 2,
    title: '전설 카드',
    hint: '얼음 시계 · 중력 · 역행',
    tile: 35,
    hand: [14, 17, 16],
  },
  ...(v3
    ? []
    : [{ id: 'seal', stage: 6, round: 3, title: '달빛 여우', hint: '특수 인형 · 보스 봉인', face: 6 }]),
  {
    id: 'wolf',
    stage: 6,
    round: 4,
    title: '그림자 늑대',
    hint: v3 ? '분신 둘 사이에서 본체 한 번 구출' : '분신 구별 · 본체 3회 뽑기',
    face: 7,
  },
  { id: 'pair', stage: 7, round: 2, title: '짝 맞추기', hint: '같은 번호 위치 기억', tile: 11 },
  { id: 'delivery', stage: 9, round: 3, title: '직접 배송', hint: '출구 위에서 놓기', tile: 45 },
  {
    id: 'giant',
    stage: 10,
    round: 3,
    title: '점보 인형',
    hint: '대형 인형만 가득한 판',
    face: royalToy(10),
  },
  {
    id: 'rail',
    stage: 14,
    round: 2,
    title: '자동 레일',
    hint: '가로 고정 · 세로 고정',
    face: royalToy(14),
  },
  { id: 'belt', stage: 17, round: 2, title: '혼합 컨베이어', hint: '움직이는 인형과 상자', tile: 45 },
  {
    id: 'echo',
    stage: 24,
    round: 4,
    title: '극광 보석',
    hint: '보석으로 하중 +40g',
    face: royalToy(24),
  },
  {
    id: 'star',
    stage: 30,
    round: 4,
    title: '산호 배송',
    hint: '왕관 인형 직접 배송',
    face: royalToy(30),
  },
  {
    id: 'wide',
    stage: 36,
    round: 4,
    title: '해파리 보석',
    hint: '보석으로 자석 +18mm',
    face: royalToy(36),
  },
  {
    id: 'rush',
    stage: 39,
    round: 3,
    title: '고속 배송',
    hint: '빠른 왕복 집게',
    face: royalToy(39),
  },
  {
    id: 'thorn',
    stage: 54,
    round: 4,
    title: '가시 결계',
    hint: '보석 2개로 결계 해제',
    face: royalToy(54),
  },
  {
    id: 'storm',
    stage: 60,
    round: 4,
    title: '유성 배송',
    hint: '보석 획득 후 직접 배송',
    face: royalToy(60),
  },
  {
    id: 'dragon',
    stage: 66,
    round: 4,
    title: '암흑 드래곤',
    hint: '결계 해제 · 드래곤 구출',
    face: royalToy(66),
  },
  {
    id: 'duel',
    stage: 66,
    round: 4,
    title: '드래곤 연속 공격',
    hint: '가로 · 세로 연속 공격',
    face: royalToy(66),
  },
  { id: 'train', stage: 23, round: 1, tab: 1, title: '열차', hint: '승무원 배치 · 수익', tile: 14 },
  { id: 'garage', stage: 28, round: 1, tab: 0, title: '정비소', hint: '장비 강화 · 개조', tile: 13 },
  { id: 'pets', stage: 66, round: 1, tab: 5, title: '펫 뽑기', hint: '뽑기권 10장', tile: 11 },
  { id: 'book', stage: 66, round: 1, tab: 5, title: '펫 도감', hint: '펫 교체 · 강화', tile: 16 },
]
if (v3) {
  for (const item of presets) {
    const target = encounterMoves[item.id]
    if (target) {
      item.stage = Math.floor(target / 10)
      item.round = target % 10
      if (item.face !== undefined && !exhibits.some((e) => e.id === item.id))
        item.face = royalToy(item.stage)
    }
    if (item.id === 'barrage') {
      item.title = '가시 갓'
      item.hint = '연속 공격 속 파츠 제거'
    }
    if (item.id === 'puff') item.hint = '운석 등가시를 떼고 구출'
    if (item.id === 'firstStrike') item.hint = '빨간 선을 피해 왕관 구출'
    if (item.id === 'rail') item.hint = '가로 고정 · 세로 고정'
    if (item.id === 'boxrail') item.hint = '빠른 집게로 상자 조준'
    if (item.tab !== undefined && item.stage === 66) item.stage = routeLength
  }
  presets.push(
    ...cloneStages.map(({ stage }) =>
      cabinet(
        'clone-' + stage,
        stage,
        3,
        names[royalToy(stage)] + ' 분신',
        '분신 둘 사이에서 본체 한 번 구출',
      ),
    ),
    ...returningExhibits.map((item) => ({
      id: item.medium === 'snow' ? 'snow' : 'round-' + item.stage + '-' + item.round,
      stage: item.stage,
      round: item.round,
      title: item.title,
      hint: item.goal,
      face: exhibitToy(item),
    })),
    cabinet('round-42-2', 42, 2, '운석 기울기', '기울기가 멈출 때 조준'),
    cabinet('round-51-2', 51, 2, '천공 회전 기계', '회전에 맞춰 조준'),
    cabinet('round-57-2', 57, 2, '수정 배송', '빠르게 왕복하는 집게로 배송'),
    cabinet('round-79-2', 79, 2, '시간 상자', '색이 같은 상자의 번호 기억'),
    cabinet('round-69-2', 69, 2, '거울 역회전', '떠오르는 인형 조준'),
    cabinet('round-83-2', 83, 2, '히드라 회전 기계', '기계가 도는 동안 화면 기준으로 이동'),
    ...callStages.map(([stage, round]) =>
      cabinet(
        'support-' + stage,
        stage,
        round,
        '보스의 지원군',
        stage >= ultraUnlock ? '파워·울트라로 지원군 제거' : '파워 그립으로 지원군 제거',
      ),
    ),
    {
      id: 'assist',
      stage: 74,
      round: 2,
      title: '펫과 강화 카드',
      hint: '감속 펫 · 방해 공과 가시',
      face: exhibitToy(exhibitAt(74, 1)!),
      hand: [4, 12, 7],
    },
    {
      id: 'assist-boss',
      stage: 80,
      round: 4,
      title: '파츠전 강화 카드',
      hint: '상자 펫 · 보스 공격 예고',
      face: royalToy(80),
      hand: [12, 1, 13],
    },
    cabinet('moonpin', 38, 4, '달토끼 귀걸이', '손잡이를 당겨 보호막 해제'),
    cabinet('honeycomb', 40, 4, '벌집 방패', '방패를 떼고 우주 벌 구출'),
    {
      id: 'collection',
      stage: 84,
      round: 1,
      tab: 1,
      title: '구출 기록',
      hint: '300마리 보상 체험',
      tile: 14,
    },
    cabinet('armor', 43, 4, '유성 꼬리핀', '손잡이를 당겨 저항 파괴'),
    cabinet('resist', 80, 4, '시계 태엽', '태엽 3개를 뽑고 본체 구출'),
    cabinet('cloud', 61, 2, '구름 정원', '회전이 멈추면 조준'),
    cabinet('peacock', 63, 4, '바람 공작', '날개 돌풍 · 왕관 이동'),
    cabinet('spire', 66, 4, '천공 보석', '보석을 구출한 뒤 왕관 뽑기'),
    cabinet('prism', 67, 2, '유리 정원', '짝 맞추기 · 위치 기억'),
    cabinet('mask', 69, 4, '거울 가면', '앞뒤 기울기 · 왕관 이동'),
    cabinet('fair', 72, 4, '축제 배송', '보석 구출 후 출구에 놓기'),
    cabinet('mine', 73, 3, '별의 광맥', '고속 자동 레일'),
    cabinet('golem', 76, 4, '모루 골렘', '발 구르기 · 왕관 이동'),
    cabinet('forge', 78, 4, '별빛 결계', '보석 두 개로 결계 풀기'),
  )
}
if (v3)
  for (const item of presets) {
    if (item.tab === undefined && !item.hand && bumperAt(item.stage, item.round - 1))
      item.hint = '방해 공 · ' + item.hint
  }
// Keep variants of the same round together. Hub presets use a late-game
// save for equipment and pets, so their test stage isn't a playable label.
const rounds = presets
  .filter((item) => item.tab === undefined)
  .sort((a, b) => a.stage - b.stage || a.round - b.round)
export const shelves = (v3 ? [12, 28, 44, 60, routeLength] : [5, 10, 23, 39, routeLength]).map(
  (end, i, ends) => {
    const start = (ends[i - 1] ?? 0) + 1
    const items = rounds.filter((item) => item.stage >= start && item.stage <= end)
    return { name: Math.max(2, start) + '~' + end, items, start, end }
  },
)
shelves.push({
  name: '성장',
  items: presets.filter((item) => item.tab !== undefined),
  start: 0,
  end: 0,
})
export const practiceById = (id: string | null) => presets.find((item) => item.id === id)

// Build a disposable run without loading, migrating or overwriting any campaign.
export function practiceJourney({ stage, round, tab, id, hand }: Practice) {
  const p = fresh()
  const done = round - 1
  Object.assign(p, {
    contract: stage - 1,
    road: 4 * (stage - 1) + done,
    done,
    paidSteps: done,
    coached: stage !== 1 || round > 2,
    started: true,
    gripTrained: id !== 'jump' || stage > gripUnlock || (stage === gripUnlock && done > 0),
    ultraTrained: id !== 'jump' || stage > ultraUnlock || (stage === ultraUnlock && done > 0),
    stageCards: stage === 1 ? [] : [10, 7, 9].slice(0, done - Number(!!hand)),
    offers: hand?.slice() ?? [],
    coins: 3000,
    parts: 600,
    petTickets: stage >= 12 ? 10 : 0,
    tips: [
      'cards',
      'stack',
      'magnet',
      'motor',
      'pets',
      'upgrade',
      'staff',
      'train',
      'order',
      'forge',
      'crown',
      'ball',
      'belt',
    ],
  })
  if (id === 'assist' || id === 'assist-boss') {
    p.partner = id === 'assist' ? 2 : 6
    p.pets[p.partner] = 1
    p.crewLevels[p.partner] = 3
  }
  // Size the trial motor to the machine, including the heaviest box in the pile.
  if (stage >= 4) {
    const rig = mission(p).rig!
    p.motor = Math.min(motorMax, Math.max(1, Math.ceil((Math.max(...rig.weights!) - rig.capacity!) / 30)))
  }
  if (id === 'duel') p.run.rune = 2
  if (tab === 0) {
    p.levels = [3, 4, 5]
    p.motor = 20
    p.equipment = 0
    Object.assign(p.forge, { plans: 15, cores: 50 })
  }
  if (tab === 1) {
    p.fleet = 1
    p.boarded = id === 'collection' ? 300 : 30
    p.rescues = p.boarded
    if (id === 'collection') p.medals = 1
    p.bank = 120
    for (const i of [0, 1, 2, 4, 7, 19]) p.crew[i] = 5
  }
  if (id === 'book') {
    for (const i of [...stagePets, ...ticketPets]) p.pets[i] = 5
    p.partner = 0
  }
  return p
}

// Derive repeat entries from real opening positions, including the exclusions
// that give rail, pairs and giant machines priority over moving floors.
function repeat(stage: number, round: number): Practice | undefined {
  const p = {
    ...fresh(),
    started: true,
    coached: true,
    contract: stage - 1,
    road: (stage - 1) * 4 + round - 1,
    done: round - 1,
    paidSteps: round - 1,
  }
  const r = mission(p, true).rig!,
    e = r.event!
  if (
    (r.cover !== undefined && !r.reinforcement) ||
    stage === 1 ||
    (round === 1 && (stage === gripUnlock || stage === ultraUnlock))
  )
    return
  const id = 'round-' + stage + '-' + round
  const kind =
    r.giant !== undefined
      ? '점보 인형'
      : r.boxed?.every(Boolean)
        ? '상자'
        : r.boxed?.some(Boolean)
          ? '인형과 상자'
          : r.wide
            ? '와이드 기계'
            : '봉제 인형'
  const entry = (title: string, hint: string) => cabinet(id, stage, round, title, hint)
  if (r.reinforcement)
    return entry(
      '보스의 지원군',
      stage >= ultraUnlock ? '파워·울트라로 지원군 제거' : '파워 그립으로 지원군 제거',
    )
  if (e.exhibit)
    return { ...entry(e.exhibit.item.title, e.exhibit.item.goal), face: exhibitToy(e.exhibit.item) }
  if (e.armor && e.armor.kind !== 'ward' && e.armor.kind !== 'cover' && !e.action && !e.motion)
    return entry(e.armor.name, '파츠를 떼고 본체 구출')
  if (e.motion && e.motion !== 'attack')
    return entry(
      (
        {
          quarter: '90도 회전',
          rotate: '회전 기계',
          tilt: '기울기',
          orbit: '역회전',
          double: '이중 회전',
        } as const
      )[e.motion],
      kind + ' 조준',
    )
  if (e.special === 'pair') return entry('짝 맞추기', '상자 번호의 위치 기억')
  if (e.special === 'delivery') return entry(stage >= 24 ? '고속 배송' : '직접 배송', '출구 위에서 놓기')
  if (e.special === 'rail') return entry(stage >= 38 ? '고속 자동 레일' : '자동 레일', kind + ' 조준')
  const boss = r.bossIndex !== undefined
  if (e.wheel) return entry('태엽 회전판', boss ? '회전하는 왕관 구출' : kind + ' 회전')
  if (r.belt) return entry('컨베이어', boss ? '움직이는 왕관 구출' : kind + ' 이동')
  if (boss && attackPattern(stage)) return entry('왕관 구출', kind + ' · 공격 피하기')
  if (boss && r.giant !== undefined) return entry('점보 왕관', '대형 왕관 인형 구출')
  if (boss && r.trait !== undefined) return entry('왕관 구출', kind + ' · 중심 조준')
  if (e.gift) {
    const [title, hint, face] = gifts[e.gift.id]
    return { ...entry(title, hint), face }
  }
  if (!boss && r.giant !== undefined)
    return entry(
      kind,
      r.order === 'species'
        ? '같은 종류 구출'
        : r.order === 'exact'
          ? '지정 경품 구출'
          : '목표 인형 구출',
    )
}
const expanded = new Map<number, Practice[]>()
export function entriesFor(page: number, all: boolean) {
  const { start, end, items } = shelves[page]
  if (!all || !start) return items
  if (!expanded.has(page)) {
    const list: Practice[] = []
    for (let stage = start; stage <= end; stage++)
      for (let round = 1; round <= 4; round++) {
        const featured = items.filter((item) => item.stage === stage && item.round === round)
        if (featured.length) list.push(...featured)
        else {
          const item = repeat(stage, round)
          if (item) list.push(item)
        }
      }
    expanded.set(page, list)
  }
  return expanded.get(page)!
}
