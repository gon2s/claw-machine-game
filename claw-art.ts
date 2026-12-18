import {
  guarded,
  exposed,
  socketLight,
  partPose,
  socket,
  linkedBreak,
  snapAge,
  barrierState,
} from './claw-armor.ts'
import { v3 } from './claw-v3.ts'
import {
  visualSlot,
  tongueAt,
  slimeFlow,
  pufferGrowth,
  fixture,
  behavior,
  bridge,
  ledge,
  railOffset,
} from './claw-exhibits.ts'
import { crownFlight, actionPose, shots, shotOf, type Pose as AttackPose } from './claw-impulse.ts'
import { cabinetPose, cabinetPoint, bossTug, tugPoint } from './claw-motion.ts'
import { fingers, jawAngle, links, pivotRadius } from './claw-physics.ts'
import { landingTicks, wardLayers, outsideLane } from './claw-boss.ts'
import { boxNumber } from './claw-special.ts'
import { gifts, wolf } from './claw-v2.ts'
import { sceneryBlocks } from './claw-scenery.ts'
import { patterns, glint, bead, nativeOf, lastDragon } from './claw-creatures.ts'
import { costumeParts } from './claw-costumes.ts'
import { bosses } from './claw-nightline.ts'
import { machine, paints } from './claw-arcade.ts'
import { clamp, sizeOf, mound, driftSurface } from './claw-pile.ts'
import {
  piece,
  objectiveSlot,
  project,
  W,
  H,
  roll,
  HOME,
  EXIT,
  GRIP,
  layouts,
  onEar,
  mix,
  smooth,
  type Rig,
  type State,
  type Pose,
} from './claw-engine.ts'

type Paint = string | CanvasGradient
type Ctx = CanvasRenderingContext2D
const ink = '#502d48',
  cream = '#fff8df'
const TAU = Math.PI * 2
export const skins = [
  { name: '우유 솜', base: '#fffef1', shade: '#f7d9cb', ear: '#ff9caa', bow: '#ff5367' },
  { name: '딸기 체크', base: '#ffd2db', shade: '#eb93ae', ear: '#ff8098', bow: '#e63b5b' },
  { name: '민트 도트', base: '#b2f8e7', shade: '#60cfc7', ear: '#ffb1bb', bow: '#ff8075' },
  { name: '포도 별빛', base: '#e1ceff', shade: '#ae92df', ear: '#ffc6db', bow: '#8251c1' },
]
let c: Ctx
function start(ctx: Ctx) {
  c = ctx
  c.lineCap = 'round'
  c.lineJoin = 'round'
}
function paint(fill?: Paint, edge?: Paint, w = 5, p?: Path2D) {
  if (fill) {
    c.fillStyle = fill
    p ? c.fill(p) : c.fill()
  }
  if (edge) {
    c.lineWidth = w
    c.strokeStyle = edge
    p ? c.stroke(p) : c.stroke()
  }
}
function path(d: string, f?: Paint, e?: Paint, w?: number) {
  paint(f, e, w, new Path2D(d))
}
function oval(x: number, y: number, a: number, b: number, f: Paint, e?: Paint, w?: number) {
  c.beginPath()
  c.ellipse(x, y, a, b, 0, 0, TAU)
  paint(f, e, w)
}
function dot(x: number, y: number, r: number, f: Paint, e?: Paint, w?: number) {
  oval(x, y, r, r, f, e, w)
}
function rect(x: number, y: number, w: number, h: number, r: number, f: Paint, e?: Paint, l?: number) {
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  paint(f, e, l)
}
function grad(from: number, to: number, colors: string[], horizontal = false) {
  const g = horizontal ? c.createLinearGradient(from, 0, to, 0) : c.createLinearGradient(0, from, 0, to)
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
  return g
}
function at(x: number, y: number, fn: () => void, rotation = 0, scale = 1) {
  c.save()
  c.translate(x, y)
  c.rotate(rotation)
  c.scale(scale, scale)
  fn()
  c.restore()
}
function label(s: string, x: number, y: number, size: number, f: Paint, e?: Paint, w = 5) {
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.font =
    '900 ' +
    size +
    'px JuaGame, Pretendard, "Arial Rounded MT Bold", "Apple SD Gothic Neo", system-ui, sans-serif'
  if (e) {
    c.lineWidth = w
    c.strokeStyle = e
    c.strokeText(s, x, y)
  }
  c.fillStyle = f
  c.fillText(s, x, y)
}
function twinkle(x: number, y: number, r: number, f = cream) {
  at(x, y, () => path('M0 -12Q2 -2 10 0Q2 2 0 12Q-2 2 -10 0Q-2 -2 0 -12', f), 0, r / 10)
}
function star(x: number, y: number, r: number, rot = 0, outline = ink) {
  at(
    x,
    y,
    () => {
      const p =
        'M-5 -20Q0 -30 5 -20L10 -12L21 -10Q30 -9 24 -1L16 7L17 18Q18 27 9 23L0 18L-10 23Q-19 27 -17 16L-16 7L-24 0Q-31 -9 -20 -10L-10 -12Z'
      path(p, '#ffb339', outline, 4)
      at(0, -2, () => path(p, '#ffe878'), 0, 0.91)
      path('M-6 -9L-2 -16', undefined, cream, 4)
    },
    rot,
    r / 26,
  )
}
function heart(x: number, y: number, r: number, f: Paint) {
  at(x, y, () => path('M0 9C-19 -2 -7 -14 0 -6C7 -14 19 -2 0 9', f, '#952b50', 1.6), 0, r / 10)
}
// Hand-lettered Hangul sign. Layered strokes keep its outline intact at small sizes.
function logo() {
  const glyphs = [
    'M0 -11V20H30V-11M0 -2H30M48 -11V20H78V-11M48 -2H78M-3 51H81M39 34V51M6 69V100H72V69M6 78H72',
    'M13 -2H28M1 22H40M20 46A19 20 0 1 1 19.9 46M56 32H77M56 61H77M77 2V95',
    'M22 18C-6 18 -6 81 22 81C52 81 52 18 22 18M64 4V95M64 29H80M64 65H80',
    'M26 5Q27 33 2 54M26 23L49 50M67 3V64M68 29H82M13 71V94H71',
    'M42 18H5V79Q24 81 46 76M66 4V94M66 45H81',
  ]
  const xs = [146, 257, 370, 481, 588]
  for (const [dy, w, col] of [
    [10, 18, ink],
    [1, 18, ink],
    [5, 2, '#e17b5c'],
    [0, 0, ''],
  ] as const) {
    glyphs.forEach((d, i) =>
      at(
        xs[i] + 38,
        89 + dy + Math.pow(i - 2, 2) * 2,
        () => {
          c.translate(-38, -50)
          path(d, undefined, col || (i < 3 ? '#fffcef' : '#fff184'), w + [12.5, 16, 18, 19, 19][i])
        },
        (i - 2) * 0.046,
      ),
    )
  }
}
function casing() {
  rect(6, 25, 798, 1408, 78, '#b33b63', ink, 10)
  rect(
    10,
    13,
    790,
    1396,
    74,
    grad(0, W, ['#ff92a0', '#ff5975', '#ff7e8f', '#ff5873', '#ff98a3'], true),
    ink,
    8,
  )
  rect(31, 128, 748, 1095, 53, '#aa405e', ink, 6)
  rect(40, 152, 730, 1057, 37, '#605470', ink, 5)
  for (const x of [20, 790]) {
    rect(x - 3, 240, 6, 830, 3, '#ffd1c480')
    for (const y of [225, 1162]) {
      dot(x, y, 9, '#be4f69')
      dot(x, y - 3, 7, '#fff1ca')
    }
  }
  // Rounded, backlit marquee and striped fabric valance.
  rect(7, 6, 796, 183, 65, grad(6, 176, ['#ffafb1', '#ff758a', '#f64b68']), ink, 9)
  path('M34 52Q45 24 82 24H726Q762 24 775 52', undefined, '#ffcac0', 10)
  for (const x of [69, 741]) {
    for (const y of [54, 102, 150]) {
      const xx = y === 102 ? x : x + (x < 400 ? 15 : -15)
      dot(xx, y, 17, '#bf4060')
      dot(xx, y - 3, 13, '#ffda65', '#f29a52', 3)
      dot(xx - 2, y - 6, 8, '#fffbd6')
    }
  }
  logo()
  star(111, 86, 20, -0.3)
  star(698, 105, 22, 0.28)
  twinkle(126, 132, 10)
  twinkle(696, 60, 11)
  c.save()
  c.translate(26, 181)
  for (let i = 0; i < 11; i++) {
    const x = i * 69
    at(x, 0, () => {
      const d = 'M0 0H69V19C69 57 0 57 0 19Z'
      path(d, '#492f5438', '#442c4733', 8)
      c.translate(0, -10)
      path(d, i % 2 ? '#ffe9cb' : '#e6556b', ink, 5)
      path('M3 4H66V15C66 45 3 45 3 15Z', i % 2 ? '#fffbe8' : '#ff8991')
    })
  }
  c.restore()
  rect(23, 163, 764, 15, 7, '#ffb7a7', ink, 5)
}
function cloud(x: number, y: number, scale: number, f: Paint) {
  at(
    x,
    y,
    () =>
      path(
        'M-120 24C-144 -5 -115 -42 -82 -32C-75 -92 8 -92 24 -40C54 -66 104 -46 101 -7C145 -6 143 37 109 38H-96Q-113 37 -120 24',
        f,
      ),
    0,
    scale,
  )
}
function pennants(x: number, dir: number) {
  at(x, 331, () => {
    c.scale(dir, 1)
    path('M0 0Q78 81 260 0', undefined, '#539bb2', 5)
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5
      at(
        156 * t + 104 * t * t,
        162 * t * (1 - t),
        () => {
          path(
            'M-18 3H18L3 45Q0 50 -3 45Z',
            ['#ff8e98', '#fff3ae', '#c2a6ec', '#ff9cae', '#ffda71'][i],
            '#5287ad',
            3,
          )
          dot(0, 16, 5, '#fffbe9')
        },
        Math.atan2(162 - 324 * t, 156 + 208 * t),
      )
    }
  })
}
function backdrop() {
  rect(40, 147, 730, 1074, 45, grad(200, 1170, ['#59cdd5', '#98eee7', '#cdfff0', '#ffeec6']))
  for (let i = 0; i < 17; i++)
    for (let j = 0; j < 22; j++) dot(42 + i * 46 + (j % 2) * 23, 225 + j * 44, 3.8, '#ffffff42')
  cloud(90, 545, 0.95, '#e6ffffb5')
  cloud(695, 485, 0.68, '#eaffffc9')
  cloud(225, 700, 0.55, '#f3ffffbd')
  cloud(643, 747, 1.28, '#fffdf0cb')
  cloud(23, 871, 1.52, '#fffbe2')
  cloud(401, 899, 1.6, '#ffffefad')
  for (let j = 0; j < 14; j++) {
    const x = 30 + j * 62,
      h = [90, 20, 132, 69, 53, 92][j % 6]
    rect(x, 961 - h, 56, 200, 17, j % 2 ? '#a9dbdc' : '#a2d5e0')
    for (let v = 0; v < h - 5; v += 25) rect(x + 12, 978 - h + v, 12, 13, 4, '#fff2c6')
  }
  // Back row of prizes, dimmed behind the glass.
  for (let j = 0; j < 19; j++) {
    const x = 20 + j * 44,
      y = 975 + Math.sin(j * 8) * 21
    dot(x, y, 41, ['#f5acc2', '#c5b9ee', '#ffe2a3', '#9be5db'][j % 4], '#ad92b5', 4)
    oval(x - 9, y - 19, 13, 7, '#fff9e3aa')
  }
  at(86, 963, () => plush(1), -0.26, 1.04)
  at(727, 891, () => plush(2), 0.31, 1.16)
  at(540, 970, () => plush(3), -0.2, 0.83)
  at(166, 1037, () => plush(0), -0.2, 0.84)
  at(377, 1022, () => plush(1), 0.24, 0.71)
  rect(30, 780, 750, 365, 0, grad(780, 1134, ['#b3fff100', '#f8d6ed40', '#e0cbec99']))
  const haze = c.createRadialGradient(367, 981, 30, 367, 981, 255)
  haze.addColorStop(0, '#fff7ebba')
  haze.addColorStop(1, '#fff7eb00')
  rect(100, 720, 540, 355, 0, haze)
  rect(26, 1057, 760, 125, 20, grad(1057, 1183, ['#c288b7', '#edb7d2', '#ffe1d6']), '#a46f9b', 6)
  for (let i = 0; i < 18; i++) oval(40 + i * 46, 1127 + (i % 3) * 13, 18, 6, '#ffebee66')
  at(64, 1090, () => plush(3), -0.25, 1.12)
  at(757, 1036, () => plush(0), 0.28, 0.9)
  path('M40 217H770V261Q370 224 40 271Z', '#4691b474')
  rect(49, 224, 712, 25, 8, '#438ca5', '#466177', 4)
  rect(50, 229, 710, 6, 3, '#affcea')
  pennants(34, 1)
  pennants(776, -1)
  for (const [x, y, r] of [
    [115, 671, 28],
    [601, 573, 21],
    [550, 800, 15],
    [296, 453, 13],
    [695, 700, 12],
    [314, 759, 10],
  ]) {
    star(x, y, r, x % 2 ? -0.2 : 0.32, '#cc9961')
  }
  for (const [x, y, r] of [
    [163, 447, 7],
    [687, 618, 9],
    [263, 612, 8],
    [87, 766, 8],
    [720, 545, 4],
    [578, 418, 8],
    [118, 847, 5],
  ]) {
    dot(x, y, r, '#ffffffc7')
  }
  // Chute interior, with raised lip drawn in front of the falling rabbit.
  rect(543, 1026, 220, 196, 26, '#a93657', ink, 6)
  oval(EXIT, 1036, 107, 31, '#543051', ink, 6)
  path('M563 1038Q644 1006 744 1038', undefined, '#a15472', 8)
}
function plush(kind: number) {
  const base = ['#ffd365', '#c7b4ef', '#ff9f92', '#8eebca'][kind],
    line = '#775075'
  for (const d of [-1, 1]) {
    if (kind === 1 || kind === 3) {
      dot(d * 53, -47, 30, base, line, 5)
      if (kind === 1) dot(d * 53, -47, 17, '#ffaec1')
    }
    if (kind === 2)
      at(0, 0, () => {
        c.scale(d, 1)
        path('M12 -44L55 -85Q68 -94 73 -10', base, line, 5)
        path('M34 -45L57 -69L61 -30', '#ffddbc')
      })
    if (kind === 0) at(0, 0, () => oval(0, 0, 11, 23, base, line, 4), d * 0.6, 1)
  }
  if (kind === 0) path('M-7 -53Q-22 -97 2 -72Q30 -95 11 -53', base, line, 5)
  oval(0, 1, 81, 64, base, line, 5)
  if (kind === 2) path('M-22 -59Q-19 -15 -8 -57Q2 -5 9 -57Q19 -19 25 -58', '#e57773')
  if (kind === 1) oval(0, 19, 30, 21, cream)
  for (const d of [-1, 1]) {
    const x = d * 33,
      y = kind === 3 ? -47 : 0
    if (kind === 3) dot(d * 53, -47, 25, base)
    if (kind === 1) path('M' + (x - 11) + ' 1q10 13 21 0', undefined, line, 6)
    else oval(kind === 3 ? d * 51 : x, y, 6, 9, line)
    oval(d * 50, kind === 3 ? -9 : 16, 12, 7, '#f99aa2')
  }
  if (kind === 0) oval(0, 11, 15, 9, '#f79759', line, 4)
  else if (kind === 3) path('M-20 5Q0 27 20 5', undefined, line, 6)
  else {
    oval(0, 9, 8, 5, line)
    path('M-13 17Q-8 24 0 13Q7 24 13 17', undefined, line, 4)
  }
}
function foreground() {
  rect(539, 1049, 228, 182, 23, grad(1050, 1181, ['#ff6e80', '#e94264']), ink, 6)
  path('M538 1036Q636 1061 764 1036V1063Q636 1091 538 1063Z', '#ffafa3', ink, 6)
  rect(569, 1097, 171, 61, 23, '#9d3454', ink, 4)
  label('EXIT', 654, 1131, 40, '#fff7c8', cream, 1.4)
  for (const x of [558, 750]) dot(x, 1129, 6, cream)
  for (let j = 0; j < 16; j++) {
    const x = j * 46 + 40,
      y = 1200 + Math.cos(j * 2.7) * 10 + (j >= 3 && j <= 9 ? 28 : 0)
    dot(x, y, 31, ['#ffb4bd', '#ffdc79', '#b7a6ea', '#73dbcd'][j % 4], ink, 4)
    oval(x - 7, y - 17, 10, 5, '#fff6dd')
  }
  path('M62 253V608M62 645V713M748 438V807', undefined, '#ffffff65', 11)
  path('M42 335L124 230H186L42 420ZM42 445L203 230H226L42 483ZM765 625L592 856L765 704Z', '#ffffff20')
}
function deck() {
  rect(5, 1183, 800, 249, 54, grad(1183, 1432, ['#ff9e9b', '#ff687c', '#f0506d']), ink, 9)
  rect(9, 1186, 792, 209, 47, grad(1186, 1395, ['#ffe6b7', '#fff3d2', '#ffdfb2']), ink, 7)
  path('M31 1217Q38 1201 72 1201H741Q772 1201 780 1225', undefined, '#fff9ed', 10)
  for (const x of [42, 768]) {
    for (const y of [1227, 1358]) {
      dot(x, y, 10, '#ce907a')
      dot(x, y - 2, 8, '#efb392')
      path('M' + (x - 4) + ' ' + (y + 1) + 'l8 -6', undefined, '#a8756c', 3)
    }
  }
  for (const x of [109, 701]) {
    for (let j = -2; j <= 2; j++) {
      const v = x + 18 * j,
        h = 37 - Math.abs(j) * 9
      rect(v - 5, 1284 - h, 10, h * 2, 5, '#c68270')
      rect(v - 5, 1284 - h, 10, h * 2 - 5, 5, '#733e54')
    }
    for (const j of [-1, 0, 1]) dot(x + j * 22, 1339, 5, '#dd9678')
  }
  rect(269, 1406, 272, 9, 4, '#bd3855')
  for (let j = 0; j < 8; j++) dot(304 + 29 * j, 1410, 3, '#ffe3bc')
}

function bunny(
  p: Pose,
  skin: number,
  time: number,
  mood: 'idle' | 'spin' | 'nervous' | 'happy' | 'oops',
  reduced = false,
) {
  const { base, shade, ear, bow } = skins[skin],
    idle = mood === 'idle'
  const t = reduced ? 0 : time
  at(
    p.x,
    p.y,
    () => {
      if (idle) c.scale(1 + 0.008 * Math.sin(t * 4), 1 - 0.009 * Math.sin(t * 4))
      // Two stuffed ears share the centre line used by onEar().
      for (const d of [-1, 1]) {
        // A double flick from the base of each ear, confined to the idle pose.
        const u = (t % 3.8) - 0.24 - (d + 1) * 0.045
        const flick = idle && u > 0 && u < 0.6 ? 0.105 * Math.sin((u * Math.PI) / 0.3) ** 2 * (1 - u) : 0
        at(
          0,
          -44,
          () => {
            c.scale(d, 1)
            const f = 'M5 8C-1 -48 -7 -184 17 -196C47 -212 58 -164 52 -119L40 -2Z'
            path(f, base, ink, 6)
            path('M20 -10C8 -54 6 -164 24 -165Q45 -168 35 -91L31 -19Z', ear)
            path('M24 -145Q20 -121 22 -84', undefined, '#fff0dd99', 6)
            path('M11 -170Q13 -187 24 -188', undefined, '#ffffffdd', 5)
            c.setLineDash([6, 9])
            path('M41 -44L47 -139', undefined, shade, 3)
            c.setLineDash([])
          },
          d * (0.01 + flick),
        )
      }
      // Little paws and cotton tail peek from under the round body.
      dot(-61, 35, 22, base, ink, 5)
      oval(0, 7, 63, 60, shade, ink, 6)
      for (const d of [-1, 1])
        at(
          d * 39,
          54,
          () => {
            oval(0, 0, 23, 17, base, ink, 5)
            oval(0, 4, 10, 7, ear)
          },
          -d * 0.36,
        )
      const shape = 'M-73 0C-73 -43 -52 -72 -3 -72C49 -72 72 -45 72 0C80 68 -79 69 -73 0Z'
      path(shape, grad(-65, 58, [base, base, base, shade]), ink, 6)
      c.save()
      c.clip(new Path2D(shape))
      if (skin === 1) {
        c.globalAlpha = 0.32
        for (let j = -3; j <= 3; j++) {
          rect(25 * j - 7, -85, 10, 160, 0, 'white')
          rect(-80, 25 * j - 7, 160, 10, 0, 'white')
        }
      } else if (skin > 1) {
        for (let i = 0; i < 6; i++)
          for (let j = 0; j < 4; j++) {
            const x = i * 29 - 76 + 12 * (j % 2),
              y = -57 + j * 30
            if (skin === 2) dot(x, y, 5, '#ffffff99')
            else twinkle(x, y, 6, '#ffffffc0')
          }
      }
      c.restore()
      c.setLineDash([4, 7])
      path('M-60 -26Q-47 -65 1 -62Q19 -63 34 -55', undefined, shade, 3.1)
      c.setLineDash([])
      for (const d of [-1, 1]) {
        const x = d * 29
        oval(d * 48, 10, 14, 9, '#ff98a5')
        for (let j = 0; j < 2; j++) path('M' + (d * 48 - 1 + j * 5) + ' 6l-2 6', undefined, '#ffccc7', 2)
        if (mood === 'happy') path('M' + (x - 11) + ' -3q9 -19 22 0', undefined, ink, 6)
        else if (mood === 'oops')
          path('M' + (x + d * 9) + ' -18l' + -d * 15 + ' 10l' + d * 15 + ' 7', undefined, ink, 6)
        else if (idle && t % 4.1 > 3.94) rect(x - 10, -11, 20, 5, 2, ink)
        else {
          oval(x, -10, 9.5, mood === 'nervous' ? 16 : 13, ink)
          dot(x - 2, -16, 3.8, 'white')
        }
      }
      if (mood === 'nervous') oval(0, 14, 7, 9, ink)
      else {
        if (mood === 'happy') oval(0, 14, 11, 10, '#ff7477', ink, 3)
        path('M-13 7Q-8 16 0 6Q9 16 13 6', undefined, ink, 4.5)
        path('M-4 0L4 0L0 4Z', ink, ink, 4)
      }
      for (const d of [-1, 1]) at(d * 55, 37, () => oval(0, 0, 15, 12, base, ink, 4), d * 0.45)
      // Ribbon
      path('M0 47Q-31 21 -29 48Q-31 74 0 55Q30 74 28 48Q30 23 0 47', bow, ink, 4)
      dot(0, 50, 10, bow, ink, 4)
      dot(-3, 47, 3, cream)
    },
    p.a,
  )
}
export function preview(ctx: Ctx, i: number) {
  start(ctx)
  c.clearRect(0, 0, 260, 345)
  bunny({ x: 130, y: 257, a: 0.08 }, i, 0, 'happy')
}

