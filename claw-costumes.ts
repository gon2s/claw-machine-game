// The first four IDs are already in players' collections. Never renumber a saved form.
export const formTitles = [
  '기본',
  '겨울',
  '심해',
  '우주',
  '달빛',
  '마술',
  '공사',
  '전기',
  '증기',
  '로봇',
  '눈사람',
  '스키',
  '빙정',
  '오로라',
  '설산',
  '산호',
  '진주',
  '해적',
  '해파리',
  '잠수',
  '로켓',
  '유성',
  '외계',
  '태양',
  '암흑',
]
export const formMask = (1 << formTitles.length) - 1
// One identity per three cabinets after the opening pair. The regions still
// own their mechanical unlocks and physics. Hue offsets distinguish neighbours.
const series = [
  [0, 200, 25],
  [4, 236, 43],
  [5, 281, 332],
  [6, 28, 39],
  [7, 215, 57],
  [8, 12, 186],
  [9, 162, 35],
  [1, 203, 349],
  [10, 186, 26],
  [11, 225, 14],
  [12, 244, 188],
  [13, 167, 275],
  [14, 216, 161],
  [2, 210, 174],
  [15, 174, 355],
  [16, 264, 39],
  [17, 195, 30],
  [18, 272, 308],
  [19, 195, 34],
  [3, 248, 42],
  [20, 201, 358],
  [21, 222, 22],
  [22, 142, 99],
  [23, 19, 48],
  [24, 255, 284],
] as const
export function collection(no: number) {
  if (no >= 75) {
    const chapter = Math.floor((no - 75) / 3)
    const title = ['노을', '가시숲', '망령', '수정', '잿불', '시계탑', '월식', '흑요석', '용의 둥지'][
      chapter
    ]
    const hue = [338, 158, 263, 220, 355, 242, 277, 245, 266][chapter] + (no % 3) * 5
    return {
      form: 24,
      title,
      hue,
      accent: [26, 88, 173, 185, 14, 41, 308, 262, 285][chapter] + (no % 3) * 7 + 0.51 + chapter * 0.02,
    }
  }
  const index = Math.floor(no / 3)
  const [form, hue, accent] = series[index] ?? series[0]
  const offset = ((no % 3) - 1) * 5
  return {
    form,
    title: formTitles[form],
    hue: hue + offset,
    accent: (accent + offset + index * 0.02) % 360,
  }
}

