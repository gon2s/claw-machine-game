// Offline pixel masters. Work on a whole-pixel grid, including diagonals and borders.
// PNG is written in memory, so building the offline game needs no graphics drivers.
import { crc32, deflateSync } from 'node:zlib'

const palette = [
  '000000',
  '191b38',
  '30325b',
  '4d537d',
  '777fb0',
  'a4bde3',
  'd3eef4',
  'fff9da',
  '954333',
  'de6330',
  'ff9e3d',
  'ffd360',
  'fff19a',
  '952f51',
  'e65052',
  'ff8173',
  '15576e',
  '208793',
  '38c8ba',
  '85f4d1',
  '3d509c',
  '5379c6',
  '62b1ea',
  'a2eeff',
  '5a3e78',
  '885ca4',
  'b391d2',
  'e1bfea',
  '613752',
  'ae6761',
  'eea375',
  'ffcf9a',
  '317064',
  '59ad65',
  '9cdb6a',
  'e3f995',
  'ffb2aa',
  'fffcf3',
  '452e3a',
  '704342',
  '1b234a',
  '303d78',
  '3a2035',
  '6c3041',
  '17436a',
  '23638b',
  '103746',
  '15555d',
  '24183f',
  '493060',
  '30192e',
  '713051',
]
const [
  clear,
  ink,
  navy,
  slate,
  grey,
  steel,
  ice,
  cream,
  rust,
  copper,
  orange,
  gold,
  lemon,
  wine,
  red,
  pink,
  deep,
  jade,
  mint,
  foam,
  indigo,
  blue,
  sky,
  cyan,
  plum,
  violet,
  lilac,
  lilacLight,
  brown,
  clay,
  tan,
  toast,
  pine,
  green,
  lime,
  pear,
  rose,
  white,
] = palette.map((_, i) => i)
const word = (n) => {
  const b = Buffer.alloc(4)
  b.writeUInt32BE(n)
  return b
}
function chunk(type, bytes) {
  const data = Buffer.concat([Buffer.from(type), bytes])
  return Buffer.concat([word(bytes.length), data, word(crc32(data))])
}
function grid(w, h) {
  const pixels = Buffer.alloc(w * h)
  function at(x, y) {
    return x < 0 || y < 0 || x >= w || y >= h ? 0 : pixels[y * w + x]
  }
  function dot(x, y, c) {
    if (x >= 0 && x < w && y >= 0 && y < h) pixels[y * w + x] = c
  }
  function box(x, y, dx, dy, c) {
    const a = Math.max(0, x),
      b = Math.min(w, x + dx)
    if (a >= b) return
    for (let j = Math.max(y, 0); j < Math.min(h, y + dy); j++) pixels.fill(c, j * w + a, j * w + b)
  }
  function oval(x, y, rx, ry, c, limit = ry) {
    for (let i = -ry; i <= limit; i++) {
      const r = Math.floor((rx + 0.35) * Math.sqrt(1 - (i / (ry + 0.45)) ** 2))
      box(x - r, y + i, 2 * r + 1, 1, c)
    }
  }
  function line(x, y, u, v, c, n = 1) {
    const l = Math.max(1, Math.abs(u - x), Math.abs(v - y))
    for (let i = 0; i <= l; i++)
      box(x + Math.round(((u - x) * i) / l), y + Math.round(((v - y) * i) / l), n, n, c)
  }
  function poly(c, ...points) {
    const ys = points.filter((_, i) => i % 2)
    for (let j = Math.min(...ys); j <= Math.max(...ys); j++) {
      const cuts = []
      for (let a = 0; a < points.length; a += 2) {
        const b = (a + 2) % points.length,
          y = points[a + 1],
          v = points[b + 1]
        if (y > j !== v > j)
          cuts.push(Math.round(points[a] + ((j - y) * (points[b] - points[a])) / (v - y)))
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i < cuts.length; i += 2) box(cuts[i], j, cuts[i + 1] - cuts[i] + 1, 1, c)
    }
    for (let a = 0; a < points.length; a += 2) {
      const b = (a + 2) % points.length
      line(points[a], points[a + 1], points[b], points[b + 1], c)
    }
  }
  function outline(c = ink) {
    const edge = []
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++)
        if (!at(x, y) && (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1)))
          edge.push(y * w + x)
    for (const p of edge) pixels[p] = c
  }
  function stamp(other, x, y, scale = 1) {
    for (let i = 0; i < other.h; i++)
      for (let j = 0; j < other.w; j++) {
        const color = other.at(j, i)
        if (color) box(x + j * scale, y + i * scale, scale, scale, color)
      }
  }
  function png() {
    const rows = Buffer.alloc((w + 1) * h)
    for (let j = 0; j < h; j++) pixels.copy(rows, j * (w + 1) + 1, j * w, j * w + w)
    return Buffer.concat([
      Buffer.from('89504e470d0a1a0a', 'hex'),
      chunk('IHDR', Buffer.concat([word(w), word(h), Buffer.from([8, 3, 0, 0, 0])])),
      chunk(
        'PLTE',
        Buffer.from(palette.slice(0, 1 + pixels.reduce((a, b) => Math.max(a, b), 0)).join(''), 'hex'),
      ),
      chunk('tRNS', Buffer.from([0])),
      chunk('IDAT', deflateSync(rows, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ])
  }
  return { w, h, at, dot, box, line, oval, poly, outline, stamp, png }
}

function toy(id, pose = 0) {
  const g = grid(32, 32),
    { dot, box, oval, line, poly } = g
  const [edge, shadow, fur, light] = [
    [copper, orange, gold, lemon],
    [plum, violet, lilac, lilacLight],
    [rust, copper, orange, gold],
    [pine, green, lime, pear],
    [ink, navy, slate, grey],
    [brown, clay, tan, toast],
    [slate, steel, ice, white],
    [indigo, blue, sky, cyan],
  ][id]
  const cat = id === 2,
    fox = id === 6,
    frog = id === 3 || id === 7,
    bird = id === 0 || id === 4
  const bob = pose === 1 ? 1 : 0
  if (cat || fox || id === 5) {
    line(22, 25, 27, 22, edge, 3)
    box(27, 18, 3, 6, edge)
    box(28, 18, 2, 4, light)
    box(27, 20, 3, 1, shadow)
  }
  // Body, toes and the asymmetric kick in the hanging pose.
  oval(15, 23, 8, 5, edge)
  oval(15, 22, 7, 5, fur)
  oval(15, 24, 5, 4, cream)
  for (const s of [-1, 1]) {
    const x = 15 + s * 6,
      y = 26 + (s === 1 ? bob : 0)
    oval(x, y, 3, 2, edge)
    oval(x, y - 1, 3, 2, fur)
    oval(x, y, 2, 1, bird ? orange : cream)
    if (!bird) dot(x, y, rose)
    oval(15 + 8 * s, 22, 2, 2, edge)
    oval(15 + 8 * s, 21, 2, 2, light)
  }
  if (cat) {
    poly(deep, 12, 20, 5, 21, 2, 20 + bob, 3, 23 + bob, 2, 25 + bob, 7, 25, 13, 22)
    line(3, 22 + bob, 9, 22, mint, 2)
    box(9, 19, 13, 4, deep)
    box(10, 20, 11, 2, mint)
    box(10, 20, 4, 1, foam)
  }
  for (const s of [-1, 1]) {
    const x = 15 + s * 8
    if (cat || fox) {
      poly(edge, 15 + 11 * s, 3, 15 + 8 * s, 3, 15 + 2 * s, 8, 15 + 11 * s, 13)
      poly(fur, 15 + 10 * s, 4, 15 + 9 * s, 4, 15 + 4 * s, 9, 15 + 10 * s, 11)
      poly(pink, 15 + 9 * s, 6, 15 + 6 * s, 9, 15 + 9 * s, 11)
    } else if (id === 1 || id === 5) {
      oval(x, 7, 4, 4, edge)
      oval(x, 7, 3, 3, light)
      oval(x, 7, 2, 2, rose)
    }
  }
  if (id === 0) {
    line(14, 7, 12, 3, fur, 2)
    box(16, 3, 2, 4, light)
  }
  oval(15, 13, 12, 8, edge)
  oval(15, 13, 11, 8, shadow)
  oval(15, 12, 11, 7, fur)
  oval(14, 9, 7, 3, light)
  oval(15, 11, 8, 3, fur)
  if (id === 4 || fox) for (const s of [-1, 1]) oval(15 + s * 4, 14, 5, 5, cream)
  if (id === 4) {
    box(5, 14, 2, 4, gold)
    box(24, 14, 2, 4, gold)
  }
  if (id === 5) {
    for (const x of [10, 20]) {
      oval(x, 13, 5, 3, brown)
      oval(x, 7, 4, 3, brown)
      oval(x, 7, 3, 2, gold)
      oval(x, 7, 2, 1, deep)
      dot(x - 1, 6, white)
    }
    box(14, 7, 3, 1, brown)
  }
  if (frog)
    for (const x of [8, 22]) {
      oval(x, 8, 4, 4, edge)
      oval(x, 8, 3, 4, fur)
      oval(x, 8, 3, 3, cream)
    }
  if (id === 7) {
    box(14, 2, 3, 4, indigo)
    box(14, 2, 3, 2, gold)
    for (const x of [3, 25]) box(x, 12, 3, 5, steel)
  }
  if (cat) {
    for (const x of [11, 15, 19]) box(x - 1, 6, 2, x === 15 ? 4 : 3, shadow)
    for (const x of [5, 23]) box(x, 12, 3, 1, shadow)
  }
  if (!bird) oval(15, 16, frog ? 7 : 4, frog ? 3 : 2, cream)
  for (const s of [-1, 1]) {
    const x = 15 + s * (frog ? 7 : 5),
      y = frog ? 8 : 13
    if (id === 1 || pose === 3) {
      box(x - 1, y, 3, 1, ink)
      dot(x + s, y - 1, ink)
    } else {
      box(x - 1, y - 1, 3, 3, ink)
      box(x, y + 2, 2, 1, ink)
      dot(x - 1, y - 1, white)
    }
    box(14 + 8 * s, 15, 3, 1, pink)
  }
  if (bird) {
    oval(15, 16, 3, 1, copper)
    box(13, 15, 5, 1, gold)
  } else if (frog) {
    box(12, 16, 7, 1, ink)
    dot(11, 15, ink)
    dot(19, 15, ink)
  } else {
    box(14, 15, 3, 1, brown)
    dot(15, 16, brown)
    box(13, 17, 2, 1, brown)
    box(16, 17, 2, 1, brown)
  }
  g.outline()
  return g
}

function item(i) {
  if (i < 8) return toy(i)
  const g = grid(32, 32),
    { dot, box, oval, line, poly } = g
  function plate(x, y, w, h, base, hi, low) {
    box(x, y, w, h, low)
    box(x, y, w, h - 2, base)
    box(x, y, w, 1, hi)
    box(x, y, 1, h - 2, hi)
  }
  function coin(x, y, r, base = gold, hi = lemon, low = copper) {
    oval(x, y, r, r, low)
    oval(x, y - 1, r - 1, r - 1, base)
    box(x - 2, y - r, 5, 1, hi)
    box(x - r + 1, y - 2, 1, 4, hi)
  }
  function shine(x, y, c = cream) {
    box(x - 2, y, 5, 1, c)
    box(x, y - 2, 1, 5, c)
  }
  function gear(x, y, r, c, hi, low) {
    for (let j = 0; j < 8; j++) {
      const a = (Math.PI * j) / 4
      plate(x + Math.round(Math.cos(a) * r) - 2, y + Math.round(Math.sin(a) * r) - 2, 5, 5, c, hi, low)
    }
    coin(x, y, r, c, hi, low)
    oval(x, y, 5, 5, low)
    oval(x, y + 1, 4, 4, ink)
    box(x - 2, y + 5, 5, 1, hi)
  }
  function home(x, y, c) {
    plate(x - 9, y, 19, 12, toast, cream, clay)
    poly(rust, x - 12, y + 1, x, y - 9, x + 12, y + 1, x + 12, y + 3, x - 12, y + 3)
    poly(c, x - 12, y, x, y - 10, x + 12, y)
    line(x - 10, y - 1, x, y - 9, lemon)
    box(x - 2, y + 5, 5, 7, brown)
    dot(x + 1, y + 8, gold)
    for (const a of [x - 7, x + 5]) plate(a, y + 5, 3, 4, gold, cream, copper)
  }
  function train() {
    plate(6, 6, 20, 18, jade, foam, deep)
    plate(8, 3, 16, 4, mint, foam, deep)
    plate(8, 9, 16, 8, navy, deep, ink)
    for (const a of [9, 17]) {
      box(a, 10, 6, 5, cyan)
      line(a, 13, a + 3, 10, white)
    }
    box(5, 18, 22, 2, gold)
    plate(5, 22, 22, 4, copper, orange, rust)
    for (const a of [9, 22]) {
      oval(a, 21, 2, 2, lemon)
      box(a - 2, 26, 4, 2, grey)
    }
  }
  if (i === 8) {
    coin(15, 16, 12)
    oval(15, 16, 9, 9, copper)
    oval(15, 16, 8, 8, orange)
    poly(gold, 15, 9, 17, 13, 22, 14, 18, 17, 19, 22, 15, 20, 11, 22, 12, 17, 8, 14, 13, 13)
    line(10, 14, 14, 13, lemon)
    shine(7, 8, white)
  } else if (i === 9 || i === 12)
    gear(15, 16, 10, ...(i === 9 ? [steel, ice, slate] : [mint, foam, deep]))
  else if (i === 10) {
    poly(copper, 4, 10, 10, 14, 15, 6, 21, 14, 27, 10, 24, 25, 7, 25)
    poly(gold, 4, 10, 10, 14, 15, 6, 21, 14, 27, 10, 24, 21, 6, 21)
    for (const x of [4, 15, 27]) coin(x, x === 15 ? 6 : 10, 2)
    plate(7, 22, 18, 3, gold, lemon, rust)
    poly(red, 15, 13, 18, 17, 15, 20, 12, 17)
    dot(15, 15, white)
  } else if (i === 11) {
    for (const x of [10, 21]) {
      oval(x, 8, 5, 4, copper)
      oval(x, 7, 4, 3, gold)
      oval(x, 7, 2, 1, ink)
    }
    plate(5, 13, 22, 14, red, pink, wine)
    plate(3, 10, 26, 6, red, rose, wine)
    plate(13, 8, 6, 19, gold, lemon, copper)
  } else if (i === 13 || i === 54) {
    line(5, 23, 20, 8, slate, 5)
    line(4, 22, 19, 7, i === 54 ? orange : steel, 4)
    line(4, 22, 18, 8, ice)
    oval(22, 9, 6, 6, steel)
    oval(24, 6, 4, 4, clear)
    dot(6, 24, ink)
    if (i === 54) {
      line(7, 7, 22, 22, clay, 4)
      line(4, 11, 12, 3, steel, 4)
    }
  } else if (i === 14) train()
  else if (i === 15) {
    for (const x of [4, 22]) {
      oval(x + 2, 12, 4, 5, gold)
      oval(x + 2, 12, 2, 3, ink)
    }
    plate(13, 17, 6, 8, orange, gold, copper)
    plate(8, 24, 16, 4, copper, gold, brown)
    oval(16, 14, 8, 6, orange)
    plate(7, 5, 18, 10, gold, lemon, orange)
    shine(15, 12)
  } else if (i === 16 || i === 17 || i === 19) {
    for (const x of [4, 16]) {
      plate(x, 6, 12, 20, i === 17 ? red : jade, foam, navy)
      plate(x + 1, x === 4 ? 5 : 6, 10, 17, cream, white, tan)
      for (const y of [10, 14, 18]) box(x + 3, y, 6, 1, tan)
    }
    if (i === 16) {
      oval(15, 15, 4, 3, brown)
      for (const x of [11, 15, 19]) oval(x, x === 15 ? 9 : 10, 1, 1, brown)
    }
    if (i === 17) plate(19, 5, 4, 13, red, rose, wine)
    if (i === 19) {
      line(6, 18, 20, 12, jade, 2)
      oval(21, 11, 4, 4, red)
      oval(21, 11, 1, 1, cream)
    }
  } else if (i === 18 || i === 48 || i === 49) {
    const chest = i !== 18
    plate(4, i === 49 ? 3 : 8, 24, 11, chest ? red : tan, chest ? pink : toast, chest ? wine : brown)
    if (i === 49) {
      box(6, 6, 20, 9, brown)
      for (const x of [9, 15, 22]) coin(x, x === 15 ? 11 : 14, 4)
    }
    plate(4, 16, 24, 11, chest ? red : tan, chest ? orange : toast, chest ? wine : brown)
    if (chest) {
      for (const x of [5, 24]) plate(x, i === 49 ? 16 : 8, 3, i === 49 ? 10 : 18, gold, lemon, copper)
      box(4, 16, 24, 2, gold)
      plate(13, 15, 6, 7, gold, lemon, copper)
      box(15, 17, 2, 3, brown)
    } else {
      line(6, 9, 23, 23, brown, 3)
      line(7, 9, 24, 23, toast, 2)
      line(6, 23, 23, 9, toast, 2)
    }
  } else if (i === 20 || i === 25) {
    if (i === 20) {
      plate(6, 20, 21, 7, steel, white, slate)
      plate(13, 8, 5, 13, grey, ice, slate)
      coin(15, 10, 6, red, rose, wine)
      box(19, 19, 5, 2, gold)
    } else {
      for (const x of [7, 24]) oval(x, 18, 5, 7, steel)
      plate(5, 8, 22, 13, steel, white, grey)
      box(6, 13, 8, 3, navy)
      box(9, 10, 3, 9, navy)
      oval(20, 15, 2, 2, red)
      oval(25, 12, 2, 2, jade)
    }
  } else if (i === 21 || i === 37) {
    plate(14, 3, 4, 7, grey, ice, slate)
    for (const s of [-1, 1]) {
      const x = 14 + s * (i === 21 ? 9 : 10)
      line(14, 10, x, 16, grey, 4)
      line(x, 16, i === 21 ? 14 + s * 2 : x + s, 24, grey, 4)
      line(14, 10, x, 16, ice, 2)
      line(x, 16, i === 21 ? 14 + s * 2 : x + s, 24, ice, 2)
      coin(x + 1, 18, 3)
    }
    plate(10, 7, 12, 7, orange, lemon, rust)
  } else if (i === 22) home(15, 15, red)
  else if (i === 23) {
    oval(15, 15, 11, 11, mint)
    oval(15, 15, 7, 7, clear)
    box(2, 14, 27, 3, clear)
    poly(foam, 18, 13, 27, 13, 27, 5)
    poly(foam, 4, 18, 13, 18, 4, 26)
  } else if (i === 24) {
    plate(3, 12, 7, 9, steel, ice, slate)
    poly(mint, 9, 12, 16, 6, 16, 26, 9, 20)
    for (const x of [19, 24]) {
      line(x, 10, x + 3, 15, lemon, 2)
      line(x + 3, 15, x, 21, gold, 2)
    }
  } else if (i === 26 || i === 55) {
    plate(10, 5, 10, 22, grey, ice, slate)
    plate(3, 8, 26, 16, steel, white, slate)
    if (i === 26) {
      box(5, 10, 22, 11, indigo)
      line(8, 17, 13, 12, cyan, 2)
      box(9, 26, 14, 2, steel)
    } else {
      coin(16, 16, 7, slate, ice, navy)
      coin(16, 16, 5, jade, cyan, deep)
      shine(14, 14)
      box(24, 10, 3, 2, red)
    }
  } else if (i === 27) {
    box(15, 2, 1, 9, steel)
    box(16, 2, 6, 4, pink)
    for (let k = 0; k < 3; k++) {
      const y = 8 + k * 7
      plate(10 - 2 * k, y, 12 + 4 * k, 7, violet, lilacLight, plum)
      for (const x of [12, 18]) box(x, y + 2, 2, 2, lemon)
    }
  } else if (i === 28) {
    for (const x of [10, 21]) {
      oval(x, 21, 7, 5, x === 10 ? jade : copper)
      coin(x, 11, 6, x === 10 ? mint : gold, cream, x === 10 ? deep : copper)
    }
  } else if (i === 29) {
    oval(15, 17, 11, 10, wine)
    oval(15, 16, 11, 9, red)
    box(4, 8, 23, 9, red)
    oval(15, 16, 5, 4, clear)
    box(10, 5, 11, 12, clear)
    for (const x of [4, 21]) plate(x, 5, 6, 7, steel, white, grey)
    box(5, 13, 2, 5, rose)
  } else if (i === 30 || i === 32) {
    plate(4, 7, 15, 18, i === 30 ? grey : orange, cream, slate)
    for (const x of [5, 9]) box(x, 8, 2, 15, slate)
    coin(18, 16, 10, steel, ice, slate)
    coin(18, 16, 8, navy, slate, ink)
    if (i === 30) coin(18, 16, 5, mint, foam, jade)
    else poly(gold, 19, 9, 12, 17, 17, 17, 16, 23, 24, 14, 19, 14)
  } else if (i === 31) {
    for (const y of [9, 15, 21]) {
      line(8, y - 3, 21, y, deep, 3)
      line(21, y, 8, y + 3, mint, 3)
      line(21, y, 8, y + 3, foam)
    }
    for (const y of [4, 24]) plate(6, y, 20, 4, steel, white, slate)
  } else if (i === 33) {
    oval(13, 19, 9, 9, gold)
    oval(13, 19, 5, 5, clear)
    oval(19, 11, 7, 8, steel)
    oval(19, 11, 4, 5, clear)
    line(14, 13, 18, 17, ice, 3)
    shine(7, 15)
  } else if (i === 34) {
    coin(16, 16, 11, red, rose, wine)
    line(9, 9, 20, 20, cream, 3)
  } else if (i === 35) {
    coin(15, 16, 7, mint, foam, jade)
    for (const s of [-1, 1]) poly(gold, 15 + s * 13, 10, 15 + s * 13, 22, 15 + s * 8, 16)
    shine(14, 14)
  } else if (i === 36 || i === 39) {
    for (const x of [10, 21]) oval(x, 12, 7, 7, red)
    poly(wine, 3, 13, 28, 13, 16, 27)
    poly(red, 3, 13, 28, 13, 16, 24)
    box(7, 8, 5, 2, rose)
    box(6, 10, 2, 3, rose)
    if (i === 36) {
      box(10, 14, 11, 3, cream)
      box(14, 10, 3, 11, cream)
    }
  } else if (i === 38) {
    for (const [x, y] of [
      [11, 17],
      [22, 10],
    ]) {
      poly(
        gold,
        x,
        y - 8,
        x + 2,
        y - 2,
        x + 7,
        y,
        x + 2,
        y + 2,
        x,
        y + 8,
        x - 2,
        y + 2,
        x - 7,
        y,
        x - 2,
        y - 2,
      )
      shine(x, y)
    }
  } else if (i >= 40 && i <= 45) location(g, i)
  else if (i === 46 || i === 47) {
    plate(12, 4, 6, 5, steel, ice, slate)
    plate(9, 8, 14, 19, i === 46 ? mint : gold, white, grey)
    box(9, 11, 14, 3, navy)
    box(9, 23, 14, 2, navy)
    shine(16, 18)
  } else if (i === 50) {
    plate(4, 8, 24, 15, blue, ice, indigo)
    box(4, 18, 24, 2, lemon)
    for (const x of [6, 13, 20]) {
      box(x, 11, 5, 5, cyan)
      oval(x + 2, 24, 2, 2, grey)
    }
  } else if (i === 51) {
    oval(15, 12, 8, 9, steel)
    oval(15, 12, 4, 6, clear)
    plate(5, 13, 21, 14, gold, lemon, copper)
    oval(15, 18, 2, 2, ink)
    box(14, 19, 3, 5, ink)
  } else if (i === 52) {
    box(12, 4, 7, 13, ice)
    poly(steel, 12, 12, 4, 25, 26, 25, 18, 12)
    poly(mint, 10, 17, 6, 24, 24, 24, 20, 17)
    plate(10, 4, 11, 3, steel, white, slate)
    shine(12, 20)
  } else if (i === 53) {
    plate(4, 17, 24, 7, red, rose, wine)
    box(4, 9, 3, 18, clay)
    box(25, 14, 3, 13, clay)
    oval(11, 15, 4, 2, cream)
  }
  g.outline()
  return g
}

// Distinct silhouettes even at the 24px size of the map selector.
function location(g, id) {
  const { line, box, poly, oval, dot } = g
  poly(navy, 3, 21, 28, 21, 25, 25, 18, 28, 9, 27)
  box(4, 21, 24, 3, [copper, mint, red, cyan, sky, lilac][id - 40])
  if (id === 40) {
    box(6, 8, 5, 13, copper)
    box(6, 8, 1, 13, lemon)
    for (let j = 8; j < 18; j += 5) line(7, j, 10, j + 3, rust)
    poly(gold, 3, 9, 8, 3, 26, 6, 26, 9)
    box(3, 9, 24, 2, copper)
    box(21, 10, 1, 6, steel)
    box(18, 15, 7, 5, orange)
    box(14, 19, 6, 2, tan)
    box(5, 5, 5, 3, cream)
  } else if (id === 41) {
    box(5, 14, 22, 7, clay)
    box(4, 12, 24, 3, jade)
    for (let x = 6; x < 26; x += 4) box(x, 16, 2, 4, lemon)
    box(11, 8, 10, 13, toast)
    poly(mint, 9, 9, 15, 3, 22, 9)
    oval(15, 13, 3, 3, cream)
    line(15, 11, 15, 13, brown)
    line(15, 13, 17, 13, brown)
    box(14, 18, 4, 3, brown)
  } else if (id === 42) {
    for (const x of [6, 20]) {
      box(x, 5, 4, 13, red)
      box(x, 8, 4, 3, cream)
      box(x - 1, 4, 6, 2, slate)
    }
    for (const x of [4, 12, 20]) {
      poly(copper, x, 15, x + 7, 11, x + 7, 21, x, 21)
      box(x + 2, 16, 4, 3, gold)
    }
  } else if (id === 43) {
    poly(sky, 3, 21, 8, 9, 12, 12, 18, 3, 28, 21)
    poly(cyan, 11, 14, 18, 3, 24, 14, 19, 11, 16, 14, 15, 11)
    oval(15, 21, 7, 6, indigo)
    oval(15, 21, 5, 5, ink)
    line(14, 20, 11, 25, steel)
    line(17, 20, 20, 25, steel)
  } else if (id === 44) {
    oval(15, 16, 9, 10, sky)
    oval(15, 16, 7, 8, deep)
    box(8, 15, 15, 2, foam)
    box(14, 8, 2, 13, mint)
    for (const x of [4, 24]) {
      line(x, 12, x + 1, 20, pink, 2)
      box(x - 2, 15, 5, 2, pink)
    }
    for (const [x, y] of [
      [10, 10],
      [12, 9],
      [22, 5],
      [25, 9],
    ])
      dot(x, y, white)
  } else {
    poly(red, 8, 21, 15, 10, 23, 21)
    oval(15, 13, 5, 9, ice)
    poly(red, 11, 9, 15, 3, 19, 9)
    oval(15, 13, 3, 3, indigo)
    oval(15, 13, 2, 2, cyan)
    box(11, 19, 9, 3, grey)
    for (const x of [5, 25]) {
      box(x, 9, 1, 12, steel)
      box(x - 1, 9, 3, 4, lilac)
    }
  }
}

function sheet() {
  const atlas = grid(256, 224)
  for (let i = 0; i < 56; i++) atlas.stamp(item(i), (i % 8) * 32, Math.floor(i / 8) * 32)
  return atlas.png()
}

// Rig and tabby are redrawn on each cel. The finger tips stay behind the ears,
// then close in front of the scarf. No stretching the portrait to fake a lift.
function rescue() {
  const strip = grid(76 * 8, 100)
  const poses = [0, 1, 1, 0, 0, 3, 0, 0],
    lifts = [0, 1, 2, 2, 1, 0, -1, -1]
  for (let k = 0; k < 8; k++) {
    const g = grid(76, 100),
      { box, oval, line, poly } = g
    const dy = lifts[k],
      y = 23 + dy
    box(35, 0, 6, y, ink)
    box(36, 0, 2, y, steel)
    box(38, 0, 2, y, slate)
    for (let j = y - 3; j >= 0; j -= 5) line(36, j, 39, j - 2, navy)
    box(31, y - 4, 14, 8, ink)
    box(32, y - 3, 12, 5, slate)
    box(33, y - 3, 4, 4, ice)
    for (const d of [-1, 1]) {
      const x = 35 + d * 27
      line(35 + 9 * d, y + 7, x, y + 24, ink, 7)
      line(36 + 9 * d, y + 8, x + 1, y + 25, grey, 5)
      line(37 + 9 * d, y + 8, x + 1, y + 25, ice, 2)
      line(x, y + 24, x - 2 * d, y + 40, ink, 7)
      line(x + 1, y + 25, x + 1 - 2 * d, y + 41, steel, 5)
      line(x + 1, y + 26, x + 1 - 2 * d, y + 41, white, 1)
      oval(x + 3, y + 27, 5, 5, ink)
      oval(x + 3, y + 27, 4, 4, grey)
      oval(x + 3, y + 26, 3, 3, steel)
      oval(x + 3, y + 27, 2, 2, navy)
      box(x + 2, y + 26, 2, 2, ice)
    }
    box(24, y, 28, 13, ink)
    box(26, y + 13, 24, 3, ink)
    box(25, y + 1, 26, 9, copper)
    box(25, y + 1, 26, 6, gold)
    box(26, y + 1, 24, 1, cream)
    box(27, y + 2, 3, 7, lemon)
    box(47, y + 2, 3, 7, orange)
    box(27, y + 11, 22, 3, slate)
    box(28, y + 11, 6, 2, steel)
    for (const x of [31, 42]) box(x, y + 4, 3, 3, rust)
    box(35, y + 3, 6, 5, navy)
    box(36, y + 4, 4, 2, k === 5 ? lemon : foam)
    g.stamp(toy(2, poses[k]), 7, 36 + dy, 2)
    for (const d of [-1, 1]) {
      const x = 38 + d * 25
      poly(
        ink,
        x - 3 * d,
        y + 37,
        x + 4 * d,
        y + 37,
        x + 3 * d,
        y + 45,
        x - 6 * d,
        y + 50,
        x - 6 * d,
        y + 45,
        x - 3 * d,
        y + 43,
      )
      poly(
        orange,
        x - 2 * d,
        y + 38,
        x + 3 * d,
        y + 38,
        x + 2 * d,
        y + 44,
        x - 5 * d,
        y + 48,
        x - 5 * d,
        y + 46,
        x - 2 * d,
        y + 43,
      )
      line(x - 2 * d, y + 38, x + 3 * d, y + 38, lemon)
      line(x - 4 * d, y + 46, x + d, y + 43, gold)
    }
    strip.stamp(g, k * 76, 0)
  }
  return strip.png()
}

function commuter() {
  const g = grid(152, 18),
    { box, dot, line } = g
  for (const x of [2, 52, 102]) {
    box(x, 6, 48, 10, navy)
    box(x + 2, 4, 44, 3, grey)
    box(x + 5, 3, 16, 2, slate)
    box(x + 1, 6, 46, 8, steel)
    box(x + 1, 12, 46, 2, red)
    box(x + 1, 6, 46, 1, ice)
    for (let j = 0; j < 8; j++) {
      const u = x + 2 + j * 6
      box(u, 7, 4, 4, slate)
      box(u, 8, 4, 3, j === 1 || j === 5 ? gold : lemon)
      if (j % 3 === 0) box(u + 1, 10, 2, 1, clay)
    }
    for (const u of [x + 6, x + 37]) box(u, 15, 5, 2, ink)
  }
  line(128, 3, 132, 0, navy)
  line(132, 0, 138, 3, navy)
  box(146, 7, 3, 4, deep)
  box(148, 12, 3, 1, lemon)
  dot(2, 12, red)
  return g.png()
}

// Parallax planes for the last train. The station has its own, higher horizon.
function dusk(station) {
  const g = grid(180, 320),
    { dot, box, oval, line, poly } = g
  let seed = 419
  function pick(n) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 4294967296) * n)
  }
  const horizon = station ? 119 : 205
  const stops = station
    ? ['191d47', '314280', '6375af', 'cd89a4', 'ffa585', 'ffd28d']
    : ['101735', '232c64', '414598', '8459a2', 'e7768b', 'ffb276']
  const ramp = stops.map((hex) => [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)))
  const shades = []
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 8; k++) {
      const hex = ramp[j]
        .map((v, i) =>
          Math.round(v + ((ramp[j + 1][i] - v) * k) / 8)
            .toString(16)
            .padStart(2, '0'),
        )
        .join('')
      if (!palette.includes(hex)) palette.push(hex)
      shades.push(palette.indexOf(hex))
    }
  for (let y = 0; y < horizon + 2; y++) {
    const step = (y * 39) / horizon,
      n = Math.floor(step)
    box(0, y, 180, 1, shades[Math.min(39, n)])
    for (let x = y % 2; x < 180; x += 2) if (step - n > 0.73 && n < 39) dot(x, y, shades[n + 1])
  }
  for (let i = 0; i < 82; i++) {
    const x = pick(180),
      y = pick(Math.round(horizon * 0.69))
    if (x > 27 && x < 153 && y < 80) continue
    dot(x, y, [steel, lilacLight, cream, grey][pick(4)])
    if (i % 9 === 1) {
      box(x - 1, y, 3, 1, lemon)
      box(x, y - 2, 1, 5, lemon)
      dot(x, y, white)
    }
  }
  if (!station) {
    oval(149, 101, 13, 13, lemon)
    oval(149, 100, 12, 12, cream)
    for (const [x, y] of [
      [144, 94],
      [155, 99],
      [152, 107],
    ])
      oval(x, y, 2, 1, lemon)
    for (let j = 0; j < 3; j++) line(7 + j * 5, 99 - j * 3, 9 + j * 5, 98 - j * 3, steel)
    box(6, 100, 2, 1, cream)
  }
  function bank(x, y, w, h, tone) {
    const edge = shades[Math.min(39, tone + 6)],
      base = shades[tone]
    for (let i = 0; i < 6; i++) {
      const rx = pick(Math.floor(w / 4)) + 5,
        ry = pick(h) + 2,
        xx = x + pick(w)
      oval(xx, y, rx, ry, edge, -1)
      oval(xx, y + 1, rx, ry - 1, base, -2)
    }
    box(x - 2, y - 2, w + 4, 2, base)
    for (let j = 0; j < 3; j++) box(x - 11 + pick(w), y + j * 2, 4 + pick(15), 1, edge)
  }
  if (!station) {
    bank(-2, 119, 40, 8, 21)
    bank(134, 111, 56, 6, 22)
    bank(-5, 155, 52, 11, 27)
    bank(130, 142, 48, 7, 25)
  }
  for (const x of [-12, 55, 126]) bank(x, horizon - 19 + pick(7), 66, 7, 31)
  for (let x = -15; x < 190; x += 17) {
    const a = horizon - 5 - pick(13)
    poly(violet, x - 21, horizon + 1, x, a, x + 25, horizon + 1)
  }
  // Rooftops, aerials and lights get progressively darker towards the viewer.
  for (let j = 0; j < 3; j++) {
    const base = horizon + j * 11
    box(0, base, 180, 320 - base, [plum, navy, ink][j])
    for (let x = -5; x < 180; ) {
      const w = pick(12) + 5,
        y = base - 6 - pick(16),
        c = [violet, plum, navy][j]
      box(x, y, w, base - y, c)
      box(x, y, 1, base - y, [lilac, clay, slate][j])
      if (pick(2)) box(x + 1, y - 2, w - 3, 2, c)
      if (pick(5) === 0) {
        box(x + 3, y - 9, 1, 9, c)
        dot(x + 3, y - 10, pink)
      }
      for (let v = y + 2; v < base - 2; v += 4)
        for (let u = x + 2; u < x + w - 1; u += 3)
          if (pick(4) === 0) box(u, v, 1 + pick(2), 2, [gold, tan, pink, steel][pick(4)])
      x += w + pick(3)
    }
  }
  const rail = station ? 148 : 235
  box(0, rail, 180, 320 - rail, ink)
  box(0, rail, 180, 1, steel)
  box(0, rail + 2, 180, 1, slate)
  for (let x = 0; x < 180; x += 12) {
    line(x, rail + 4, x + 5, rail + 9, navy)
    line(x + 5, rail + 9, x + 10, rail + 4, navy)
  }
  box(0, rail + 10, 180, 1, navy)
  for (const x of [10, 165]) {
    box(x, rail - 50, 3, 52, ink)
    box(x - 4, rail - 46, 12, 2, ink)
    box(x + 1, rail - 49, 1, 35, slate)
    for (const u of [x - 3, x + 5]) box(u, rail - 48, 2, 2, navy)
  }
  for (const off of [0, 5])
    for (let x = 0; x < 180; x++) {
      const v = x < 10 ? x / 10 : x > 165 ? (180 - x) / 15 : Math.sin((Math.PI * (x - 10)) / 155)
      dot(x, rail - 46 + off + Math.floor(v * 10), navy)
    }
  if (station) {
    // Ticket-platform perspective.
    box(0, 142, 180, 178, navy)
    for (let v = 143; v < 320; v += 9) box(0, v, 180, 1, ink)
    for (let x = -450; x < 680; x += 40) line(90, 125, x, 320, ink)
    box(0, 140, 180, 2, tan)
    box(0, 144, 180, 2, copper)
    for (let x = 0; x < 180; x += 6) box(x, 144, 3, 2, gold)
    for (const x of [8, 169]) {
      box(x, 64, 3, 76, ink)
      box(x - 2, 133, 7, 7, slate)
      box(x - 2, 68, 7, 12, orange)
      box(x - 1, 69, 5, 10, lemon)
      box(x, 69, 2, 10, white)
      box(x - 3, 66, 9, 2, navy)
      box(x - 3, 80, 9, 2, navy)
    }
  }
  return g.png()
}
// The arcade's side windows frame the machine. Its turntable ends around row
// 149, with the letter directly below. Keep that floor uninterrupted.
function platform() {
  const g = grid(180, 320)
  const { box, line, dot } = g
  box(0, 0, 180, 320, ink)
  box(0, 0, 180, 53, navy)
  for (let x = 0; x < 180; x += 18) {
    line(x, 23, x + 12, 35, ink, 2)
    line(x + 12, 35, x + 18, 29, ink, 2)
  }
  // Deep-blue sky behind a pair of low rooftops and warm station windows.
  box(0, 56, 180, 66, indigo)
  box(0, 86, 180, 35, blue)
  box(0, 104, 180, 18, violet)
  for (const [x, y] of [
    [23, 78],
    [33, 67],
    [57, 81],
    [125, 75],
    [151, 69],
    [164, 84],
  ]) {
    dot(x, y, ice)
    if (y === 78 || y === 69) {
      box(x - 1, y, 3, 1, cream)
      box(x, y - 2, 1, 5, cream)
    }
  }
  for (const [x, y, width] of [
    [0, 97, 25],
    [25, 89, 12],
    [37, 102, 26],
    [63, 95, 57],
    [120, 98, 22],
    [142, 101, 12],
    [154, 92, 26],
  ]) {
    box(x, y, width, 124 - y, navy)
    box(x, y, width, 1, lilac)
    box(x + 3, y - 3, 5, 3, navy)
    for (let u = x + 2; u < x + width - 2; u += 5)
      for (let v = y + 4; v < 116; v += 6) box(u, v, 3, 3, (u + v) % 4 === 0 ? toast : slate)
  }
  box(0, 118, 180, 9, ink)
  // Riveted steel canopy, with mechanical braces instead of a lighting overlay.
  box(0, 51, 180, 7, ink)
  box(0, 52, 180, 3, slate)
  box(0, 53, 180, 1, grey)
  for (let x = 5; x < 180; x += 10) dot(x, 54, steel)
  for (const [x, dir] of [
    [7, 1],
    [172, -1],
  ]) {
    const u = (offset) => x + dir * offset
    line(x, 81, u(25), 56, ink, 3)
    line(x, 80, u(24), 56, slate)
    box(x - 5, 56, 11, 78, ink)
    box(x - 3, 56, 7, 73, slate)
    box(u(2), 57, 1, 70, steel)
    box(x - 1, 58, 2, 68, navy)
    for (const y of [61, 106, 122]) {
      box(x - 5, y, 11, 4, ink)
      box(x - 4, y + 1, 9, 2, grey)
      dot(x - 2, y + 1, ice)
      dot(x + 2, y + 1, ice)
    }
    box(x - 4, 78, 9, 20, ink)
    box(x - 2, 80, 5, 16, orange)
    box(x - 1, 81, 3, 14, lemon)
    box(x, 81, 1, 14, white)
    // A short platform seat on each side, stopping short of the pedestal.
    const seat = dir === 1 ? 14 : 140
    box(seat, 114, 26, 15, ink)
    for (const y of [115, 119, 124]) {
      box(seat + 1, y, 24, 3, rust)
      box(seat + 1, y, 24, 1, tan)
    }
    for (const leg of [seat + 3, seat + 20]) box(leg, 127, 2, 5, slate)
    for (let i = 0; i < 4; i++) line(u(i * 5), 137, u(i * 5 - 2), 139, jade, 2)
  }
  return g.png()
}
// One railway tile per district. Keep the central lane quiet under the stop numbers.
function railLands() {
  const sheet = grid(700, 116)
  for (let area = 0; area < 7; area++) {
    const g = grid(100, 116)
    const base = white + 1 + area * 2,
      edge = base + 1
    g.box(0, 0, 100, 116, base)
    for (let j = 0; j < 48; j++)
      g.dot(
        (j * 47 + 3) % 100,
        (j * j + 23 * j + 19) % 116,
        j % 7 ? edge : [tan, steel, copper, sky, mint, lilac, pink][area],
      )
    for (const [x, y] of [
      [7, 18],
      [92, 76],
    ]) {
      const left = x < 50
      if (area === 0) {
        g.box(x - 3, 0, 6, 116, edge)
        g.box(x - 1, 0, 2, 116, base)
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4
          g.box(x + Math.round(10 * Math.cos(a)) - 2, y + Math.round(10 * Math.sin(a)) - 2, 5, 5, edge)
        }
        g.oval(x, y, 10, 10, edge)
        g.oval(x, y, 7, 7, rust)
        g.oval(x, y, 6, 6, base)
        g.oval(x, y, 3, 3, edge)
        for (let i = -6; i <= 6; i += 4) g.line(x + i, y + 28, x + i - 3, y + 32, copper, 2)
      } else if (area === 1) {
        g.box(x - 6, y + 4, 13, 32, edge)
        g.box(x - 8, y + 3, 17, 2, indigo)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++) g.box(x - 5 + j * 4, y + 8 + i * 6, 3, 4, (i + j) % 4 ? navy : tan)
        g.line(x - 2, y - 8, x + 2, y - 8, blue)
        g.line(x, y - 10, x, y - 6, steel)
      } else if (area === 2) {
        g.box(x - 6, 0, 12, 116, edge)
        for (let i = 0; i < 116; i += 4) g.box(x - 5, i, 10, 2, base)
        g.box(x - 7, y - 8, 14, 18, ink)
        g.box(x - 6, y - 7, 12, 15, edge)
        for (let i = -4; i <= 5; i += 3) g.box(x - 4, y + i, 8, 1, i === 5 ? orange : rust)
      } else if (area === 3) {
        const dir = left ? 1 : -1
        for (let i = -1; i <= 1; i++) {
          const a = x + dir * 6 * i,
            b = y + 14 + 5 * i
          g.poly(edge, a - 6, b, a, b - 24, a + 6, b - 6, a + 4, b + 4)
          g.poly(deep, a, b - 24, a, b, a + 6, b - 6)
          g.line(a - 4, b - 15, a, b - 24, sky)
          g.line(a, b - 24, a + 3, b - 16, steel)
        }
      } else if (area === 4) {
        for (let i = 0; i < 4; i++) {
          const a = x + (i % 2 ? 4 : -3),
            b = y + i * 7 - 10,
            r = 1 + (i % 3)
          g.oval(a, b, r, r, edge)
          g.oval(a, b, r - 1, r - 1, base)
          g.dot(a, b - r, jade)
        }
        g.line(x, y + 33, x, y + 17, jade, 3)
        for (const d of [-1, 1]) {
          g.line(x, y + 29, x + 6 * d, y + 24, edge, 3)
          g.line(x + 6 * d, y + 24, x + 6 * d, y + 20, jade, 3)
        }
        g.box(x, y + 17, 3, 1, mint)
      } else if (area === 6) {
        g.oval(x,y,8,8,wine)
        g.oval(x+3,y-2,7,7,base)
        g.box(x-6,y+14,13,24,edge)
        g.poly(plum,x-8,y+14,x,y+1,x+8,y+14)
        g.line(x-8,y+14,x,y+1,red)
        for (const d of [-1,1]) g.box(x+3*d-1,y+19,2,5,orange)
        g.box(x-7,y+29,15,3,plum)
        g.box(x-1,y+33,3,6,ink)
      } else {
        g.oval(x, y, 9, 9, edge)
        g.oval(x - 2, y - 2, 6, 6, plum)
        g.line(x - 12, y + 6, x + 12, y - 3, violet, 2)
        for (const [a, b] of [
          [0, 19],
          [8, 27],
          [2, 33],
        ]) {
          g.line(x, y + 28, x + a, y + b, edge)
          g.dot(x + a, y + b, lilac)
        }
      }
    }
    sheet.stamp(g, 100 * area, 0)
  }
  return sheet.png()
}

