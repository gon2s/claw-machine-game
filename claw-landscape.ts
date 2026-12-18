// @ts-expect-error Local pinned Three.js distribution.
import * as T from './claw-three.min.mjs'
import type { machine } from './claw-arcade.ts'
type Theme = ReturnType<typeof machine>

// Bake coloured solids into one geometry per moving assembly. The sky, terrain
// and two landmarks take four draws, independent of the number of little parts.
const shapes = {
  block: new T.BoxGeometry(),
  globe: new T.SphereGeometry(1, 18, 12),
  rock: new T.IcosahedronGeometry(1, 0),
  diamond: new T.OctahedronGeometry(1),
  cone: new T.ConeGeometry(1, 1, 8),
  pyramid: new T.ConeGeometry(1, 1, 4),
  drum: new T.CylinderGeometry(1, 1, 1, 12),
  hoop: new T.TorusGeometry(1, 0.065, 6, 32),
}
export function sculpture() {
  const positions: number[] = [],
    colors: number[] = []
  const v = new T.Vector3(),
    m = new T.Matrix4(),
    rgb = new T.Color()
  function add(
    kind: keyof typeof shapes,
    color: string | readonly string[],
    x: number,
    y: number,
    z: number,
    w: number,
    h = w,
    d = w,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    m.makeRotationFromEuler(new T.Euler(rx, ry, rz, 'ZXY'))
      .scale(v.set(w, h, d))
      .setPosition(x, y, z)
    const { index, attributes } = shapes[kind]
    if (typeof color === 'string') rgb.set(color)
    for (let i = 0; i < (index?.count ?? attributes.position.count); i++) {
      const vertex = index ? index.getX(i) : i
      if (typeof color !== 'string' && i % 3 === 0) {
        const y = attributes.position.getY(vertex)
        rgb.set(color[y > 0.66 ? 0 : y > 0.28 ? 1 : y > 0 ? 0 : y > -0.28 ? 2 : y > -0.66 ? 0 : 1])
      }
      v.fromBufferAttribute(attributes.position, vertex).applyMatrix4(m)
      positions.push(v.x, v.y, v.z)
      colors.push(rgb.r, rgb.g, rgb.b)
    }
  }
  function finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    g.computeVertexNormals()
    g.computeBoundingBox()
    return g
  }
  return { add, finish }
}

// Two objects at different distances; each entry is a model, never a billboard.
export const landscapes = {
  yard: ['crane', 'gear'],
  arcade: ['star', 'arcade'],
  lunar: ['moon', 'lantern'],
  theatre: ['tent', 'star'],
  grove: ['tree', 'mushroom'],
  desert: ['pyramid', 'cactus'],
  power: ['coil', 'gear'],
  steam: ['mill', 'chimney'],
  fossil: ['volcano', 'skull'],
  snow: ['pine', 'cabin'],
  summit: ['cabin', 'peak'],
  glacier: ['iceberg', 'pine'],
  ice: ['iceberg', 'crystal'],
  aurora: ['moon', 'peak'],
  tundra: ['skull', 'iceberg'],
  trench: ['sub', 'angler'],
  reef: ['fish', 'coral'],
  pearl: ['shell', 'fish'],
  wreck: ['ship', 'coral'],
  jelly: ['jelly', 'shell'],
  abyss: ['gate', 'sub'],
  orbit: ['planet', 'satellite'],
  rocket: ['rocket', 'planet'],
  meteor: ['comet', 'moon'],
  nebula: ['planet', 'comet'],
  solar: ['sun', 'satellite'],
  void: ['vortex', 'planet'],
  lantern: ['lantern', 'tent'],
  ghost: ['castle', 'ghost'],
  crystal: ['crystal', 'gate'],
  inferno: ['volcano', 'gate'],
  clock: ['clock', 'hourglass'],
  eclipse: ['eclipse', 'castle'],
  obsidian: ['crystal', 'dragon'],
  dragon: ['dragon', 'castle'],
  cloud: ['skyfall', 'balloon'],
  spire: ['windbell', 'skyfall'],
  prism: ['mirror', 'gemflower'],
  fair: ['ferris', 'carousel'],
  mine: ['geode', 'starcart'],
  forge: ['anvil', 'starfire'],
} as const satisfies Record<Theme['room'], readonly [string, string]>
type ObjectKind = (typeof landscapes)[Theme['room']][number]
const navy = '#19294d',
  steel = '#526d98',
  ivory = '#f5edc8',
  gold = '#f4ac46',
  flame = '#ef653d',
  aqua = '#65e9e1',
  blue = '#3976bf',
  pine = '#25758a'
