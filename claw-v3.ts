// Shared by the standalone build and the headless simulation. No query string
// can upgrade another campaign or change its species IDs.
export const v3 = (globalThis as { __CLAW_V3__?: boolean }).__CLAW_V3__ === true
// Third-round disguises use the local species. Depth belongs to a lane,
// never to the real prize, so the formation gives no clue to its identity.
export const cloneStages = [
  { stage: 21, depths: [-162, -134, -162] },
  { stage: 32, depths: [-132, -152, -172] },
  { stage: 49, depths: [-130, -174, -130] },
  { stage: 63, depths: [-178, -148, -124] },
  { stage: 81, depths: [-172, -119, -158] },
]
export const cloneAt = (stage: number, done: number) =>
  v3 && done === 2 ? cloneStages.find((item) => item.stage === stage) : undefined

export const callStages = [
  [11, 1],
  [19, 3],
  [25, 1],
  [33, 3],
  [39, 1],
  [44, 3],
  [48, 1],
  [51, 3],
  [56, 1],
  [60, 3],
  [64, 1],
  [67, 3],
  [71, 3],
  [75, 1],
  [79, 3],
  [83, 1],
] as const
export const version = v3 ? 'v3' : 'v2'
export const finale = v3 ? 84 : 66
export const extension = Array.from({ length: 18 }, (_, i) => 101 + i)
export const newStops = ['구름 유적', '거울 유원지', '별의 대장간']
export const skyRoutes = [
  ['구름 정원', 'cloud', 194, 37, ['구름 연못', '솜사탕 폭포', '바람새 둥지']],
  ['바람 신전', 'spire', 225, 167, ['바람 회랑', '하늘 종탑', '부유 신전']],
  ['유리 정원', 'prism', 178, 326, ['유리 온실', '무지개 분수', '거울 연못']],
  ['한밤 축제', 'fair', 318, 43, ['회전목마', '달빛 광장', '별빛 관람차']],
  ['별의 광맥', 'mine', 255, 178, ['혜성 광산', '은하 광맥', '별빛 채굴장']],
  ['태초의 불', 'forge', 345, 31, ['홍염 모루', '태양 용광로', '별의 심장']],
] as const
// First teach reading a stationary target, then tracking, then delayed
// release, memory and two-axis timing. One cabinet rule per round. Bumpers are independent obstacles.
const floorEvents = {
  51: 'wheel',
  54: 'wheel',
  112: 'wheel',
  152: 'quarter',
  174: 'belt',
  182: 'belt',
  232: 'delivery',
  253: 'tilt',
  282: 'pair',
  292: 'belt',
  312: 'rotate',
  322: 'rail',
  382: 'rail',
  402: 'orbit',
  413: 'wheel',
  422: 'tilt',
  432: 'delivery',
  442: 'rail',
  471: 'belt',
  492: 'belt',
  512: 'rotate',
  572: 'delivery',
  612: 'quarter',
  672: 'pair',
  692: 'orbit',
  712: 'double',
  733: 'rail',
  792: 'pair',
  832: 'double',
} as const
type Floor = (typeof floorEvents)[keyof typeof floorEvents]
export function floorAt(stage: number, done: number) {
  return (floorEvents as Partial<Record<number, Floor>>)[stage * 10 + done + 1]
}
export const encounterMoves: Record<string, number> = {
  cliff: 92,
  bridge: 132,
  quarter: 152,
  rotate: 312,
  delivery: 232,
  pair: 282,
  rail: 322,
  rush: 432,
  belt: 292,
  boxbelt: 492,
  widebelt: 471,
  double: 712,
  sweep: 824,
  dragon: 844,
  duel: 844,
}
export const reprises = {
  192: [
    'cliff',
    1,
    '빙벽 밀기',
    '빙벽 너머로 밀기',
    '얼음 턱이 길어졌어. 여러 번 밀어도 움직인 거리는 유지돼!',
  ],
  362: [
    'bridge',
    1,
    '산호 브릿지',
    '두 봉 사이로 통과',
    '상자가 무거워서 천천히 들려. 내려놓아도 돌아간 각도는 유지돼.',
  ],
  142: [
    'sand',
    1,
    '눈더미 구출',
    '머리 두 번 → 몸통',
    '눈에 묻힌 목표의 머리를 두 번 당겨. 몸통이 나오면 다시 잡아!',
  ],
  592: [
    'slime',
    1,
    '잿빛 슬라임',
    '충전 없이 잡기',
    '무거운 슬라임도 충전하면 흘러내려. 짧게 눌러서 잡아!',
  ],
  622: [
    'water',
    1,
    '폭포 수조',
    '물속의 몸통 잡기',
    '살짝 떠오르는 인형의 몸통에 맞춰 봐. 앞뒤는 위에서 확인해!',
  ],
  642: [
    'bridge',
    2,
    '천공 브릿지',
    '두 봉 사이로 통과',
    '가장 무거운 상자야. 집게에 힘을 더 주면 움직임이 커져.',
  ],
  702: ['ghost', 1, '회전목마 유령', '짧아진 실체화', '몸이 금방 사라져. 보라색 불꽃이 꺼지자마자 뽑아!'],
  742: [
    'hedgehog',
    1,
    '별빛 고슴도치',
    '가시가 접힐 때 뽑기',
    '가시가 더 자주 돋아나. 얼굴이 보이는 순간을 노려!',
  ],
  752: [
    'chameleon',
    1,
    '수정 카멜레온',
    '짧은 혀짓 기억하기',
    '분홍 혀가 더 짧게 보여. 처음 혀를 내민 위치를 기억해!',
  ],
  762: [
    'puffer',
    1,
    '불꽃 복어',
    '작아질 때 뽑기',
    '금방 다시 부풀어. 몸이 작아지기 전에 집게부터 옮겨 둬!',
  ],
} as const
// 60 Hz. At 84 the reaction window remains 1.20 s. A special takes one
// attack slot and retains its entire 68-frame flight and landing.
export function pacing(stage: number) {
  const t = Math.max(0, Math.min(1, (stage - 11) / 73))
  return {
    windup: Math.round(117 - 45 * t),
    interval: Math.round(51 - 23 * t),
    width: Math.round(62 + 36 * t),
    // Space two and three beat cycles evenly across the middle regions.
    shakeEvery: 3 - Math.max(0, Math.min(1, (stage - 22) / 47)),
    first: 12,
  }
}
