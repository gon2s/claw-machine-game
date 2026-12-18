import { v3, extension } from './claw-v3.ts'
// IDs 0–7 belong to the original collection. From stage 9 onward each
// stage adds a species. Each row is a habitat of three related designs.
// [name, coat, contrast, buddy skill, grade, mass class, boss behaviour]
type Entry = readonly [string, string, string, number, number, number, number]
const entries: Entry[] = [
  ['모래 두더지', 'ac6339', 'ffd591', 5, 0, 1, 5],
  ['사막여우', 'eda14d', 'ffdbc0', 1, 1, 0, 1],
  ['황금 코뿔소', 'b68443', 'ffd66b', 1, 2, 2, 3],
  ['스파크 쥐', 'ffd54c', 'ef7431', 2, 0, 2, 2],
  ['전기뱀장어', '53ceb1', 'ffe454', 3, 1, 0, 7],
  ['뇌전 와이번', '506ac9', 'ffe771', 4, 2, 1, 4],
  ['증기 달팽이', '6ecebf', 'd87946', 4, 0, 3, 4],
  ['황동 소라게', 'ff8750', '995435', 5, 1, 0, 5],
  ['용암 골렘', 'c94638', 'ffbf3e', 6, 2, 1, 6],
  ['아기 뿔공룡', '519d89', 'fdb75b', 3, 0, 0, 3],
  ['노을 익룡', 'cc553a', 'ffd772', 6, 1, 2, 6],
  ['강철 티라노', '416b80', 'ff9857', 1, 3, 2, 7],
  ['눈토끼', 'f6f5ee', 'ee9eba', 2, 0, 0, 0],
  ['흰담비', 'f2edcf', 'a86b59', 0, 1, 1, 2],
  ['북극곰', 'e2f6ff', '789cbb', 1, 2, 2, 1],
  ['눈송이 새', 'd6e7ff', '6696cf', 0, 0, 1, 0],
  ['눈표범', 'b4c6d7', '506785', 2, 1, 0, 2],
  ['설인', 'e7f8fd', '68acc4', 4, 2, 3, 3],
  ['바다표범', 'b3c6e2', '577292', 4, 0, 0, 4],
  ['바다코끼리', 'b77f69', 'ffeac9', 1, 1, 1, 1],
  ['매머드', '824b47', 'ffc486', 1, 3, 1, 1],
  ['얼음 고슴도치', 'b2edff', '457adb', 3, 0, 1, 3],
  ['서리 사슴', 'b7ccdc', '6d8fa2', 6, 1, 2, 6],
  ['빙정 와이번', '4cbfe2', 'c2feff', 1, 2, 0, 7],
  ['별나방', '8973d4', 'ffde8f', 0, 0, 2, 0],
  ['극광 나비', '14cdba', 'f8b6ff', 3, 1, 1, 7],
  ['오로라 새', '7674de', '84ffea', 2, 2, 2, 2],
  ['산양', 'f2dcbd', '896457', 5, 0, 0, 5],
  ['검치호', 'e78944', '4e3d51', 2, 1, 1, 2],
  ['빙하 거인', '739acf', 'dafcff', 1, 3, 2, 3],
  ['초롱아귀', '327b8a', '8effbe', 3, 0, 3, 5],
  ['심해 문어', 'da5168', 'ffa784', 3, 1, 0, 3],
  ['백상아리', '648cb4', 'e1f4ff', 2, 2, 2, 2],
  ['흰동가리', 'ff7d3d', 'fff4dd', 0, 0, 1, 0],
  ['산호 게', 'ee5350', 'ffb693', 6, 1, 2, 6],
  ['불가사리', 'ff9461', 'ffe593', 3, 2, 1, 4],
  ['진주조개', 'c998e6', 'ffe7ef', 5, 0, 2, 6],
  ['해마', 'ffbc50', 'ed7452', 2, 1, 0, 7],
  ['범고래', '212d46', 'f5fcff', 4, 3, 1, 4],
  ['복어', 'e9b858', 'fcf5d0', 0, 0, 1, 0],
  ['망치상어', '479db6', 'cef6f0', 1, 1, 2, 3],
  ['대왕오징어', 'b83e69', 'ffa4ba', 3, 2, 3, 7],
  ['달해파리', '98d5ff', 'eaf9ff', 4, 0, 0, 4],
  ['꽃해파리', 'f07bcb', 'ffe4b6', 2, 1, 0, 2],
  ['독해파리', '9462e9', 'aefcda', 6, 2, 1, 6],
  ['바다거북', '5da987', '257570', 4, 0, 0, 4],
  ['고래상어', '3b7199', '9ae1e8', 1, 1, 1, 1],
  ['해룡', '107479', 'f9c765', 3, 3, 3, 7],
  ['달토끼', 'e7dcff', 'a886df', 0, 0, 0, 0],
  ['외계인', '9adc6d', '466e57', 3, 1, 2, 3],
  ['은하 고래', '6358bc', 'd9acff', 4, 2, 0, 4],
  ['우주 벌', 'ffbe43', '584973', 5, 0, 1, 5],
  ['로켓 오징어', 'f44f58', 'ffe7a2', 2, 1, 2, 2],
  ['혜성 매', '4678ce', 'fad86a', 3, 2, 0, 7],
  ['운석 두꺼비', 'a3746a', 'f5bc63', 5, 0, 0, 5],
  ['유성 여우', 'e86746', 'ffdd67', 2, 1, 1, 2],
  ['화염 불사조', 'df3c48', 'ffb62b', 1, 3, 1, 7],
  ['촉수 외계인', 'bc74ec', '6d468e', 6, 0, 0, 6],
  ['삼눈 슬라임', '63debb', '136260', 3, 1, 1, 3],
  ['성운 만타', '3871bc', '8ff7ff', 4, 2, 0, 4],
  ['태양 도마뱀', 'ed9443', 'f9e477', 0, 0, 2, 0],
  ['홍염 사자', 'ffc352', 'bd3b25', 1, 1, 1, 1],
  ['태양 그리핀', 'ff9029', 'fff1ae', 2, 3, 1, 2],
  ['그림자 박쥐', '544e94', 'ef8dc7', 2, 0, 2, 7],
  ['심연 늑대', '404966', 'a1e3fa', 6, 1, 1, 1],
  ['암흑 드래곤', '282343', 'c767ff', 1, 3, 0, 7],
  // ID 73 is the original dragon. Keep its collection, crown and skill through the expansion.
  ['공허 크라켄', '46347c', '37e6dc', 4, 3, 0, 7],
  ['등불 요정', 'ffad51', 'fdf8a5', 0, 0, 0, 0],
  ['저녁 부엉이', '8c5575', 'ffdb84', 2, 1, 1, 2],
  ['황혼 페가수스', 'fff1cd', 'ff8c72', 7, 2, 1, 7],
  ['가시 버섯', 'd65859', 'ffdf9a', 5, 0, 0, 5],
  ['숲의 정령', '479b77', 'c6e467', 3, 1, 0, 3],
  ['고목 거인', '995741', '92d36e', 1, 3, 1, 1],
  ['꼬마 유령', 'b6e2ff', '747aec', 2, 0, 1, 2],
  ['악몽 인형', '613978', 'ff779f', 6, 1, 0, 6],
  ['유령 기사', '475183', '6dffec', 7, 2, 0, 7],
  ['수정 두더지', 'aa7acf', 'f8dbff', 5, 0, 1, 5],
  ['보석 풍뎅이', '296693', '4df8db', 6, 1, 1, 6],
  ['수정 기린', '89b7ec', 'cef8ff', 4, 3, 0, 4],
  ['불씨 도깨비', 'fb5a32', 'ffdd5b', 0, 0, 0, 0],
  ['잿빛 뱀', '715779', 'ff9256', 2, 1, 2, 2],
  ['지옥 사냥개', '512b3a', 'ff6433', 1, 3, 0, 7],
  ['모래시계 새', 'f2b75c', '674897', 4, 0, 0, 4],
  ['시간 토끼', '95c2d9', 'fff6c5', 3, 1, 1, 3],
  ['시계탑 거인', '7c5260', 'ffce64', 5, 2, 1, 5],
  ['달빛 가오리', '7583d8', 'e4faff', 4, 0, 1, 4],
  ['초승달 표범', '554378', 'ffc259', 3, 1, 0, 3],
  ['월식 구미호', 'efe3ff', 'ad4fd1', 7, 3, 0, 7],
  ['흑요석 까마귀', '282d5a', '9283ec', 2, 0, 1, 2],
  ['심판의 눈', '54479c', 'ff92cc', 6, 1, 1, 6],
  ['성채 히드라', '265169', '8bffba', 4, 3, 0, 4],
]
// The extra V2 collectible follows all legacy IDs, including the final dragon.
const extraSpecies = v3 || (globalThis as { __CLAW_V2__?: boolean }).__CLAW_V2__ === true
if (extraSpecies) entries.push(['카멜레온', '8ec844', '1e9581', 2, 1, 1, 2])
if (v3)
  entries.push(
    ['이슬 해파리', '68dce2', 'f9ecb6', 3, 1, 1, 0],
    ['솜구름 양', 'fff1cd', '91cafa', 0, 1, 2, 1],
    ['바람 공작', '468ad7', '74ffe2', 2, 2, 2, 2],
    ['하늘 종지기', 'ffc457', '5244b4', 1, 1, 1, 3],
    ['안개 사슴', 'b3b9ff', 'ffdf97', 6, 2, 2, 4],
    ['천공 기린', '57baa9', 'ffba56', 4, 3, 3, 7],
    ['유리 달팽이', '61d8b0', 'ff8fba', 3, 1, 1, 0],
    ['프리즘 나비', '9969e2', '70ffe1', 4, 2, 1, 4],
    ['거울 가면', '7f579e', 'ff9ac6', 7, 2, 2, 2],
    ['회전목마', 'fa9fc6', '724dba', 6, 1, 2, 1],
    ['별빛 광대', 'cf4972', '7ad6db', 2, 2, 1, 3],
    ['달의 사자', 'ffe489', 'c44d61', 0, 3, 3, 7],
    ['운석 소라게', 'e5806e', '9875fa', 5, 1, 2, 1],
    ['별광 두더지', '6255b8', '9ce5ef', 2, 2, 1, 3],
    ['수정 전갈', '5cb7d5', 'ff91dd', 4, 2, 2, 0],
    ['모루 골렘', '58455c', 'ff944f', 1, 1, 3, 1],
    ['홍염 도롱뇽', 'f36649', 'ffe371', 5, 2, 2, 4],
    ['별을 삼킨 고래', '353176', 'ffd261', 7, 3, 3, 7],
  )