export function landmark(kind: ObjectKind, t: Theme) {
  const { add, finish } = sculpture()
  const accent = t.shell,
    trim = t.trim
  const both = [-1, 1]
  const pi = Math.PI
  const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number, a = 0) =>
    add('block', c, x, y, z, w, h, d, a)
  const ball = (c: string, x: number, y: number, z: number, r: number) => add('globe', c, x, y, z, r)
  const eye = (x: number, y: number, z: number, r: number, c = ivory) => {
    ball(navy, x, y, z, r)
    ball(c, x - 1, y + 1, z + r * 0.45, r * 0.72)
  }
  const roof = (x: number, y: number, z: number, r: number, h: number, c: string) =>
    add('pyramid', c, x, y, z, r, h, r, 0, 0, pi / 4)
  const disk = (c: string, y: number, r: number, h: number) => add('drum', c, 0, y, 0, r, h, r)
  const hoop = (c: string, r: number, angle = 0, tilt = 0, z = 0) =>
    add('hoop', c, 0, 0, z, r, r, r, angle, tilt)
  switch (kind) {
    case 'skyfall':
      for (let i = 0; i < 5; i++) {
        ball(i % 2 ? trim : ivory, 37 * (i - 2), 42 - (i - 2) ** 2 * 6, 0, 33)
        box(i % 2 ? aqua : blue, 15 * (i - 2), -28, -7, 16, 128 - 17 * (i % 3), 18)
        ball(ivory, 30 * (i - 2), -82 + 8 * (i % 2), 0, 19)
      }
      break
    case 'balloon':
      for (let i = 0; i < 8; i++)
        add(
          'globe',
          i % 2 ? ivory : accent,
          32 * Math.sin((pi * i) / 4),
          33,
          32 * Math.cos((pi * i) / 4),
          24,
          65,
          24,
        )
      for (const d of both) box(gold, d * 19, -42, 0, 5, 50, 5, -d * 0.18)
      box(steel, 0, -73, 0, 46, 29, 34)
      break
    case 'windbell':
      for (const d of both) box(ivory, d * 58, -10, 0, 16, 145, 19)
      roof(0, 78, 0, 119, 59, accent)
      disk(gold, 10, 31, 49)
      disk(ivory, -17, 42, 11)
      ball(gold, 0, -36, 0, 15)
      box(steel, 0, -87, 0, 162, 20, 85)
      break
    case 'mirror':
      add('globe', blue, 0, 8, 0, 61, 82, 11)
      add('hoop', gold, 0, 8, 0, 64, 86, 57)
      for (const d of both) box(ivory, d * 15, 15, 15, 8, 89, 6, -0.49)
      disk(accent, -78, 57, 18)
      break
    case 'gemflower':
      for (let i = 0; i < 8; i++) {
        const a = (pi * i) / 4
        add('diamond', i % 2 ? accent : trim, 56 * Math.sin(a), 56 * Math.cos(a), 0, 27, 52, 28, -a)
      }
      ball(gold, 0, 0, 20, 31)
      ball(ivory, 0, 0, 40, 19)
      break
    case 'ferris':
      hoop(gold, 80)
      for (const d of both) box(steel, d * 24, -42, -10, 13, 119, 18, d * 0.51)
      for (let i = 0; i < 10; i++) {
        const a = (pi * i) / 5
        box(ivory, 38 * Math.sin(a), 38 * Math.cos(a), 0, 5, 79, 4, -a)
        box(i % 2 ? accent : trim, 80 * Math.sin(a), 80 * Math.cos(a), 12, 27, 21, 22)
      }
      ball(flame, 0, 0, 12, 23)
      ball(ivory, 0, 0, 28, 12)
      break
    case 'carousel':
      disk(gold, -59, 86, 19)
      disk(steel, 0, 9, 137)
      for (let i = 0; i < 7; i++) {
        const x = 65 * Math.sin((i * 2 * pi) / 7),
          z = 65 * Math.cos((i * 2 * pi) / 7)
        box(ivory, x, 0, z, 5, 120, 5)
        add('globe', i % 2 ? accent : gold, x, -9 + 12 * Math.sin(i * 2), z, 19, 11, 13)
      }
      add('cone', flame, 0, 72, 0, 94, 62, 94)
      disk(gold, 44, 98, 10)
      ball(ivory, 0, 103, 0, 11)
      break
    case 'geode':
      for (let i = -3; i <= 3; i++) {
        add('rock', steel, 25 * i, -48, 0, 29)
        add('diamond', i % 2 ? trim : accent, 26 * i, 4, 7, 24, 97 - 18 * Math.abs(i), 24, -i * 0.24)
      }
      break
    case 'starcart':
      for (let i = -2; i <= 2; i++)
        add('diamond', i % 2 ? gold : trim, i * 27, 29, 0, 22, 59, 25, -i * 0.41)
      box(steel, 0, -21, 0, 155, 58, 82)
      box(accent, 0, 3, 0, 167, 13, 88)
      for (const d of both) {
        ball(navy, d * 49, -64, 28, 21)
        ball(gold, d * 49, -64, 45, 10)
      }
      break
    case 'anvil':
      box(steel, 0, -77, 0, 149, 28, 99)
      box(navy, 0, -46, 0, 72, 57, 72)
      box(steel, 0, -16, 0, 189, 39, 84)
      box(gold, 0, 6, 0, 108, 13, 72)
      box(steel, 19, 64, 0, 93, 43, 65, -0.4)
      box(flame, -41, 71, 0, 125, 16, 16, -0.4)
      break
    case 'starfire':
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4
        add('diamond', i % 2 ? flame : gold, 70 * Math.sin(a), 70 * Math.cos(a), 0, 20, 41, 19, -a)
      }
      ball(gold, 0, 0, 0, 54)
      ball(ivory, 0, 0, 25, 39)
      hoop(accent, 86, 0.44, 1.1)
      break
    case 'planet': {
      const palette = [
        ['#458dc6', '#96dfdc', '#24549e'],
        ['#e28255', '#ffd291', '#af5259'],
        ['#9465c9', '#dfaeff', '#634596'],
      ][t.bay]
      // One closed sphere. Each latitude is a band of faces; the rear ring is
      // depth-tested behind the planet and the front arc crosses the equator.
      add('globe', palette, 0, 0, 0, 61, 61, 61, -0.24)
      hoop(gold, 88, 0.36, 1.19)
      hoop(ivory, 102, 0.36, 1.19)
      ball(ivory, 71, 59, -33, 12)
      break
    }
    case 'satellite':
      box(steel, 0, 0, 0, 172, 8, 8)
      for (const s of both) {
        box(ivory, s * 69, 0, 0, 74, 56, 9)
        for (let i = 0; i < 4; i++)
          for (let j = 0; j < 3; j++)
            box((i + j) % 3 ? blue : '#73b5de', s * (43 + i * 17), j * 17 - 17, 6, 15, 15, 5)
      }
      box(gold, 0, 0, 0, 53, 64, 45)
      box(ivory, 0, 6, 22, 45, 41, 9)
      add('drum', navy, 0, 7, 33, 17, 16, 17, 0, pi / 2)
      eye(0, 7, 43, 12, aqua)
      disk(steel, 39, 6, 20)
      add('cone', ivory, 0, 55, 0, 33, 23, 33, pi)
      disk(steel, 70, 2, 22)
      ball(flame, 0, 81, 0, 5)
      for (const i of both) add('drum', navy, i * 14, -37, 0, 9, 13, 9)
      break
    case 'moon':
    case 'eclipse':
      ball(kind === 'moon' ? ivory : '#312647', 0, 0, 0, 66)
      if (kind === 'eclipse') hoop('#ff9149', 70)
      else
        for (const [x, y, r] of [
          [-24, 28, 14],
          [28, 12, 9],
          [-16, -24, 17],
          [27, -38, 7],
        ])
          add('rock', '#bcabc6', x, y, Math.sqrt(66 ** 2 - x * x - y * y), r, r, r * 0.25)
      break
    case 'sun':
    case 'vortex':
      ball(kind === 'sun' ? gold : '#14112e', 0, 0, 0, 57)
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6
        if (kind === 'sun')
          add('diamond', i % 2 ? flame : ivory, -Math.sin(a) * 69, Math.cos(a) * 69, 0, 10, 22, 10, a)
        else
          add(
            'rock',
            i % 2 ? trim : accent,
            Math.cos(a) * 94,
            Math.sin(a) * 31,
            Math.sin(a) * 88,
            6 + (i % 5),
          )
      }
      hoop(kind === 'sun' ? flame : trim, 75, 0.2, 1.18)
      hoop(kind === 'sun' ? ivory : accent, 85, 0.2, 1.22)
      break
    case 'rocket':
      disk(ivory, 0, 29, 97)
      add('cone', flame, 0, 65, 0, 30, 46, 30)
      eye(0, 13, 27, 18, blue)
      disk(steel, -49, 26, 14)
      for (const s of both) box(flame, s * 32, -34, 0, 17, 48, 20, s * 0.4)
      add('diamond', gold, 0, -71, 0, 17, 36, 17)
      break
    case 'comet':
      for (const i of [-1, 0, 1])
        add('diamond', i ? trim : aqua, 30, 36 + i * 21, -15, 15, 78, 14, -0.81)
      add('rock', steel, -28, -21, 0, 48)
      for (const i of both) add('rock', accent, 10 * i - 34, -14 + i * 13, 40, 12)
      break
    case 'sub':
    case 'fish':
    case 'angler':
      add('globe', kind === 'sub' ? gold : kind === 'angler' ? steel : accent, 6, 0, 0, 67, 43, 37)
      add('diamond', kind === 'sub' ? steel : trim, -62, 0, 0, 26, 45, 13)
      if (kind === 'sub') {
        box(gold, 0, 46, 0, 19, 43, 16)
        box(steel, 11, 66, 0, 33, 13, 17)
        for (let i = -1; i < 2; i++) eye(i * 32 + 7, 0, i ? 30 : 37, 15, blue)
      } else {
        eye(40, 7, 29, 10)
        add('diamond', gold, -9, -10, 35, 23, 13, 10, 0.33)
        if (kind === 'angler') {
          box(steel, 15, 47, 0, 6, 35, 6)
          box(steel, 37, 62, 0, 50, 6, 6)
          ball(aqua, 61, 58, 0, 13)
        } else add('diamond', ivory, 0, 37, 0, 24, 24, 8)
      }
      break
    case 'coral':
    case 'cactus':
      for (let i = -2; i <= 2; i++) {
        const tone = kind === 'coral' ? [flame, accent, '#fc94b6'][Math.abs(i)] : pine
        const y = 58 - Math.abs(i) * 21,
          z = (i % 2) * 23
        add('drum', tone, i * 27, (y - 57) / 2, z, 12, 57 + y, 12)
        ball(tone, i * 27, y, z, 12)
        ball(kind === 'coral' ? gold : '#ef87a6', i * 27, y + 12, z, 7)
      }
      box(kind === 'coral' ? flame : pine, 0, -50, 0, 114, 23, 37)
      break
    case 'jelly':
    case 'ghost':
      add('globe', kind === 'jelly' ? trim : '#c7bef5', 0, 23, 0, 58, 43, 47)
      for (const i of both) eye(i * 18, 20, 42, 8)
      for (let i = -2; i <= 2; i++) {
        const y = kind === 'ghost' ? -14 : -29
        add(
          'diamond',
          i % 2 ? trim : '#b4caff',
          i * 21,
          y,
          0,
          kind === 'ghost' ? 20 : 8,
          38 + 10 * (i % 2),
          18,
          i * 0.13,
        )
      }
      break
    case 'shell':
      for (let i = -3; i <= 3; i++)
        add(
          'globe',
          i % 2 ? trim : '#df92a8',
          -Math.sin(i * 0.38) * 42,
          Math.cos(i * 0.38) * 42 - 29,
          -26,
          21,
          48,
          17,
          i * 0.38,
        )
      add('globe', accent, 0, -36, 0, 79, 18, 56)
      ball(ivory, 0, 0, 25, 33)
      break
    case 'ship':
      box(navy, 0, -40, 0, 127, 32, 47)
      box(gold, 0, -24, 0, 149, 10, 55)
      box(steel, 0, 24, 0, 8, 120, 8)
      for (const s of both)
        add('cone', s === 1 ? ivory : flame, s * 31, 20, 0, 36, s === 1 ? 95 : 65, 18)
      box(flame, 18, 80, 0, 42, 17, 4)
      break
    case 'gear':
    case 'clock':
      hoop(gold, 61)
      add('drum', navy, 0, 0, 0, 56, 28, 56, 0, pi / 2)
      for (let i = 0; i < 12; i++) {
        const a = (i * pi) / 6,
          r = kind === 'gear' ? 64 : 47
        box(
          kind === 'gear' ? gold : ivory,
          -Math.sin(a) * r,
          Math.cos(a) * r,
          kind === 'gear' ? 0 : 16,
          kind === 'gear' ? 21 : 5,
          kind === 'gear' ? 28 : 12,
          kind === 'gear' ? 23 : 6,
          a,
        )
      }
      if (kind === 'clock') {
        box(ivory, 0, 18, 21, 6, 39, 5)
        box(gold, 13, -8, 21, 7, 34, 6, 1.05)
      }
      eye(0, 0, 18, kind === 'gear' ? 24 : 8, gold)
      break
    case 'hourglass':
      for (const s of both) {
        disk(gold, s * 69, 52, 10)
        add('cone', s > 0 ? trim : gold, 0, s * 32, 0, 43, 64, 43, s > 0 ? pi : 0)
        box(steel, s * 45, 0, 0, 7, 135, 8)
      }
      ball(ivory, 0, 0, 0, 6)
      break
    case 'coil':
    case 'chimney':
      disk(steel, 0, 34, 132)
      for (let i = 0; i < 4; i++) disk(kind === 'coil' ? aqua : flame, i * 31 - 45, 40, 12)
      if (kind === 'coil') ball(gold, 0, 74, 0, 21)
      else for (let i = 0; i < 3; i++) add('rock', ivory, i * 15, 80 + i * 14, 0, 12 + 5 * i)
      break
    case 'crane':
      box(gold, -40, 0, 0, 20, 137, 25)
      box(gold, 0, 62, 0, 163, 13, 24)
      box(steel, -40, 30, 8, 50, 35, 39)
      box(aqua, -40, 32, 29, 34, 19, 5)
      box(navy, 52, 16, 0, 5, 89, 6)
      for (const s of both) box(flame, 52 + s * 12, -42, 0, 11, 34, 15, s * 0.5)
      break
    case 'arcade':
      box(accent, 0, 0, 0, 91, 135, 79)
      box(navy, 0, 15, 41, 77, 58, 13)
      box(aqua, 0, 16, 49, 61, 40, 5)
      box(gold, 0, -30, 52, 86, 14, 32)
      ball(flame, -19, -18, 59, 9)
      break
    case 'star':
      for (let i = 0; i < 5; i++) {
        const a = i * pi * 0.4
        add('diamond', i % 2 ? gold : ivory, -Math.sin(a) * 36, Math.cos(a) * 36, 0, 32, 47, 27, a)
      }
      ball(gold, 0, 0, 0, 32)
      break
    case 'tent':
    case 'cabin':
    case 'mill':
    case 'castle':
      box(kind === 'castle' ? steel : '#935557', 0, -36, 0, 115, 99, 93)
      roof(0, 36, 0, 104, 75, kind === 'cabin' ? ivory : accent)
      box(navy, 0, -57, 47, 30, 57, 9)
      for (const s of both) {
        box(gold, s * 37, -20, 48, 19, 28, 6)
        if (kind === 'castle') {
          add('drum', navy, s * 60, -5, 3, 25, 152, 25)
          add('cone', accent, s * 60, 87, 3, 34, 54, 34)
          box(gold, s * 60, 41, 27, 9, 21, 4)
        }
      }
      if (kind === 'mill') {
        for (let i = 0; i < 4; i++) {
          const a = 0.65 + (i * pi) / 2
          box(ivory, -Math.sin(a) * 40, Math.cos(a) * 40 + 23, 59, 17, 71, 7, a)
        }
        ball(gold, 0, 23, 62, 11)
      }
      if (kind === 'tent') box(flame, 11, 82, 0, 26, 18, 6)
      break
    case 'mushroom':
    case 'tree':
    case 'pine':
      disk(kind === 'mushroom' ? ivory : '#824752', -32, 18, 99)
      if (kind === 'pine')
        for (let i = 0; i < 3; i++) {
          add('cone', pine, 0, -18 + i * 35, 0, 73 - i * 12, 76, 73 - i * 12)
          add('cone', ivory, 0, -7 + i * 35, 0, 62 - i * 12, 65, 62 - i * 12)
        }
      else if (kind === 'tree') {
        for (let i = -1; i <= 1; i++)
          add('rock', i ? pine : trim, i * 40, 47 - Math.abs(i) * 32, i * 14, 55)
      } else {
        add('globe', flame, 0, 33, 0, 78, 48, 74)
        for (let i = -1; i <= 1; i++) ball(ivory, i * 37, i ? 34 : 55, 62, 10)
      }
      break
    case 'lantern':
      add('globe', flame, 0, 0, 0, 54, 66, 54)
      for (const s of both) disk(gold, s * 60, 36, 14)
      for (let i = 0; i < 6; i++) {
        const a = (i * pi) / 3
        add('globe', gold, Math.sin(a) * 45, 0, Math.cos(a) * 45, 11, 46, 11)
      }
      box(gold, 0, -78, 0, 9, 27, 9)
      break
    case 'peak':
    case 'volcano':
    case 'pyramid':
      for (let i = -1; i <= 1; i++) {
        const hot = kind === 'volcano',
          desert = kind === 'pyramid'
        const y = i ? -39 : -7,
          x = i * 59,
          z = i ? -62 : 0
        roof(x, y, z, 104, 155, desert ? '#cf8853' : hot ? '#774054' : steel)
        roof(x, y + 49, z, 48, 65, hot ? flame : desert ? gold : ivory)
      }
      if (kind === 'volcano') for (const s of both) add('rock', gold, s * 16, 87, 0, 9)
      break
    case 'iceberg':
    case 'crystal':
      for (let i = -1; i <= 1; i++)
        add(
          'diamond',
          i ? (kind === 'iceberg' ? aqua : accent) : trim,
          i * 40,
          i ? -25 : 0,
          i * 15,
          41,
          i ? 75 : 105,
          45,
          -i * 0.33,
        )
      break
    case 'gate':
      for (const s of both) {
        box(steel, s * 57, -20, 0, 30, 141, 51)
        for (let i = 0; i < 4; i++) box(i % 2 ? navy : accent, s * 57, -65 + i * 34, 0, 37, 8, 59)
      }
      box(gold, 0, 49, 0, 159, 22, 69)
      roof(0, 72, 0, 97, 46, navy)
      add('diamond', trim, 0, -4, 0, 24, 40, 24)
      break
    case 'skull':
    case 'dragon': {
      const dragon = kind === 'dragon',
        skin = dragon ? '#573476' : ivory
      add('rock', skin, 0, 13, 0, 77, 67, 66)
      box(skin, 0, -19, 44, 79, 42, 55)
      box(dragon ? flame : navy, 0, -41, 49, 69, 9, 40)
      for (const s of both) {
        add('cone', gold, s * 49, 68, -16, 16, 67, 16, -s * 0.38)
        eye(s * 33, 19, 47, 18, dragon ? flame : navy)
        ball(navy, s * 17, -14, 71, 6)
        add('cone', ivory, s * 25, -43, 68, 7, 22, 7, pi)
        if (dragon) add('diamond', accent, s * 71, 0, -25, 26, 70, 14, -s * 0.65)
      }
      break
    }
    default: {
      const exhaustive: never = kind
      throw Error(exhaustive)
    }
  }
  // A stepped footing ties land-based objects to the distant terrain.
  if (!drifting.has(kind)) {
    const base = ['gear', 'skull', 'dragon', 'clock', 'shell', 'coral', 'ship', 'cactus'].includes(kind)
      ? -54
      : ['peak', 'volcano', 'pyramid', 'iceberg', 'crystal'].includes(kind)
        ? -91
        : -69
    box(t.sky, 0, base - 18, 0, 156, 42, 102)
    box(trim, 0, base - 4, 0, 168, 10, 107)
    for (let i = -2; i <= 2; i++) {
      const h = 89 + 17 * ((t.no + i + 3) % 3)
      box(i % 2 ? navy : steel, i * 30, base - 34 - h / 2, 0, 30, h, 80)
    }
  }
  return finish()
}