// Each embroidered part is shared between the canvas portraits and the PBR models.
// Positions in hundredths of a head radius, positive Y points upwards.
type Part = [string, number, number, number, number, number, number, number]
function stitch(form: number) {
  const parts: Part[] = []
  const white = '#fff3d8',
    gold = '#ffbf38',
    red = '#ea4054',
    ink = '#232641',
    blue = '#26b9e3',
    mint = '#64f1ce',
    purple = '#a075f3'
  function add(color: string, x: number, y: number, w: number, h = w, angle = 0, z = 57, depth = 16) {
    parts.push([color, x, y, z, w, h, depth, angle])
  }
  function pair(color: string, x: number, y: number, w: number, h = w, angle = 0, z = 57, depth = 16) {
    for (const d of [-1, 1]) add(color, d * x, y, w, h, d * angle, z, depth)
  }
  switch (form) {
    case 4: // sleeping cap
      add('#5351ba', -13, 83, 71, 37, 0.28, 31, 46)
      add('#5351ba', -74, 94, 45, 20, -0.54, 19, 24)
      add(white, -99, 71, 17)
      add(white, 0, 62, 80, 12, 0.09, 66)
      add(gold, 16, 90, 21)
      add('#5351ba', 23, 96, 16, 16, 0, 73)
      break
    case 5:
      add(ink, 0, 96, 49, 44, 0, 22, 44)
      add(red, 0, 80, 51, 12)
      add(ink, 0, 66, 79, 11, 0, 62, 35)
      pair(red, 23, -53, 28, 19, 0.34, 72)
      add(gold, 0, -53, 12, 12, 0, 87)
      break
    case 6:
      add(gold, 0, 74, 82, 47, 0, 22, 66)
      add('#f58221', 0, 99, 13, 26)
      add(gold, 0, 61, 101, 13, 0, 69, 26)
      add(ink, 0, 81, 19, 19, 0, 77)
      add(white, 0, 81, 13, 4, 0, 95)
      add(white, 0, 81, 4, 13, 0, 95)
      break
    case 7:
      pair(ink, 92, 7, 15, 41, 0, 9, 36)
      pair(gold, 107, 19, 12, 39, -0.41)
      pair(gold, 117, 50, 10, 25, 0.34)
      pair(gold, 122, 76, 9, 27, -0.6)
      pair(white, 93, 6, 8, 22, 0, 58)
      break
    case 8:
      add('#a45134', 0, 91, 60, 39, 0, 26, 36)
      add(ink, 0, 63, 83, 10)
      pair(gold, 29, 79, 27, 25, 0, 68)
      pair('#257a89', 29, 79, 19, 17, 0, 79)
      add(white, 64, 110, 19)
      add(white, 87, 127, 13)
      break
    case 9:
      pair('#94b3cf', 97, 0, 23, 39, 0, 0, 36)
      pair(blue, 105, 0, 14, 26)
      add(ink, 0, 95, 7, 33)
      add(red, 0, 126, 18)
      add(blue, 0, 58, 47, 12, 0, 72)
      break
    case 10:
      add(white, 0, 91, 46, 43, 0, 26, 42)
      pair(ink, 15, 93, 5, 6, 0, 71)
      add('#ff8b27', 6, 82, 14, 6, 0, 79)
      add(red, 0, 55, 59, 12, 0, 74)
      add(red, 0, 125, 35, 16)
      break
    case 11:
      add(red, 0, 77, 80, 37, 0, 28, 56)
      add(ink, 0, 53, 99, 19)
      pair(blue, 34, 50, 36, 23, 0.11, 76)
      pair(white, 41, 55, 13, 5, 0.39, 91)
      break
    case 12:
      pair(blue, 57, 81, 17, 45, -0.57, 26)
      pair('#c6fcff', 28, 91, 15, 40, -0.28)
      add('#58a2ed', 0, 94, 21, 55)
      add(white, 0, 81, 9, 23, 0, 78)
      break
    case 13:
      pair(purple, 85, 36, 30, 66, -0.57, -7)
      pair(mint, 96, 17, 26, 57, -0.89, 21)
      pair('#fb86d8', 98, -6, 14, 38, -1.17, 40)
      add(mint, 0, 65, 13, 21, 0, 67)
      break
    case 14:
      add('#238174', 0, 87, 75, 43, 0, 20, 53)
      add(white, 0, 123, 19)
      add(mint, 0, 64, 83, 17)
      pair('#238174', 83, 25, 17, 45, -0.19, 36)
      pair(white, 96, -19, 15)
      break
    case 15:
      for (const d of [-1, 1]) {
        add('#ff716c', d * 69, 83, 11, 47, -d * 0.32)
        add('#ff716c', d * 93, 86, 10, 29, -d * 0.95)
        add('#ff716c', d * 55, 107, 9, 23, d * 0.43)
        add('#ffc0a7', d * 83, 125, 12)
      }
      break
    case 16:
      for (let n = -2; n <= 2; n++) add('#f687b5', n * 24, 91 - n * n * 5, 19, 41, -n * 0.47, 19)
      add('#ffbcde', 0, 61, 66, 11)
      add(white, 0, 77, 23, 23, 0, 75, 22)
      break
    case 17:
      add(ink, 0, 87, 66, 40, 0, 23, 48)
      pair(ink, 58, 79, 52, 22, 0.46)
      add(red, 0, 60, 86, 11, 0, 69)
      pair(white, 0, 93, 24, 5, 0.63, 81)
      add(gold, 0, 93, 12, 12, 0, 90)
      break
    case 18:
      add('#bd69f6', 0, 85, 96, 46, 0, 10, 64)
      add('#ffabe6', 0, 59, 103, 14)
      pair('#ffabe6', 102, 4, 10, 56, 0.14, 19)
      pair('#bc71f2', 114, -60, 10, 33, -0.44, 16)
      pair(white, 37, 92, 11)
      break
    case 19:
      pair(gold, 94, 6, 21, 39, 0, 14, 28)
      add(ink, 0, 63, 97, 15)
      add(gold, 0, 72, 32, 32, 0, 68)
      add(white, 0, 72, 21, 21, 0, 85)
      add('#008d9c', 0, -50, 60, 15, 0, 78)
      break
    case 20:
      pair(white, 96, 13, 23, 58, -0.17, 8, 22)
      pair(red, 109, 73, 18, 31, -0.27, 13)
      pair(gold, 86, -54, 13, 29, 0.1)
      pair(blue, 102, 14, 14, 16, 0, 46)
      break
    case 21:
      for (let n = 0; n < 3; n++)
        add(n === 1 ? red : '#ff842f', -77 - n * 8, 69 - n * 21, 58 - n * 5, 10, -0.55, 12)
      add(gold, -42, 59, 35)
      add(white, -37, 62, 17, 17, 0, 74)
      break
    case 22:
      pair('#64cd6b', 61, 93, 8, 39, -0.43, 24)
      pair('#a4f656', 79, 117, 23)
      pair(ink, 79, 117, 11, 14, 0, 72)
      pair(white, 83, 122, 5, 5, 0, 82)
      break
    case 23:
      for (let n = 0; n < 9; n++) {
        const a = (n - 4) * 0.51
        add(n % 2 ? gold : '#ff8132', 108 * Math.sin(a), 104 * Math.cos(a), 18, 35, -a, -6, 21)
      }
      add(gold, 0, 65, 26, 16, 0, 70)
      break
    case 24:
      pair('#753bd3', 87, 54, 22, 57, -0.73, 0, 29)
      pair('#db85ff', 102, 23, 13, 39, -0.95, 36)
      add('#df9bff', 0, 79, 68, 23, 0.23, 57)
      add(ink, 0, 80, 39, 37, 0, 72, 25)
      add('#ac5aff', 0, 80, 67, 6, 0.23, 96)
      break
  }
  return parts
}
export const costumeParts = formTitles.map((_, id) => stitch(id))