export const natives = entries.map(([name, coat, accent, role, grade, mass, trait], index) => ({
  id: 8 + index,
  name,
  color: '#' + coat,
  trim: '#' + accent,
  role,
  grade,
  mass,
  trait,
}))
export const nativeOf = (id: number) => natives[id - 8] as (typeof natives)[number] | undefined
export const buddyRole = (id: number) => nativeOf(id)?.role ?? id
const firstRoyals = [1, 4, 2, 6, 0, 5, 3, 7]
export const lastDragon = 73
export const catalogue = [
  ...Array.from({ length: 99 }, (_, i) => i).filter((i) => i !== lastDragon),
  lastDragon,
  ...(extraSpecies ? [99] : []),
  ...(v3 ? extension.map((s) => s - 1) : []),
]
export const stageKing = (stage: number) => firstRoyals[stage - 1] ?? catalogue[stage - 1]
export const kingStage = (id: number) =>
  id < 8 ? firstRoyals.indexOf(id) + 1 : catalogue.indexOf(id) + 1

// Shared sewing patterns for the 3D bin, 2D mode and all collection portraits.
// Every piece has a real depth and a location in the toy's local coordinates.
export type Panel = {
  c: string
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  a: number
  wing?: boolean
  joint?: 'foot' | 'arm' | 'tail'
  cut: 'body' | 'oval' | 'point'
}
// Core roles, district highlights and the finale. Train staff keep their full roster.
export const buddyIds = [
  0,
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  // One shelf of eight per route, keeping all previously available pets.
  ...[10, 11, 13, 14, 16, 17, 19, 20].map(stageKing),
  ...[21, 23, 26, 29, 32, 34, 35, 38].map(stageKing),
  ...[39, 41, 44, 45, 47, 50, 53, 56].map(stageKing),
  ...[57, 59, 62, 65, 68, 71, 73, 74].map(stageKing),
  ...[77, 80, 83, 86, 89, 92, 95, 99].map(stageKing),
]
export const bead = '#14172b',
  glint = '#fffefa'