function distanceLayer(t: Theme) {
  const { add, finish } = sculpture()
  const space = t.frame === 4,
    sea = t.frame === 3
  for (let i = 0; i < 88; i++) {
    const x = ((i * 173 + t.no * 29) % 1450) - 725,
      y = ((i * i * 31 + i * 83 + t.no * 19) % 935) - 438,
      z = -270 + (i % 6) * 47
    const r = 1.3 + (i % 4) * 0.94
    add(sea ? 'rock' : 'block', i % 6 ? t.trim : ivory, x, y, z, r, r, r)
  }
  for (let i = -8; i <= 8; i++) {
    const x = i * 86,
      h = 90 + ((t.no * 31 + Math.abs(i) * 81 + i * 36) % 128)
    if (space) {
      add('rock', i % 2 ? steel : navy, x, -h - 105, (i % 3) * 20, h / 6, h / 7, h / 5, i)
    } else if (sea || t.frame === 2 || t.frame >= 6) {
      add('cone', i % 2 ? navy : t.sky, x, -354, (i % 3) * 30, 118, 2 * h, 124)
    } else {
      add('block', i % 2 ? navy : t.sky, x, -358, (i % 3) * 32, 82, 2 * h, 80)
      for (let j = -1; j <= 1; j++)
        add('block', j ? steel : gold, x + j * 22, h - 375, 43 + (i % 3) * 32, 11, 10, 9)
    }
  }
  return finish()
}
const drifting = new Set<ObjectKind>([
  'moon',
  'satellite',
  'planet',
  'rocket',
  'comet',
  'vortex',
  'sun',
  'jelly',
  'angler',
  'sub',
  'ghost',
  'fish',
  'star',
  'eclipse',
  'lantern',
])
export function makeLandscape() {
  const root = new T.Group()
  const solid = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    metalness: 0.09,
    roughness: 0.73,
  })
  const skyMaterial = new T.MeshBasicMaterial({ vertexColors: true })
  const sky = new T.PlaneGeometry(2500, 3400, 1, 32)
  const colors = new T.BufferAttribute(new Float32Array(sky.attributes.position.count * 3), 3)
  sky.setAttribute('color', colors)
  const dome = new T.Mesh(sky, skyMaterial)
  dome.position.set(405, -568, -1250)
  root.add(dome)
  const bodies: any[] = []
  function clear() {
    for (const b of bodies) {
      root.remove(b)
      b.geometry.dispose()
    }
    bodies.length = 0
  }
  function build(t?: Theme) {
    clear()
    root.visible = !!t
    if (!t) return
    const [left, right] = landscapes[t.room]
    root.name = 'landscape-' + t.no
    const night = new T.Color(t.sky).multiplyScalar(0.13)
    const skyColor = new T.Color(t.sky).multiplyScalar(0.76)
    const paint = new T.Color()
    for (let i = 0; i < colors.count; i++) {
      const h = sky.attributes.position.getY(i)
      paint.copy(night).lerp(skyColor, Math.max(0, 1 - Math.abs(h + 205) / 730))
      colors.setXYZ(i, paint.r, paint.g, paint.b)
    }
    colors.needsUpdate = true
    const distance = new T.Mesh(distanceLayer(t), solid)
    distance.position.set(405, -564, -896)
    distance.name = 'skyline'
    root.add(distance)
    bodies.push(distance)
    for (const [i, kind] of [left, right].entries()) {
      const b = new T.Mesh(landmark(kind, t), solid)
      const side = i ? 1 : -1
      const flying = drifting.has(kind)
      b.name = kind
      b.position.set(
        405 + side * (207 + t.bay * 7),
        -(flying ? 523 : 578) + side * (t.bay - 1) * 27,
        i ? -629 : -704,
      )
      b.scale.setScalar((i ? 0.88 : 1.06) * (1 + 0.035 * t.variant))
      if (kind === 'satellite') b.rotation.z = -0.42
      if (kind === 'rocket') b.rotation.z = -0.22
      b.userData = { y: b.position.y, flying, angle: -side * 0.35 }
      root.add(b)
      bodies.push(b)
    }
    update(0, 0)
  }
  function update(seconds: number, parallax: number) {
    for (let i = 1; i < bodies.length; i++) {
      const b = bodies[i],
        data = b.userData
      b.rotation.y =
        data.angle + parallax * 0.21 + (data.flying ? 0.27 * Math.sin(0.68 * seconds + i) : 0)
      b.position.y = data.y + (data.flying ? 9 * Math.sin(seconds * 0.84 + i) : 0)
    }
  }
  return {
    root,
    build,
    update,
    dispose() {
      clear()
      sky.dispose()
      solid.dispose()
      skyMaterial.dispose()
    },
  }
}
