import { v3 } from './claw-v3.ts'
// A passenger's punched ticket connects crane play with the permanent train.
export const chapters = [
  [
    '마지막 회수 명령',
    '내일 오락실을 철거한대. 집게로 친구들을 꺼내 줘! 막차 별밤호가 마지막 희망이야.',
    '내 꼬리에 묶인 편지 좀 봐. 궤도 기지의 아이들이 오락실을 열고 싶대. 우리도 같이 갈까?',
  ],
  [
    '모래 속 발자국',
    '사막 한가운데서 선로가 끊겼어. 저 큰 발자국을 봐. 공룡이 지나간 걸까?',
    '뿔공룡이 모래를 밀어 냈어. 화산 아래에 동굴이 있어!',
  ],
  [
    '마지막 발자국',
    '화산을 지나자 눈이 내려. 익룡이 날개로 눈을 막아 주는 동안 터널을 찾아 줘.',
    '설인이 터널 입구를 열었어. 얼음 속에 불빛이 보여!',
  ],
  [
    '얼어붙은 신호기',
    '터널 신호가 끊겼어. 어둠 속에서 별표를 흔드는 친구를 찾아 줘.',
    '유리창에 비친 별빛인 줄 알았는데, 앞차의 꼬리등이었어. 바다 아래로 길이 이어져!',
  ],
  [
    '빙하 아래',
    '빙벽 끝에서 선로가 바다로 들어가. 해구를 비출 초롱아귀를 찾아 줘.',
    '초롱아귀가 산호 정원을 비추고 있어. 진주가 박힌 선로가 심해로 이어져!',
  ],
  [
    '유리 너머의 불빛',
    '바닷물이 차기 전에 남은 기계를 비워야 해. 별표 옆에 발사대 열쇠가 보여.',
    '열쇠가 돌아갔어. 천장이 열리고 선로가 하늘로 솟아올라. 창밖을 봐!',
  ],
  [
    '달로 가는 선로',
    '해룡이 파도를 열었어. 발사대에 도착하면 달토끼에게 별밤호의 편지를 전해 줘.',
    '달 기지를 지나자 은하 중심에서 신호가 보여. 아이들이 기다리고 있대.',
  ],
  [
    '사라진 개장 종',
    '기지에 간판을 달았어. 그런데 개장 종을 실은 마지막 객차가 보이지 않아.',
    '마지막 객차가 공허 속으로 사라졌어. 건너편에 작은 등불이 보여!',
  ],
  [
    '공허를 건너는 빛',
    '크라켄이 등불을 건네주네. 황혼 숲에서 마지막 객차를 찾아보자.',
    '정령이 길을 열자 성채가 보여. 탑에서 종소리가 들려!',
  ],
  [
    '시간의 문',
    '유령 기사가 시계탑을 지키고 있어. 얼어붙은 시계가 다시 움직이면 길이 열릴 거야.',
    '시계가 자정을 알리자 달이 붉게 변했어. 절벽에 객차가 걸려 있어!',
  ],
  ...(v3
    ? ([
        [
          '하늘로 이어지는 선로',
          '구름 아래에서 종이 울려. 날개를 펼친 새가 끊어진 길을 가리켜.',
          '종을 세 번 울리자 거울 속에서 관람차에 불이 들어왔어!',
        ],
        [
          '거울 속 승차권',
          '거울마다 다른 열차가 비쳐. 불빛이 두 번 깜빡이는 칸을 찾아봐.',
          '진짜 열차를 찾았어. 바퀴 하나가 별처럼 뜨겁네.',
        ],
        [
          '식지 않는 모루',
          '작은 대장장이들이 하늘에서 떨어진 별을 두드리고 있어.',
          '별을 펴서 마지막 레일을 만들었어. 이제 용의 왕국으로 가자!',
        ],
      ] as const)
    : []),
  [
    '용이 지키는 마지막 객차',
    '성채 꼭대기에서 종소리가 들려. 암흑 드래곤이 객차를 날개로 감싸고 있어.',
    '기차가 절벽에서 떨어지지 않게 붙들고 있었구나. 용도 함께 데려가자!',
  ],
] as const
// IDs are persisted in loadouts and history. Retired cards (2 and 5) still resolve there.
import { v2 } from './claw-v2.ts'
export const passes = [
  ['안전 고리', '깊게 잡으면 옆 미끄럼 방지 · 과적 제외', '조준 여유 +18mm'],
  ['자석 집게', '조금 빗나가도 깊게 잡아요', '조준 여유 +12mm'],
  ['황금 코인', '단계를 깰 때마다 코인을 더 받아요', '코인 +20개'],
  ['정비 상자', '단계를 깰 때마다 받아요', '강화 부품 +3개'],
  ['청소 로봇', '보스전까지 빨간 공 제거', '방해 공 0개'],
  ['쌍둥이 별', '목표 인형 한 개로 별 두 개를 모아요', '별 1 → 2개'],
  ['강력 모터', '남은 단계마다 하트 +1개', '하중 +100g'],
  [
    '안정 장치',
    v3 ? '좌우 흔들림도 절반으로 줄여요' : '경품이 좌우로 덜 흔들려요',
    v3 ? '조준 여유 +4mm' : '좌우 이동 폭 −50%',
  ],
  ['추가 기회', '남은 단계마다 한 번 더!', '하트 +1개'],
  ['확장 집게', '집게발이 더 넓게 벌어져요', '인형 +16mm · 상자 +24mm'],
  ['보조 모터', '무거운 경품을 덜 놓쳐요', '하중 +40g'],
  ['집게 패드', '집게 끝 패드로 조준을 보정해요', '조준 여유 +6mm'],
  [
    '감속 기어',
    v3 ? '특수 기계와 인형의 움직임을 늦춰요' : '움직이는 인형을 노리기 쉬워요',
    v3 ? '이동 속도 −25%' : '인형 속도 −25%',
  ],
  ['출력 증폭기', '무거운 경품을 덜 놓쳐요', '하중 +70g'],
  ['얼음 시계', v3 ? '보스 공격과 인형 움직임 정지' : '이번 보스전이 끝날 때까지', '인형 이동 정지'],
  ['', '', ''], // Retired slot 15. IDs 16 and 17 are already stored in saves.
  ['시간 역행', '첫 실패 때 하트 복구', '하트 보호 1회'],
  ['중력 제어', '모든 인형과 상자에 적용', '무게 −20%'],
] as const
export const loadCards: Record<number, number> = { 6: 100, 10: 40, 13: 70 }
export const cardLoad = (cards: number[]) => cards.reduce((sum, i) => sum + (loadCards[i] ?? 0), 0)
// Legendary hardware combines two benefits. Keep legacy card IDs stable in saves.
export const grades = ['일반', '레어', '에픽', '전설'] as const
export const passGrade = [3, 1, 0, 0, 2, 0, 3, 0, 2, 2, 0, 0, 0, 1, 3, 2, 3, 3] as const
export const towerGrade = [0, 1, 2, 1, 0, 0, 2, 3] as const
export const gradeWeight = (tier: number) => [8, 4, 2, 1][tier]
export function drawGrade(pool: number[], tiers: readonly number[], random: () => number) {
  let ticket = random() * pool.reduce((sum, id) => sum + gradeWeight(tiers[id]), 0)
  for (const id of pool) {
    ticket -= gradeWeight(tiers[id])
    if (ticket < 0) return id
  }
  return pool[pool.length - 1]
}
// Draw the grade first. Two legendary IDs must not double its probability.
// Redistribute unavailable grades, then choose uniformly within the selected grade.
export const cardOdds = [60, 28, 10, 2] as const
function drawCard(pool: number[], random: () => number) {
  const buckets = cardOdds.map((_, i) => pool.filter((id) => passGrade[id] === i))
  let ticket = random() * buckets.reduce((sum, ids, i) => sum + (ids.length ? cardOdds[i] : 0), 0)
  for (const [i, ids] of buckets.entries()) {
    if (!ids.length) continue
    if (ticket < cardOdds[i]) return ids[Math.floor((ticket / cardOdds[i]) * ids.length)]
    ticket -= cardOdds[i]
  }
  return pool[pool.length - 1]
}
const draftGroups = [[7], [3], [0], [6, 10, 13], [1, 9, 11], [4], [8], [12]]
if (v2) draftGroups.push([14], [16], [17])
export const draftPool = draftGroups.flat()
export const openingHand = [10, 1, 7] as const
export const openingPick = openingHand[1]
export const cleaner = 4
function candidates(choices: number[], excluded: number[]) {
  const eligible = (id: number) => !choices.includes(id) && !excluded.includes(id)
  const fresh = draftGroups
    .filter((group) => !group.some((id) => choices.includes(id)))
    .flat()
    .filter(eligible)
  return fresh.length ? fresh : draftPool.filter(eligible)
}
export function deal(
  first: boolean,
  random: () => number,
  held: number[] = [],
  replace: number[] = [],
  bumpers = true,
) {
  if (first && !held.length && !replace.length) return [...openingHand]
  const choices: number[] = []
  const excluded = [...held, ...replace]
  if (!bumpers) excluded.push(cleaner)
  if (v3 && held.includes(14)) excluded.push(12)
  while (choices.length < 3) {
    const pool = candidates(choices, excluded)
    if (!pool.length) throw new Error('Not enough distinct upgrade cards')
    choices.push(drawCard(pool, random))
  }
  return choices
}

// Replace only unavailable slots in a pending hand. Reopening the same save
// cannot reroll the hand, charge a ticket or change an equipped effect.
export function restoreOffers(offers: number[], held: number[], bumpers = true) {
  if (!bumpers) held = [...held, cleaner]
  if (v3 && held.includes(14)) held = [...held, 12]
  const keep = (id: number) => draftPool.includes(id) && !held.includes(id)
  const used = offers.filter(keep)
  return offers.map((id) => {
    if (keep(id)) return id
    const replacement = candidates(used, held)[0]
    used.push(replacement)
    return replacement
  })
}

export const bosses = [
  '고철왕',
  '자정의 차장',
  '강철 티라노',
  '빙하의 파수꾼',
  '심해 선장',
  '공허 크라켄',
  '암흑 드래곤',
]