function claw(cx: number, cy: number, grip: number, pulse: number, paint = 0, expansion = 0) {
  const metal = grad(cx - 10, cx + 10, ['#625274', '#a69ac2', '#fff', '#776994'], true)
  rect(cx - 11, 230, 22, cy - 378, 8, metal, ink, 5)
  for (let y = 251; y < cy - 169; y += 20)
    at(
      cx,
      y,
      () => {
        rect(-19, -7, 38, 15, 7, '#9080aa', ink, 4)
        rect(-13, -4, 10, 4, 2, '#f0deef')
      },
      -0.22,
    )
  rect(cx - 47, 214, 94, 48, 14, '#917ca0', ink, 6)
  rect(cx - 32, 237, 64, 11, 5, '#615171')
  at(cx, cy, () => {
    const spread = expansion * (1 - grip)
    const bottom = 52 - grip * 29 + spread
    for (const d of [-1, 1]) {
      at(0, 0, () => {
        c.scale(d, 1)
        const w = 96 - grip * 16 + spread * 0.63
        const arm =
          'M41 -111L' +
          w +
          ' -51 Q' +
          (w + 9) +
          ' -41 ' +
          (w + 2) +
          ' -21L' +
          (bottom + 19) +
          ' 34L' +
          (bottom - 6) +
          ' 44L' +
          (bottom + 3) +
          ' 22L' +
          (w - 27) +
          ' -34L20 -91Z'
        path(arm, grad(-105, 48, ['#fbf4ff', '#ada8cd', '#fff9ee', '#8a8ab7']), ink, 7)
        path('M55 -89L' + (w - 6) + ' -40L' + (bottom + 9) + ' 15', undefined, '#fff9eb', 5)
        dot(w - 10, -33, 9, '#948cb4', ink, 4)
      })
    }
    rect(-35, -185, 70, 48, 12, '#9183b1', ink, 6)
    rect(-24, -177, 48, 15, 6, '#d6cdf2')
    const cap = 'M-72 -109Q-72 -162 -37 -162H37Q72 -162 72 -109Z'
    path(cap, grad(-162, -110, ['#fff8cd', paints[paint][1]]), ink, 7)
    path('M-51 -135Q-45 -151 -28 -151H9', undefined, '#fff8da', 9)
    rect(-84, -118, 168, 36, 16, paints[paint][1], ink, 7)
    rect(-80, -114, 160, 19, 8, '#ffb74c')
    for (const d of [-1, 1]) {
      dot(d * 59, -102, 7, ink)
      dot(d * 58, -104, 4, cream)
    }
    dot(0, -113, 40, '#ea774a', ink, 6)
    dot(0, -117, 34, '#fff5ce', ink, 4)
    heart(0, -115, 24 + pulse * 2, '#ff5679')
    oval(-9, -124, 5, 4, cream)
  })
}
function target(x: number, y: number, kind: string, time: number, showMark = true) {
  const ok = kind === 'deep',
    edge = kind === 'miss' ? '#417689' : ok ? '#00805f' : '#b74c38'
  const col = kind === 'miss' ? cream : ok ? '#63ffc5' : '#ffbd4d'
  for (const d of [-1, 1]) {
    c.setLineDash([10, 13])
    c.lineDashOffset = -time * 26
    path('M' + (x + d * GRIP) + ' 603V' + y, undefined, '#fffeeaca', 4)
    c.setLineDash([])
  }
  c.lineDashOffset = 0
  oval(x, 1163, 67, 13, '#7c416b42')
  dot(x, y, GRIP, ok ? '#5bffa525' : 'transparent', edge, 12)
  c.setLineDash(ok ? [] : [18, 13])
  c.lineDashOffset = -time * 34
  dot(x, y, GRIP, 'transparent', col, 8)
  c.setLineDash([])
  c.lineDashOffset = 0
  if (showMark)
    at(x, y - 101 + 6 * Math.sin(time * 4), () => {
      if (ok) {
        dot(0, 0, 23, '#19b983', ink, 4)
        path('M-10 0L-3 8L12 -9', undefined, 'white', 7)
      } else path('M-20 -9Q-21 -15 -14 -15H14Q21 -15 20 -9L5 9Q0 14 -5 9Z', col, edge, 4)
    })
}
function success(time: number) {
  for (let j = 0; j < 46; j++) {
    const x = 46 + ((j * 151 + Math.sin(time * 3 + j) * 31 + 31) % 704)
    const y = 234 + ((j * 79 + time * (95 + 17 * (j % 5))) % 917)
    at(
      x,
      y,
      () => {
        rect(-6, -10, 12, 20, 3, ['#f36d84', '#fff2a1', '#ad78eb', '#fff'][j % 4])
      },
      time * 4 + j,
    )
  }
}
// Paint the cabinet only when scale changes. The live layer stays small even at high DPR.
let base: HTMLCanvasElement | undefined, front: HTMLCanvasElement | undefined
function layer(scale: number, draw: () => void) {
  const sheet = document.createElement('canvas')
  sheet.width = Math.round(W * scale)
  sheet.height = Math.round(H * scale)
  start(sheet.getContext('2d')!)
  c.scale(sheet.width / W, sheet.height / H)
  draw()
  return sheet
}
function windowClip() {
  c.beginPath()
  c.roundRect(44, 216, 722, 989, 23)
  c.clip()
}
export function draw(ctx: Ctx, s: State, time: number, skin: number, reduced: boolean, resultTime = 1) {
  const w = ctx.canvas.width,
    h = ctx.canvas.height
  if (!base || !front || base.width !== w) {
    base = layer(w / W, () => {
      casing()
      c.save()
      windowClip()
      backdrop()
      c.restore()
    })
    front = layer(w / W, () => {
      c.save()
      windowClip()
      foreground()
      c.restore()
      deck()
    })
  }
  start(ctx)
  c.clearRect(0, 0, w, h)
  c.drawImage(base, 0, 0, w, h)
  c.save()
  c.scale(w / W, h / H)
  c.save()
  windowClip()
  const t = reduced ? 0 : time
  const win = s.outcome === 'escape',
    result = s.phase === 'result',
    l = layouts[s.i]
  const view = result && win ? layouts[(s.i + 1) % layouts.length] : l
  const previewX = win && result && !reduced ? mix(EXIT, view.x, smooth(resultTime / 0.55)) : view.x
  const idle = s.phase === 'ready',
    live = idle || s.phase === 'roll'
  for (const [i, [x, y]] of [
    [106, 478],
    [210, 607],
    [608, 674],
    [701, 573],
    [320, 707],
    [213, 811],
    [524, 468],
  ].entries()) {
    twinkle(x, y, 12 + 6 * Math.cos(t * 2 + i), '#fffbea')
  }
  // Exit sign
  at(EXIT, 975 + 5 * Math.cos(t * 3), () => {
    path('M-15 -28H15V-5H35L0 25L-35 -5H-15Z', '#fff895', ink, 5)
    path('M-9 -16H9', undefined, '#ffbf55', 6)
  })
  if (live || (result && win) || s.phase === 'down')
    target(previewX, view.y, result ? 'miss' : s.hit.kind, t)
  if (idle) {
    at(
      187,
      806 + 8 * Math.sin(t * 4),
      () => {
        path(
          'M-65 0Q-66 -36 -31 -36H31Q65 -36 65 0Q65 35 32 35H14L0 55L-12 35H-34Q-65 35 -65 0Z',
          cream,
          ink,
          5,
        )
        label('나!', 1, 2, 40, ink, ink, 2)
      },
      -0.12,
    )
  }
  if (result && win) {
    c.save()
    c.globalAlpha = 0.68
    bunny(roll((s.i + 1) % layouts.length, 0), skin, t, 'idle', reduced)
    c.restore()
  } else {
    const falling = s.phase === 'fall'
    if (s.p.y > 995) oval(s.p.x, 1167, 81, 16, '#75335140')
    const mood = idle
      ? 'idle'
      : s.phase === 'roll'
        ? 'spin'
        : result
          ? 'oops'
          : win || s.phase === 'carry' || (s.phase === 'lift' && s.hit.kind === 'deep')
            ? 'happy'
            : 'nervous'
    if (!falling || !win || s.p.y < 1310) bunny(s.p, skin, t, mood, reduced)
    if (s.phase === 'roll' || s.phase === 'down') {
      const locked = s.hit.kind === 'deep',
        weak = s.hit.kind === 'shallow'
      if (locked || weak) {
        const color = locked ? '#0aa57a' : '#f37636'
        dot(view.x, view.y, GRIP, 'transparent', '#fff', 11)
        dot(view.x, view.y, GRIP, 'transparent', color, 7)
        if (locked) {
          twinkle(view.x - 70, view.y - 55, 11)
          twinkle(view.x + 78, view.y + 24, 16)
        }
      }
    }
    if (s.phase === 'close' || s.phase === 'lift' || s.phase === 'carry') {
      if (s.hit.kind !== 'miss') {
        const lo = onEar(s.p, s.hit.lo),
          hi = onEar(s.p, s.hit.hi)
        path(
          'M' + lo.x + ' ' + lo.y + 'L' + hi.x + ' ' + hi.y,
          undefined,
          s.hit.kind === 'deep' ? '#19ce90b5' : '#ff983eba',
          14,
        )
      }
    }
  }
  if (result && win) claw(previewX, HOME, 0, 0)
  else claw(s.cx, s.cy + (idle ? Math.sin(t * 2.2) * 6 : 0), s.grip, Math.sin(t * 4))
  if (win && result) success(t)
  c.restore()
  c.drawImage(front, 0, 0, W, H)
  c.restore()
}

// Night freight line. The scenery is rasterized once per station and screen size.
let night: HTMLCanvasElement | undefined,
  nightIndex = -1