export function pixelArt() {
  const skyline = dusk(false),
    village = dusk(true)
  return {
    skyline,
    village,
    platform: platform(),
    lands: railLands(),
    rig: rescue(),
    commuter: commuter(),
    items: sheet(),
    wordmark: title(),
  }
}

// Seven hand-lettered, 17-unit Hangul blocks. The top word sits on a rail
// while the larger lower line shares one continuous ink shadow.
function title() {
  const g = grid(144, 65)
  const letters = [
    // 인
    [
      [2, 0, 7, 2],
      [0, 2, 3, 6],
      [8, 2, 3, 6],
      [2, 8, 7, 2],
      [14, 0, 3, 12],
      [2, 11, 3, 6],
      [2, 15, 15, 2],
    ],
    // 형
    [
      [3, 0, 5, 2],
      [0, 3, 11, 2],
      [2, 6, 7, 1],
      [1, 7, 2, 2],
      [8, 7, 2, 2],
      [2, 9, 7, 1],
      [14, 0, 3, 11],
      [11, 5, 4, 2],
      [11, 8, 4, 2],
      [5, 11, 10, 2],
      [3, 12, 3, 4],
      [14, 12, 3, 4],
      [5, 15, 10, 2],
    ],
    // 뽑
    [
      [1, 0, 2, 7],
      [6, 0, 2, 7],
      [9, 0, 2, 7],
      [14, 0, 2, 7],
      [2, 2, 5, 1],
      [10, 2, 5, 1],
      [1, 5, 7, 2],
      [9, 5, 7, 2],
      [7, 6, 3, 4],
      [0, 8, 17, 2],
      [1, 11, 3, 6],
      [13, 11, 3, 6],
      [4, 12, 9, 1],
      [4, 15, 9, 2],
    ],
    // 기
    [
      [0, 0, 10, 3],
      [7, 2, 3, 8],
      [6, 9, 3, 3],
      [4, 11, 4, 3],
      [2, 13, 4, 2],
      [0, 14, 4, 2],
      [14, 0, 3, 17],
    ],
    // 대
    [
      [0, 1, 8, 3],
      [0, 2, 3, 12],
      [0, 12, 8, 3],
      [9, 0, 3, 17],
      [11, 7, 4, 3],
      [14, 0, 3, 17],
    ],
    // 탈
    [
      [0, 0, 10, 2],
      [0, 1, 3, 6],
      [0, 3, 9, 2],
      [0, 6, 10, 2],
      [12, 0, 3, 8],
      [14, 3, 3, 2],
      [1, 9, 14, 2],
      [12, 10, 3, 3],
      [1, 12, 14, 2],
      [1, 13, 3, 3],
      [1, 15, 14, 2],
    ],
    // 출
    [
      [6, 0, 5, 1],
      [1, 2, 15, 2],
      [6, 3, 5, 2],
      [3, 4, 4, 2],
      [10, 4, 4, 2],
      [1, 5, 4, 1],
      [12, 5, 4, 1],
      [0, 7, 17, 2],
      [7, 8, 3, 3],
      [1, 10, 15, 1],
      [13, 10, 3, 4],
      [1, 13, 15, 1],
      [1, 13, 3, 4],
      [1, 15, 15, 2],
    ],
  ]
  for (let i = 0; i < letters.length; i++) {
    const first = i < 4,
      scale = first ? 1 : 2,
      x = first ? 33 + i * 21 : 13 + (i - 4) * 42,
      y = first ? 4 : 26
    for (const [u, v, w, h] of letters[i])
      g.box(x + u * scale, y + v * scale, w * scale, h * scale, first ? cream : gold)
  }
  for (const x of [12, 114]) {
    g.box(x, 10, 18, 2, mint)
    g.box(x + 3, 14, 12, 2, foam)
  }
  // Directional highlights, kept to one pixel to preserve the counters.
  for (let y = 63; y >= 0; y--)
    for (let x = 0; x < 144; x++) {
      const c = g.at(x, y)
      if (!c) continue
      if (!g.at(x, y + 1)) g.box(x, y + 1, 1, g.at(x, y + 2) ? 1 : 2, c === gold ? rust : deep)
      if (c === gold) {
        if (!g.at(x, y - 1)) g.dot(x, y, lemon)
        else if (y > 44) g.dot(x, y, orange)
      }
    }
  g.outline()
  g.outline()
  return g.png()
}