function pattern(n: Pick<(typeof natives)[number], 'id' | 'color' | 'trim'>) {
  const s = n.id < 8 ? n.id + 1 : kingStage(n.id),
    fur = n.color,
    trim = n.trim
  const parts: Panel[] = []
  const milk = '#fff1d3',
    pink = '#ff8390',
    ice = '#b2efff',
    sun = '#ffbf3d',
    dark = '#27213e'
  function add(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    a = 0,
    cut: Panel['cut'] = 'oval',
  ) {
    parts.push({ c, x, y, z, w, h, d, a, cut })
  }
  function pair(
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    a = 0,
    cut: Panel['cut'] = 'oval',
  ) {
    for (const side of [-1, 1]) add(c, x * side, y, z, w, h, d, side * a, cut)
  }
  const core = (w: number, h: number, y = 0, z = 0, d = 64, c = fur, x = 0) =>
    add(c, x, y, z, w, h, d, 0, 'body')
  const spike = (c: string, x: number, y: number, z: number, w: number, h: number, a = 0) =>
    add(c, x, y, z, w, h, w * 0.77, a, 'point')
  const ears = (x = 53, y = 55, h = 29, w = 25, c = fur) => {
    pair(c, x, y, -1, w, h, 21, -0.37)
    pair(trim, x, y + 3, 15, w * 0.58, h * 0.67, 10, -0.37)
  }
  function eyes(x = 29, y = 9, z = 60, w = 10) {
    pair(bead, x, y, z, w, w * 1.24, 8)
    for (const k of [-1, 1]) add(glint, x * k - 3, y + 4, z + 7, 3.7)
  }
  function face(x = 29, y = 9, z = 60) {
    eyes(x, y, z)
    pair(pink, x + 10, y - 16, z - 3, 9, 4, 4)
    add(bead, 0, y - 13, z + 6, 6, 4, 4)
  }
  function snout(y = -17, z = 64) {
    pair(milk, 11, y, z, 18, 15, 12)
    add(bead, 0, y + 9, z + 12, 10, 7, 6)
  }
  function paws(x = 37, y = -57, c = trim) {
    pair(c, x, y, 23, 20, 17, 25, -0.31)
  }
  function fins(x = 72, y = -14, c = fur) {
    pair(c, x, y, -6, 38, 15, 19, -0.51)
  }
  function tail(x = 78, y = 13, c = trim) {
    add(c, x, y + 11, -16, 14, 32, 15, -0.45)
    add(c, x, y - 15, -16, 14, 30, 15, 0.55)
  }
  function horns(c = milk, x = 45, y = 68) {
    pair(c, x, y, 5, 16, 37, 14, -0.42, 'point')
  }
  function tusks() {
    pair(milk, 32, -31, 64, 11, 31, 12, -0.57)
    pair(milk, 52, -43, 67, 10, 25, 9, -2.83, 'point')
  }
  function octopus(limbs: number, length: number, long = false) {
    for (let j = 0; j < limbs; j++) {
      const a = (2 * Math.PI * j) / limbs
      const x = Math.cos(a),
        z = Math.sin(a)
      add(fur, x * 50, -29 + z * 8, z * 33, 14, length, 15, 0.46 * x)
      add(trim, x * 68, -28 - length * 0.78 + z * 8, z * 42, 15, 11, 16, 0.3 * x)
    }
    if (long) pair(trim, 60, -29, 13, 11, 55, 12, -0.4)
  }
  function wings(span: number, y: number, feather = false) {
    pair(fur, span * 0.66, y, -19, span * 0.44, 20, 17, 0.69)
    for (let i = 0; i < 3; i++)
      pair(
        i === 1 ? trim : fur,
        span * (0.91 - i * 0.14),
        y + 12 - i * 15,
        -17 + i * 4,
        feather ? 12 : 17,
        feather ? 39 : 31,
        11,
        feather ? -0.87 : -0.32,
        feather ? 'oval' : 'point',
      )
  }
  function bird(w: number, h: number) {
    core(w, h, -1)
    add(milk, 0, -20, 45, w * 0.68, h * 0.58, 22)
    eyes(24, 15, 58)
    add(sun, 0, 0, 72, 15, 10, 17)
    pair(sun, 25, -h * 0.8, 19, 17, 8, 20)
  }
  function dragon() {
    const final = s === 99
    const edge = final ? '#ffce68' : trim
    if (s === 56) {
      for (let i = 0; i < 5; i++)
        add(fur, Math.sin(i * 1.43) * 39, -62 + i * 19, -26, 29 + i * 5, 22, 34)
      pair(trim, 68, 7, -5, 21, 41, 10, -0.69)
    } else wings(final ? 102 : 92, 27)
    if (s === 32) for (const part of parts) part.wing = true
    if (final) {
      pair('#713fba', 83, 28, -8, 23, 51, 10, -0.58)
      pair('#422f75', 91, 12, 0, 11, 35, 11, -0.6, 'point')
      pair(edge, 79, 57, 0, 8, 39, 7, -0.93, 'point')
      for (const part of parts) part.wing = true
    }
    core(44, 56, -21, 1, 43)
    add(trim, 0, -39, 39, 28, 28, 12)
    paws(36, -60, fur)
    horns(edge, 39, 69)
    pair(fur, 53, 40, 8, 18, 32, 13, -1.14, 'point')
    core(60, 52, 20, 23, 54)
    pair(trim, 27, 22, 72, 15, 12, 7, 0.24)
    pair(bead, 27, 22, 80, 5, 10, 4, 0.14)
    pair(edge, 25, 36, 73, 20, 4, 5, 0.28)
    add(final ? '#52416d' : fur, 0, -5, 77, 34, 17, 23)
    pair(bead, 13, 0, 98, 4, 3, 2)
    pair(milk, 24, -20, 83, 5, 10, 4, Math.PI, 'point')
    spike(trim, 0, 56, 68, 10, 17)
  }
  switch (s) {
    case 101: // A bell with six droplet tendrils
      for (let i = -2; i <= 2; i++) {
        const y = -62 + 9 * Math.abs(i)
        add(trim, i * 22, -29, 0, 6, -y - 19, 6, i * 0.12)
        add(fur, i * 22, y, 0, 11, 16, 10)
      }
      core(76, 50, 23)
      add(milk, 0, -5, 6, 75, 13, 49)
      pair(glint, 29, 52, 32, 13, 6, 8)
      face(27, 23, 61)
      break
    case 102:
      for (let i = 0; i < 11; i++) add(fur, Math.sin(i * 0.571) * 52, Math.cos(i * 0.571) * 54, 0, 31)
      core(54, 47, 1, 29, 45, '#c28775')
      for (const d of [-1, 1])
        for (let j = 0; j < 9; j++)
          add(
            trim,
            d * (61 + Math.cos(j * 0.78) * (23 - 2 * j)),
            25 + Math.sin(j * 0.78) * (23 - 2 * j),
            42,
            13 - j * 0.65,
          )
      face(23, 8, 73)
      paws(27, -67, dark)
      break
    case 103:
      for (let i = -3; i <= 3; i++) {
        const x = Math.sin(i * 0.45),
          y = Math.cos(i * 0.45)
        add(fur, x * 71, y * 78 - 4, -18, 25, 50, 20, -i * 0.45)
        add(trim, x * 98, y * 100 - 5, 2, 16, 20, 10, -i * 0.45)
        add(dark, x * 98, y * 100 - 5, 10, 8)
      }
      wings(72, -8, true)
      for (const part of parts) part.wing = true
      core(41, 54, -21, 32, 35)
      eyes(19, -13, 64)
      spike(sun, 0, -30, 71, 11, 13, Math.PI)
      paws(22, -67, sun)
      break
    case 104:
      add(trim, 0, 68, 0, 18)
      add(sun, 0, -61, 0, 19)
      core(58, 63, 6)
      add(fur, 0, -32, 0, 79, 20, 68)
      add(trim, 0, -39, 0, 78, 12, 67)
      wings(82, 7, true)
      face(24, 7, 62)
      break
    case 105:
      pair(trim, 42, 66, -5, 7, 47, 7, -0.27)
      pair(trim, 59, 71, -6, 7, 30, 7, -0.92)
      pair(trim, 34, 84, -5, 6, 22, 7, 0.59)
      pair(milk, 64, 25, 0, 29, 14, 15, 0.28)
      core(57, 57)
      eyes()
      snout()
      paws(30, -53)
      break
    case 106:
      for (let j = 0; j < 7; j++) add(trim, 43 * Math.sin(j * 0.57), 76 - j * 22, -30, 38, 23, 21)
      core(52, 73, -1)
      ears(54, 48, 24, 17)
      spike(milk, 0, 79, 31, 14, 43)
      pair(trim, 57, -20, 10, 23, 13, 17, 0.35)
      eyes(24, 14, 59)
      snout(-17, 65)
      pair(milk, 44, -24, 68, 25, 4, 4, 0.5)
      paws(29, -67)
      break
    case 107:
      add(fur, 0, -41, 12, 84, 31, 52)
      add(trim, -19, 17, -9, 64)
      for (let i = 0; i < 14; i++)
        add(ice, -19 + Math.sin(i * 0.68) * (50 - 3 * i), 17 + Math.cos(i * 0.68) * (50 - 3 * i), 49, 10)
      add(fur, 49, -17, 39, 37)
      for (const d of [-1, 1]) {
        add(fur, 48 + 19 * d, 15, 53, 6, 35, 7, -d * 0.2)
        add(bead, 48 + 25 * d, 46, 53, 11)
      }
      break
    case 108:
      pair(fur, 63, 38, -12, 46, 64, 22, -0.61)
      pair(trim, 65, 44, 8, 25, 37, 9, -0.61)
      pair(milk, 58, -44, -15, 42, 35, 24, 0.61)
      pair(trim, 58, -44, 9, 21, 22, 9)
      for (const part of parts) part.wing = true
      core(31, 68, 0, 10, 34, dark)
      pair(fur, 19, 68, 13, 6, 34, 6, -0.52)
      pair(trim, 35, 97, 13, 10, 10, 9)
      face(15, 15, 42)
      break
    case 109:
      pair(trim, 74, 17, 5, 13, 36, 12, -0.46)
      for (const part of parts) part.joint = 'arm'
      core(57, 68, -4)
      horns(sun, 34, 58)
      pair(milk, 25, 14, 52, 35, 33, 12, -0.43)
      eyes(27, 16, 66, 12)
      add(trim, 0, -21, 64, 17, 10, 7)
      spike(sun, 0, 57, 57, 9, 19)
      break
    case 110:
      add(sun, 0, 0, -32, 8, 110, 8)
      for (let i = 0; i < 5; i++) add(trim, -40, 58 - i * 23, -14, 32)
      core(52, 65)
      ears(35, 61, 27, 15)
      eyes(24, 18, 59)
      add(milk, 0, -23, 57, 45, 27, 28)
      pair(dark, 17, -20, 83, 5, 7, 5)
      pair(trim, 30, -61, 14, 14, 29, 21)
      break
    case 111:
      for (const d of [-1, 1]) {
        add(d < 0 ? trim : fur, 42 * d, 62, -9, 29, 60, 31, -d * 0.72)
        add(sun, d * 82, 86, -12, 13)
      }
      for (let i = -2; i <= 2; i++) add(i % 2 ? trim : fur, i * 29, -49 + Math.abs(i) * 8, 12, 23)
      core(62, 55, 2, 4, 59, milk)
      eyes(26, 15, 64)
      add(fur, 0, -7, 69, 16)
      break
    case 112:
      for (let i = 0; i < 12; i++)
        add(
          i % 2 ? trim : '#ee8041',
          61 * Math.sin(i * 0.524),
          61 * Math.cos(i * 0.524),
          0,
          28,
          33,
          24,
          -i * 0.524,
        )
      core(59, 58, 0, 30, 48)
      ears(42, 42, 19, 20)
      eyes(26, 12, 76)
      snout(-12, 80)
      paws(36, -60, fur)
      spike(sun, 0, 67, 55, 13, 25)
      break
    case 113:
      core(62, 48, -19)
      pair(fur, 65, -48, 0, 35, 9, 11, 0.4)
      pair(fur, 75, -13, 5, 28, 23, 20)
      pair(milk, 83, 5, 7, 10, 19, 11, -0.4)
      add(trim, -8, 34, -15, 59, 55, 48)
      for (let j = 0; j < 6; j++) add(ice, Math.sin(j) * 34 - 8, 34 + Math.cos(j) * 34, 26, 12)
      eyes(25, -9, 62)
      paws(40, -55)
      break
    case 114:
      core(56, 68)
      add(trim, 0, 45, 0, 62, 25, 58)
      add(sun, 0, 44, 56, 16)
      eyes(23, 7, 62)
      add(pink, 0, -13, 72, 19, 13, 17)
      pair(trim, 54, -29, 40, 22, 25, 16)
      for (let j = 0; j < 3; j++) pair(milk, 45 + j * 11, -11, 50, 5, 18, 6, -0.19)
      paws(26, -64)
      break
    case 115:
      for (let i = 0; i < 7; i++)
        add(trim, 79 * Math.sin(i * 0.54), 5 - 76 * Math.cos(i * 0.54), -19, 18 - i, 20, 17)
      spike(milk, -24, 76, -15, 11, 31, 1.04)
      core(47, 44, -12)
      pair(fur, 67, 12, 11, 24, 40, 21, -0.62)
      pair(milk, 72, 37, 22, 9, 21, 10, -0.6)
      for (let j = 0; j < 3; j++) pair(trim, 57, -12 - j * 14, -5, 35, 7, 9, 0.11 * j)
      eyes(21, -5, 60)
      break
    case 116:
      pair(trim, 35, -58, 7, 27, 28, 30)
      for (const part of parts) part.joint = 'foot'
      core(60, 58)
      add(fur, 0, 44, -2, 91, 21, 53)
      pair(trim, 73, -9, 3, 23, 30, 27)
      pair(sun, 22, 8, 63, 13, 6, 5)
      add(trim, 0, -20, 65, 13, 15, 6)
      add(milk, 0, -18, 71, 6)
      break
    case 117:
      core(70, 42)
      pair(trim, 31, 27, 4, 34, 24, 37)
      for (let j = 0; j < 3; j++) pair(sun, 69, j * 20 - 18, 0, 12, 31, 13, -1.13)
      eyes(30, 14, 56)
      paws(43, -39)
      tail(72, 10)
      break
    case 118:
      core(84, 59)
      add(ice, 0, -23, 16, 72, 35, 53)
      pair(trim, 83, -26, 0, 33, 17, 21, -0.55)
      pair(fur, 22, 76, -21, 36, 16, 16, -0.48)
      eyes(39, 4, 58)
      for (let j = 0; j < 5; j++)
        spike(sun, 11 * Math.sin(j * 1.257), -14 + 11 * Math.cos(j * 1.257), 72, 8, 14, -j * 1.257)
      break
    case 1: // chick
      pair(fur, 10, 66, 1, 9, 20, 8, -0.44)
      fins(57, -13, sun)
      bird(66, 68)
      break
    case 2: // sleepy bear, seated with its paws forward
      ears(44, 56, 25, 24)
      core(50, 50, -31, -5, 43)
      pair(fur, 50, -27, 3, 21, 33, 25, 0.45)
      paws(31, -52, fur)
      pair(trim, 32, -55, 46, 12, 11, 8)
      core(66, 55, 22, 16, 54)
      pair(dark, 27, 23, 67, 10, 3, 4, 0.09)
      snout(4, 67)
      break
    case 3: // striped cat with a hooked tail
      add(fur, 63, -18, -8, 13, 41, 14, -0.35)
      add(trim, 71, 20, -8, 14, 16, 15)
      core(46, 52, -26, -3, 42)
      paws(24, -57, milk)
      horns(fur, 40, 59)
      pair(trim, 40, 60, 12, 9, 20, 8, -0.42, 'point')
      core(61, 50, 21, 16, 53)
      for (let k = -1; k <= 1; k++) add(trim, k * 17, 55, 53, 5, 15, 6, k * 0.17)
      eyes(24, 21, 65)
      snout(2, 64)
      for (const y of [-5, 5]) pair(dark, 53, y, 57, 18, 1.6, 2, y * 0.02)
      break
    case 4:
      pair(trim, 50, -26, -6, 30, 41, 33, -0.6)
      core(62, 52, -18)
      pair(fur, 36, 32, 6, 31)
      pair(milk, 36, 32, 28, 22)
      eyes(36, 31, 50)
      add(milk, 0, -32, 43, 43, 26, 20)
      add(dark, 0, -16, 65, 21, 3, 3)
      paws(48, -51, fur)
      break
    case 5:
      pair(fur, 52, -12, 2, 15, 46, 19, 0.42)
      bird(53, 83)
      pair(sun, 48, 17, 28, 7, 15, 7, -0.34)
      break
    case 6:
      for (let j = 0; j < 5; j++) add(j % 2 ? trim : fur, 45 + j * 8, -42 + j * 14, -27, 24 - j, 21, 20)
      core(48, 53, -21)
      paws(29, -52, trim)
      ears(37, 55, 22, 22)
      core(65, 48, 19, 19, 47)
      pair(trim, 29, 20, 60, 26, 17, 12, 0.26)
      eyes(25, 18, 71, 9)
      snout(-2, 61)
      break
    case 7:
      add(fur, 0, -26, -39, 21, 64, 21)
      pair(ice, 39, 3, -42, 17, 58, 20, -0.43)
      pair(fur, 54, -22, -27, 22, 59, 24, -0.81)
      pair(trim, 85, 13, -21, 17, 26, 17, -0.77)
      core(43, 54, -21, 0, 40)
      paws(23, -57, trim)
      horns(fur, 46, 59)
      pair(trim, 46, 59, 12, 9, 28, 10, -0.42, 'point')
      core(61, 46, 14, 11, 51)
      pair(milk, 36, -2, 45, 36, 18, 12, 0.48)
      eyes(25, 13, 60)
      snout(-10, 57)
      break
    case 8:
      add(fur, -63, -12, -27, 24, 57, 25, 0.6)
      add(trim, -87, 25, -27, 19, 29, 20, 0.6, 'point')
      core(53, 54, -22, 0, 42)
      paws(31, -65, trim)
      horns(fur, 44, 57)
      horns(trim, 39, 49)
      core(61, 48, 15, 16, 47)
      for (let i = 0; i < 2; i++) pair(fur, 58, 6 - i * 17, 16, 15, 26, 16, -2.17, 'point')
      pair('#ffd360', 25, 14, 61, 14, 7, 6, 0.37)
      pair(bead, 25, 15, 66, 4, 7, 4)
      add(trim, 0, -8, 61, 26, 19, 22)
      add(bead, 0, -4, 80, 13, 8, 8)
      pair(milk, 16, -21, 70, 5, 12, 6, Math.PI, 'point')
      break
    case 9: // excavator mole
      core(62, 81)
      pair(trim, 57, -28, 25, 33, 22, 24, 0.5)
      for (let i = 0; i < 3; i++) pair(milk, 48 + 14 * i, -18 + i * 5, 47, 7, 15, 7, -0.48, 'point')
      add(milk, 0, -14, 54, 45, 30, 27)
      add(pink, 0, 1, 83, 22, 15, 15)
      eyes(31, 18, 52, 7)
      break
    case 10: // Long inner ears and a white-tipped tail distinguish the fennec.
      add(fur, 61, -31, -24, 25, 49, 25, -0.72)
      add(milk, 85, -3, -22, 15, 25, 17, -0.72)
      core(44, 39, -37, -6, 42)
      ears(46, 52, 53, 27)
      core(70, 51, 1, 0, 57)
      pair(milk, 34, -15, 40, 29, 19, 14, 0.38)
      eyes(27, 6, 55, 9)
      snout(-14, 55)
      paws(25, -63, milk)
      break
    case 11:
      ears(62, 49, 26, 20)
      core(84, 64)
      paws(46, -53, fur)
      add(trim, 0, -24, 56, 57, 32, 38)
      pair(dark, 23, -26, 91, 8, 6, 4)
      spike(milk, 0, 24, 83, 18, 44)
      eyes(42, 10, 52, 9)
      break
    case 12:
      ears(53, 52, 38, 37)
      core(66, 65)
      paws(30, -55, fur)
      eyes(24, 4)
      snout(-16)
      for (const y of [-22, -30]) pair(trim, 51, y, 51, 21, 2, 2, -0.21)
      break
    case 13:
      for (let i = 0; i < 7; i++)
        add(
          i % 2 ? fur : trim,
          62 - i * 13,
          -48 + Math.sin(i * 1.15) * 23,
          -25 + i * 6,
          20 + i * 3,
          20 + i * 2,
          23,
        )
      core(55, 52, 25, 12, 52, fur, -16)
      for (const k of [-1, 1]) {
        add(bead, -16 + 24 * k, 26, 58, 9, 13, 7)
        add(glint, -18 + 24 * k, 30, 65, 3)
      }
      spike(trim, 64, -9, -21, 20, 33, -0.64)
      add(trim, -17, 4, 62, 19, 4, 4)
      break
    case 14:
      wings(96, 18)
      core(42, 61, -18, 0, 39)
      pair(sun, 71, 26, 7, 7, 39, 9, -0.8, 'point')
      horns(sun, 32, 57)
      core(53, 42, 19, 16, 48)
      pair(trim, 24, 23, 59, 14, 9, 8, 0.31)
      pair(bead, 25, 22, 66, 4, 8, 5, 0.17)
      add(fur, 0, 0, 68, 33, 14, 18)
      pair(milk, 16, -14, 78, 6, 12, 6, Math.PI, 'point')
      paws(24, -60)
      break
    case 68:
      add(trim, 0, -52, -31, 6, 55, 7, 0.18)
      pair(fur, 66, 6, -3, 38, 56, 15, -1.16, 'point')
      pair(trim, 68, 11, 14, 10, 34, 8, -1.2)
      core(55, 61, 0, 0, 39)
      pair(trim, 26, 50, 12, 10, 37, 10, -0.48)
      face(24, 6, 36)
      break
    case 15:
      add(trim, 5, 12, -25, 76, 68, 48)
      add('#985138', 27, 20, 18, 42, 40, 20)
      add(trim, 26, 21, 36, 24, 23, 11)
      add(fur, 0, -46, 20, 94, 24, 40)
      core(42, 39, -12, 50, 39, fur, -32)
      for (const x of [-52, -15]) {
        add(fur, x, 25, 70, 6, 29, 6)
        add(milk, x, 52, 71, 17)
        add(bead, x, 52, 84, 8)
      }
      add(bead, -32, -18, 89, 8, 4, 3)
      break
    case 16:
    case 43:
      if (s === 16) {
        add(trim, 0, 44, -20, 63, 48, 44)
        add('#f8ce8d', 0, 54, 8, 35, 27, 14)
      }
      for (let i = 0; i < 3; i++) pair(fur, 67 - i * 9, -24 - i * 13, -4, 30, 8, 12, -0.56)
      pair(fur, 78, 13, 6, 25, 22, 20)
      pair(fur, 68, 33, 8, 10, 19, 10, -0.41)
      core(63, s === 16 ? 47 : 42, -11)
      pair(milk, 25, 22, 42, 18, 23, 18)
      eyes(25, 23, 59)
      add(trim, 0, -25, 59, 22, 8, 6)
      break
    case 17:
      core(57, 64, -10, 0, 53, '#582d43')
      pair(fur, 69, 18, 0, 32, 32, 31)
      pair(trim, 78, -3, 0, 21, 20, 23)
      pair('#552f35', 80, -29, 19, 32, 34, 30)
      pair(trim, 80, -27, 46, 17, 5, 7, 0.28)
      core(42, 37, 39, 10, 40)
      pair(sun, 18, 36, 48, 13, 5, 5, 0.27)
      spike(trim, 0, -15, 56, 21, 25, Math.PI)
      spike(sun, 0, -9, 61, 9, 15, Math.PI)
      paws(31, -64, fur)
      break
    case 54:
      pair(trim, 60, -48, 0, 31, 14, 21, 0.6)
      pair(fur, 64, 23, 0, 15, 36, 22, -0.84)
      core(70, 62, -6, -5, 55, trim)
      add(fur, 0, -22, 42, 52, 41, 19)
      for (let i = -1; i <= 1; i++) add(trim, 0, -29 + i * 12, 60, 40 - 6 * Math.abs(i), 3, 3)
      core(47, 42, 42, 17, 46)
      face(20, 45, 58)

      break
    case 18: // Scalloped shield, paired brow horns and a short nasal horn.
      for (let j = -3; j <= 3; j++) {
        const a = j * 0.48
        add(trim, Math.sin(a) * 65, 10 + Math.cos(a) * 59, -20, 24, 26, 17, -a)
        add(fur, Math.sin(a) * 64, 9 + Math.cos(a) * 58, -4, 16, 17, 10, -a)
      }
      core(68, 56, -9)
      paws(37, -56)
      pair(milk, 37, 35, 43, 12, 32, 13, -0.28, 'point')
      add(trim, 0, -23, 55, 41, 24, 26)
      pair(dark, 16, -23, 80, 5, 4, 3)
      spike(milk, 0, 0, 78, 9, 20)
      eyes(35, 0, 55, 9)
      break
    case 19: // Pterosaur with a swept crest, wing membranes and a two-piece bill.
      wings(99, 10)
      core(37, 46, -27, -7, 40)
      add(milk, 0, -39, 22, 24, 25, 10)
      pair(trim, 19, -68, 10, 12, 8, 15)
      spike(fur, 24, 62, -11, 22, 48, -0.81)
      core(53, 45, 21, 0, 50)
      add('#ae432c', 0, -6, 50, 31, 14, 40)
      add(trim, 0, 2, 54, 34, 15, 42)
      eyes(23, 27, 45, 10)
      break
    case 20:
    case 69:
      add(trim, 67, -20, -27, 18, 50, 24, -0.77)
      for (let j = 0; j < 4; j++) spike(trim, 46 - j * 13, 18 + j * 14, -27, 13, 24, -1 + j * 0.26)
      core(50, 54, -24, 0, 46)
      paws(33, -61, fur)
      if (s === 20) {
        for (const p of parts.slice(-2)) p.joint = 'foot'
        pair(fur, 50, -10, 24, 10, 24, 12, -0.81)
        pair(milk, 61, -22, 32, 6, 10, 5, Math.PI, 'point')
        add(dark, 0, -3, 61, 52, 19, 19)
        pair(milk, 11, -10, 73, 7, 15, 7, Math.PI, 'point')
        pair(trim, 48, 56, 22, 16, 15, 17)
      }
      if (s === 69) pair(trim, 46, 22, 0, 27, 48, 15, -0.82)
      core(s === 20 ? 65 : 59, 48, 28, 12, 52)
      add(trim, 0, 10, 56, 51, 24, 30)
      eyes(31, 35, 58)
      pair(bead, 16, 17, 85, 4, 4, 3)
      pair(milk, 26, -12, 67, 6, 12, 5, Math.PI, 'point')
      break
    case 21:
    case 57:
      if (s === 57) {
        ears(27, 61, 49, 18)
        add(trim, 67, -14, -27, 27)
      } else ears(28, 62, 51, 18)
      core(61, 54, -8)
      snout(-27)
      eyes(23, -4, 60)
      paws(29, -53, fur)
      if (s === 57) pair(sun, 42, -21, 48, 9, 4, 6)
      break
    case 22:
      core(38, 72, -13, 0, 41)
      add(trim, 55, -34, -17, 17, 52, 15, -0.51)
      ears(32, 67, 17, 16)
      core(53, 44, 34, 7, 47)
      eyes(24, 34, 52, 8)
      snout(15, 51)
      paws(24, -66, fur)
      break
    case 23:
      core(71, 60, -20, 0, 54)
      pair(fur, 47, 60, -4, 23)
      core(64, 54, 22, 22, 51)
      pair(fur, 58, -28, 24, 25, 41, 23, 0.23)
      paws(32, -56, milk)
      eyes(26, 26, 69)
      snout(5, 70)
      break
    case 24:
    case 35:
      if (s === 35) wings(95, 8, true)
      else fins(54, -13, trim)
      bird(s === 24 ? 62 : 43, s === 24 ? 66 : 69)
      if (s === 35) pair(trim, 18, 57, -6, 9, 36, 9, -0.44)
      break
    case 25:
    case 37:
    case 70:
    case 73:
      if (s === 70)
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI) / 5
          add(trim, Math.sin(a) * 59, Math.cos(a) * 60, 0, 30, 31, 28)
        }
      if (s === 73) pair(trim, 65, -8, 0, 27, 50, 16, -0.81, 'point')
      if (s === 25 || s === 37) ears(52, 53, 25, 23)
      else horns(fur, 48, 59)
      core(s === 73 ? 65 : 68, s === 70 ? 61 : 66)
      eyes(28, 7, 61)
      if (s === 25) for (let j = -1; j <= 1; j++) pair(trim, 46 + j * 6, 26 - j * 19, 45, 7, 6, 6)
      if (s === 37) pair(milk, 22, -35, 69, 9, 32, 9, Math.PI, 'point')
      if (s === 73) pair(ice, 29, 21, 65, 18, 5, 5, 0.38)
      snout(-16)
      break
    case 26:
    case 38:
      core(55, 64, -11)
      pair(fur, 68, -8, 0, s === 26 ? 23 : 31, 48, 32, 0.23)
      pair(trim, 78, -42, 13, 21, 22, 19)
      horns(s === 26 ? '#507c9d' : ice, 40, 62)
      core(63, s === 26 ? 60 : 49, 22, 5, 54)
      add(trim, 0, 23, 53, 46, 33, 16)
      eyes(22, 24, 67, 8)
      pair(milk, 15, 0, 71, 5, 10, 5, 0, 'point')
      paws(27, -62, fur)
      break
    case 27:
    case 28:
      add(fur, 53, -27, -40, 48, 28, 30, 0.45)
      tail(82, -12, fur)
      core(68, 60, 0, 0, 55)
      eyes(33, 11, 49)
      fins(53, -38)
      if (s === 28) tusks()
      snout(-8, 56)
      for (let j = 0; j < 3; j++) pair(trim, 35, -10 - j * 7, 63, 16, 2, 2, -0.05 * j)
      break
    case 29:
      pair(trim, 58, 9, 0, 37, 54, 22, -0.23)
      core(71, 79)
      for (let j = -1; j <= 1; j++) add('#532f38', j * 26, 55, 41, 18, 27, 18, 0.24 * j)
      eyes(32, 15, 57)
      tusks()
      for (let j = 0; j < 5; j++)
        add(fur, j > 2 ? (j - 2) * 10 : 0, -8 - j * 15, 68 + j * 3, 19 - 2 * j, 17, 14)
      add(trim, 23, -72, 84, 13, 9, 10)
      break
    case 30:
    case 48:
      for (let j = -4; j <= 4; j++) {
        const a = j * 0.54
        spike(s === 48 ? milk : trim, Math.sin(a) * 62, Math.cos(a) * 63, 0, 14, s === 30 ? 33 : 18, -a)
      }
      core(s === 48 ? 75 : 65, 65, -6)
      face(29, 6, 59)
      if (s === 48) add(pink, 0, -14, 70, 13, 9, 7)
      else snout(-20)
      break
    case 31:
    case 36:
      if (s === 31)
        for (const d of [-1, 1]) {
          add(trim, d * 42, 65, 0, 8, 39, 7, -0.36 * d)
          add(trim, d * 59, 75, 0, 7, 21, 6, -1 * d)
          add(trim, d * 31, 83, 0, 6, 17, 7, 0.46 * d)
        }
      else {
        pair(trim, 42, 51, 3, 20, 37, 18, 0.65)
        pair(fur, 63, 41, 18, 10, 21, 10, 0.48)
      }
      pair(fur, 57, 27, 0, 17, 34, 16, -1.1)
      core(52, 66, -14)
      eyes(23, -4, 58)
      snout(-33, 58)
      if (s === 36) spike(milk, 0, -68, 46, 13, 19, Math.PI)
      break
    case 32:
    case 56:
    case 99:
      dragon()
      break
    case 33:
    case 34:
      pair(fur, 53, 23, -14, s === 33 ? 45 : 33, s === 33 ? 44 : 67, 17, -0.55)
      pair(trim, 56, -30, -8, 30, s === 33 ? 22 : 37, 14, 0.5)
      pair(trim, 59, 27, 3, 17, 25, 7, -0.41)
      pair(milk, 63, 37, 9, 8)
      pair(dark, 20, 63, -3, 4, 27, 4, -0.42)
      core(23, 58, -10, 0, 25, dark)
      core(35, 33, 20, 13, 33, trim)
      eyes(14, 21, 42, 7)
      break
    case 39:
      fins(66, -15, trim)
      core(71, 63, -11)
      add(dark, 0, -32, 57, 47, 23, 15)
      for (let i = -2; i <= 2; i++) spike(milk, i * 15, -22, 70, 6, 10, Math.PI)
      eyes(32, 10, 54)
      add(fur, 0, 58, 1, 5, 32, 6)
      add(fur, 18, 86, 13, 25, 5, 7)
      add(trim, 41, 74, 25, 15)
      add(glint, 44, 78, 39, 6)
      break
    case 40:
      octopus(8, 43)
      core(63, 62, 23)
      eyes(29, 18, 59)
      add(trim, 0, -3, 64, 14, 15, 10)
      add(dark, 0, -3, 72, 7, 8, 5)
      break
    case 41:
    case 42:
    case 47:
    case 49:
    case 55:
    case 59: {
      const hammer = s === 49,
        whale = s === 47 || s === 55 || s === 59
      const x = -13
      tail(77, s === 47 ? 15 : -3, fur)
      if (s === 59) {
        pair(trim, 22, 61, 0, 9, 33, 9, -0.42)
        pair(trim, 38, 87, 0, 11, 17, 10, -0.61)
      } else if (s !== 42) spike(fur, 15, 53, -16, s === 47 ? 19 : 23, s === 47 ? 44 : 34, -0.29)
      core(whale ? 82 : 76, s === 42 ? 64 : 56, 0, 0, 57, fur, x)
      add(s === 47 ? trim : milk, -16, -25, 26, 61, 28, 35)
      if (hammer) {
        add(fur, 0, 20, 27, 102, 20, 22)
        eyes(81, 21, 45, 9)
      } else {
        if (s === 47) pair(milk, 43, 17, 46, 18, 10, 10, 0.4)
        if (s === 55 || s === 59)
          for (let j = 0; j < 4; j++) add(trim, j * 24 - 46, 36 - (j % 2) * 8, 48, 5 + (j % 2) * 2)
        if (s === 42) {
          add(trim, 22, 2, 49, 9, 51, 10, -0.12)
          add(trim, 47, 3, 29, 7, 38, 9, -0.13)
          add(fur, -69, 4, 21, 18, 33, 18)
        }
        for (const d of [-1, 1]) {
          add(bead, x + d * 26, 7, 58, 8, 10, 6)
          add(glint, x + d * 26 - 2, 10, 64, 3)
        }
      }
      add(fur, 33, -34, 30, 15, 40, 19, 0.88)
      if (s === 41) {
        add(dark, -16, -19, 62, 29, 13, 8)
        for (let i = -1; i <= 1; i++) spike(glint, -16 + i * 15, -15, 71, 6, 7, Math.PI)
      } else add(dark, -15, -16, 63, 10, 3, 4)
      break
    }
    case 44:
      for (let j = 0; j < 5; j++) {
        const a = (j * 2 * Math.PI) / 5
        spike(fur, Math.sin(a) * 57, Math.cos(a) * 57, 0, 39, 48, -a)
        add(trim, Math.sin(a) * 63, Math.cos(a) * 63, 25, 7)
      }
      core(53, 53, 0, 0, 39)
      face(19, 7, 38)
      break
    case 45:
      for (let j = -3; j <= 3; j++)
        add(j % 2 ? trim : fur, j * 17, 22 - Math.abs(j) * 8, -16, 24, 57, 17, -j * 0.34)
      add('#4b2948', 0, -24, 18, 82, 31, 27)
      core(40, 40, -8, 36, 42, glint)
      eyes(17, -6, 75, 7)
      add(fur, 0, -50, 54, 80, 21, 21)
      break
    case 46:
      add(fur, 5, -48, 0, 32, 33, 24)
      add(trim, 11, -51, 11, 16)
      core(33, 45, -13, 4, 34)
      for (let j = 0; j < 3; j++) spike(trim, 31, 19 * j, 0, 16, 21, -1.2)
      core(44, 41, 39, 12, 42, fur, -9)
      add(fur, -51, 25, 25, 33, 14, 15, 0.12)
      add(trim, -82, 20, 26, 9, 19, 17)
      add(bead, -18, 42, 54, 11)
      add(glint, -21, 46, 64, 4)
      break
    case 50:
    case 61:
      octopus(6, 39, s === 50)
      pair(trim, 34, 48, 1, 20, 39, 21, s === 50 ? 0.75 : -0.58)
      spike(fur, 0, 50, 0, 52, 56)
      core(52, 53, 10, 0, 48)
      eyes(21, 6, 48)
      add(bead, 0, -6, 52, 5)
      if (s === 61) for (let i = -1; i <= 1; i++) spike(sun, i * 23, -61, 10, 11, 28, Math.PI)
      break
    case 51:
    case 52:
    case 53:
      for (let i = -2; i <= 2; i++) {
        const a = Math.sin(i + s)
        add(i % 2 ? trim : fur, i * 24, -30, 2, 8, (s - 49) * 5 + 19, 10, 0.19 * a)
        add(trim, i * 24 + 7 * a, -55 + (i % 2) * 7, 7, 8, s === 51 ? 12 : 22, 9, -0.46 * a)
      }
      core(s === 53 ? 59 : 79, s === 53 ? 69 : 53, 20, 0, 60)
      if (s === 52)
        for (let j = -2; j <= 2; j++)
          add(j % 2 ? pink : milk, j * 22, 59 - j * j * 6, 8, 16, 29, 17, -j * 0.35)
      if (s === 53) horns(trim, 40, 72)
      add(trim, 0, -8, 9, 78, 14, 47)
      face(29, 21, 56)
      break
    case 58:
      core(39, 41, -36, 0, 36)
      pair(fur, 47, -20, 0, 9, 37, 10, -0.61)
      core(72, 67, 24)
      pair(bead, 31, 17, 55, 17, 26, 9, -0.64)
      pair(glint, 27, 26, 64, 6)
      add(trim, 0, -4, 61, 9, 3, 4)
      paws(19, -66, fur)
      break
    case 60:
      pair(ice, 41, 47, -12, 25, 45, 15, -0.76)
      core(53, 57, -17, 0, 55, trim)
      add(fur, 0, -33, 0, 51, 11, 56)
      spike(trim, 0, -73, 0, 10, 17, Math.PI)
      core(61, 48, 14, 24, 44)
      pair(trim, 26, 62, 11, 4, 22, 4, -0.41)
      pair(trim, 35, 82, 10, 9)
      face(24, 19, 65)
      break
    case 62:
    case 65:
    case 71:
      wings(99, s === 65 ? 18 : 1, true)
      for (let i = -1; i <= 1; i++)
        add(i ? trim : fur, i * 21, -50, -22, 14, s === 65 ? 48 : 31, 14, i * 0.42)
      bird(43, 57)
      if (s === 65)
        for (let i = -1; i <= 1; i++) spike(trim, 18 * i, 66, 1, 13, 33 - i * i * 9, -i * 0.39)
      if (s === 71) {
        horns(trim, 35, 53)
        pair(trim, 30, -30, 28, 18, 35, 19, 0.34)
      }
      if (s === 62) pair(dark, 24, 32, 64, 17, 4, 3, -0.21)
      break
    case 63:
      core(75, 51, -7)
      pair(fur, 44, 34, 8, 30)
      pair(trim, 44, 34, 31, 18)
      eyes(44, 34, 49)
      add(trim, 0, -21, 48, 44, 21, 18)
      add(dark, 0, -15, 67, 27, 3, 5)
      paws(48, -44, fur)
      break
    case 64:
      for (let j = -2; j <= 2; j++)
        add(j % 2 ? trim : fur, 34 * j, -24 + 9 * Math.abs(j), -40, 20, 61, 20, -j * 0.55)
      horns(fur, 38, 53)
      core(58, 53, 0, 10, 52)
      eyes(23, 4, 60)
      snout(-16, 61)
      paws(24, -54)
      break
    case 66:
      octopus(5, 43)
      core(52, 64, 16)
      pair(trim, 43, 58, 4, 8, 32, 8, -0.56)
      pair('#6cffe0', 59, 82, 9, 15)
      add(milk, 0, 23, 58, 30, 29, 15)
      add(bead, 0, 22, 71, 16)
      add(glint, -5, 28, 85, 6)
      break
    case 67:
      core(83, 55, -17)
      core(46, 44, 19, 1, 44)
      for (let i = -1; i <= 1; i++) {
        const y = i ? 0 : 39
        add(milk, i * 39, y, 50, 18, 20, 16)
        add(trim, i * 39, y, 63, 10, 13, 7)
        add(glint, i * 39 - 3, y + 3, 69, 4)
      }
      add(bead, 0, -21, 64, 13, 6, 5)
      break
    case 74: // kraken
      octopus(7, 49)
      pair(trim, 67, 25, -15, 12, 62, 13, -0.36)
      pair(fur, 88, 68, -15, 19, 25, 20, 0.44)
      core(62, 62, 17, 1, 50)
      add(trim, 0, 21, 47, 37, 29, 12)
      add(dark, 0, 21, 57, 26, 24, 11)
      add(glint, -8, 28, 68, 7)
      pair(milk, 14, -12, 54, 6, 19, 6, Math.PI, 'point')
      break
    case 75: // lantern sprite
      for (const side of [-1, 1]) {
        pair(ice, 54, side * 26, -8, 21, 46, 11, -0.81 * side)
      }
      core(44, 58, -14, 0, 45, trim)
      pair(fur, 25, -10, 38, 5, 42, 6, 0.13)
      core(48, 34, 37, 5, 45)
      face(20, 40, 48)
      spike(sun, 0, 71, 6, 14, 28, -0.21)
      add(fur, 0, -71, 0, 26, 11, 24)
      break
    case 76:
      horns(fur, 44, 50)
      pair(fur, 57, -11, 7, 23, 48, 22, 0.38)
      bird(56, 68)
      pair(trim, 28, 18, 52, 29, 31, 12)
      eyes(28, 18, 66, 15)
      spike(sun, 0, -5, 70, 10, 13, Math.PI)
      break
    case 77:
    case 86: // winged horse and crystal qilin
      if (s === 77) wings(101, 14, true)
      else {
        pair(trim, 53, 38, -22, 18, 43, 12, -0.69, 'point')
        pair(ice, 26, 64, 1, 12, 34, 14, -0.23, 'point')
        pair(trim, 59, -7, -16, 25, 45, 22, -0.62)
      }
      core(47, 48, -25, 0, 51)
      paws(27, -61, trim)
      ears(36, 56, 23, 14)
      core(47, 54, 20, 19, 44)
      eyes(24, 23, 61)
      add(milk, 0, -4, 66, 32, 20, 21)
      pair(dark, 10, -3, 85, 4)
      for (let i = 0; i < 3; i++) add(trim, 17 - i * 16, 60, 38, 15, 25 - i * 3, 19, 0.58)
      if (s === 86) spike(glint, 0, 69, 46, 8, 31)
      break
    case 78:
      core(40, 55, -21, 0, 44, milk)
      for (let j = -2; j <= 2; j++) spike(trim, j * 31, 64 - j * j * 9, 1, 13, 27, -j * 0.42)
      add(fur, 0, 32, 2, 90, 45, 63)
      pair(milk, 41, 34, 53, 14, 11, 9)
      face(19, -28, 42)
      paws(27, -64, trim)
      break
    case 100:
      for (let j = 0; j < 13; j++) {
        const t = j * 0.49,
          rad = 34 - j * 1.75
        add(j % 3 ? fur : trim, 55 + rad * Math.cos(t), -22 + rad * Math.sin(t), -23, 12, 12, 11)
      }
      for (let j = -2; j <= 2; j++) spike(trim, j * 16, 53 - 4 * j * j, -7, 10, 21, -j * 0.23)
      core(55, 45, -16, -2, 49)
      paws(32, -55, trim)
      core(64, 43, 17, 16, 45)
      pair(fur, 38, 34, 37, 26)
      pair(milk, 38, 34, 54, 20)
      eyes(38, 34, 71, 9)
      add(dark, 0, 3, 61, 36, 4, 4)
      add(pink, -16, -6, 67, 24, 6, 6, 0.46)
      add(pink, -39, -17, 71, 10, 8, 9)
      break
    case 79:
      for (let i = -3; i <= 3; i++)
        add(
          i % 2 ? fur : trim,
          54 * Math.sin(i * 0.83),
          54 * Math.cos(i * 0.83) + 11,
          -10,
          19,
          43,
          23,
          -i * 0.83,
        )
      core(52, 49, 8, 6, 48, '#fff4bd')
      face(23, 10, 51)
      paws(21, -53, fur)
      break
    case 80:
      for (const d of [-1, 1]) {
        for (let i = 0; i < 3; i++)
          add(i % 2 ? trim : '#5bb262', d * (21 + i * 27), 65 - i * 11, 0, 31, 25, 24)
        add(fur, d * 64, -17, 6, 19, 52, 18, 0.31 * d)
        add(trim, d * 78, -54, 5, 23, 19, 19)
      }
      core(52, 73, -7, 0, 51)
      pair(sun, 22, 5, 48, 12, 6, 5, 0.19)
      pair('#633d35', 29, -33, 40, 5, 23, 5, -0.15)
      add('#643c30', 0, -17, 52, 12, 6, 7)
      paws(31, -69, fur)
      break
    case 81:
      for (let i = -2; i <= 2; i++) add(fur, i * 24, -40, 0, 19, 29 + (i % 2) * 9, 22)
      core(61, 62, 10)
      pair(fur, 63, 5, 0, 17, 31, 18, -0.83)
      eyes(26, 17, 63)
      add(trim, 0, -6, 63, 10, 14, 8)
      break
    case 82:
      ears(41, 56, 27, 19)
      pair(trim, 47, -22, 0, 18, 39, 20, -0.52)
      for (const p of parts.slice(-2)) p.joint = 'arm'
      core(42, 53, -20)
      paws(28, -63)
      core(64, 48, 22, 19, 47)
      add(trim, 26, 23, 61, 18, 18, 8)
      for (const a of [-0.76, 0.76]) add(sun, -25, 25, 66, 4, 16, 4, a)
      pair(bead, 31, 24, 69, 3)
      add(milk, 0, 2, 66, 24, 4, 6, -0.12)
      for (let i = -1; i < 2; i++) add(milk, i * 12, 2, 66, 2, 8, 4)
      break
    case 83:
      add(trim, -17, 61, -17, 21, 47, 18, 0.93)
      pair(fur, 61, -20, 0, 28, 24, 25)
      core(47, 56, -21)
      core(62, 52, 21, 14, 53)
      add(dark, 0, 23, 61, 54, 16, 10)
      pair(trim, 25, 24, 71, 15, 5, 4, 0.27)
      for (let i = -1; i <= 1; i++) add(trim, 14 * i, -4, 65, 3, 10, 5)
      paws(26, -62, trim)
      break
    case 84:
      for (let i = -2; i <= 2; i++)
        spike(i % 2 ? trim : ice, 33 * i, 54 - i * i * 9, -12, 18, 42, -i * 0.39)
      core(63, 53, -12)
      pair(fur, 57, -42, 21, 28, 23, 23)
      for (let i = 0; i < 3; i++) pair(milk, 42 + i * 13, -54, 42, 6, 14, 6, Math.PI, 'point')
      eyes(30, 1, 54, 7)
      add(trim, 0, -19, 65, 26, 15, 19)
      add(pink, 0, -11, 79, 13, 11, 9)
      break
    case 85:
      for (let j = -1; j <= 1; j++) pair(dark, 57, j * 29 - 12, -5, 27, 10, 13, 0.42 * j)
      pair(trim, 24, 56, 5, 12, 36, 13, 0.4)
      core(61, 70, -13)
      pair(trim, 26, -27, 42, 24, 41, 16, -0.23)
      core(46, 36, 26, 19, 42)
      eyes(21, 23, 58)
      spike(sun, 0, 68, 27, 10, 30)
      break
    case 87:
      spike(fur, 9, 59, -9, 34, 51, -0.4)
      pair(trim, 47, 31, 0, 19, 36, 17, -0.48, 'point')
      core(67, 61, -7)
      horns(milk, 38, 37)
      eyes(30, -4, 58)
      add(dark, 0, -26, 53, 24, 9, 7)
      pair(milk, 15, -21, 61, 6, 9, 6, Math.PI, 'point')
      paws(33, -60)
      break
    case 88:
      for (let i = 0; i < 7; i++)
        add(i % 2 ? fur : trim, 53 * Math.sin(i * 0.9), -49 + i * 9, -14, 30, 20, 27)
      add(fur, 0, -55, 12, 74, 23, 39)
      core(53, 44, 34, 8, 48)
      pair(trim, 23, 37, 54, 14, 9, 6, 0.22)
      pair(bead, 22, 36, 59, 4, 8, 4)
      add(pink, 0, -1, 56, 4, 20, 4)
      pair(pink, 5, -20, 56, 3, 9, 4, 0.59)
      break
    case 89:
    case 98:
      core(53, 39, -37, 1, 42)
      paws(37, -65)
      for (let j = -1; j <= 1; j++) {
        const x = j * 61,
          y = j ? 10 : 42,
          z = j ? 0 : 22
        if (s === 98) add(ice, x * 0.8, y - 31, z - 9, 17, 43, 19, -0.44 * j)
        else add(trim, x, y + 20, z, 18, 36, 19, -0.46 * j, 'point')
        core(37, 35, y, z, 35, fur, x)
        for (const d of [-1, 1]) add(trim, x + d * 15, y + 4, z + 33, 9, 5, 6, d * 0.31)
        add(s === 98 ? milk : dark, x, y - 11, z + 34, 16, 10, 14)
        if (s === 98) spike(ice, x, y + 37, z, 10, 17, -0.3 * j)
        else add(bead, x, y - 7, z + 45, 8, 6, 6)
      }
      break
    case 90:
      pair(trim, 55, -3, 0, 26, 48, 13, -0.57)
      add(trim, 0, -60, 1, 47, 14, 31)
      core(39, 40, -36)
      core(55, 45, 28, 0, 54)
      eyes(27, 31, 52, 12)
      spike(sun, 0, 12, 55, 10, 15, Math.PI)
      pair(fur, 18, 71, 3, 11, 19, 12, -0.34)
      break
    case 91:
      add(trim, -25, 49, -2, 17, 54, 14, -0.1)
      add(trim, 41, 45, -2, 19, 50, 16, -0.9)
      core(57, 57, 3)
      eyes(25, 9, 60)
      snout(-6)
      paws(37, -53)
      add(sun, 0, -41, 64, 29, 29, 11)
      add(milk, 0, -41, 73, 23, 23, 6)
      add(dark, 0, -35, 80, 3, 9, 3)
      add(dark, 6, -44, 80, 9, 3, 3, -0.53)
      break
    case 92:
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4
        add(trim, Math.sin(a) * 58, Math.cos(a) * 58, 0, 13, 25, 19, -a)
      }
      core(65, 65)
      add(milk, 0, 1, 50, 51, 51, 18)
      eyes(23, 9, 66, 8)
      pair(fur, 77, -18, 0, 19, 36, 19, -0.36)
      paws(38, -65)
      add(dark, 0, 19, 69, 4, 19, 4)
      add(dark, 12, -5, 69, 18, 4, 4, -0.37)
      break
    case 93:
      pair(fur, 63, 1, 0, 52, 39, 16, 0.48)
      pair(trim, 79, 14, 6, 12, 48, 13, -1.02, 'point')
      add(trim, 0, -48, 0, 7, 49, 6, 0.12)
      core(49, 54, 6, 0, 41)
      pair(ice, 24, 50, 11, 10, 25, 11, -0.43)
      face(24, 7, 41)
      break
    case 94:
      add(trim, 69, 5, -19, 13, 54, 13, -0.35)
      core(50, 51, -24)
      ears(40, 51, 23, 21)
      core(61, 47, 17, 11, 52)
      for (let i = 0; i < 3; i++) pair(sun, 42 - i * 6, 7 + i * 14, 47, 5, 5, 6)
      pair(trim, 23, 17, 61, 13, 6, 6, 0.24)
      snout(-3, 61)
      paws(32, -63)
      break
    case 95:
      for (let i = -4; i <= 4; i++) {
        const a = i * 0.54
        add(i % 2 ? trim : fur, 57 * Math.sin(a), 57 * Math.cos(a), -25, 21, 52, 21, -a)
        parts[parts.length - 1].joint = 'tail'
      }
      core(36, 46, -24, 1, 38)
      horns(fur, 36, 38)
      core(55, 43, 4, 25, 46)
      pair(trim, 24, 9, 68, 14, 6, 6, 0.35)
      snout(-11, 62)
      paws(27, -60)
      break
    case 96:
      wings(100, 17, true)
      pair(fur, 16, -53, -6, 13, 37, 11, -0.18)
      core(43, 57, -9)
      core(46, 41, 22, 7, 51)
      pair(trim, 21, 21, 53, 10, 7, 6, 0.41)
      spike('#e2ae47', 0, -1, 60, 13, 21, Math.PI)
      break
    case 97:
      wings(91, 14)
      for (let i = -2; i <= 2; i++) spike(trim, 20 * i, -43, 0, 10, 28, Math.PI + i * 0.24)
      core(58, 60)
      add(milk, 0, 0, 49, 46, 46, 19)
      add(trim, 0, 0, 65, 32, 32, 9)
      add(dark, 0, 0, 73, 11, 26, 8)
      add(glint, 12, 16, 80, 8)
      horns(sun, 33, 45)
      break
    case 72:
      wings(103, 0)
      horns(fur, 32, 52)
      core(53, 54, 1)
      pair(trim, 55, -15, 5, 14, 29, 9, 0.63)
      eyes(23, 6, 58)
      pair(milk, 12, -17, 63, 5, 11, 4, Math.PI, 'point')
      paws(19, -49, fur)
      break
  }
  // Scale the whole pattern uniformly. Wide fins and tall ears keep their
  // proportions, while compact animals still meet the pads at the same depth.
  const span = (horizontal: boolean) => {
    const bounds = parts.map((o) => {
      const a = horizontal ? o.a : o.a + Math.PI / 2
      const radius = Math.hypot(o.w * Math.cos(a), o.h * Math.sin(a))
      const centre = horizontal ? o.x : o.y
      return [centre - radius, centre + radius]
    })
    return Math.max(...bounds.map((b) => b[1])) - Math.min(...bounds.map((b) => b[0]))
  }
  const w = span(true),
    h = span(false)
  const k = Math.min(249 / w, 241 / h, Math.max(1, 183 / Math.sqrt(w * h)))
  for (const p of parts) {
    p.x *= k
    p.y *= k
    p.z *= k
    p.w *= k
    p.h *= k
    p.d *= k
  }
  return parts
}
const yard = [
  ['#ffce40', '#e38b26'],
  ['#c2a3ef', '#f9dfdb'],
  ['#ff9e3e', '#b44c21'],
  ['#98df5e', '#4fc882'],
  ['#263d6a', '#f3b450'],
  ['#a38b89', '#392837'],
  ['#d7f3ff', '#678cde'],
  ['#353057', '#c796ff'],
].map(([color, trim], id) => ({ id, color, trim }))
export const patterns = [...yard, ...natives].map(pattern)