type Theme = ReturnType<typeof machine>
// One crisp scenic plate, shared between the flat renderer and the rear
// plane in the 3D cabinet. Put the landmarks off the claw's central axis.
// Crop the very same scenery for the platform and carriage windows.
// This canvas is redrawn only when the destination changes.
export function platformWindow(ctx: Ctx, t: Theme, relief = true) {
  const previous = c
  ctx.save()
  try {
    start(ctx)
    const scale = ctx.canvas.width / 708
    c.scale(scale, scale)
    c.translate(-51, -558 + ctx.canvas.height / (2 * scale))
    scenicWindow(t, false, relief)
  } finally {
    ctx.restore()
    c = previous
  }
}
// Keep a low-resolution palette grid behind crisp hardware and prize meshes.
// Generated only at station changes. Don't pixelate the grab target or the HUD.
function scenicWindow(t: Theme, framed = true, relief = true) {
  const target = c
  const plate = layer(1 / 5, () => {
    paintHorizon(t, framed)
    if (relief) {
      // Low-power mode and the 2D fallback use a stepped, shaded projection of the same blocks.
      const blocks = sceneryBlocks(t)
      for (const b of blocks) {
        const x = b.x - b.w / 2,
          y = b.y - b.h / 2
        const d = Math.round(b.depth / 20) * 5
        c.fillStyle = '#101b34'
        c.fillRect(x + d, y + d, b.w, b.h)
      }
      for (const b of blocks) {
        const x = b.x - b.w / 2,
          y = b.y - b.h / 2
        c.fillStyle = b.color
        c.fillRect(x, y, b.w + 0.5, b.h + 0.5)
        c.fillStyle = '#ffffff2b'
        c.fillRect(x, y, b.w, 4)
        c.fillStyle = '#0a163544'
        c.fillRect(x + b.w - 4, y, 4, b.h)
      }
    }
  })
  c = target
  const pixels = plate.getContext('2d')!
  const pic = pixels.getImageData(0, 0, plate.width, plate.height)
  const data = pic.data
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
  for (let y = 0; y < plate.height; y++)
    for (let x = 0; x < plate.width; x++) {
      const i = (y * plate.width + x) * 4
      if (!data[i + 3]) continue
      const d = (bayer[(x & 3) + 4 * (y & 3)] - 7.5) * 0.55
      for (let ch = 0; ch < 3; ch++) data[i + ch] = Math.round((data[i + ch] + d) / 16) * 16
    }
  pixels.putImageData(pic, 0, 0)
  c.save()
  c.imageSmoothingEnabled = false
  c.drawImage(plate, 0, 0, W, H)
  c.restore()
}
function paintHorizon(t: Theme, framed: boolean) {
  const { room, no, bay, sky, trim, shell } = t
  const dark = 'hsl(' + t.hue + ',51%,14%)',
    mid = 'hsl(' + t.hue + ',47%,25%)'
  const sea = t.frame === 3,
    ice = t.frame === 2,
    night = no >= 75
  rect(40, 180, 730, 1030, 0, grad(250, 1030, [dark, sky, sea ? dark : mid]))
  for (let j = 0; j < 50; j++) {
    const x = 54 + ((j * 173 + no * 13) % 710),
      y = 310 + ((j * j * 37 + no * 19) % 510)
    if (sea && j % 4 === 1) dot(x, y, 4 + (j % 13), '#eaffff10', '#ccffff63', 2)
    else dot(x, y, ice ? 2 + (j % 4) : 1 + (j % 2), '#f4fffd80')
  }
  const point = bay === 1 ? 226 : 579,
    level = 526 + bay * 52
  const star = 'M0 -51L11 -11L40 0L11 11L0 51L-11 11L-40 0L-11 -11Z'
  const opposite = 810 - point
  const peak = (x: number, y: number, scale: number, frozen: boolean) =>
    at(
      x,
      y,
      () => {
        path('M-182 240L-12 0H14L176 240Z', mid)
        path('M-12 0L46 240H176L14 0Z', dark)
        path('M-12 0H14L57 65L12 47L-4 69L-30 42L-63 73Z', frozen ? '#daeeff' : '#ff8641')
      },
      0,
      scale,
    )
  const sun = (color: string) => {
    dot(point, level, 106, color + '33')
    dot(point, level, 84, color)
  }
  const crystal = (x: number, y: number, a: number, k: number) =>
    at(
      x,
      y,
      () => {
        path('M-33 0L-39-111L-5-168L34-115L29 0Z', shell, dark, 6)
        path('M-33 0L-39-111L-5-168L-13-97L-3 0Z', trim)
        path('M-39-111L-13-97L34-115L-5-168Z', '#ffffff60')
        path('M-13-97L-3 0', undefined, cream, 3)
      },
      a,
      k,
    )
  const gate = (x: number, y: number, k: number, flame = false) =>
    at(
      x,
      y,
      () => {
        path('M-116 143V-4Q-115-125 0-157Q115-125 116-4V143Z', dark, trim, 7)
        path(
          'M-78 143V-4Q-70-88 0-112Q70-88 78-4V143Z',
          grad(-110, 135, [mid, flame ? '#ff612a' : shell]),
          sky,
          9,
        )
        for (const side of [-1, 1])
          for (let j = 0; j < 4; j++) rect(side * 100 - 28, -12 + 43 * j, 56, 34, 5, mid)
        for (let j = 0; j < 4; j++) rect(-92 - 12 * j, 115 + 17 * j, 184 + 24 * j, 15, 3, mid, dark, 4)
      },
      0,
      k,
    )
  const lantern = (x: number, y: number, k: number) =>
    at(
      x,
      y,
      () => {
        path('M0-92V-30M0 32V59', undefined, dark, 5)
        oval(0, 0, 24, 32, '#ff9c41', dark, 5)
        oval(0, 0, 10, 30, '#ffe395')
        for (const d of [-1, 1]) rect(-14, 25 * d - 4, 28, 8, 3, dark)
      },
      0,
      k,
    )
  if (room === 'desert') {
    rect(43, 222, 724, 944, 0, grad(267, 836, ['#573678', '#cf6361', '#ffbb55']))
    sun('#ffdf82')
    for (let j = 0; j < 3; j++)
      at(
        156 + j * 217,
        754 - (j === bay ? 113 : 0),
        () => {
          path('M-152 0L0-170L162 0Z', '#f6b457')
          path('M-152 0L0-170L-34 0Z', '#924344')
          path('M-28-139L0-170L30-139L0-146Z', '#fff4b7')
        },
        0,
        j === bay ? 1 : 0.68,
      )
    path('M38 682Q252 569 478 698T780 654V1155H38Z', '#cc6941')
    path('M38 822Q514 535 780 704V1155H38Z', '#8c4337')
    if (bay === 1) oval(345, 773, 217, 57, '#3ba3a3', '#e2ad60', 11)
    for (const d of [-1, 1])
      at(
        405 + d * 265,
        811,
        () => {
          path('M-16 0Q6-169 47-205Q16-124 12 0Z', dark)
          for (let j = -3; j <= 3; j++)
            at(
              42,
              -193,
              () => path('M0 0Q16-91 104-36Q65-46 42-19L42-31Z', j % 2 ? dark : '#234c50'),
              j * 0.74,
            )
        },
        -0.14 * d,
        d === 1 ? 0.87 : 1.2,
      )
  } else if (room === 'fossil') {
    rect(
      43,
      222,
      724,
      934,
      0,
      grad(294, 807, bay === 2 ? ['#613155', '#fa8541', '#b65530'] : ['#25556b', '#f1ba66', '#47705c']),
    )
    sun('#ffe299')
    peak(opposite, 473 + bay * 20, 1.48, false)
    for (let k = 0; k < 6; k++) dot(opposite + 9 * k, 457 - 27 * k, 16 + 9 * k, '#4229438c')
    path('M42 797Q174 601 328 741T770 625V1102H42Z', '#163f40')
    at(point, level, () => {
      if (bay === 0) {
        path('M-122 99Q-47-90 47-21L113 5L103 39L38 46L-8 18L-40 110', undefined, '#ffe6b3', 16)
        for (let i = 0; i < 5; i++)
          at(-110 + 22 * i, 76 - 22 * i, () => path('M0 0Q50 10 25 75', undefined, '#ffe6b3', 10))
        dot(31, 1, 12, dark)
      } else if (bay === 1) {
        for (let k = 0; k < 3; k++)
          at(
            k * 92 - 77,
            k * 49 - 15,
            () =>
              path('M-98-39L-53-34L-7-5L19-23L51-15L14-6L58-48L111-47L39-14L0 22L-14 9L-54-11Z', dark),
            -0.22,
            0.92 - k * 0.2,
          )
      } else {
        path('M-104 207Q-43 81-74-26Q-79-84-8-86H66L133-45V-6H28L102 36L62 54L-12 23L28 207Z', dark)
        dot(17, -54, 8, '#ffb947')
        for (let k = 0; k < 5; k++) at(44 + k * 18, -7, () => path('M-7 0L0 14L7 0Z', '#ffdd9e'))
      }
    })
    for (const d of [-1, 1])
      for (let j = 0; j < 6; j++)
        at(
          405 + d * 322,
          862,
          () => path('M0 0Q-94-149 0-274Q34-198 17-117L-3-131L14-84Z', j % 2 ? dark : '#247164'),
          -d * (j * 0.31 - 0.15),
          1 - j * 0.067,
        )
  } else if (ice) {
    for (let k = 0; k < 4; k++)
      at(0, k * 20, () =>
        path('M24 485 Q236 593 402 429T828 427', undefined, k % 2 ? '#96ffec43' : '#b9cfff55', 18),
      )
    dot(point, level, 65, '#d4faff')
    for (let k = 0; k < 9; k++)
      at(30 + k * 104, 620 + ((k * 57 + no * 39) % 238), () => {
        path('M-171 351L0 0L186 351Z', mid)
        path('M0 0L186 351H40Z', dark)
        path('M-60 124L0 0L68 128L6 85L-9 111L-20 80Z', '#bfeafa')
      })
    if (room === 'summit') {
      peak(point, 420, 1.28, true)
      for (let j = 0; j < 7; j++)
        at(
          108 + 96 * j,
          815 - (j % 3) * 34,
          () => {
            path('M0-226L-53-122L-29-132L-80-58L-50-68L-96 9H96L50-68L80-58L29-132L53-122Z', dark)
            path('M-40-145L0-226L37-151L0-170Z', '#cae9ff')
          },
          0,
          0.78 + (j % 3) * 0.16,
        )
      at(opposite, 622, () => {
        rect(-69, 0, 138, 117, 4, mid, dark, 6)
        path('M-101 8L0-82L101 8Z', shell, '#e9f8ff', 16)
        for (const d of [-1, 1]) rect(36 * d - 17, 38, 34, 42, 3, '#ffca77')
      })
    } else if (room === 'glacier') {
      rect(44, 672, 720, 306, 0, grad(672, 920, ['#3689a9', dark]))
      for (let j = 0; j < 6; j++)
        at(
          95 + 121 * j,
          670 + 39 * (j % 3),
          () => {
            path('M-65 0L-46-112L-9-100L22-202L63 0Z', '#80d7ee')
            path('M-65 0L-46-112L-9-100L22-202L2 0Z', '#eafcff')
            path('M-61 8L-5 76L58 8Z', '#75c2f66b')
          },
          0,
          j === bay + 1 ? 1.28 : 0.64,
        )
    } else if (room === 'aurora') {
      for (let k = 0; k < 60; k++)
        at(
          46 + 12 * k,
          491 + Math.sin(k * 0.142 + bay) * 68,
          () => {
            rect(0, -99, 13, 190, 0, grad(-99, 91, ['#7bffe000', '#57f6c990', '#c8a8ff88', '#ac7afd00']))
          },
          0.16,
        )
      for (let j = 0; j < 12; j++)
        at(
          100 + j * 55,
          598 + 85 * Math.sin(j + no),
          () => {
            pairWing()
          },
          j * 0.32,
          0.45 + (j % 3) * 0.15,
        )
      function pairWing() {
        for (const d of [-1, 1]) oval(d * 10, 0, 9, 16, trim)
      }
    } else if (room === 'tundra') {
      for (const d of [-1, 1])
        at(405 + 355 * d, 380, () => {
          c.scale(-d, 1)
          path('M0 0L96 86L125 241L217 263L248 635H0Z', dark, trim, 8)
          path('M83 85L115 236L170 274L134 378L152 284L91 254Z', sky)
        })
      for (let k = 0; k < 7; k++)
        at(129, 433 + k * 39, () => path('M0 0L211-11L205 4L471-26', undefined, '#e1fcff69', 4), -0.09)
    } else if (room === 'snow') {
      path('M0 428L820 690', undefined, dark, 7)
      for (let k = 0; k < 3; k++)
        at(125 + k * 274, 470 + k * 87, () => {
          rect(-4, 0, 8, 53, 3, dark)
          rect(-43, 46, 86, 63, 16, shell, dark, 6)
          rect(-34, 56, 68, 25, 6, trim, dark, 4)
        })
    } else
      for (const side of [-1, 1])
        for (let j = 0; j < 5; j++)
          at(
            405 + side * (344 - 34 * j),
            343,
            () => path('M-25 0H25L8 207L-8 163Z', j % 2 ? trim : '#7acced', mid, 3),
            side * 0.12,
            1 - j * 0.126,
          )
  } else if (sea) {
    for (let j = 0; j < 4; j++) at(100 + j * 186, 303, () => path('M0 0H38L-145 560H-315Z', '#affffa12'))
    at(point, level, () => {
      if (room === 'trench') {
        // A riveted deep-sea research sub and its search beam.
        path('M71-15L320-118V85L71 16Z', '#baffef24')
        rect(-108, -23, 34, 46, 8, trim, dark, 6)
        path('M-14-40V-76H18', undefined, shell, 14)
        rect(-91, -49, 182, 102, 49, shell, dark, 8)
        for (let j = 0; j < 3; j++) dot(-49 + j * 49, -1, 16, sky, cream, 5)
        dot(86, -2, 13, '#faffb1')
      } else if (room === 'pearl') {
        for (let k = -3; k <= 3; k++)
          at(0, 65, () => oval(0, -94, 32, 78, k % 2 ? trim : shell, dark, 5), k * 0.36)
        dot(0, 0, 62, '#ffedfa', mid, 7)
        dot(-18, -21, 15, '#fff')
        path('M-117 20Q0 53 117 20Q81 135 0 105Q-90 123-117 20Z', shell, dark, 7)
      } else if (room === 'wreck') {
        at(
          0,
          55,
          () => {
            path('M-165 0H168L116 84H-110Z', mid, dark, 10)
            path('M-31 0V-205M-132-143H64', undefined, dark, 14)
            path('M-129-143H62Q26-95 71-41L28-56L17-33L-7-62L-124-42Q-87-89-129-143Z', '#c89c70', dark, 6)
            for (let j = -2; j <= 2; j++) dot(j * 45, 34, 10, trim, dark, 4)
          },
          -0.32,
        )
      } else if (room === 'reef') {
        for (let j = 0; j < 6; j++)
          at(
            (j - 2.5) * 46,
            154,
            () => {
              path('M0 0V-139L36-172V-202M0-91L-32-121V-166', undefined, j % 2 ? shell : '#ffa78d', 20)
              dot(-32, -167, 13, trim)
            },
            (j - 2.5) * 0.21,
            1 - (j % 3) * 0.14,
          )
      } else if (room === 'abyss') {
        gate(0, 36, 0.89)
        for (const d of [-1, 1]) {
          at(d * 131, 36, () => {
            rect(-17, -81, 34, 226, 3, mid)
            rect(-33, -111, 66, 33, 3, trim)
          })
        }
        path('M-52 8Q0-45 52 8Q0 61-52 8Z', '#ffe187')
        oval(0, 8, 8, 21, dark)
      } else if (room === 'jelly') {
        for (let j = -2; j <= 2; j++)
          at(j * 29, 0, () => path('M0 0q44 42 0 91t0 89', undefined, trim, 6))
        path('M-101 5C-100-131 100-131 101 5Q72 32 45 7Q0 32-45 7Q-73 30-101 5Z', shell, dark, 7)
        path('M-64 -31Q-55 -58 -18 -65', undefined, '#ffecd4', 9)
      }
    })
    for (let i = 0; i < 11; i++)
      at(
        87 + ((i * 74 + no) % 660),
        675 + ((i * 137) % 160),
        () => path('M0 0Q-26-20-45-4L-60-14V14L-45 4Q-26 20 0 0Z', dark),
        -0.1,
        0.5 + (i % 3) * 0.29,
      )
    for (const side of [-1, 1])
      for (let j = 0; j < 6; j++)
        at(
          405 + side * (342 - 26 * j),
          910,
          () =>
            path(
              'M0 0q-35-65 0-126t-9-171M-14-100l-39-41v-31M5-163l34-44v-37',
              undefined,
              j % 2 ? mid : dark,
              19,
            ),
          -side * j * 0.048,
          1 - j * 0.09,
        )
  } else if (room === 'rocket') {
    at(
      point,
      level,
      () => {
        path('M-29 63L-11 153L0 131L19 176L31 54Z', '#ff9048')
        path('M-48-3L-92 88L0 47L90 88L47-3Z', shell, dark, 7)
        path('M0-148Q67-95 39 62H-39Q-66-95 0-148Z', '#d7eff9', dark, 8)
        path('M-34-93Q-19-135 0-148Q19-135 34-93Z', shell)
        dot(0, -26, 26, sky, dark, 8)
        path('M-10-29L1-41', undefined, cream, 6)
      },
      0.36 + bay * 0.19,
      0.9,
    )
    at(opposite, 715, () => {
      for (let j = -2; j <= 2; j++) rect(j * 43 - 12, -110, 24, 306, 4, mid, dark, 5)
      for (let j = 0; j < 4; j++)
        (path('M-92 0L92 78M92 0L-92 78', undefined, dark, 7), c.translate(0, 78))
    })
  } else if (room === 'meteor') {
    for (let k = 0; k < 9; k++)
      at(
        87 + ((k * 153 + no * 80) % 658),
        498 + ((k * 131) % 354),
        () => {
          path('M-25-29L245-41L105-12L202 0L-8 29Z', '#fe7546')
          path('M-6-21L154-30L1 15Z', '#ffe48e')
          dot(0, 0, 30, mid, dark, 5)
          dot(-7, -9, 9, dark)
        },
        -0.74,
        k % 3 === 0 ? 1 : 0.43,
      )
    peak(opposite, 695, 1.6, false)
  } else if (room === 'nebula') {
    for (let j = 0; j < 4; j++)
      at(
        397,
        592,
        () => {
          oval(0, 0, 412, 64, j % 2 ? '#ff8cfd40' : '#40fed949')
        },
        -0.31 - j * 0.17,
      )
    for (let j = 0; j < 3; j++)
      at(
        164 + 239 * j,
        544 + (j % 2) * 120,
        () => {
          dot(0, 0, 66, mid, trim, 5)
          path('M-65-8Q0 33 65-16L53 37Q-7 72-54 33Z', shell)
          oval(0, 0, 114, 16, '#ffffef0d', trim, 6)
          for (let k = -1; k <= 1; k++) dot(k * 32, -29, 5, cream)
        },
        0.36 - j * 0.3,
        j === bay ? 1.12 : 0.5,
      )
  } else if (room === 'void') {
    at(
      point,
      level,
      () => {
        for (let k = 0; k < 7; k++)
          at(
            0,
            0,
            () => {
              path('M-258 26Q-85-161 66-59Q-63-102-258 26Z', k % 2 ? shell : trim)
            },
            (k / 7) * TAU,
          )
        dot(0, 0, 79, '#070724', shell, 12)
        oval(0, 0, 199, 26, '#14073322', trim, 7)
        path('M-78 0A78 78 0 0 1 78 0Z', '#070724')
      },
      -0.34,
    )
    for (let k = 0; k < 4; k++)
      at(
        opposite + 43 * k - 60,
        792,
        () => path('M0 0Q-58-133 0-164T-22-290', undefined, dark, 22),
        k * 0.17 - 0.32,
      )
  } else if (room === 'lunar' || room === 'orbit' || room === 'solar') {
    at(
      point,
      level,
      () => {
        const sun = room === 'solar'
        if (sun)
          for (let j = 0; j < 12; j++)
            at(0, 0, () => path('M-15-108L0-157L15-108Z', shell), (j * TAU) / 12)
        dot(0, 0, 96, sun ? '#ffcb76' : trim, dark, 6)
        if (room === 'lunar') dot(34, -22, 84, mid)
        else {
          path('M-90-27Q0 6 86-40M-75 44Q-12 72 90 23', undefined, '#ffffff67', 15)
          oval(0, 0, 164, 28, '#ffffff0d', shell, 9)
        }
      },
      -0.42,
    )
    for (let j = 0; j < 6; j++)
      at(
        130 + ((j * 131 + no * 43) % 534),
        640 + ((j * 71) % 175),
        () => path(star, trim),
        0,
        0.13 + 0.08 * (j % 3),
      )
    if (room !== 'lunar')
      at(
        810 - point,
        586,
        () => {
          rect(-39, -30, 78, 60, 7, trim, dark, 5)
          for (const side of [-1, 1])
            for (let k = 0; k < 3; k++) rect(side * (56 + k * 29) - 12, -41, 24, 82, 4, sky, dark, 4)
          dot(0, 0, 22, mid, shell, 6)
        },
        0.35,
        0.75,
      )
  } else if (room === 'lantern') {
    rect(43, 220, 722, 891, 0, grad(322, 895, ['#4f326d', '#f48062', '#ffc446']))
    sun('#ffdeb2')
    for (let k = 0; k < 8; k++)
      at(71 + 98 * k, 641 + ((k * 77 + no * 13) % 96), () => {
        rect(-50, 0, 100, 260, 0, mid)
        path('M-68 0L0-66L68 0Z', dark)
        for (let j = 0; j < 3; j++) rect(-36 + j * 27, 25, 16, 35, 5, '#ffb85c')
      })
    for (let j = 0; j < 12; j++)
      lantern(78 + 59 * j, 462 + ((j * 137 + no * 49) % 221), 0.4 + (j % 4) * 0.19)
  } else if (room === 'grove') {
    sun('#ffdb92')
    for (let d of [-1, 1])
      at(405 + d * 318, 809, () => {
        c.scale(-d, 1)
        path(
          'M-45 128Q125-166-32-436L45-398L192-495L98-349Q80-318 148-300L290-361L137-230Q79-158 216 124Z',
          dark,
        )
        for (let k = 0; k < 6; k++) {
          dot(29 + k * 45, -423 + 38 * Math.sin(k * 3), 78 - k * 4, mid)
          path('M0-390q-22 95 25 154', undefined, '#4c9471', 8)
          c.translate(35, -7)
        }
      })
    for (let k = 0; k < 7; k++)
      at(
        90 + 105 * k,
        789 - ((k * 71) % 98),
        () => {
          rect(-13, -55, 26, 130, 12, '#e7c984')
          path('M-66-35Q-13-143 67-35Q0-9-66-35Z', k % 2 ? shell : '#e15349', dark, 5)
          dot(7, -64, 12, cream)
        },
        0,
        k === bay * 2 + 1 ? 1.45 : 0.57,
      )
    for (let k = 0; k < 40; k++)
      dot(77 + ((k * 89) % 655), 444 + ((k * 217) % 342), (k % 3) + 2, '#fff7a8')
  } else if (room === 'ghost') {
    sun('#b4fff0')
    at(opposite, 729, () => {
      for (let j = -1; j <= 1; j++)
        at(
          j * 80,
          -20 + Math.abs(j) * 48,
          () => {
            rect(-45, -124, 90, 282, 0, dark)
            path('M-58-124L14-270L60-124Z', dark, mid, 8)
            for (let k = -1; k <= 1; k++) rect(k * 23 - 5, -94, 10, 53, 6, '#85ffd2')
          },
          j * 0.09,
        )
    })
    for (let j = 0; j < 4; j++)
      at(
        122 + j * 154,
        625 + 82 * Math.sin(j + no),
        () => {
          path('M-38 41V0C-38-71 38-71 38 0V41L15 26L0 43L-20 26Z', '#c0f8ffad')
          for (const d of [-1, 1]) oval(14 * d, -7, 6, 12, dark)
        },
        0.16 * j - 0.34,
        0.53 + j * 0.14,
      )
  } else if (room === 'crystal') {
    for (let k = 0; k < 12; k++)
      crystal(
        86 + k * 60,
        832 - ((k * 77) % 88),
        (k - 6) * 0.062,
        0.6 + ((k * 81 + no * 31) % 100) * 0.011,
      )
    at(point, level, () => {
      path('M-94-15L-48-65H57L98-15L0 82Z', shell, dark, 8)
      path('M-91-14H94L0 82L-37-15L-9-64L32-15L0 82Z', '#ffffff68', trim, 6)
      path(star, cream)
    })
  } else if (room === 'inferno') {
    rect(41, 282, 728, 786, 0, grad(369, 781, ['#180d34', '#9a293a', '#ff963c']))
    for (let k = 0; k < 6; k++) peak(70 + 133 * k, 572 + (k % 3) * 55, 1.3, false)
    gate(point, 600, 1.11, true)
    for (let k = 0; k < 25; k++)
      at(
        62 + k * 28,
        882,
        () => path('M-44 23Q-28-64 4-86Q-12-67 17-45L40-117L51 23Z', k % 3 ? dark : '#dc4224'),
        0,
        0.7 + Math.sin(k) * 0.5,
      )
    for (let j = 0; j < 45; j++)
      dot(55 + ((j * 147) % 706), 396 + ((j * 33) % 424), 1 + (j % 4), '#ffcc68')
  } else if (room === 'obsidian') {
    for (let k = 0; k < 11; k++) crystal(100 + k * 60, 827, k * 0.08 - 0.4, 0.52 + Math.cos(k) * 0.17)
    for (let j = -1; j <= 1; j++)
      at(
        403 + 195 * j,
        569 + 58 * Math.abs(j),
        () => {
          path(
            'M-54 293Q-117 102-65-17L-97-101L-22-52H40L89-103L67-18L76 17L37 58Q-24 74 64 296Z',
            dark,
            mid,
            9,
          )
          path('M-49 0Q-4-55 49 0Q0 55-49 0Z', trim)
          oval(0, 0, 9, 24, dark)
          for (let k = 0; k < 3; k++)
            (path('M-23 91L0 111L27 91', undefined, shell, 5), c.translate(0, 32))
        },
        j * 0.13,
        j === bay - 1 ? 1.22 : 0.73,
      )
  } else if (night) {
    dot(point, level, 97, room === 'eclipse' ? '#ffb59a' : trim)
    if (room === 'eclipse') dot(point - 9, level - 9, 92, dark)
    for (let k = 0; k < 7; k++)
      at(65 + 109 * k, 645 + ((k * 67 + no * 31) % 180), () => {
        rect(-43, 0, 86, 433, 0, dark)
        path('M-58 0L0-133L58 0Z', dark, mid, 5)
        for (let j = 0; j < 3; j++) rect(-25 + j * 21, 23, 8, 34, 4, shell)
      })
    if (room === 'clock')
      at(
        point,
        level,
        () => {
          dot(0, 0, 94, mid, trim, 6)
          for (let j = 0; j < 12; j++) at(0, 0, () => rect(-4, -86, 8, 20, 2, trim), (j * TAU) / 12)
          path('M0-59V0L41 28', undefined, cream, 9)
        },
        no * 0.54,
      )
    if (room === 'dragon')
      at(405, 572, () => {
        for (const d of [-1, 1]) {
          c.save()
          c.scale(d, 1)
          path('M8 113Q111-154 327-155L241-59L330-87L279 99Q214 18 160 102Q104 42 8 113Z', dark, shell, 6)
          path('M15 105L238-54L161 88M238-54L271 64', undefined, mid, 9)
          path('M0-41L59-52L117-162L111-62L151-74L93 19L54 105L0 136Z', dark, '#cc92ee', 6)
          path('M26-8L89-31L68 2L39 13Z', '#ffce68')
          oval(56, -4, 4, 14, dark)
          path('M0 47L21 20L68 47L51 103L0 107Z', mid)
          path('M12 67L41 53L22 79Z', dark)
          c.restore()
        }
      })
  } else if (room === 'theatre' || room === 'arcade') {
    for (let j = 0; j < 5; j++)
      at(115 + j * 143, 661 + (j % 2) * 47, () => {
        rect(-63, -61, 126, 317, 10, mid, dark, 7)
        rect(-49, -44, 98, 35, 5, j % 2 ? trim : shell)
        rect(-48, 6, 96, 99, 10, dark, sky, 6)
        at(0, 52, () => path(star, j % 2 ? shell : trim), 0, 0.62)
      })
    path('M30 380Q396 590 775 380', undefined, dark, 7)
    for (let j = 0; j < 11; j++)
      at(72 + 67 * j, 413 + Math.sin((j * Math.PI) / 10) * 92, () =>
        path('M-24 0H24L0 47Z', j % 2 ? trim : shell, dark, 4),
      )
    if (room === 'theatre')
      for (const side of [-1, 1])
        at(405 + side * 355, 343, () => {
          c.scale(-side, 1)
          path('M0 0H292Q203 242 26 314L98 699H0Z', shell, mid, 11)
          rect(-10, 298, 78, 24, 6, trim)
        })
  } else {
    if (room === 'steam') {
      peak(opposite, 547, 1.37, false)
      for (let j = 0; j < 5; j++)
        at(
          opposite + 22 * j - 44,
          575,
          () => path('M0 0Q-42-40 0-78T0-171', undefined, '#fff9da70', 12),
          0.18 * j,
        )
      if (bay === 0)
        for (let j = 0; j < 3; j++) oval(opposite, 734 + 28 * j, 94 + 25 * j, 26, '#469da1', trim, 5)
    }
    if (room === 'power') {
      at(opposite, 537, () => {
        path('M-85-131L28-26L-42-16L41 99L14 8L88 3Z', '#ffe272')
        for (let j = -2; j <= 2; j++) dot(j * 41, -135 + Math.abs(j) * 12, 50 - j * 3, mid)
      })
    }
    for (let j = 0; j < 11; j++)
      at(45 + j * 74, 704 + ((j * 59 + no * 73) % 150), () => {
        rect(-37, 0, 78, 391, 5, dark)
        for (let k = 0; k < 4; k++) rect(-24 + k * 14, 20, 7, 23, 1, k % 2 ? trim : shell)
      })
    at(point, level, () => {
      if (room === 'steam' && bay === 2) {
        // Ore hopper, molten steel and a roller line, behind the belt mechanism.
        rect(-41, -184, 82, 230, 10, mid, dark, 10)
        path('M-99-47H99L57 86H-57Z', shell, dark, 10)
        rect(-77, -21, 154, 14, 2, dark)
        rect(-23, 46, 46, 116, 7, '#ff852f')
        rect(-7, 46, 14, 110, 4, '#fff099')
        rect(-143, 151, 286, 51, 24, dark, trim, 6)
        for (let k = -2; k <= 2; k++) dot(k * 54, 176, 16, mid, shell, 6)
        for (let j = 0; j < 8; j++)
          dot((j % 2 ? 1 : -1) * (35 + j * 5), 112 + ((j * 29) % 43), 4, '#ffc974')
      } else if (room === 'yard') {
        dot(0, 0, 99, '#ffc688')
        for (let k = -2; k <= 2; k++) rect(-107, k * 26, 214, 7, 0, sky)
        path('M-81 334L-39-103H-10L35 334M-151 5L-25-103L161 5ZM123 5V124', undefined, dark, 14)
        rect(85, 125, 76, 54, 3, shell, dark, 6)
      } else {
        for (let j = 0; j < 12; j++) at(0, 0, () => rect(-16, -126, 32, 49, 5, dark), (j * TAU) / 12)
        dot(0, 0, 102, dark, trim, 5)
        dot(0, 0, 79, mid, shell, 7)
        if (room === 'power') path('M6-62L-42 7H-9L-21 59L44-13H8L31-62Z', '#ffdc72')
        else if (room === 'steam') {
          path('M-56 0Q0-58 56 0', undefined, trim, 12)
          path('M0 24L34-18', undefined, shell, 10)
        } else {
          rect(-51, -28, 102, 64, 18, dark)
          for (const d of [-1, 1]) dot(d * 23, 0, 11, trim)
        }
      }
    })
  }
  if (!framed) return
  // A recessed frame ties the room to the physical fittings, with the
  // strongest contrast outside the playable bed.
  rect(44, 216, 722, 989, 0, '#07183143')
  for (const side of [-1, 1])
    at(405 + side * 347, 355, () => {
      c.scale(-side, 1)
      path(
        ['M0 603V0H256L86 64L23 170V603Z', 'M0 600V0H157L49 117V600Z', 'M0 600V0H316Q48 47 39 231V600Z'][
          bay
        ],
        dark,
        mid,
        8,
      )
      for (let k = 0; k < 3 + bay; k++) rect(9, 219 + k * 63, 11, 42, 4, k % 2 ? shell : trim)
    })
}
function station(i: number, theme?: Theme, relief = true) {
  const accent = theme?.shell ?? '#f39134',
    v = theme?.variant ?? 0,
    ns = theme?.no ?? 0,
    light = theme?.trim ?? '#99eeff'
  const metal = '#152636'
  rect(2, 2, 806, 1436, 54, metal)
  rect(14, 14, 782, 1412, 42, grad(0, W, ['#42617c', '#243a51', '#36546c'], true), metal, 7)
  rect(28, 181, 754, 1033, 22, accent, metal, 10)
  rect(40, 200, 730, 990, 25, '#132333')
  c.save()
  windowClip()
  const sky =
    theme?.sky ?? ['#275481', '#6c4366', '#35626e', '#4986a5', '#126481', '#614688', '#763a71'][i]
  if (theme) scenicWindow(theme, true, relief)
  else {
    rect(40, 180, 730, 1030, 0, grad(230, 1110, ['#08142a', sky, accent]))
    for (let j = 0; j < 63; j++)
      dot(50 + ((j * 173) % 714), 310 + ((j * j * 37) % 540), (j % 3) + 1, '#fffddd91')
    const x0 = v % 2 ? 206 : 580,
      y0 = 530 + v * 39
    at(
      x0,
      y0,
      () => {
        dot(0, 0, 123, '#ffffff11')
        if (i === 0) {
          dot(0, 0, 86, '#ffe9b0')
          for (let m = -3; m <= 3; m++) rect(-95, m * 18, 190, 4, 0, sky)
          path('M-163 355L-104 -116H-77L-29 355ZM-91 -115L183 13H-193V-8L-91 -115Z', undefined, metal, 13)
          path('M136 12V130l-18 21h36l-18-21', undefined, metal, 7)
          rect(95, 150, 82, 49, 4, accent, metal, 6)
        } else if (i === 1 || i === 2) {
          for (let j = 0; j < 12; j++)
            at(0, 0, () => rect(-15, -134, 30, 52, 4, light), (j * Math.PI) / 6)
          dot(0, 0, 109, metal, light, 6)
          dot(0, 0, 93, sky, accent, 5)
          if (i === 1) {
            for (let j = 0; j < 12; j++) at(0, 0, () => rect(-3, -86, 6, 19, 2, cream), (j * Math.PI) / 6)
            at(0, 0, () => path('M0 -66V0L44 12', undefined, cream, 9), v * 1.35)
          } else {
            for (let j = 0; j < 6; j++) at(0, 0, () => rect(-9, -96, 18, 96, 5, metal), (j * Math.PI) / 3)
            dot(0, 0, 39, metal, accent, 10)
          }
        } else if (i === 3) {
          dot(0, 0, 66, '#ecffff')
          for (let j = 0; j < 36; j++)
            at(0, j * 3, () => path('M-650 -110Q-40 40 95 -92T600 -196', undefined, '#96fff51a', 4))
        } else if (i === 4) {
          for (let j = 0; j < 22; j++)
            dot(((j * 153) % 705) - x0 + 40, ((j * j * 13) % 417) - 170, 10 + j, '#eeffff0d', light, 2)
          for (let j = -2; j <= 2; j++)
            at(j * 37, 0, () => path('M0 0q45 45 0 96t0 100', undefined, light, 6))
          path('M-120 0Q-114 -139 0 -135Q114 -139 120 0Z', sky, light, 7)
          oval(0, 0, 120, 19, light)
        } else if (i === 6) {
          dot(0, -32, 114, '#ff966e')
          dot(22, -51, 97, ns === 99 ? '#241330' : '#542447')
          for (let j = -3; j <= 3; j++) {
            const x = j * 58,
              y = 30 + Math.abs(j) * 33 + (j % 2) * 30
            rect(x - 29, y, 58, 460, 1, '#2b203e', metal, 5)
            at(x, y, () => path('M-38 0L0 -93L38 0Z', '#522545', metal, 5))
            for (let k = 0; k < 3; k++)
              rect(x - 5, y + 25 + k * 58, 10, 27, 5, k === 1 ? accent : '#ffca82')
          }
        } else {
          at(
            0,
            0,
            () => {
              oval(0, 0, 182, 36, '#ffffff15', light, 10)
              dot(0, 0, 93, accent)
              path('M-182 0C-182 54 182 54 182 0', undefined, cream, 10)
              dot(58, -101, 20, light)
            },
            -0.34,
          )
        }
      },
      0,
      0.83 + (ns % 3) * 0.1,
    )
    if (i === 3 || i === 4)
      for (let j = 0; j < 11; j++) {
        const x = j * 90 - 37,
          peak = 620 + ((j * 71 + ns * 24) % 297)
        at(x, peak, () => {
          path('M-140 520L0 0L164 520Z', sky, light, 4)
          path('M0 0L164 520H42Z', '#17375d')
        })
      }
    if (i < 3 || i === 5)
      for (let row = 0; row < 2; row++)
        for (let j = 0; j < 12; j++) {
          const x = 20 + j * 76 - 30 * row,
            h = 70 + ((j * 47 + ns * 71 + i * 37 + row * 93) % 230),
            y = 938 + row * 90 - h
          const col = row ? '#1b324c' : '#2a4966'
          rect(x, y, 73, 1110 - y, 3, col)
          if (j % 3 === 0) {
            rect(x + 12, y - 72, 13, 78, 1, col)
            dot(x + 18, y - 74, 4, '#ff8a5c')
          }
          for (let f = y + 14; f < 993; f += 29)
            for (let u = 0; u < 3; u++)
              if ((f + u) % 4)
                rect(x + 10 + u * 20, f, 10, 14, 2, (f + u * j) % 3 ? '#90b4c243' : '#ffc665c9')
        }
  }
  // Silhouettes of the stopped freight train.
  rect(25, 977, 770, 174, 6, '#14293d')
  if (i === 1)
    for (let x = 25; x < 780; x += 145) {
      rect(x, 960, 138, 104, 12, '#294766', '#102339', 6)
      for (let k = 0; k < 4; k++) rect(x + 12 + k * 30, 975, 20, 32, 5, k % 3 ? '#fdba68' : '#71c0ca')
      rect(x, 1024, 138, 9, 0, '#e27236')
    }
  rect(40, 1082, 740, 118, 0, grad(1080, 1180, ['#60778b', '#172d42']))
  for (let x = 30; x < 800; x += 66) path('M' + x + ' 1084l-28 94', undefined, '#aecdd546', 3)
  rect(35, 220, 740, 35, 3, '#0a1a2a')
  rect(35, 227, 740, 9, 0, '#73899d')
  for (let x = 58; x < 774; x += 36) dot(x, 245, 3, '#7488a1')
  for (const x of [100, 710]) {
    path('M' + x + ' 245v128', undefined, '#162132', 6)
    rect(x - 24, 359, 48, 26, 6, '#ed8435', metal, 4)
    rect(x - 20, 383, 40, 10, 5, '#fff7cc')
  }
  oval(EXIT, 1032, 107, 29, '#0d1c30', '#d27b40', 6)
  c.restore()
  for (const x of [19, 791]) for (const y of [255, 710, 1150]) dot(x, y, 8, '#8797a5', metal, 3)
  rect(22, 1186, 766, 238, 34, grad(1186, 1415, ['#344d62', '#172939']), metal, 6)
  for (const x of [75, 735])
    for (let j = -2; j <= 2; j++) rect(x - 23, 1288 + j * 14, 46 - Math.abs(j) * 5, 6, 3, metal)
}
function freightToy(id: number, evolved = false, form = 0) {
  if (!form) return baseToy(id, evolved)
  at(
    0,
    0,
    () => {
      const trim = (front: boolean) => {
        for (const [color, x, y, z, w, h, , angle] of costumeParts[form] ?? [])
          if (front === z >= 40)
            at(x * 0.78, -y * 0.78, () => oval(0, 0, w * 0.78, h * 0.78, color, ink, 2), -angle)
      }
      trim(false)
      if (form === 2)
        for (const d of [-1, 1]) {
          oval(d * 77, 6, 29, 36, '#08acbb', ink, 5)
          oval(d * 87, 6, 9, 21, '#8efff2')
        }
      if (form === 1 && id === 1) {
        for (const d of [-1, 1]) dot(d * 49, -52, 27, '#e0f6ff', ink, 5)
        oval(0, -2, 74, 68, '#e0f6ff', ink, 5)
        for (const d of [-1, 1]) rect(d * 28 - 9, -10, 18, 7, 3, ink)
        oval(0, 11, 27, 18, cream)
        dot(0, 6, 7, ink)
      } else baseToy(id, evolved)
      trim(true)
      if (form === 1) {
        for (const d of [-1, 1]) oval(d * 76, -5, 15, 26, '#da3555', cream, 6)
        rect(34, 43, 21, 39, 6, '#da3555', ink, 4)
        rect(32, 66, 25, 7, 2, cream)
        rect(-61, 36, 122, 21, 10, '#da3555', ink, 4)
      } else if (form === 2) {
        path('M10 -54 Q12 -98 37 -88', undefined, '#049693', 8)
        dot(37, -88, 14, '#9affeb', ink, 4)
        dot(39, -91, 5, cream)
      } else if (form === 3) {
        path('M-80 4 Q-146 72 5 28 T82 -42', undefined, ink, 14)
        path('M-80 4 Q-146 72 5 28 T82 -42', undefined, '#ffcb45', 8)
        dot(-82, 43, 13, '#ffca42', ink, 4)
        for (const d of [-1, 1]) twinkle(d * 32, -35, 13, cream)
      }
    },
    0,
    0.86,
  )
}
// Light the curved cloth in the collection portraits without a blur filter.
function panelColour(color: string, w: number, h: number) {
  if (color === glint || w < 7 || h < 6) return color
  const rgb = parseInt(color.slice(1), 16)
  const shade = (t: number) =>
    '#' +
    [16, 8, 0]
      .map((shift) => {
        const v = (rgb >> shift) & 255
        return Math.round(t > 0 ? v + (255 - v) * t : v * (1 + t))
          .toString(16)
          .padStart(2, '0')
      })
      .join('')
  const g = c.createRadialGradient(-w * 0.32, -h * 0.38, 0, 0, 0, Math.max(w, h) * 1.15)
  g.addColorStop(0, shade(color === bead ? 0.34 : 0.25))
  g.addColorStop(0.49, color)
  g.addColorStop(0.92, shade(-0.23))
  g.addColorStop(1, shade(-0.13))
  return g
}
function modelTile(id: number, form = 0) {
  if (id < 0 || id >= patterns.length || (!v3 && id >= 99)) return
  const dressed = form > 0 && id < 8
  const image = document.getElementById(
    dressed ? 'costumeSheet' : 'plushSheet',
  ) as HTMLImageElement | null
  if (!image) return
  const tile = dressed ? (form - 1) * 8 + id : id
  const columns = dressed ? 16 : 11
  const size = image.naturalWidth / columns
  return { image, x: (tile % columns) * size, y: Math.floor(tile / columns) * size, size }
}
function baseToy(id: number, evolved = false, detailed = false) {
  const baked = modelTile(id)
  if (baked?.size && baked.y + baked.size <= baked.image.naturalHeight) {
    const { image, x, y, size } = baked
    c.drawImage(image, x, y, size, size, -96, -96, 192, 192)
    if (evolved) star(43, -60, 22, 0.23)
    return
  }
  const pattern = patterns[id]
  if (pattern) {
    for (const { c: color, x, y, w, h, a, cut } of pattern) {
      const stroke = color === bead || color === glint || w < 8 ? undefined : ink
      at(
        x * 0.78,
        -y * 0.78,
        () => {
          const cloth = detailed ? panelColour(color, w, h) : color
          if (cut === 'point')
            path(
              'M0 ' +
                -h +
                'Q' +
                w * 0.65 +
                ' 0 ' +
                w +
                ' ' +
                h +
                'Q0 ' +
                h * 1.23 +
                ' ' +
                -w +
                ' ' +
                h +
                'Z',
              cloth,
              stroke,
              3,
            )
          else {
            oval(0, 0, w, h, cloth, stroke, cut === 'body' ? 4 : 2)
            if (detailed && color === bead && w >= 8 && h >= 9)
              dot(-w * 0.31, -h * 0.34, Math.min(w, h) * 0.26, cream)
            if (detailed && cut === 'body' && w > 36 && h > 35) {
              c.beginPath()
              c.ellipse(0, 0, w * 0.9, h * 0.9, 0, 0.28, 1.35)
              c.setLineDash([3, 4])
              paint(undefined, '#fff2d884', 1.6)
            }
          }
        },
        -a,
        0.78,
      )
    }
    if (evolved) star(43, -60, 22, 0.23)
    return
  }
  const atlas = document.getElementById('itemSheet') as HTMLImageElement | null
  if (atlas?.naturalWidth && id >= 0 && id < 8) {
    const tile = atlas.naturalWidth / 8
    c.save()
    c.imageSmoothingEnabled = false
    c.drawImage(atlas, id * tile, 0, tile, tile, -96, -102, 192, 192)
    if (evolved) c.drawImage(atlas, 6 * tile, 4 * tile, tile, tile, 20, -85, 54, 54)
    c.restore()
    return
  }
  if (id === 4) {
    oval(0, 0, 76, 72, '#253550', ink, 6)
    oval(0, 10, 60, 55, cream)
    for (const d of [-1, 1]) dot(d * 25, 2, 8, ink)
    path('M-14 12H14L0 26Z', '#ff9732', ink, 3)
  } else {
    plush(id % 4)
    if (id === 5)
      for (const d of [-1, 1]) {
        oval(32 * d, -3, 24, 16, '#55486a')
        dot(32 * d, -2, 6, cream)
      }
    if (id === 6) path('M-22 -56L0 -22L20 -58', '#ffeccd')
    if (id === 7) {
      dot(0, 0, 86, '#97eefe21', '#b9effd', 7)
      star(0, -69, 18, 0)
    }
  }
  if (evolved) star(43, -60, 26, 0.23)
}
const waiting = new WeakMap<Ctx, () => void>()
export function portrait(ctx: Ctx, id: number, evolved = false, form = 0) {
  waiting.get(ctx)?.()
  waiting.delete(ctx)
  const baked = modelTile(id, form)
  start(ctx)
  c.clearRect(0, 0, 200, 200)
  if (baked) {
    const { image, x, y, size } = baked
    if (size && y + size <= image.naturalHeight) {
      c.drawImage(image, x, y, size, size, 0, 0, 200, 200)
      if (evolved) star(161, 36, 21, 0.23)
      return
    }
    if (!image.complete) {
      const ready = () => portrait(ctx, id, evolved, form)
      image.addEventListener('load', ready, { once: true })
      waiting.set(ctx, () => image.removeEventListener('load', ready))
    }
  }
  const parts = patterns[id]
  if (!parts || form) return at(100, 108, () => freightToy(id, evolved, form))
  let l = Infinity,
    r = -Infinity,
    b = Infinity,
    t = -Infinity
  for (const part of parts) {
    const { x, y, w, h, a, cut } = part
    const co = Math.abs(Math.cos(a)),
      si = Math.abs(Math.sin(a))
    const rx = cut === 'point' ? w * co + h * si : Math.hypot(w * co, h * si)
    const ry = cut === 'point' ? h * co + w * si : Math.hypot(h * co, w * si)
    l = Math.min(l, x - rx)
    r = Math.max(r, x + rx)
    b = Math.min(b, y - ry)
    t = Math.max(t, y + ry)
  }
  const scale = 182 / Math.max(r - l, t - b)
  at(
    100 - ((l + r) * scale) / 2,
    100 + ((b + t) * scale) / 2,
    () => baseToy(id, false, true),
    0,
    scale / 0.78,
  )
  if (evolved) star(161, 36, 21, 0.23)
}
export function city(i: number, theme?: Theme) {
  return layer(1, () => station(i, theme, false))
}
// Presentation only. The pile, collision geometry and load calculations keep their original sizes.
export function bossScale(r: Rig, i = r.bossIndex) {
  const king = r.bossIndex ?? (r.event?.shadows !== undefined ? r.bonus : undefined)
  if (!v3 || king === undefined || i === undefined || (i !== king && !r.event?.shadows?.includes(i)))
    return 1
  if (r.bossIndex === undefined) return 1.24
  if (r.event?.armor) return king === r.giant ? 1.37 : r.boxed?.[king] ? 1.43 : 1.55
  return king === r.giant ? 1.22 : r.boxed?.[king] ? 1.26 : 1.35
}
function canvasSize(r: Rig, i: number, plan = false) {
  const scale = bossScale(r, i)
  if (scale > 1 && r.event?.shadows?.length) return scale * (plan ? 0.5 : 1)
  const base = sizeOf(i, r.toys[i], r.giant)
  if (plan) return 0.5 * scale * (i === r.bossIndex ? 1 : base)
  return base * scale * (i === r.bossIndex ? 1.06 : 0.95)
}
// Fixed ticks shared by the glass overlay, the 3D crown and the entrance chime.
export const crownTiming = { enter: 15, land: 30, settle: 48, fade: 50, end: 95 } as const
export function crownLift(s: State, reduced: boolean) {
  const { land, settle } = crownTiming
  if (wolf(s.rig) && s.rig!.event!.shadows?.length) return 0
  if (reduced || !s.crownIntro || s.phase !== 'roll' || s.ticks >= settle) return 0
  const t = s.ticks
  if (t < land) return 228 * (1 - (t / land) ** 2)
  return 24 * Math.sin((Math.PI * (t - land)) / (settle - land))
}
export function crownScale(s: State, reduced: boolean) {
  if (!v3) return 1
  const age = s.ticks - crownTiming.land
  if (reduced || !s.crownIntro || s.phase !== 'roll' || age < 0 || age >= 18) return 1.15
  return 1.15 + 0.24 * (1 - smooth(age / 18))
}
// A short ground impact on the crown landing, clear of the plush face.
function crownImpact(radius: number, ticks: number, final: boolean) {
  if (ticks < 0 || ticks >= 32) return
  const p = ticks / 32,
    travel = 1 - (1 - p) ** 3
  const y = radius * 0.76,
    width = radius * (0.56 + travel * 1.16)
  const rim = final ? '#bf82ff' : '#ff9f24'
  c.save()
  c.globalAlpha *= 1 - smooth(p)
  oval(0, y, width, width * 0.22, 'transparent', rim, 16 - 10 * p)
  oval(0, y, width, width * 0.22, 'transparent', '#fff9cc', 6 - 4 * p)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side * (radius * 0.7 + travel * (23 + i * 24))
      const h = y - travel * (130 - 25 * i) + 52 * p * p
      at(x, h, () => path('M0 -22L6 0L0 12L-6 0Z', '#fffacb', rim, 3), side * (0.24 + i * 0.24), 1.2 - p)
    }
  }
  c.restore()
}
function crownSeal() {
  path(
    'M-37 9L-47 -29L-19 -13L0 -40L19 -13L47 -29L37 9Z',
    grad(-40, 9, ['#fff5b2', '#ffcd41', '#ff8532']),
    '#491d31',
    6,
  )
  rect(-38, 3, 76, 12, 5, '#ffc83e', '#491d31', 4)
  path('M0 -22L10 -10L0 2L-10 -10Z', '#f94253', '#8b203e', 3)
  for (const d of [-1, 1]) dot(44 * d, -28, 5, '#fff4a7', '#78312b', 2)
}
function royalFocus(
  x: number,
  y: number,
  k: number,
  t: number,
  s: State,
  reduced: boolean,
  overhead = false,
) {
  const { enter: titleIn, land, fade, end } = crownTiming
  const intro = !!s.crownIntro && !reduced && s.phase === 'roll' && s.ticks < end && !overhead
  const king = s.rig!.toys[s.rig!.bossIndex!]
  const final = king === lastDragon
  const arrive = intro ? smooth(s.ticks / land) : 1
  const pulse = reduced ? 0 : Math.sin(t * 3.2)
  const scale = bossScale(s.rig!)
  const radius = scale * (s.rig?.boxed?.[s.rig.bossIndex!] ? 79 : 89) + 2.4 * pulse
  if (intro) {
    // Clear the title and vignette before the first V3 strike lands.
    const clear = v3 && s.strike ? Math.min(end, s.strike.since + s.strike.windup - 15) : end
    const reveal = smooth((s.ticks - fade) / (clear - fade))
    const spread = (112 * scale + 75 * (1 - arrive)) * k
    const shade = c.createRadialGradient(x, y, spread * 0.67, x, y, spread * 1.75)
    shade.addColorStop(0, '#08092100')
    shade.addColorStop(1, final ? '#150326dd' : '#090921a6')
    c.save()
    c.globalAlpha = (1 - reveal) * smooth((s.ticks + 6) / titleIn)
    c.fillStyle = shade
    c.fillRect(44, 216, 722, 989)
    const light = grad(
      285,
      y + 100,
      final
        ? ['#5300b000', '#b252ff88', '#ffadff77', '#7427ef00']
        : ['#ffc54100', '#ffd16b44', '#fff1b63b', '#ffb13900'],
    )
    at(x, 0, () => path('M-34 280H34L146 ' + (y + 90) + 'H-146Z', light))
    c.restore()
    // A brief district title on the cabinet glass, below the objective portrait.
    const enter = smooth(s.ticks / titleIn)
    at(
      405,
      495 + 26 * (1 - enter),
      () => {
        c.globalAlpha = enter * (1 - reveal)
        path(
          'M-199 -27L-122 -16H122L199 -27L173 0L191 28L113 22H-113L-191 28L-173 0Z',
          '#ad283d',
          '#35122d',
          6,
        )
        path('M-158 -32H158L142 0L158 32H-158L-142 0Z', '#521835', '#ffcb50', 5)
        for (const d of [-1, 1]) twinkle(168 * d, 0, 10, '#fff3b0')
        label(
          nativeOf(king)?.name ??
            (s.rig!.event
              ? [
                  '햇살 병아리',
                  '졸린 곰',
                  '줄무늬 고양이',
                  '연못 개구리',
                  '황제 펭귄',
                  '정비사 너구리',
                  '서리꼬리 여우',
                  '그림자 늑대',
                ][king]
              : bosses[s.rig!.district]),
          0,
          2,
          39,
          '#fff1a6',
          '#330d22',
          6,
        )
      },
      0,
      0.82 + 0.18 * enter,
    )
  }
  at(
    x,
    y,
    () => {
      const d = radius + 65 * (1 - arrive)
      const edge = '#45132b'
      if (v3 && intro) crownImpact(radius, s.ticks - land, final)
      const glint =
        v3 && !overhead && !reduced && s.phase === 'roll' && !s.strike && (!intro || s.ticks >= land)
      for (let j = 0; j < 4; j++) {
        at(
          0,
          0,
          () => {
            c.beginPath()
            c.arc(0, 0, d, 0.2, Math.PI / 2 - 0.2)
            paint(undefined, edge, 16)
            paint(undefined, v3 ? (final ? '#bd65ff' : '#ff8722') : '#ff604c', v3 ? 12 : 10)
            paint(undefined, v3 ? '#fff4a0' : '#ffeb83', v3 ? 5 : 4)
            if (glint && j % 2 === 0) {
              const u = (t * 0.65) % 1
              const a = 0.22 + u * (Math.PI / 2 - 0.44)
              const intensity = Math.sin(u * Math.PI)
              c.save()
              c.globalAlpha *= intensity
              c.beginPath()
              c.arc(0, 0, d, Math.max(0.2, a - 0.36), a)
              paint(undefined, '#fffdeb', 8)
              twinkle(d * Math.cos(a), d * Math.sin(a), 18 * intensity, '#ffffff')
              c.restore()
            }
            at(d, 0, () => path('M-10 0L5 -10L16 0L5 10Z', '#ffdc57', edge, 4))
          },
          (j * Math.PI) / 2,
        )
      }
      if (overhead) at(0, -d + 7, crownSeal, 0, 1.1)
      if (intro && s.ticks >= land) {
        const pop = (s.ticks - land) / (end - land)
        c.globalAlpha = 1 - smooth(pop)
        dot(0, 0, radius + 95 * Math.sqrt(pop), 'transparent', '#fff4ac', 8 * (1 - pop))
        for (let j = 0; j < 14; j++) {
          const a = (j * TAU) / 14,
            l = radius + (j % 2 ? 90 : 134) * Math.sqrt(pop)
          twinkle(
            Math.cos(a) * l,
            Math.sin(a) * l + 40 * pop * pop,
            (j % 2 ? 10 : 17) * (1 - pop),
            '#fff1a5',
          )
        }
      }
    },
    0,
    k,
  )
}
function prizeMarker(
  x: number,
  y: number,
  k: number,
  tag: '목표' | '위 상자' | '위 인형' | '제거',
  time: number,
  starred = false,
) {
  const hostile = tag === '제거'
  const color = hostile ? '#ff4153' : !starred ? '#75ffec' : '#ffdc5b'
  const edge = '#101c32'
  const radius = 82 * k
  const pulse = Math.sin(time * 3)
  at(x, y, () => {
    for (let i = 0; i < 4; i++) {
      c.beginPath()
      const a = (i * Math.PI) / 2
      c.arc(0, 0, radius, a + 0.13, a + Math.PI / 2 - 0.13)
      c.strokeStyle = edge
      c.lineWidth = 13
      c.stroke()
      c.strokeStyle = color
      c.lineWidth = 7
      c.stroke()
    }
    const lift = -radius - 27 + pulse * 4
    const w = tag.length * 25 + 30
    const dx = Math.min(756 - w - x, Math.max(54 + w - x, 0))
    path('M-15 ' + (lift - 2) + 'l15 16 15-16Z', color, edge, 5)
    rect(dx - w, lift - 48, 2 * w, 50, 18, color, edge, 6)
    if (starred) star(dx - w + 27, lift - 24, 17, 0, edge)
    if (hostile) {
      for (const d of [-1, 1])
        at(
          d * radius,
          0,
          () => path('M-12 -20 L13 0 L-12 20Z', '#ffcd68', edge, 5),
          d === 1 ? Math.PI : 0,
        )
      path('M' + (dx - 49) + ' ' + (lift - 9) + 'l15 -29 15 29Z', '#fff07d', edge, 3)
      label('!', dx - 34, lift - 19, 22, edge)
    }
    label(
      tag,
      dx + (hostile ? 14 : starred ? 16 : 0),
      lift - 23,
      31,
      hostile ? '#fff' : edge,
      hostile ? '#901128' : undefined,
      4,
    )
  })
}
// Shared cabinet indicators and the flat renderer's version of the articulated fittings.
function openingExtra(s: State) {
  const jumbo = s.rig?.giant !== undefined
  return (jumbo ? 23 : 0) + (s.rig?.kit?.wide ? (jumbo ? 12 : 23) : 0)
}

// Compare the unmodified front fingers against the live open claw. This
// follows the rail, never the target, and disappears before the drop.
function compareJaws(s: State, lens: typeof project, spatial: boolean, reduced: boolean) {
  const age = s.ticks - (s.crownIntro && !reduced ? crownTiming.end : 0)
  if (!s.rig?.kit?.wide || s.phase !== 'roll' || age < 0 || age > 172) return
  const jumbo = s.rig.giant !== undefined
  const a = jawAngle(jumbo, false)
  const origin = lens(s.cx, s.cy, s.cz)
  const gap = reduced ? 10 : 8 - 8 * Math.cos((age * Math.PI) / 32)
  c.save()
  if (!reduced) c.globalAlpha *= Math.min(1, (172 - age) / 24)
  for (const [i, d] of [
    [0, 1],
    [1, -1],
  ]) {
    const phi = fingers[i]
    c.beginPath()
    if (spatial) {
      for (const [j, [x, y]] of links.entries()) {
        const radius = pivotRadius + x * Math.cos(a) - y * Math.sin(a)
        const p = lens(
          s.cx + radius * Math.cos(phi),
          s.cy - 86 - x * Math.sin(a) - y * Math.cos(a),
          s.cz + radius * Math.sin(phi),
        )
        if (j === 0) c.moveTo(p.x, p.y)
        else c.lineTo(p.x, p.y)
      }
    } else {
      const extra = jumbo ? 23 : 0
      c.moveTo(origin.x + d * 41, origin.y - 111)
      c.lineTo(origin.x + d * (96 + extra * 0.63), origin.y - 39)
      c.lineTo(origin.x + d * (52 + extra), origin.y + 34)
    }
    c.setLineDash([9, 7])
    c.lineCap = 'round'
    c.lineWidth = 8
    c.strokeStyle = '#261c42'
    c.stroke()
    c.lineWidth = 4
    c.strokeStyle = '#fff4ff'
    c.stroke()
    c.setLineDash([])
    const k = spatial ? origin.k : 1
    const width = spatial ? (jumbo ? 150 : 135) : 110 + openingExtra(s) * 0.63
    at(
      origin.x + d * (width + gap) * k,
      origin.y - 26 * k,
      () => {
        c.scale(d, 1)
        path('M0 -16L16 0L0 16M17 -16L33 0L17 16', undefined, '#251338', 14)
        path('M0 -16L16 0L0 16M17 -16L33 0L17 16', undefined, '#e9beff', 7)
      },
      0,
      k,
    )
  }
  c.restore()
}

function fittings(s: State, x: number, y: number, k: number, t: number, spatial: boolean) {
  const kit = s.rig?.kit
  if (!kit) return
  const live = s.phase === 'roll'
  at(
    x,
    y,
    () => {
      if (!spatial) {
        if (kit.motor)
          for (const d of [-1, 1]) {
            rect(65 * d - 19, -175, 38, 70, 9, '#ffaf35', '#392947', 6)
            for (let j = 0; j < 3; j++) rect(65 * d - 18, -163 + j * 17, 36, 7, 2, cream)
          }
        for (const d of [-1, 1]) {
          if (kit.stabilizer) rect(d * 94 - 18, -114, 36, 19, 9, '#6cffff', ink, 4)
          if (kit.wide) rect(d * 78 - 23, -82, 46, 16, 7, '#cea1ff', ink, 3)
          if (kit.lock)
            rect(
              d * (61 - s.grip * 29 + openingExtra(s) * (1 - s.grip)) - 18,
              22,
              36,
              20,
              7,
              '#7dffad',
              ink,
              4,
            )
          if (kit.pad)
            rect(
              d * (52 - s.grip * 29 + openingExtra(s) * (1 - s.grip)) - 16,
              34,
              32,
              15,
              6,
              '#72ffec',
              ink,
              4,
            )
          if (kit.magnet)
            dot(
              d * (85 - s.grip * 16 + openingExtra(s) * 0.63 * (1 - s.grip)),
              -27,
              14,
              d === 1 ? '#ff5169' : '#42caff',
              cream,
              4,
            )
        }
        if (kit.magneticCard) {
          rect(-22, -107, 44, 12, 4, '#ff5169')
          for (const d of [-1, 1]) {
            rect(d * 16 - 6, -136, 12, 33, 3, d === 1 ? '#42caff' : '#ff5169')
            rect(d * 16 - 6, -139, 12, 10, 2, cream)
          }
        }
        if (kit.magneticCard && (live || s.phase === 'down'))
          for (let i = 0; i < 3; i++) {
            const u = (t * 1.32 + i / 3) % 1
            oval(0, 125 - 120 * u, 139 - 93 * u, 15, 'transparent', '#77edff', 5)
          }
      }
      if (!live) return
      if (kit.motor) {
        rect(-62, -213, 124, 41, 11, '#271f2c', '#ffd75b', 4)
        label(s.rig!.capacity + 'g', 0, -192, 31, '#ffdc67')
      }
      if (kit.extra) {
        dot(0, -118, 30, '#193947', '#a2ffac', 4)
        label('+1', 0, -118, 31, '#b3ffb7')
      }
      if (kit.shield)
        path('M0 -149L29 -139V-113Q29 -93 0 -80Q-29 -93 -29 -113V-139Z', '#5db2ea', '#d2ffff', 5)
      if (kit.slow) {
        dot(0, -245, 23, '#14233e', '#b6c1ff', 4)
        path('M0 -261v16l11 6', undefined, cream, 4)
      }
    },
    0,
    spatial ? k : 1,
  )
  if (!live) return
  if (kit.stabilizer) {
    for (const d of [-1, 1])
      at(405 + 82 * d, 1148, () => {
        c.scale(d, 1)
        path('M25 -15L9 0L25 15M4 -15L-12 0L4 15', undefined, '#75eeff', 7)
      })
  }
  if (kit.clean) {
    at(97, 1135, () => {
      rect(-40, -19, 80, 39, 18, '#ecfbff', '#123242', 5)
      rect(-29, -13, 58, 20, 10, '#123242')
      for (const d of [-1, 1]) {
        dot(d * 13, -3, 6, '#7cffca')
        twinkle(d * 32, -37, 9 + 4 * Math.sin(t * 5), '#90ffca')
      }
    })
  }
  if (kit.coin || kit.parts) {
    at(652, 1096, () => {
      const gap = kit.coin && kit.parts ? 32 : 0
      if (kit.coin) {
        dot(-gap, 0, 28, '#ffab17', '#ffed87', 5)
        star(-gap, 0, 16, t * 0.7, '#ffeec3')
      }
      if (kit.parts)
        at(
          gap,
          0,
          () => {
            for (let j = 0; j < 8; j++) at(0, 0, () => rect(-6, -30, 12, 16, 2, '#67dfff'), (j * TAU) / 8)
            dot(0, 0, 22, '#226da4', '#67dfff', 8)
            dot(0, 0, 9, cream)
          },
          -t * 0.8,
        )
    })
  }
}

// Orthographic cabinet plan. Use the exact X/Z positions from aim(), never projected screen Y.
function wrappedToy(id: number, boxed?: boolean, form = 0) {
  if (!boxed) return freightToy(id, false, form)
  rect(-55, -55, 110, 110, 6, '#ffac44', ink, 6)
  rect(-46, -42, 92, 89, 3, '#243959', '#ffefb8', 5)
  at(0, 4, () => freightToy(id, false, form), 0, 0.52)
  rect(-59, -57, 118, 16, 4, '#ff7650', ink, 4)
  rect(-9, -56, 18, 14, 1, '#ffdd69')
}
// Both sights use the same physical slots. The tether connects the crystal
// to the seal only and does not disclose alignment with the claw.
function sealMark(
  s: State,
  t: number,
  plan: boolean,
  reduced: boolean,
  atSlot: (i: number) => { x: number; y: number; k: number },
) {
  const r = s.rig!,
    carrier = r.event?.trial?.carrier
  if (r.bossIndex === undefined || (carrier === undefined && !s.brokeWard)) return
  const layers = wardLayers(s)
  const king = atSlot(r.bossIndex)
  const radius = bossScale(r) * (plan ? 50 : r.giant === undefined ? 78 : 106)
  const motion = reduced ? 0 : t
  const colors = ['#d799ff', '#ff699f']
  if (carrier !== undefined) {
    const gem = atSlot(carrier)
    const dx = gem.x - king.x,
      dy = gem.y - king.y
    const length = Math.hypot(dx, dy)
    const start = (radius + 17 * (layers - 1)) * king.k
    const end = length - (plan ? 49 : 59) * gem.k
    if (end > start + 14)
      at(
        king.x,
        king.y,
        () => {
          c.beginPath()
          c.moveTo(start, 0)
          c.lineTo(end, 0)
          c.lineWidth = 8
          c.strokeStyle = '#261533'
          c.stroke()
          c.lineWidth = 4
          c.strokeStyle = '#84faff'
          c.setLineDash([11, 9])
          c.lineDashOffset = motion * 44
          c.stroke()
          c.setLineDash([])
          dot(end - (end - start) * ((motion * 0.72 + 0.5) % 1), 0, 6, '#fffbe6', '#55edff', 3)
        },
        Math.atan2(dy, dx),
      )
  }
  at(
    king.x,
    king.y,
    () => {
      for (let i = 0; i < layers; i++) {
        const rr = radius + 17 * i
        dot(0, 0, rr, i ? 'transparent' : '#64269438', '#211032', 10)
        dot(0, 0, rr, 'transparent', colors[i], 5)
        for (let j = 0; j < 8; j++) {
          const angle = (j * TAU) / 8 + (i ? 1 : -1) * motion * 0.36
          at(
            rr * Math.cos(angle),
            rr * Math.sin(angle),
            () => {
              path('M-6 0L0 -7L12 0L0 7Z', colors[i], '#2e1346', 3)
              dot(1, 0, 2.5, cream)
            },
            angle,
          )
        }
      }
      if (layers) {
        // Give adjacent targets space for the gem above and the lock below.
        at(
          0,
          radius - 7,
          () => {
            path('M-13 -5V-14A13 13 0 0 1 13 -14V-5', undefined, '#210e38', 15)
            path('M-13 -5V-14A13 13 0 0 1 13 -14V-5', undefined, '#ffe8bb', 7)
            rect(-25, -10, 50, 35, 8, '#351543', '#21102f', 10)
            rect(-25, -10, 50, 35, 8, '#351543', colors[layers - 1], 5)
            dot(0, 3, 6, cream)
            rect(-3, 6, 6, 10, 2, cream)
          },
          0,
          plan ? 0.82 : 1,
        )
      }
      if (s.brokeWard && !reduced && s.ticks < 48) {
        const f = s.ticks / 48,
          rr = radius + layers * 17
        c.globalAlpha = 1 - f * f
        dot(0, 0, rr + f * 50, 'transparent', cream, 7 * (1 - f))
        for (let i = 0; i < 16; i++) {
          const a = (i * TAU) / 16
          const d = rr + Math.sin(f * 1.8) * (38 + (i % 5) * 12)
          at(
            d * Math.cos(a),
            d * Math.sin(a) + 48 * f * f,
            () => {
              path('M-9 -4L6 -9L3 15Z', colors[layers], cream, 2)
            },
            a + f * 5,
            1 - f * 0.65,
          )
        }
      }
    },
    0,
    king.k,
  )
}
// Pin the compression ring and the release sparks to the actual glass post.
// The flat renderer samples the same arm curve as the 3D cabinet.
function impulseMarks(
  s: State,
  lens: typeof project,
  m: AttackPose,
  reduced: boolean,
  iris?: (side: number) => { x: number; y: number },
) {
  const r = s.rig!,
    i = r.bossIndex!,
    p = piece(s, i),
    q = lens(p.x, p.y, p.z)
  const { age, side, kind, color, charge, hit } = m
  if (!charge) return
  c.save()
  c.lineCap = 'round'
  const phase = reduced ? 0 : age * 0.065
  const clear = 'transparent'
  const light = '#f6ffef'
  const radius = sizeOf(i, r.toys[i], r.giant) * q.k * 1.11 * bossScale(r)
  const arc = (x: number, y: number, w: number, h: number, a: number, b: number, width: number) => {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, a, b)
    c.strokeStyle = color
    c.lineWidth = width * (v3 ? 1.45 : 1)
    c.stroke()
    c.strokeStyle = light
    c.lineWidth = width * 0.33
    c.stroke()
  }
  if (kind === 'alien') {
    // Two luminous irises feed separate fields anchored to the glass.
    for (const d of [-1, 1]) {
      const eye =
        iris?.(d) ??
        lens(
          p.x + (d * 24 * radius) / q.k,
          p.y - ((14 + d * m.roll * 24) * radius) / q.k,
          p.z + (49 * radius) / q.k,
        )
      const post = lens(405 + 374 * d, 585 + d * side * 75, 161)
      const midX = (eye.x + post.x) * 0.5 + 75 * d,
        midY = Math.min(post.y, eye.y) - 80
      c.globalAlpha = charge
      dot(eye.x, eye.y, 15 * radius, '#5effa768')
      dot(eye.x, eye.y, 8 * radius, light, color, 4)
      c.beginPath()
      c.moveTo(eye.x, eye.y)
      c.quadraticCurveTo(midX, midY, post.x, post.y)
      c.strokeStyle = '#55ffb34d'
      c.lineWidth = 23
      c.stroke()
      c.setLineDash([18, 10])
      c.lineDashOffset = -phase * 35
      c.strokeStyle = color
      c.lineWidth = 7
      c.stroke()
      c.setLineDash([])
      at(
        post.x,
        post.y,
        () => {
          dot(0, 0, 25, '#142b55cc', color, 4)
          path('M0 -20L8 -6L17 0L8 6L0 20L-8 6L-17 0L-8 -6Z', light)
          for (let j = 0; j < 3; j++) arc(0, 0, 39, 39, (j * TAU) / 3, (j * TAU) / 3 + 1.41, 6)
        },
        phase * d,
        v3 ? 1.34 : 1,
      )
      for (let j = 0; j < 3; j++) {
        const t = (j / 3 + 1 + ((phase * 0.32) % 1)) % 1
        dot(
          eye.x * (1 - t) ** 2 + 2 * t * (1 - t) * midX + t * t * post.x,
          eye.y * (1 - t) ** 2 + 2 * t * (1 - t) * midY + t * t * post.y,
          5,
          light,
        )
      }
    }
    for (let j = 0; j < r.toys.length; j++) {
      if ((r.heights?.[j] ?? 0) < 4) continue
      const toy = piece(s, j),
        f = lens(toy.x, toy.y + 46, toy.z)
      c.globalAlpha = charge * (i === j ? 1 : 0.54)
      oval(f.x, f.y, 55 * f.k, 16 * f.k, clear, color, 5)
      for (const d of [-1, 1]) {
        const y = f.y - 9 - 10 * Math.cos(phase * 3 + j + d)
        rect(f.x + 40 * d * f.k, y, 3, 15, 1, light)
      }
    }
  } else {
    // Distinct silhouettes around the plush leave the aiming lane readable.
    c.globalAlpha = charge
    const t = Math.max(0, Math.min(1, age / 42))
    if (kind === 'gust' || kind === 'sweep') {
      for (let j = 0; j < 3; j++) {
        const d = kind === 'gust' && j === 1 ? -side : side
        at(
          q.x + d * (45 + 170 * t),
          q.y + (j - 1) * 43,
          () => {
            c.scale(d, 1)
            const w = 70 + hit * 101
            arc(0, 0, w, 30, -2.55, 0.65, 9 - j)
            if (kind === 'gust') path('M-21 13H42L28 24H-46Z', light)
          },
          kind === 'sweep' ? 0.36 * side * (1 - t * 2) : -0.2 * d,
        )
      }
    } else if (kind === 'haunt') {
      for (const d of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const b = lens(405 + d * 350, 430 + 140 * j + 65 * Math.sin(phase + d), j * 150 - 270)
          at(
            b.x,
            b.y,
            () => {
              path('M-32 0Q0 -39 32 0Q0 39 -32 0Z', '#241947', color, 5)
              oval(0, 0, 6, 13, light)
            },
            d * 0.4,
          )
        }
      }
    } else {
      const y = q.y + (kind === 'stomp' ? 49 : 12) * radius
      for (let j = 0; j < 2; j++) {
        const w = (55 + j * 23) * radius + t * 255
        arc(q.x, y, w, w * (kind === 'puff' ? 0.55 : 0.24), 0.1, Math.PI - 0.1, 8 - j * 3)
        if (age >= 0 && !reduced)
          for (let k = 0; k < 8; k++) {
            const a = (k * TAU) / 8
            dot(
              q.x + w * Math.cos(a),
              y + w * 0.38 * Math.sin(a) - 4 * t * (1 - t) * (45 + 15 * j),
              5 - j * 2,
              color,
              light,
              1,
            )
          }
      }
    }
  }
  c.restore()
}
function pullMarks(s: State, lens: typeof project, reduced: boolean, spatial: boolean) {
  const tug = bossTug(s, reduced)
  if (!tug) return
  const boss = piece(s, s.rig!.bossIndex!)
  const { age, side, accent, reach } = tug
  for (let arm = 0; arm < tug.arms; arm++) {
    if (!spatial) {
      for (let i = 0; i < 64; i++) {
        const p = tugPoint(boss, tug, arm, i / 63),
          q = lens(p.x, p.y, p.z)
        dot(q.x, q.y, p.radius * q.k, tug.color)
        if (i % 4 === 3) dot(q.x, q.y + 2, p.radius * q.k * 0.44, accent)
      }
    }
    const grip = lens(405 + side * 374, arm ? 775 : 508, 161)
    at(
      grip.x,
      grip.y,
      () => {
        if (age < 0) {
          c.globalAlpha = 0.9 * reach
          dot(0, 0, 37 + Math.min(45, -age * 0.8), 'transparent', accent, 6)
          dot(0, 0, 32, 'transparent', '#fff4bd', 3)
          return
        }
        if (age >= 36 || reduced) return
        const u = age / 36
        c.globalAlpha = (1 - u) ** 1.3
        dot(0, 0, 32 + 101 * u, 'transparent', accent, 8 * (1 - u) + 1)
        dot(0, 0, 26 + 65 * u, 'transparent', '#fffcc2', 5)
        for (let i = 0; i < 11; i++) {
          const a = (i - 5) * 0.34,
            d = 28 + (75 + 18 * (i % 4)) * Math.sqrt(u)
          const x = -side * d * Math.cos(a),
            y = d * Math.sin(a) + 45 * u * u
          if (i % 3 === 0) twinkle(x, y, 15 - 8 * u, accent)
          else at(x, y, () => path('M-21 0L1 -5L15 0L1 5Z', i % 2 ? accent : '#fff5bd'), -side * a)
        }
      },
      0,
      grip.k * (v3 ? 1.28 : 1),
    )
  }
  if (reduced) return
  const center = lens(boss.x, boss.y, boss.z)
  // Elastic action lines belong to the plush, never the fixed controls.
  at(
    center.x,
    center.y,
    () => {
      c.globalAlpha = reach * 0.95
      for (const d of [-1, 1]) {
        const k = 6 * Math.sin(age * 0.29)
        at(
          119 * d,
          0,
          () => {
            for (const offset of [0, 17]) {
              c.beginPath()
              c.arc(-95, 0, 95 + offset + k, -0.54, 0.54)
              c.lineWidth = 6
              c.strokeStyle = offset ? accent : '#ffeb9b'
              c.stroke()
            }
          },
          d < 0 ? Math.PI : 0,
        )
      }
    },
    tug.roll,
    center.k * (v3 ? 1.3 : 1),
  )
}
function shotSprite(r: Rig, flight: number) {
  const kind = shotOf(r)
  const ink = '#291736'
  if (!kind) {
    path('M-66 0L-29 -15L-33 -28L6 -20L19 -8L20 7L5 20L-34 27L-23 12Z', '#ff653d', ink, 5)
    dot(0, 0, 13, '#fff6ca')
    return
  }
  const color = shots[kind][1]
  const shine = '#fffada'
  switch (kind) {
    case 'feather':
      path('M-34 -18Q7 -32 33 0Q10 25 -19 15L-11 7L-33 6L-17 0Z', color, ink, 4)
      path('M-46 0L18 0', undefined, shine, 4)
      dot(10, 0, 8, '#156687', shine, 3)
      break
    case 'shard':
      path('M-30 0L-5 -22L31 0L-5 22Z', color, ink, 5)
      path('M-23 0L-6 -16L-2 0L24 0L-5 15L-2 0Z', shine)
      break
    case 'hammer':
      at(
        0,
        0,
        () => {
          rect(-35, -5, 47, 10, 3, '#bc633d', ink, 4)
          rect(-4, -25, 29, 50, 6, color, ink, 5)
          rect(0, -18, 20, 6, 2, shine)
        },
        flight * 7,
      )
      break
    case 'gust':
      path('M-47 0L-21 -16L36 0L-21 16Z', color, ink, 5)
      path('M-39 0L-18 -9L25 0Z', shine)
      break
    case 'stomp':
    case 'puff':
      if (kind === 'puff') path('M-70 0L-29 -9L-39 -21L10 -14L10 16L-48 19L-32 7Z', '#ff673b', ink, 4)
      at(
        0,
        0,
        () => {
          path('M-25 -9L-7 -26L16 -20L26 4L11 23L-18 18Z', color, ink, 5)
          path('M-19 -7L-6 -20L9 -16L-2 -11L-8 0Z', shine)
          path('M-10 13L7 -3L19 1L9 17Z', '#8d4354')
        },
        flight * 6,
      )
      break
    case 'sweep':
      path('M-60 0Q-37 -4 -46 -22Q-31 -10 -18 -18C18 -39 45 18 2 23Q-30 29 -60 0', color, ink, 5)
      path('M-28 1Q14 -24 14 3Q10 25 -28 1', shine)
      break
    case 'ink':
      for (let i = 1; i <= 3; i++)
        dot(-i * 18, 9 * Math.sin(9 * flight + i * 4), 14 - i * 3, ink, color, 3)
      dot(0, 0, 21, ink, color, 5)
      dot(7, -7, 5, shine)
      break
    case 'alien':
    case 'void':
      dot(0, 0, 22, kind === 'void' ? ink : color, kind === 'void' ? color : ink, 5)
      at(
        0,
        0,
        () => {
          c.beginPath()
          c.ellipse(0, 0, 34, 11, 0, 0, TAU)
          paint(undefined, kind === 'void' ? color : shine, 5)
          dot(0, 0, 8, shine)
        },
        flight * 8,
      )
      break
    case 'haunt':
      path('M-33 0Q0 -43 33 0Q0 43 -33 0', shine, ink, 5)
      dot(0, 0, 16, color, ink, 3)
      dot(5, 0, 8, ink)
      break
  }
}
function fightMarks(
  s: State,
  reduced: boolean,
  lens: (x: number, y: number, z: number) => { x: number; y: number; k: number },
) {
  const a = s.strike
  if (!a || s.phase !== 'roll') return
  const age = s.ticks - a.since
  const boss = piece(s, s.rig!.bossIndex!)
  const head = lens(s.cx, s.cy, s.cz),
    king = lens(boss.x, boss.y, boss.z)
  // A signature move occupies this whole beat. Follow only the crown.
  if (a.action || a.lean) {
    if (a.kind !== 'shift') return
    const dst = a.end![s.rig!.bossIndex!]
    const landing = lens(dst.x, dst.y + 42, dst.z)
    const t = Math.min(1, age / crownFlight(a.lean))
    const fade = Math.min(1, (1 - t) * 7 + 0.8) * Math.min(1, (landingTicks - age) / 12)
    at(
      landing.x,
      landing.y,
      () => {
        c.globalAlpha = fade
        c.beginPath()
        c.ellipse(0, 0, 58 + (reduced ? 0 : 26 * (1 - t)), 23, 0, 0, TAU)
        paint(undefined, '#382342', 10)
        paint(undefined, '#ffde6b', 5)
      },
      0,
      landing.k * (v3 ? 1.34 : 1),
    )
    if (!reduced && t > 0 && t < 1) {
      const prev = a.origin![s.rig!.bossIndex!]
      const start = lens(prev.x, prev.y, prev.z)
      for (let i = 1; i <= 4; i++) {
        const u = 0.07 * i
        dot(
          king.x + (start.x - king.x) * u,
          king.y + (start.y - king.y) * u + 38 * king.k,
          14 - i * 2,
          '#ffe587',
        )
      }
    }
    return
  }
  // A depth attack is shown on the bed in perspective in front view,
  // and on the same world coordinates on the overhead plan.
  const floor = (x: number, z: number) => lens(x, 1010 + 0.59 * z, z)
  const depth = a.axis === 'z'
  const axis = depth ? floor(a.x, a.z) : lens(a.x, s.cy, s.cz)
  const safe = outsideLane(s, a)
  if (a.kind === 'warn') {
    const f = Math.min(1, age / a.windup)
    // Emphasise the actual lane edges without inflating the collision bounds.
    const edge = v3 ? 8 : 5
    const warning = v3 ? (f > 0.74 ? '#ff38246b' : '#ff30234a') : '#fa343036'
    c.save()
    if (depth) {
      const near = floor(405, a.z + a.width).y,
        far = floor(405, a.z - a.width).y
      rect(76, far, 658, near - far, 10, warning, '#ff6c45', edge)
      rect(76, far, 658 * f, 11, 3, '#ffdf7a')
      rect(76, near - 11, 658 * f, 11, 3, '#ffdf7a')
      const q = floor(s.cx, s.cz)
      c.beginPath()
      c.moveTo(head.x, head.y)
      c.lineTo(q.x, q.y)
      c.strokeStyle = '#fff3c5'
      c.lineWidth = 4
      c.setLineDash([10, 8])
      c.stroke()
      c.setLineDash([])
      dot(q.x, q.y, 17, safe ? '#74ffd1' : '#ff864e', '#251938', 7)
    } else {
      const w = a.width * axis.k
      rect(axis.x - w, 260, 2 * w, 903, 8, warning, '#ff684d', edge)
      for (const sign of [-1, 1])
        rect(axis.x + sign * (w - 8) - 3, 1160 - 893 * f, 10, 893 * f, 2, '#ffcd68')
    }
    c.restore()
    dot(head.x, head.y, v3 ? 39 : 28, '#121d3670', safe ? '#68ffdb' : '#ff7254', 8)
    if (!reduced) {
      const shot = shotOf(s.rig!)
      const flight = shot ? Math.max(0, (f - 0.18) / 0.82) : f
      if (v3) {
        const hue = shot ? shots[shot][1] : '#ffbd56'
        c.save()
        for (let j = 1; j <= 7; j++) {
          const u = flight - j * 0.024
          if (u < 0) break
          c.globalAlpha = (8 - j) * 0.085
          dot(king.x + (axis.x - king.x) * u, king.y + (axis.y - king.y) * u, 22 - j * 2, hue)
        }
        c.restore()
      }
      at(
        king.x + (axis.x - king.x) * flight,
        king.y + (axis.y - king.y) * flight,
        () => shotSprite(s.rig!, flight),
        Math.atan2(axis.y - king.y, axis.x - king.x),
        Math.min(1, 0.28 + f * 4) * (v3 ? 1.52 : 1),
      )
    }
    return
  }
  if (!a.impact) {
    if (reduced || age >= 20) return
    at(axis.x, axis.y, () => {
      c.globalAlpha = 1 - age / 20
      dot(0, 0, 34 + age * 4.5, 'transparent', '#ff653d', 9)
    })
    return
  }
  if (age >= 24) return
  // Anchor the blast to contact, even as the rail pushes the head away.
  const hit = lens(a.impact.x, s.cy, a.impact.z)
  if (reduced) {
    dot(hit.x, hit.y, 53 * hit.k, 'transparent', '#ff693b', 7)
    return
  }
  const u = age / 24
  if (age < 8 && Math.hypot(hit.x - axis.x, hit.y - axis.y) > 50) {
    at(axis.x, axis.y, () => {
      c.globalAlpha = 1 - age / 8
      const dx = hit.x - axis.x,
        dy = hit.y - axis.y
      c.beginPath()
      c.moveTo(0, 0)
      for (let i = 1; i < 8; i++) c.lineTo((dx * i) / 8 + (i % 2 ? 15 : -15), (dy * i) / 8)
      c.lineTo(dx, dy)
      paint(undefined, '#f44329', 17)
      paint(undefined, '#fff6ac', 6)
    })
  }
  at(
    hit.x,
    hit.y,
    () => {
      const spread = 1 - (1 - u) ** 3
      c.globalAlpha = 1 - u
      dot(0, 0, 37 + spread * 128, 'transparent', '#ff462a', 14 * (1 - u))
      dot(0, 0, 43 + spread * 128, 'transparent', '#ffe079', 5)
      if (age >= 4) dot(0, 0, 28 + (age - 4) * 6, 'transparent', '#fff4b4', 8 * (1 - u))
      for (let i = 0; i < 12; i++) {
        const angle = ((i + 0.3) * TAU) / 12,
          d = (80 + 19 * (i % 4)) * spread + 25
        const x = Math.cos(angle) * d,
          y = Math.sin(angle) * d + 55 * u * u
        at(
          x,
          y,
          () => path('M-18 0L0 -6L39 0L0 6Z', i % 2 ? '#fff8bb' : '#ffac25', '#dc3722', 3),
          angle,
          1 - u * 0.65,
        )
        if (i % 2) twinkle(x * 1.22, y * 1.22, 13 * (1 - u), '#fff9c2')
      }
      if (age < 12) {
        c.globalAlpha = Math.min(1, (12 - age) / 6)
        const shape =
          'M-108 -18L-43 -31L-55 -93L-10 -48L24 -110L35 -44L98 -66L53 -9L115 23L44 31L50 93L7 53L-28 102L-31 43L-98 64L-52 8Z'
        at(
          0,
          0,
          () => {
            path(shape, '#ff5529', '#5e1b34', 6)
            at(0, 0, () => path(shape, '#ffca34'), 0, 0.81)
            at(0, 0, () => path(shape, '#fffbd5'), 0, 0.53)
          },
          0,
          0.65 + 0.35 * Math.sin((age * Math.PI) / 12),
        )
      }
    },
    0,
    hit.k * (v3 ? 1.32 : 1),
  )
}
function magicMarks(
  s: State,
  t: number,
  lens: (x: number, y: number, z: number) => { x: number; y: number; k: number },
  plan: boolean,
  reduced: boolean,
) {
  const r = s.rig!,
    e = r.event
  const atSlot = (i: number) => {
    const p = piece(s, i)
    return lens(p.x, p.y, p.z)
  }
  if (e?.special === 'pair') {
    // Only the physical box shows its number in transit. No answer on the result screen.
    const aiming = s.phase === 'roll'
    if (!aiming && !(s.latched && (s.phase === 'lift' || s.phase === 'carry'))) return
    const colors = ['#ff9994', '#86ffe1', '#ffde73', '#acbaff', '#f79aff', '#a9ef70', '#ffae6c']
    for (let i = 0; i < r.toys.length; i++) {
      if (!aiming && i !== s.pick) continue
      const num = boxNumber(r, i)
      if (num === undefined) continue
      const q = atSlot(i),
        tone = colors[(num - 1) % (v3 && e.stage >= 79 ? 1 : v3 && e.stage >= 67 ? 3 : 7)]
      at(
        q.x,
        q.y,
        () => {
          dot(0, 0, 23, tone, '#121132', 5)
          label(String(num), 0, 0, 35, '#141432')
        },
        0,
        plan ? 1 : q.k * (aiming ? 1.14 : 1.38),
      )
    }
  }
  if (s.decoyPop && s.phase === 'fall' && s.t < 40) {
    const q = lens(s.decoyPop.x, s.decoyPop.y, s.decoyPop.z)
    const u = s.t / 40
    at(
      q.x,
      q.y,
      () => {
        c.globalAlpha *= 1 - smooth((u - 0.46) / 0.54)
        if (!reduced) {
          const spread = 1 - (1 - u) ** 3
          dot(0, 0, 28 + spread * 94, 'transparent', '#d1aeff', 12 * (1 - u))
          for (let j = 0; j < 12; j++) {
            const a = (j * Math.PI) / 6,
              dist = spread * (j % 2 ? 119 : 90)
            const x = dist * Math.cos(a),
              y = dist * Math.sin(a) + u * u * 32
            dot(x, y, (1 - u) * 33, j % 2 ? '#aa69ed' : '#f3d3ff', '#662799', 3)
            twinkle(x * 1.37, y * 1.37, 15 * (1 - u), '#fff8ca')
          }
        }
        label('펑!', 0, -54 - 55 * u, 52, '#fff9be', '#632883', 10)
      },
      0,
      q.k,
    )
  }
  if (!e || s.phase !== 'roll') return
  if (s.strike) fightMarks(s, reduced, lens)
  const sparkle = reduced ? 1 : (1 + Math.sin(t * 4)) / 2
  if (e.trial) sealMark(s, t, plan, reduced, atSlot)
  if (e.trial?.carrier !== undefined) {
    const q = atSlot(e.trial.carrier)
    at(
      q.x,
      q.y,
      () => {
        const radius = plan ? 49 : r.giant === undefined ? 59 : 83
        dot(0, 0, radius, 'transparent', '#171430', 11)
        dot(0, 0, radius, 'transparent', '#84fff9', 6)
        at(
          0,
          -radius - 6,
          () => {
            path('M-31 -9L-17 -24H17L31 -9L0 26Z', '#39b1ff', '#131536', 7)
            path('M-30 -9L-17 -23H17L30 -9Z', '#a1fff7')
            path('M-13 -8H13L0 24Z', '#6af6ff')
            path('M-13 -9L0 -23L13 -9Z', '#fff8df')
            twinkle(26, -20, 10 + sparkle * 6)
          },
          0,
          v3 ? 1.25 : 1,
        )
      },
      0,
      q.k,
    )
  }
  if (e.wheel) {
    c.save()
    c.beginPath()
    for (let n = 0; n <= 64; n++) {
      const a = (n * Math.PI) / 32
      const x = 312 + 180 * Math.cos(a),
        z = -143 + 180 * Math.sin(a)
      const p = lens(x, mound(x, z) + 28, z)
      if (n === 0) c.moveTo(p.x, p.y)
      else c.lineTo(p.x, p.y)
    }
    c.setLineDash([21, 12])
    c.lineDashOffset = e.frozen || reduced || e.chill ? 0 : -s.ticks * 1.6 * r.speed
    c.strokeStyle = '#142243'
    c.lineWidth = 12
    c.stroke()
    c.strokeStyle = e.frozen || e.chill ? '#a0ffff' : '#ffcb70'
    c.lineWidth = 7
    c.stroke()
    c.restore()
  }
  if (e.gift) {
    const gift = e.gift,
      q = atSlot(gift.index),
      color = gifts[gift.id][3]
    at(
      q.x,
      q.y,
      () => {
        const radius = plan ? 49 : 56
        dot(0, 0, radius, 'transparent', '#19162e', 10)
        dot(0, 0, radius, 'transparent', color, 5)
        for (const d of [-1, 1]) twinkle(d * radius, -15, 7 + sparkle * 5, color)
        const y = -radius - 19 - (reduced ? 0 : sparkle * 6)
        rect(-52, y - 20, 104, 40, 12, '#132041', color, 4)
        label(['+60', '+5', '정지', '+80g', '봉인'][gift.id], 0, y, 28, color, '#101124', 3)
      },
      0,
      q.k,
    )
  }
  if (!e.shadows?.length) return
  if (!plan) {
    const mask = c.createRadialGradient(405, 914, 210, 405, 914, 550)
    mask.addColorStop(0, '#1c003300')
    mask.addColorStop(1, '#19093599')
    rect(44, 216, 722, 989, 0, mask)
    if (!reduced && s.crownIntro && s.ticks < crownTiming.end) {
      c.save()
      c.globalAlpha = Math.min(1, (crownTiming.end - s.ticks) / 32)
      rect(160, 612, 490, 70, 30, '#291644', '#c49dff', 6)
      label(
        v3 ? '셋 중 한 마리만 진짜야!' : '본체를 3번 뽑으면 구출!',
        405,
        648,
        38,
        '#ffe796',
        '#2d1146',
        6,
      )
      c.restore()
    }
  }
  for (const i of [...e.shadows, r.bossIndex ?? r.bonus!]) {
    if (s.decoyPop && i === s.pick) continue
    const q = atSlot(i),
      real = !v3 && i === r.bossIndex
    at(
      q.x,
      q.y,
      () => {
        if (real) oval(0, 54, 59, 13, '#0f0828f5', '#b292ff', 4)
        for (let j = 0; j < 4; j++) {
          const angle = j * Math.PI * 0.5 + t * 0.65
          twinkle(67 * Math.cos(angle), 58 * Math.sin(angle), 8, '#cc9bff')
        }
        if (real && !plan) {
          const shine = reduced ? 1 : 0.55 + 0.45 * sparkle
          for (const d of [-1, 1]) twinkle(d * 25, -16, 10 * shine, '#fff4a1')
        }
      },
      0,
      q.k * bossScale(r, i),
    )
  }
}
// Only telescope the crossbar. The physical contact point stays on the mount.
export function armorGripHeight(s: State, reduced: boolean) {
  const e = s.rig?.event
  if (e?.armor?.kind !== 'core' || e.chill || e.frozen || e.sealed) return 1
  const travel = reduced || !s.strike ? 1 : smooth((s.ticks - s.strike.since) / 8)
  return 0.55 + 0.45 * (exposed(s) ? travel : 1 - travel)
}
// World-space cues follow the same prize, contact points and animation clock as the claw.
function armorMarks(s: State, lens: typeof project, reduced: boolean, spatial = false, plan = false) {
  const r = s.rig!,
    a = r.event?.armor
  if (!a || s.phase === 'result') return
  const base = piece(s, r.bossIndex!),
    active = guarded(r),
    open = exposed(s)
  const shield = barrierState(s)
  if (shield) {
    const pos = lens(base.x, base.y, base.z)
    const radius = bossScale(r) * (plan ? 49 : r.giant === undefined ? 84 : 108)
    const strength = shield.power,
      pulse = reduced ? 0 : shield.flash
    at(
      pos.x,
      pos.y,
      () => {
        c.globalAlpha *= shield.fade
        const radiusNow =
          radius * (1 + 0.04 * pulse + (reduced || shield.left ? 0 : 0.24 * (1 - shield.fade)))
        if (!spatial) {
          const film = c.createRadialGradient(0, 0, 0, 0, 0, radiusNow)
          film.addColorStop(0, '#3194ff03')
          film.addColorStop(0.73, '#1484ff15')
          film.addColorStop(1, '#6dd9ff80')
          dot(0, 0, radiusNow, film)
        }
        // Keep the resistance gauge under the plush. A full HUD ring crosses
        // shoulder mounts even when their meshes are in front of the shield.
        const sector = Math.PI / 10
        for (let j = 0; j < 8; j++) {
          const start = Math.PI / 2 + (j - 4) * sector + 0.024
          const arc = sector - 0.048
          c.beginPath()
          c.arc(0, 0, radiusNow, start, start + arc)
          paint(undefined, '#091b46a8', 8)
          const filled = clamp(strength * 8 - j, 0, 1)
          if (filled) {
            c.beginPath()
            c.arc(0, 0, radiusNow, start, start + arc * filled)
            paint(undefined, pulse > 0.4 ? '#fff' : '#81ecff', 5)
          }
        }
        if (!plan)
          at(0, radiusNow * 0.66, () => {
            path('M0 -26 L25 -17 L22 6 Q18 22 0 31 Q-18 22 -22 6 L-25 -17 Z', '#1853ae', '#0d1e47', 10)
            path('M0 -26 L25 -17 L22 6 Q18 22 0 31 Q-18 22 -22 6 L-25 -17 Z', '#164eb3', '#adfbff', 4)
            path('M0 -18 L17 -12 L15 4 Q12 15 0 22Z', '#62dfff')
          })
      },
      0,
      pos.k,
    )
  }
  const tint = '#' + a.color.toString(16).padStart(6, '0')
  a.hp.forEach((hp, i) => {
    if (!hp) return
    const q = partPose(s, base, i),
      p = lens(q.x, q.y, q.z),
      hit = s.pull?.index === i && s.pull.damage ? s.pull : undefined
    const life = hit ? hit.age - snapAge : linkedBreak(s, i)
    const light = socketLight(s, i, reduced)
    if (!spatial && q.breakTime < 33)
      at(
        p.x,
        p.y,
        () => {
          c.globalAlpha *= 1 - smooth((q.breakTime - 20) / 13)
          path('M-34 -15L-18 -40L14 -34L35 -15L25 24L0 39L-32 22Z', tint, '#152540', 4)
          path('M-34 -15L-18 -40L14 -34L0 -4Z', '#ffffff80')
          path('M0 -4L35 -15L25 24L0 39Z', '#091b4680')
          path('M-32 22L0 -4L0 39Z', '#10234945')
          if (!active || !light.alpha) return
          c.globalAlpha *= light.alpha
          c.scale(1, armorGripHeight(s, reduced))
          const dark = '#101b31'
          path('M-24 -4L-21 -37H21L24 -4', undefined, dark, 10)
          rect(-34, -50, 68, 26, 5, dark)
          rect(-27, -46, 54, 18, 3, open ? '#76fff1' : '#ff803c')
          path('M-25 -45H25', undefined, '#f4ffff', 3)
          path(
            open ? 'M-19 -43L-12 -37L-19 -31M19 -43L12 -37L19 -31' : 'M-7 -43L7 -31M-7 -31L7 -43',
            undefined,
            dark,
            4,
          )
          if (open && !reduced && Math.abs(light.sweep) < 68)
            rect(light.sweep * 0.34 - 2, -44, 4, 14, 1, '#ffffff')
        },
        0,
        p.k,
      )
    if (life < 0 || life > 38) return
    const origin = hit?.anchor ?? socket(r, base, i),
      b = lens(origin.x, origin.y, origin.z)
    at(
      b.x,
      b.y,
      () => {
        c.globalAlpha *= Math.min(1, (38 - life) / 12)
        if (!reduced) {
          if (life < 15) dot(0, 0, 18 + life * 5, 'transparent', tint, 10 - life * 0.6)
          for (let j = 0; j < 16; j++) {
            const a = j * 2.4,
              d = (life + 3) * (1.7 + (j % 5) * 0.71)
            at(
              d * Math.cos(a),
              d * Math.sin(a) - life * 2 + life * life * 0.115,
              () => path('M-5 -10L6 -4L2 10L-5 4Z', j % 2 ? tint : '#fff4b8', '#29304e', 2),
              a + life * 0.21,
            )
          }
        }
        label('−' + (hit?.damage ?? 100), 0, -42 - (reduced ? 0 : life), 39, '#ffed91', '#11213f', 7)
      },
      0,
      b.k,
    )
  })
}
function exhibitMarks(s: State, lens: typeof project, reduced: boolean, plan = false, spatial = false) {
  const r = s.rig!,
    f = r.event!.exhibit!,
    i = r.bonus!,
    p = piece(s, i)
  const { id, cover, blocked, tick } = behavior(s)
  const q = lens(p.x, p.y, p.z)
  const progress = s.progress ?? f.progress
  const phase = reduced ? 0 : tick * 0.093
  const edge = '#102139',
    mint = '#70ffe1',
    gold = '#ffdc55',
    alert = '#ff815d',
    empty = 'transparent'
  const aim = s.phase === 'roll' || s.phase === 'ready'
  // Project each spray from the fixed rim, not from the rising toy.
  if (f.sand && !plan) {
    const { x, y, z } = f.sand
    const snow = f.item.medium === 'snow'
    if (!reduced) {
      const digging = s.phase === 'lift' && s.attempt === 'dig'
      const sinking = aim && !r.resumed && !f.progress
      const releasing = s.phase === 'lift' && f.progress === 1 && s.pick === i && s.latched
      const bursts = digging ? [12, 28, 39] : sinking ? [10, 28] : releasing ? [1] : []
      for (const onset of bursts) {
        const dt = (sinking ? s.ticks : s.t) - onset
        if (dt < 0 || dt >= 28) continue
        for (let j = 0; j < 18; j++) {
          const u = (dt - (j % 6)) / 22
          if (u < 0 || u >= 1) continue
          const angle = 0.14 + ((j * 2.4 + onset) % 2.88)
          const spread = 31 + u * (42 + 9 * (j % 6))
          const high = (sinking ? 22 : 44) + (j % 4) * 11
          const grain = lens(
            x + spread * Math.cos(angle),
            y - 4 * u * (1 - u) * high,
            z + 32 + spread * 0.62 * Math.sin(angle),
          )
          const radius = (4 + (j % 4)) * (1 - u * u)
          dot(
            grain.x,
            grain.y,
            radius,
            snow ? (j % 2 ? '#cff5ff' : '#ffffff') : j % 2 ? '#ffd177' : '#fff1ac',
            snow ? '#689ec8' : '#b96a31',
            1.6,
          )
        }
      }
    }
  }
  const age =
    s.phase === 'close' ? s.t : s.phase === 'lift' ? 21 + s.t : s.phase === 'fall' ? 65 + s.t : 0
  const pulse = reduced ? 0 : Math.cos(phase)
  const labelAt = (name: string, y: number, fill: string) => {
    const w = 30 + name.length * (v3 ? 30 : 25),
      x = Math.max(65 + w / 2, Math.min(745 - w / 2, q.x))
    const half = v3 ? 24 : 20
    rect(x - w / 2, y - half, w, 2 * half, 16, edge, fill, 4)
    label(name, x, y + 1, v3 ? 30 : 26, fill)
  }
  c.save()
  c.lineCap = 'round'
  if (fixture(id)) {
    if (id === 'bridge') {
      if (plan || !spatial) {
        for (const d of [-1, 1]) {
          const x = bridge.x + d * railOffset(f.item),
            u = lens(x, 855, -375),
            v = lens(x, 855, 98)
          const line = 'M' + u.x + ' ' + u.y + 'L' + v.x + ' ' + v.y
          path(line, undefined, edge, 28)
          path(line, undefined, '#b3dbea', 19)
          dot(v.x, v.y, 13, gold, edge, 4)
        }
        at(
          q.x,
          q.y,
          () => {
            rect(-114, -40, 228, 80, 9, '#f39a3a', edge, 6)
            rect(-9, -40, 18, 80, 2, gold)
            rect(-114, -8, 228, 16, 2, gold)
          },
          (-progress * Math.PI) / 2,
          plan ? 1 : q.k,
        )
      }
      if (!plan && aim) {
        const foot = lens(bridge.x, 1109, bridge.z)
        for (const d of [-1, 1])
          at(
            foot.x + d * 45,
            foot.y,
            () => path('M-10 -12L9 0L-10 12', undefined, mint, 8),
            d === 1 ? Math.PI : 0,
          )
        label('출구', foot.x, foot.y, 25, mint, edge, 6)
      }
    } else if (plan || !spatial) {
      const lip = lens(ledge.edge, 885, ledge.z)
      rect(lip.x - 410, lip.y + (plan ? -65 : 0), 410, 136, 9, '#274768', edge, 6)
      rect(lip.x - 20, lip.y + (plan ? -65 : 0), 20, 136, 4, gold)
      at(q.x, q.y, () => wrappedToy(r.toys[i]), p.a, plan ? 0.6 : 1)
    }
    if (aim) {
      if (!plan) {
        labelAt(id === 'bridge' ? Math.round(progress * 90) + '도 회전' : '출구로 밀기', q.y - 119, mint)
        if (id === 'cliff')
          for (let j = 0; j < 3; j++)
            at(
              547 + 33 * j + 4 * pulse,
              887 + 14 * j,
              () => path('M-9 -15L7 0L-9 15', undefined, gold, 9),
              0.48,
            )
      }
    }
  } else if (id === 'chameleon') {
    // The tell is brief. Neither view gives the disguised toy a permanent marker.
    if (aim) {
      const tongue =
        f.mimic !== undefined
          ? tongueAt(s.ticks, f.item)
          : reduced
            ? 1
            : Math.max(0, Math.sin(tick * 0.066)) ** 6
      if (tongue > 0.02)
        at(
          q.x,
          q.y + 9,
          () => {
            const reach = reduced ? 55 : 74 * tongue
            if (reduced) c.globalAlpha *= tongue
            c.scale(q.x > 405 ? 1 : -1, 1)
            const d = 'M0 0q-' + reach * 0.4 + ' 19 -' + reach + ' 4'
            path(d, undefined, edge, 10)
            path(d, undefined, '#ff779b', 6)
            dot(-reach, 4, 6, '#ff8ab0', edge, 2)
            dot(-reach + 1, 2, 2, cream)
          },
          p.a,
          plan ? 0.68 : q.k,
        )
    }
  } else if (aim) {
    const color = blocked ? alert : mint
    const size = plan ? 0.55 : q.k
    const radius = (id === 'puffer' ? 78 + cover * (v3 ? 56 : 37) : 75) * size
    if (v3 && (id === 'puffer' || id === 'hedgehog' || id === 'ghost')) {
      const shade = blocked ? (id === 'ghost' ? '#c89aff' : '#ff7547') : mint
      const orbit = radius + (plan ? 6 : 12)
      at(q.x, q.y, () => {
        for (let j = 0; j < 4; j++) {
          const a = (j * Math.PI) / 2
          c.beginPath()
          c.arc(0, 0, orbit, a + 0.23, a + Math.PI / 2 - 0.23)
          paint(undefined, edge, plan ? 7 : 11)
          paint(undefined, shade, plan ? 4 : 6)
        }
        if (!blocked && !plan) {
          for (const side of [-1, 1]) twinkle(orbit * side, 0, 14 + pulse * 4, '#efffff')
        }
      })
    }
    at(q.x, q.y, () => {
      for (let j = 0; j < 4; j++) {
        at(
          0,
          0,
          () => {
            const d = 'M' + (radius - 6) + ' -14Q' + (radius + 5) + ' 0 ' + (radius - 6) + ' 14'
            path(d, undefined, edge, 11)
            path(d, undefined, color, 6)
          },
          (j * Math.PI) / 2,
        )
      }
    })
    if (!plan) {
      if (id === 'water') {
        for (let k = 0; k < 22; k++) {
          const y = 1040 - ((k * 71 + phase * 9) % 316),
            x = 106 + ((k * 101) % 590) + 9 * Math.cos(k + phase * 0.34)
          dot(x, y, 5 + 3 * (k % 4), '#b1f4ff55', '#a8f9ff', 2.5)
        }
        if (!spatial) rect(67, 709, 670, 425, 10, '#0fb1ff36', '#68f5ff', 4)
        for (let k = 0; k < 3; k++)
          oval(q.x, q.y + 47, 48 + 17 * k + 3 * Math.sin(phase * 0.21), 8 + 5 * k, empty, '#a4fbffaa', 3)
        if (!v3 && f.slow) {
          const dir = Math.cos(tick * 0.02) > 0 ? 1 : -1
          for (let k = 0; k < 2; k++)
            at(
              q.x + dir * (94 + 23 * k + pulse * 4),
              q.y - 10,
              () => path('M-8 -12L6 0L-8 12', undefined, mint, 6),
              dir === 1 ? 0 : Math.PI,
            )
        }
      } else if (id === 'sand') {
        if (!f.sand && !progress) {
          oval(q.x, q.y + 26, 84 * q.k, 23 * q.k, '#ecac51', '#ffdb96', 4)
          for (let k = 0; k < 15; k++)
            dot(q.x - 64 + k * 9, q.y + 17 + 6 * Math.cos(k), 4 + (k % 4), '#ffd480')
        }
        labelAt(progress === 1 ? '몸통 잡기' : '머리 잡기', q.y - 92, gold)
      } else if (id === 'slime') {
        labelAt('짧게 누르기', q.y - 91, mint)
      } else {
        if (id === 'ghost' || id === 'hedgehog' || id === 'puffer') {
          if (blocked)
            for (let k = 0; k < 8; k++)
              at(
                q.x,
                q.y,
                () => {
                  if (id === 'ghost') dot(radius + 14, 0, 11 + 3 * pulse, '#ccafff', edge, 4)
                  else
                    at(radius + 7, 0, () => {
                      path('M-6 -11L24 0L-6 11Z', alert, edge, 4)
                      path('M-3 -6L15 0L-3 0Z', '#ffeb89')
                    })
                },
                (k * TAU) / 8 + phase * 0.05,
              )
          labelAt(
            blocked ? (id === 'ghost' ? '투명' : id === 'puffer' ? '팽창' : '가시') : '지금!',
            q.y - radius - (blocked ? 59 : 40),
            color,
          )
        }
      }
    }
  }
  if (
    id !== 'slime' &&
    !f.sand &&
    !plan &&
    age > 6 &&
    age < 57 &&
    !reduced &&
    s.attempt &&
    s.attempt !== 'miss'
  ) {
    const k = (age - 6) / 51
    c.globalAlpha = Math.sin(Math.PI * k)
    const bits = id === 'sand' ? '#ffc152' : id === 'ghost' ? '#baa4ff' : blocked ? alert : gold
    for (let j = 0; j < 16; j++) {
      const a = (j * TAU) / 16,
        h = 48 + (j % 5) * 13
      const x = q.x + Math.cos(a) * (45 + 136 * k),
        y = q.y + Math.sin(a) * 42 - 4 * k * (1 - k) * h + 66 * k * k
      if (j % 3 === 0) twinkle(x, y, 17, bits)
      else dot(x, y, 6 + (j % 5), bits, '#fff1cc', 1.6)
    }
  }
  c.restore()
}
export function overheadPile(s: State) {
  const r = s.rig!
  if (fixture(r.event?.exhibit?.item.id)) return []
  const pile = r.toys.map((_, i) => ({ i, p: piece(s, i), opacity: 1 })).sort((a, b) => b.p.y - a.p.y)
  const hidden = !!r.event?.shadows?.length || r.event?.exhibit?.item.id === 'chameleon'
  const goal = hidden ? undefined : objectiveSlot(r)
  for (const [i, top] of pile.entries()) {
    for (let k = 0; k < i; k++) {
      const base = pile[k]
      if (Math.hypot(base.p.x - top.p.x, base.p.z - top.p.z) > 65) continue
      if (
        base.i === goal ||
        base.i === r.cover ||
        base.i === r.event?.trial?.carrier ||
        r.buried?.includes(base.i) ||
        r.covers?.includes(base.i) ||
        Math.hypot(base.p.x - top.p.x, base.p.z - top.p.z) < 43
      ) {
        top.opacity = 0.48
        break
      }
    }
  }
  return pile
}
function planView(s: State, t: number, reduced: boolean) {
  const r = s.rig!,
    edge = '#081629',
    mint = '#74ffea'
  const pose = cabinetPose(s)
  const rotating = !!r.event?.motion && r.event.motion !== 'attack' && r.event.motion !== 'tilt'
  const y = (z: number) => (!rotating && r.wide ? z * 0.9 : z) + 905
  rect(53, 504, 704, 520, 32, edge, '#6589a5', 6)
  rect(63, 514, 684, 500, 25, grad(514, 1014, ['#16324d', '#214565']), mint, 3)
  for (let x = 105; x <= 705; x += 60) path('M' + x + ' 522v484', undefined, '#9adcff24', 2)
  for (let j = 0; j < 8; j++) path('M72 ' + (545 + j * 60) + 'h666', undefined, '#9adcff24', 2)
  if (rotating) {
    c.save()
    c.translate(405, 764)
    c.rotate(-pose.yaw)
    c.scale(0.59, 0.59)
    c.translate(-405, -777)
    rect(65, 533, 680, 487, 24, '#102944', mint, 5)
  }
  rect(546, y(-95), 194, 195, 18, edge, '#f69b48', 7)
  at(642, 917, () => label('출구', 0, 0, rotating ? 42 : 31, '#ffca83'), rotating ? pose.yaw : 0)
  const feature = r.event?.exhibit?.item.id
  const mark =
    feature === 'chameleon' || fixture(feature) ? undefined : r.reinforcement ? r.cover : objectiveSlot(r)
  const attack = actionPose(s, reduced)
  if (attack && mark !== undefined) {
    const p = piece(s, mark)
    c.save()
    c.globalAlpha = 0.85 * attack.charge
    for (const d of [-1, 1]) {
      const x = 405 + 324 * d
      dot(x, 758, 15, edge, attack.color, 5)
      if (attack.kind === 'alien') {
        c.setLineDash([11, 12])
        c.lineDashOffset = reduced ? 0 : -attack.age * 1.4
        path('M' + p.x + ' ' + y(p.z) + 'L' + x + ' 758', undefined, attack.color, 4)
        c.setLineDash([])
      }
    }
    c.restore()
  }
  for (let i = 0; i < r.toys.length; i++) {
    const p = piece(s, i)
    if (fixture(feature)) continue
    if (attack && r.heights?.[i])
      dot(p.x, y(p.z), 35 + r.heights[i] * 0.18, 'transparent', attack.color, 3)
  }
  // Draw the physical pile from bottom to top. Keep the target and stacked
  // prizes visible through a translucent layer only where they still overlap.
  const layers = overheadPile(s)
  for (const { i, p, opacity } of layers) {
    c.save()
    c.globalAlpha *= opacity
    if (r.order === 'species' && mark !== undefined && i !== mark && r.toys[mark] === r.toys[i])
      dot(p.x, y(p.z), 45, 'transparent', mint, 6)
    const visual = visualSlot(s, i)
    at(
      p.x,
      y(p.z),
      () => wrappedToy(r.toys[visual], r.boxed?.[visual], r.forms?.[visual]),
      0,
      canvasSize(r, visual, true),
    )
    c.restore()
  }
  if (mark !== undefined) {
    const p = piece(s, mark)
    if (mark === r.bossIndex) {
      if (r.slick && r.cover !== undefined) {
        const top = piece(s, r.cover)
        dot(top.x, y(top.z), 51, 'transparent', edge, 11)
        dot(top.x, y(top.z), 51, 'transparent', mint, 6)
      } else if (!guarded(r) && r.event?.trial?.carrier === undefined && !r.event?.shadows?.length)
        royalFocus(p.x, y(p.z), 0.56, t, s, reduced, true)
    } else
      at(p.x, y(p.z), () => {
        dot(0, 0, 46, 'transparent', edge, 11)
        dot(
          0,
          0,
          46,
          'transparent',
          r.reinforcement ? '#ff404f' : r.target !== undefined || r.order ? mint : '#ffda57',
          6,
        )
        if (r.reinforcement) {
          dot(0, -49, 21, '#db1638', edge, 4)
          label('!', 0, -48, 35, cream)
        }
        if (r.target === undefined && !r.order) star(0, -48, 20, 0, edge)
      })
  }
  for (const b of s.balls ?? []) {
    dot(b.x, y(b.z), b.radius, '#f45b3d', edge, 5)
    dot(b.x, y(b.z), b.radius * 0.6, edge)
    rect(b.x - 15, y(b.z) - 4, 30, 8, 3, cream)
  }
  armorMarks(s, (x, _y, z) => ({ x, y: y(z), k: 1 }), reduced, false, true)
  if (feature) exhibitMarks(s, (x, _y, z) => ({ x, y: y(z), k: 1 }), reduced, true)
  magicMarks(s, t, (x, _y, z) => ({ x, y: y(z), k: 1 }), true, reduced)
  // This view exposes the depth rail only. The claw's lateral
  // coordinate, contact grade and capture radius stay off this screen.
  if (rotating) c.restore()
  const depth = rotating
    ? 764 + 0.59 * ((s.cz + 128) * Math.cos(pose.yaw) - (s.cx - 405) * Math.sin(pose.yaw))
    : y(s.cz)
  rect(67, depth - 12, 676, 24, 4, '#65ffe92b')
  path('M72 ' + depth + 'H738', undefined, edge, 8)
  path('M72 ' + depth + 'H738', undefined, mint, 3)
  for (const dir of [-1, 1]) {
    at(405 + 332 * dir, depth, () => path('M-25 -20L6 0L-25 20Z', mint, edge, 5), dir === 1 ? Math.PI : 0)
  }
  label('↑ 안쪽', 405, 477, 29, cream, edge, 8)
  label('↓ 앞쪽', 405, 1060, 32, cream, edge, 9)
}

const blockerIcon = () => {
  dot(0, 0, 43, '#ee5133', ink, 4)
  for (const d of [-1, 1]) path('M-39 ' + d * 12 + 'h78', undefined, '#ffc859', 7)
  dot(0, 0, 17, '#182c4a')
  rect(-10, -3, 20, 6, 2, cream)
}
export function freight(
  ctx: Ctx,
  s: State,
  time: number,
  skin: number,
  reduced: boolean,
  evolved: boolean[],
  celebrate = false,
  spatial = false,
  camera: {
    dx: number
    dy: number
    projectBox?: typeof project
    iris?: (side: number) => { x: number; y: number }
  } = { dx: 0, dy: 0 },
  overhead = false,
) {
  const r = s.rig!,
    w = ctx.canvas.width,
    h = ctx.canvas.height,
    t = reduced ? 0 : time
  const key = (r.theme?.no ?? 0) * 10 + r.district
  if (!night || night.width !== w || nightIndex !== key) {
    nightIndex = key
    night = layer(w / W, () => station(r.district, r.theme))
  }
  start(ctx)
  c.clearRect(0, 0, w, h)
  c.drawImage(night, 0, 0, w, h)
  c.save()
  c.scale(w / W, h / H)
  windowClip()
  const idle = s.phase === 'ready',
    live = idle || s.phase === 'roll' || s.phase === 'down',
    won = s.outcome === 'escape'
  const y = layouts[s.i].y
  if (r.toys.length) {
    const { dx, dy } = camera
    const pose = cabinetPose(s)
    const feature = r.event?.exhibit?.item.id
    const moving = !!(r.event?.motion || r.event?.action || feature === 'bridge')
    const attack = actionPose(s, reduced)
    const pull = !spatial ? bossTug(s, reduced) : undefined
    const lens = (x: number, y: number, z: number) => {
      if (!moving) return project(x, y, z, dx, dy)
      const world = cabinetPoint(pose, x, y, z)
      const q = project(world.x, world.y, world.z, dx, dy)
      q.k *= pose.scale
      return q
    }
    const crane = lens(s.cx, s.cy, s.cz)
    if (spatial) {
      c.clearRect(0, 0, W, H)
      if (!idle && s.phase !== 'roll') {
        armorMarks(s, camera.projectBox ?? lens, reduced, true)
        if (feature) exhibitMarks(s, camera.projectBox ?? lens, reduced, false, true)
        if (r.event?.special === 'pair' && s.latched)
          magicMarks(s, t, camera.projectBox ?? lens, false, reduced)
        c.restore()
        return
      }
    } else {
      const renderToy = (i: number) => {
        const visual = visualSlot(s, i)
        if (feature === 'slime' && i === r.bonus && (s.phase === 'roll' || i === s.pick)) {
          const flow = slimeFlow(s, reduced)
          c.translate(0, flow.sink)
          c.scale(flow.width, flow.height)
        }
        wrappedToy(r.toys[visual], r.boxed?.[visual], r.forms?.[visual])
      }
      const order = r.toys
        .map((id, i) => {
          const p = piece(s, i)
          return { id, i, ...p, depth: moving ? cabinetPoint(pose, p.x, p.y, p.z).z : p.z }
        })
        .sort((a, b) => a.depth - b.depth)
      if (moving) {
        const frame = (x: number, z: number, side: number, depth: number) => {
          const top = lens(x, 243, z),
            base = lens(x, 1160, z),
            end = lens(side, 243, depth)
          path(
            'M' + base.x + ' ' + base.y + 'L' + top.x + ' ' + top.y + 'L' + end.x + ' ' + end.y,
            undefined,
            '#71fff0aa',
            6,
          )
        }
        for (const d of [-1, 1]) {
          const x = 405 + 374 * d,
            z = -128 + 289 * d
          frame(x, z, 810 - x, z)
          frame(810 - x, z, 810 - x, -256 - z)
        }
      }
      const bank = r.event?.exhibit?.item.medium
      const movingPick =
        !bank || (s.attempt !== 'dig' && s.pick === r.bonus && r.event?.exhibit?.progress === 1)
      if (bank) {
        for (let z = -385; z < 95; z += 26)
          for (let x = 65; x < 742; x += 45) {
            const q = lens(x, driftSurface(x, z) + 25, z)
            oval(q.x, q.y, 53 * q.k, 27 * q.k, bank === 'snow' ? '#b9e2ff' : '#e2ab53')
          }
      } else if (!fixture(feature))
        for (let j = 0; j < 50; j++) {
          const x = 96 + ((j * 151.23) % 612),
            z = -340 + ((j * 97.35) % 405),
            q = lens(x, mound(x, z) + 113, z)
          oval(q.x, q.y, 74, 57, j % 2 ? '#364f68' : '#26394e')
        }
      for (const p of order) {
        if (fixture(feature)) continue
        if (movingPick && p.i === s.pick && ['lift', 'carry', 'fall'].includes(s.phase)) continue
        const q = lens(p.x, p.y, p.z)
        if (!bank) oval(q.x, q.y + 46 * q.k, 59 * q.k, 12, '#07152294')
        if (bank) {
          const edge = lens(p.x, driftSurface(p.x, p.z) + 12, p.z)
          c.save()
          c.beginPath()
          c.rect(0, 0, 810, edge.y)
          c.clip()
        }
        at(
          q.x,
          q.y,
          () => {
            if (attack && p.i === r.bossIndex)
              c.scale(1 + attack.swell + attack.squash, 1 + attack.swell - attack.squash)
            if (feature && p.i === r.bonus) {
              const { cover } = behavior(s)
              if (feature === 'puffer') c.scale(1 + cover * pufferGrowth, 1 + cover * pufferGrowth)
              if (feature === 'ghost') c.globalAlpha = 1 - cover * 0.82
              if (feature === 'hedgehog') c.rotate(cover * Math.PI)
              if (feature === 'chameleon' && r.event?.exhibit?.mimic === undefined)
                c.filter = 'hue-rotate(' + Math.round(cover * 150) + 'deg)'
            }
            renderToy(p.i)
          },
          p.a + (p.i === r.bossIndex ? (pull?.roll ?? -(attack?.roll ?? 0)) : 0),
          q.k * canvasSize(r, visualSlot(s, p.i)),
        )
        if (bank) c.restore()
      }
      for (const g of s.balls ?? []) {
        const q = lens(g.x, g.y, g.z)
        if (r.patrol && s.phase === 'roll' && g === s.balls?.[0]) {
          const rail = lens(g.x, 264, g.z)
          path('M' + rail.x + ' ' + rail.y + 'L' + q.x + ' ' + q.y, undefined, '#9cbbce', 4)
        }
        at(q.x, q.y, blockerIcon, g.a, (q.k * g.radius) / 43)
      }
      if (movingPick && !fixture(feature) && ['lift', 'carry', 'fall'].includes(s.phase)) {
        const q = lens(s.p.x, s.p.y, s.pz)
        at(q.x, q.y, () => renderToy(s.pick), s.p.a, q.k * canvasSize(r, visualSlot(s, s.pick)))
      }
      if (moving)
        at(
          crane.x,
          crane.y,
          () => {
            c.translate(0, -s.cy)
            claw(0, s.cy, s.grip, 0, r.paint, openingExtra(s))
          },
          pose.tilt,
          crane.k,
        )
      else claw(crane.x, crane.y, s.grip, 0, r.paint, openingExtra(s))
      if (moving) {
        const chute = lens(640, 1117, 109)
        at(
          chute.x,
          chute.y,
          () => {
            rect(-96, -75, 192, 150, 14, '#e4782d', '#1b2639', 7)
            rect(-102, -80, 204, 23, 7, '#ffbf62', '#1b2639', 5)
          },
          pose.tilt,
          chute.k,
        )
      } else {
        rect(543, 1040, 220, 163, 14, '#e4782d', '#1b2639', 7)
        rect(535, 1029, 232, 26, 7, '#ffbf62', '#1b2639', 5)
      }
    }
    if (overhead && s.phase === 'roll') {
      rect(44, 216, 722, 989, 23, '#091931')
      planView(s, t, reduced)
      c.restore()
      return
    }
    if (feature) exhibitMarks(s, lens, reduced, false, spatial)
    if (feature !== 'bridge' && !(s.phase === 'roll' && (r.kit?.coin || r.kit?.parts))) {
      const exit = moving ? lens(640, 1110, 128) : { x: 654, y: 1123, k: 1 }
      label('EXIT', exit.x, exit.y, 39 * exit.k, cream, ink, 5)
    }
    if (attack) impulseMarks(s, lens, attack, reduced, spatial ? camera.iris : undefined)
    if (r.event?.motion === 'attack') pullMarks(s, lens, reduced, spatial)
    magicMarks(s, t, lens, false, reduced)
    compareJaws(s, lens, spatial, reduced)
    fittings(s, crane.x, crane.y, crane.k, t, spatial)
    const mark = feature ? undefined : r.reinforcement ? r.cover : objectiveSlot(r)
    for (const [i, id] of r.toys.entries()) {
      if (
        r.event?.shadows?.includes(i) ||
        (v3 && r.event?.shadows?.length && i === (r.bossIndex ?? r.bonus))
      )
        continue
      if (fixture(feature) || feature === 'chameleon') continue
      if (i !== r.bossIndex && i !== mark && (!evolved[id] || r.target !== undefined)) continue
      const p = piece(s, i),
        q = lens(p.x, p.y, p.z)
      if (q.y < 1140) {
        if (i === r.bossIndex) {
          if (!spatial && r.event?.trial?.carrier === undefined && !r.event?.shadows?.length)
            at(
              q.x,
              q.y -
                (bossScale(r) *
                  (r.cover !== undefined ? 40 : r.boxed?.[i] ? 56 : i === r.giant ? 108 : 77) +
                  crownLift(s, reduced)) *
                  q.k,
              crownSeal,
              0,
              q.k * crownScale(s, reduced),
            )
        }
        if (i !== mark) twinkle(q.x + 36 * q.k, q.y - 44 * q.k, 12, '#92ffea')
        else if (!live) star(q.x + 39 * q.k, q.y - 43 * q.k, 22, 0.12)
      }
    }
    if (live) {
      if (r.belt) {
        const stop = r.event?.chill || r.event?.frozen || (r.brake && s.phase === 'down')
        rect(90, 1080, 392, 37, 14, '#0a1a32', '#7593a8', 4)
        for (let j = 0; j < 9; j++) {
          const x = 108 + j * 39 + (reduced || stop ? 0 : 15 * Math.sin(s.ticks * 0.0475 * r.speed))
          at(x, 1099, () => path('M-5 -8L5 0L-5 8', undefined, stop ? '#63ffec' : '#ffcb65', 6))
        }
      }
      if (r.parcel !== undefined) {
        const safe = piece(s, r.parcel)
        const q = lens(safe.x, safe.y, safe.z)
        const shade = '#ffe77a'
        at(
          q.x,
          q.y,
          () => {
            rect(-57, -55, 114, 110, 12, 'transparent', ink, 10)
            rect(-57, -55, 114, 110, 12, 'transparent', shade, 5)
            rect(-36, -88, 72, 32, 10, ink, shade, 4)
            label('+1', 0, -71, 26, shade)
          },
          0,
          q.k,
        )
      }
      if (mark !== undefined) {
        const target = piece(s, mark)
        const icon = lens(target.x, target.y, target.z)
        if (mark === r.bossIndex) {
          if (r.slick && r.cover !== undefined) {
            const q = piece(s, r.cover),
              above = lens(q.x, q.y, q.z)
            prizeMarker(above.x, above.y, above.k, r.boxed?.[r.cover] ? '위 상자' : '위 인형', t)
          } else if (!guarded(r) && r.event?.trial?.carrier === undefined && !r.event?.shadows?.length)
            royalFocus(icon.x, icon.y, icon.k, t, s, reduced)
        } else {
          if (r.order === 'species')
            for (const [j, id] of r.toys.entries()) {
              if (j === mark || id !== r.toys[mark]) continue
              const w = piece(s, j),
                screen = lens(w.x, w.y, w.z)
              dot(screen.x, screen.y, 52 * screen.k, 'transparent', '#081629', 9)
              dot(screen.x, screen.y, 52 * screen.k, 'transparent', '#74ffea', 5)
            }
          if (r.reinforcement && !r.resumed && s.ticks < 56) {
            const age = s.ticks - 39,
              base = piece(s, r.bonus!),
              b = lens(base.x, base.y - 58, base.z)
            if (age >= 0 && !reduced)
              at(
                b.x,
                b.y,
                () => {
                  c.globalAlpha *= 1 - age / 17
                  oval(0, 0, 52 + age * 5, 16 + age, 'transparent', '#ff3044', 10)
                  for (const side of [-1, 1])
                    for (let j = 0; j < 4; j++) {
                      twinkle(
                        side * (36 + age * (4 + j)),
                        age * (age * 0.32 - 5 - j * 1.8),
                        10 + j * 2,
                        j % 2 ? '#ffcc82' : '#ff263d',
                      )
                    }
                },
                0,
                b.k,
              )
            if (age < 0)
              at(
                b.x,
                b.y,
                () => {
                  const radius = 76 + (reduced ? 0 : 12 * Math.sin(age * 0.31))
                  oval(0, 0, radius, 22, 'transparent', '#38263e', 10)
                  oval(0, 0, radius, 22, '#ff183850', '#ff3048', 8)
                  if (!reduced)
                    for (const d of [-1, 1]) {
                      const dy = icon.y - b.y - 42
                      path('M' + d * 48 + ' ' + dy + 'l0 -54', undefined, '#ff4052', 6)
                    }
                },
                0,
                b.k,
              )
          } else
            prizeMarker(
              icon.x,
              icon.y,
              icon.k,
              r.reinforcement ? '제거' : '목표',
              t,
              r.target === undefined && !r.order,
            )
        }
        if (r.kit?.twin && mark !== r.bossIndex)
          for (const d of [-1, 1])
            star(icon.x + d * 57, icon.y - 60 + Math.sin(t * 4) * 6, 20, 0, '#423645')
      }
      // Front sight is an X plumb line, not a contact point that
      // snaps to a nearby toy's Y and gives away the correct depth.
      const color = s.jam ? '#ff7158' : '#fff6db'
      const end = moving ? lens(s.cx, 1120, s.cz) : { x: crane.x, y: 1120 }
      const axis =
        'M' +
        (crane.x - 60 * crane.k * Math.sin(pose.tilt)) +
        ' ' +
        (crane.y + 60 * crane.k * Math.cos(pose.tilt)) +
        'L' +
        end.x +
        ' ' +
        end.y
      c.setLineDash([13, 12])
      c.lineDashOffset = -t * 29
      path(axis, undefined, '#0b183cbb', 7)
      path(axis, undefined, color, 3.5)
      c.setLineDash([])
      c.lineDashOffset = 0
      at(end.x, end.y, () => path('M-16 12L0 -7L16 12Z', color, '#0b183c', 4))
    }
    // Paint the removed balls from the previous layout. They never block the new claw.
    if (s.cleanup?.length && !reduced && s.phase === 'roll' && s.ticks < 111) {
      const list = s.cleanup
      list.forEach((g, i) => {
        const q = lens(g.x, g.y, g.z)
        const age = s.ticks - (28 * i) / Math.max(1, list.length - 1)
        if (age >= 80) return
        const u = Math.max(0, Math.min(1, (age - 19) / 34))
        if (u < 1) {
          const x = q.x + (97 - q.x) * u * u
          const y = q.y + (1135 - q.y) * u * u - 96 * Math.sin(u * Math.PI)
          const size = q.k * g.radius * (1 - u * 0.85)
          dot(x, y, size + 7, '#89ffce36', '#86ffda', 4)
          at(x, y, blockerIcon, g.a - u * 5, size / 43)
        } else {
          const k = (age - 53) / 27
          c.save()
          c.globalAlpha = 1 - k * k
          twinkle(97, 1090, 30 * (1 - k), '#a4ffdf')
          at(q.x, q.y - 36 * k, () => path('M-22 0 L-5 15 L24 -19', undefined, '#092335', 15))
          at(q.x, q.y - 36 * k, () => path('M-22 0 L-5 15 L24 -19', undefined, '#8affc9', 9))
          c.restore()
        }
      })
    }
    armorMarks(s, spatial ? (camera.projectBox ?? lens) : lens, reduced, spatial)
    if (celebrate) success(t)
    c.restore()
    return
  }
  if (spatial) {
    c.clearRect(0, 0, W, H)
    if (live) {
      const color = s.hit.kind === 'deep' ? '#65ffc3' : s.hit.kind === 'shallow' ? '#ffb342' : '#fff9e4'
      c.setLineDash([10, 12])
      c.lineDashOffset = -t * 26
      path('M' + s.cx + ' ' + (s.cy + 58) + 'V' + (y - 64), undefined, '#fffad6bd', 4)
      dot(s.cx, y, 60, 'transparent', '#11243d', 11)
      dot(s.cx, y, 60, 'transparent', color, 6)
      c.setLineDash([])
      c.lineDashOffset = 0
      if (s.hit.kind === 'deep') {
        dot(s.cx, y - 114, 24, color, ink, 4)
        path('M' + (s.cx - 12) + ' ' + (y - 114) + 'l9 9 16 -19', undefined, ink, 6)
      }
    }
    if (!r.toys.length) {
      if (idle) label('나!', 174, 794 + Math.sin(t * 4) * 5, 40, cream, ink, 7)
      at(
        s.p.x,
        s.p.y,
        () => {
          if (r.gear === 0) path('M-55 6v19q0 25 -20 25t-20 -25V6', undefined, '#ff7145', 14)
          if (r.gear === 1) for (const d of [-1, 1]) dot(d * 35, 60, 13, '#66f7db', ink, 4)
          if (r.gear === 2) path('M-50 42l-39 6 24 10 -25 10 30 12', undefined, '#ffb648', 9)
        },
        s.p.a,
      )
    }
    label('EXIT', 658, 1122, 38, cream, ink, 5)
    if (celebrate) success(t)
    c.restore()
    return
  }
  for (let j = 0; j < 8; j++) twinkle(89 + j * 87, 480 + ((j * 139) % 367), 6 + Math.cos(t * 3 + j) * 4)
  if (live) target(s.cx, y, s.hit.kind, t, s.hit.kind === 'miss')
  {
    if (s.p.y > 980) oval(s.p.x, 1161, 78, 16, '#12203288')
    bunny(
      s.p,
      skin,
      t,
      idle ? 'idle' : won || s.phase === 'carry' ? 'happy' : s.phase === 'roll' ? 'spin' : 'nervous',
      reduced,
    )
    at(
      s.p.x,
      s.p.y,
      () => {
        for (const d of [-1, 1]) {
          oval(d * 24, -42, 24, 16, '#ffa435', '#452e32', 4)
          oval(d * 24, -43, 17, 10, '#325574')
          oval(d * 24 - 6, -46, 5, 3, cream)
        }
        if (r.gear === 0) path('M-59 -6v29q0 30 -25 30t-25 -30V-6', undefined, '#ff7145', 16)
        if (r.gear === 1) for (const d of [-1, 1]) dot(d * 38, 67, 15, '#66f7db', ink, 5)
        if (r.gear === 2) path('M-50 52l-39 6 24 10 -25 10 30 12', undefined, '#ffb648', 9)
      },
      s.p.a,
    )
    if (idle) {
      label('나!', 178, 798 + Math.sin(t * 4) * 7, 40, cream, ink, 7)
    }
  }
  if (live && s.hit.kind !== 'miss') {
    const ok = s.hit.kind === 'deep',
      col = ok ? '#57ffbd' : '#ffad42'
    dot(s.cx, y, 62, 'transparent', '#112636', 12)
    dot(s.cx, y, 62, 'transparent', col, 7)
    if (ok)
      at(s.cx, y - 116, () => {
        dot(0, 0, 25, col, ink, 4)
        path('M-13 0L-4 9L13 -10', undefined, '#10333a', 7)
      })
  }
  claw(s.cx, s.cy, s.grip, 0)
  at(s.cx, s.cy - 115, () => {
    dot(0, 0, 33, '#283f55', '#ffc263', 5)
    star(0, 0, 20, 0)
  })
  rect(543, 1040, 220, 163, 14, '#e4782d', '#1b2639', 7)
  path('M544 1033Q653 1071 760 1033V1061Q653 1096 544 1061Z', '#ffbd64', '#1b2639', 6)
  label('EXIT', 653, 1127, 44, cream, ink, 6)
  if (celebrate || (won && s.phase === 'result')) success(t)
  c.restore()
}
