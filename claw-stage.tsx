import { makeLandscape } from './claw-landscape.ts'
import { lastDragon } from './claw-creatures.ts'
import { studio, rolledBox, plushMaker } from './claw-materials.ts'
import { Badge, InspectIcon } from './claw-icons.tsx'
import { portrait, platformWindow } from './claw-art.ts'
import { machine, paints } from './claw-arcade.ts'
import {
  habitat,
  secretBoss,
  royalToy,
  motorMax,
  formatAt,
  stageNo,
  district,
  crowned,
} from './claw-journey.ts'
import React, { useEffect, useRef } from 'react'
// @ts-expect-error Local, pinned Three.js distribution
import * as T from './claw-three.min.mjs'
import type { Preferences } from './claw-settings.tsx'
import type { Journey } from './claw-journey.ts'

type Props = {
  kind: 'train' | 'sound' | 'stick' | 'toy' | 'arcade' | 'gear'
  prefs: Preferences
  p?: Journey
  id?: number
  design?: string
  car?: number
  quiet?: boolean
  checked?: boolean
  label: string
  action?: () => void
  expanded?: boolean
}
// A single canvas moves between station views. The game keeps its own camera and clock.
let renderer: any
const navy = '#183351',
  black = '#0b192f',
  red = '#f05239',
  brass = '#ffb94e',
  ivory = '#ffe7b2',
  mint = '#55ffdc',
  blue = '#2d91af'
function build(opts: Props) {
  const lobby = opts.kind === 'arcade' && opts.car === undefined && !!opts.p
  const scene = new T.Scene(),
    root = new T.Group(),
    camera = new T.PerspectiveCamera(45, 2, 0.1, 60)
  scene.add(root)
  const own = new Set<any>()
  const use = (o: any) => {
    own.add(o)
    return o
  }
  const surfaces = studio(scene)
  const makePlush = plushMaker(surfaces, use, opts.kind === 'toy')
  const cube = use(rolledBox()),
    sphere = use(new T.SphereGeometry(1, 18, 12)),
    disk = use(new T.CylinderGeometry(1, 1, 1, 32)),
    cone = use(new T.ConeGeometry(1, 1, 18))
  const mats = new Map<string, any>()
  const anim: ((t: number, o: Props) => void)[] = []
  function group(parent: any, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  function mesh(
    g: any,
    shape: any,
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!mats.has(color))
      mats.set(
        color,
        use(
          new T.MeshStandardMaterial({
            color,
            roughness: color === brass ? 0.33 : color === black ? 0.51 : 0.38,
            roughnessMap: color === mint ? null : surfaces.grain,
            metalness: color === brass ? 0.79 : color === navy ? 0.48 : 0.14,
            emissive: color === mint || color === ivory ? color : 0,
            emissiveIntensity: color === mint ? 0.58 : 0.14,
          }),
        ),
      )
    const item = new T.Mesh(shape, mats.get(color))
    item.position.set(x, y, z)
    item.scale.set(w, h, d)
    g.add(item)
    return item
  }
  const box = (g: any, c: string, x: number, y: number, z: number, w: number, h: number, d: number) =>
    mesh(g, cube, c, x, y, z, w, h, d)
  const oval = (g: any, c: string, x: number, y: number, z: number, w: number, h = w, d = w) =>
    mesh(g, sphere, c, x, y, z, w, h, d)
  function drum(
    g: any,
    c: string,
    x: number,
    y: number,
    z: number,
    r: number,
    height: number,
    axis = 'y',
  ) {
    const m = mesh(g, disk, c, x, y, z, r, height, r)
    if (axis === 'z') m.rotation.x = Math.PI / 2
    if (axis === 'x') m.rotation.z = Math.PI / 2
    return m
  }
  // Extruded faceplates with a narrow rolled edge.
  function plate(
    g: any,
    c: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    r = 0.12,
  ) {
    const s = new T.Shape(),
      a = w / 2,
      b = h / 2
    s.moveTo(-a + r, -b)
    s.lineTo(a - r, -b)
    s.quadraticCurveTo(a, -b, a, -b + r)
    s.lineTo(a, b - r)
    s.quadraticCurveTo(a, b, a - r, b)
    s.lineTo(-a + r, b)
    s.quadraticCurveTo(-a, b, -a, b - r)
    s.lineTo(-a, -b + r)
    s.quadraticCurveTo(-a, -b, -a + r, -b)
    const geo = use(
      new T.ExtrudeGeometry(s, {
        depth: d,
        bevelSize: 0.025,
        bevelThickness: 0.025,
        bevelSegments: 2,
        curveSegments: 4,
      }),
    )
    return mesh(g, geo, c, x, y, z - d / 2, 1, 1, 1)
  }
  function doll(g: any, id: number, x: number, y: number, z: number, r: number) {
    const a = group(g, x, y, z)
    makePlush(a, id, r, undefined, lobby ? 0 : opts.p?.outfit[id])
    anim.push((t) => (a.rotation.z = 0.06 * Math.sin(t * 2 + x)))
    return a
  }
  function cabinet(g: any, color: string, id: number) {
    const other =
      lobby && opts.p
        ? habitat(stageNo(opts.p)).find((n) => n !== id && n !== royalToy(stageNo(opts.p!)))!
        : (id + 1) % 8
    plate(g, color, 0, -0.95, 0, 1.94, 1.04, 1.24)
    plate(g, color, 0, 1.19, 0, 2, 0.49, 1.29)
    plate(g, black, 0, 0.24, -0.58, 1.97, 1.68, 0.04)
    for (const d of [-1, 1]) {
      box(g, brass, 0.95 * d, 0.24, 0.53, 0.09, 1.59, 0.12)
      box(g, mint, 0.94 * d, 0.24, 0.61, 0.035, 1.49, 0.015)
      oval(g, ivory, d * 0.71, 1.21, 0.68, 0.087)
    }
    box(g, ivory, 0, 1.22, 0.68, 1.1, 0.11, 0.025)
    box(g, navy, 0, -1.08, 0.64, 1.11, 0.39, 0.06)
    box(g, brass, 0, -0.89, 0.69, 1.2, 0.07, 0.05)
    const glass = use(
      new T.MeshStandardMaterial({
        color: 0xc9edff,
        metalness: 0.44,
        roughness: 0.13,
        envMapIntensity: 1.7,
        transparent: true,
        opacity: 0.105,
        depthWrite: false,
      }),
    )
    const pane = new T.Mesh(use(new T.PlaneGeometry(1.8, 1.57)), glass)
    pane.position.set(0, 0.24, 0.594)
    g.add(pane)
    const design = opts.kind === 'arcade' ? opts.design : undefined
    if (design) {
      const [, speed, sway, ball, pos] = design.split('').map(Number)
      const x = (pos - 1) * 0.45
      const target = doll(g, id, x, -0.02, 0.1, 0.42)
      if (ball) oval(g, red, ball === 1 ? -0.63 : 0.63, -0.21, 0.49, 0.19)
      anim.push((t) => (target.position.x = x + Math.sin(t * (1 + speed * 0.54)) * sway * 0.119))
    } else if (opts.kind === 'arcade' && opts.p?.trip === 'road' && formatAt(opts.p) !== '봉제') {
      const carton = (x: number, scale: number, face: number) => {
        const pack = group(g, x, -0.43 + scale, 0.12)
        box(pack, brass, 0, 0, 0, scale * 2, scale * 2, scale * 2)
        box(pack, navy, 0, 0, scale, scale * 1.74, scale * 1.7, 0.04)
        box(pack, red, 0, scale * 0.91, 0, scale * 2.1, scale * 0.28, scale * 2.1)
        doll(pack, face, 0, -0.03, scale, scale * 0.66)
      }
      carton(-0.34, 0.37, id)
      if (formatAt(opts.p) === '상자') carton(0.4, 0.29, other)
      else doll(g, other, 0.42, -0.16, 0.23, 0.32)
    } else {
      doll(g, id, -0.23, -0.08, 0.1, 0.41)
      doll(g, other, 0.44, -0.22, 0.16, 0.29)
    }
    const hand = group(g, 0, 0.98, 0)
    drum(hand, ivory, 0, -0.19, 0, 0.035, 0.39)
    drum(hand, brass, 0, -0.39, 0, 0.13, 0.19)
    for (const d of [-1, 1])
      box(hand, ivory, d * 0.16, -0.57, 0, 0.055, 0.39, 0.052).rotation.z = d * 0.6
    anim.push((t) => (hand.position.x = Math.sin(t * 1.4) * 0.51))
  }
  function train() {
    const medals = opts.p?.medals ?? 0
    const enamel = medals >= 6 ? '#5437ba' : medals >= 2 ? '#15488c' : red
    const car = opts.car ?? 0,
      joined = !!((opts.p?.fleet ?? 0) & (1 << car)),
      id = opts.id ?? -1
    const tint = [blue, red, '#8756c4', '#798897', '#439574', '#df7731', '#4871ab', '#bc405e'][car]
    for (const d of [-1, 1]) box(root, '#61819e', 0, -1.24, d * 0.58, 12, 0.12, 0.11)
    for (let i = -10; i <= 10; i++) {
      const tie = box(root, navy, i * 0.62, -1.36, 0, 0.34, 0.16, 1.85)
      anim.push((t) => (tie.position.x = i * 0.62 + ((t * 1.68) % 0.62)))
    }
    const body = group(root, 0, -0.04, 0)
    anim.push((t) => (body.position.y = -0.04 + Math.sin(7 * t) * 0.017))
    const carBody = group(body, 1.88, 0, 0)
    const engine = group(body, -1.61, 0, 0)
    box(body, black, 0, -0.64, 0, 6.33, 0.18, 0.28)
    for (const [g, w] of [
      [engine, 3.49],
      [carBody, 2.67],
    ] as const) {
      plate(g, navy, 0, -0.56, 0, w, 0.25, 1.51)
      box(g, brass, 0, -0.41, 0, w + 0.06, 0.08, 1.55)
      for (const x of g === engine ? [-1.19, -0.29, 0.82] : [-0.83, 0.83]) {
        const wheel = group(g, x, -0.81, 0.68)
        drum(wheel, black, 0, 0, 0, 0.381, 0.24, 'z')
        drum(wheel, brass, 0, 0, 0.14, 0.338, 0.06, 'z')
        drum(wheel, enamel, 0, 0, 0.18, 0.285, 0.043, 'z')
        for (let i = 0; i < 3; i++)
          box(wheel, navy, 0, 0, 0.216, 0.53, 0.048, 0.04).rotation.z = (i * Math.PI) / 3
        drum(wheel, ivory, 0, 0, 0.25, 0.105, 0.043, 'z')
        anim.push((t) => (wheel.rotation.z = t * 4.41))
      }
    }
    const rod = box(engine, ivory, -0.17, -0.78, 1.01, 2.18, 0.075, 0.07)
    anim.push((t) => {
      rod.position.x = -0.17 + 0.16 * Math.cos(t * 4.41)
      rod.position.y = -0.8 + 0.16 * Math.sin(t * 4.41)
    })
    drum(engine, enamel, -0.55, 0.23, 0, 0.62, 2.21, 'x')
    for (const x of [-1.67, -1.32, -0.57, 0.23]) drum(engine, brass, x, 0.23, 0, 0.644, 0.082, 'x')
    drum(engine, black, -1.745, 0.23, 0, 0.519, 0.108, 'x')
    drum(engine, ivory, -1.83, 0.23, 0, 0.305, 0.1, 'x')
    drum(engine, navy, -1.1, 0.98, 0, 0.218, 0.75)
    drum(engine, brass, -1.1, 1.35, 0, 0.319, 0.19)
    drum(engine, brass, -0.36, 0.87, 0, 0.211, 0.33)
    for (let i = 0; i < 4; i++) {
      const steam = oval(engine, '#a6cfdd', -1.1, 1.6, 0, 0.12)
      anim.push((t) => {
        const u = (t * 0.53 + i * 0.25) % 1
        steam.position.set(-1.1 + u * u * 1.26, 1.56 + 0.77 * u, 0)
        steam.scale.setScalar(0.14 * Math.sin(Math.PI * u))
      })
    }
    plate(engine, enamel, 1.02, 0.47, 0, 1.26, 1.76, 1.34)
    plate(engine, brass, 1.02, 0.72, 0.68, 0.93, 0.99, 0.04)
    plate(engine, black, 1.02, 0.72, 0.738, 0.804, 0.89, 0.025)
    plate(engine, navy, 1, 1.39, 0, 1.64, 0.2, 1.61)
    if (medals >= 2) {
      for (const sign of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const wing = oval(
            engine,
            brass,
            -0.52 + sign * (0.52 - i * 0.085),
            0.46 - i * 0.16,
            0.66,
            0.44 - i * 0.065,
            0.073,
            0.06,
          )
          wing.rotation.z = sign * (0.48 - i * 0.07)
        }
      drum(engine, brass, -0.52, 0.23, 0.69, 0.28, 0.09, 'z')
      oval(engine, medals >= 6 ? mint : ivory, -0.52, 0.23, 0.76, 0.19, 0.19, 0.09)
    }
    if (medals >= 6) {
      const crest = group(engine, 1, 1.52, 0)
      drum(crest, brass, 0, 0.02, 0, 0.46, 0.12)
      for (let i = 0; i < 7; i++) {
        const a = (i * Math.PI * 2) / 7
        const x = 0.4 * Math.cos(a),
          z = 0.4 * Math.sin(a)
        const h = i % 2 ? 0.27 : 0.42
        oval(crest, brass, x, h / 2, z, 0.123, h * 0.65, 0.123)
        oval(crest, mint, x, h, z, 0.087)
      }
      anim.push((t) => (crest.rotation.y = t * 0.48))
    }
    if (id >= 0) doll(engine, id, 1, 0.62, 0.81, 0.344)
    else box(engine, mint, 1, 0.58, 0.8, 0.51, 0.06, 0.043)
    plate(carBody, tint, 0, 0.19, 0, 2.56, 1.28, 1.32)
    plate(carBody, navy, 0, 0.932, 0, 2.74, 0.22, 1.54)
    box(carBody, brass, 0, -0.19, 0.72, 2.57, 0.077, 0.081)
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 0.784
      plate(carBody, black, x, 0.35, 0.692, 0.62, 0.66, 0.037, 0.095)
      if (joined && car === 0 && j === 1) {
        const machine = group(carBody, x, 0.35, 0.82)
        machine.scale.setScalar(0.213)
        cabinet(machine, red, 2)
      } else if (j === 0 && opts.p && opts.p.staff >= 0 && opts.p.staff !== id)
        doll(carBody, opts.p.staff, x, 0.31, 0.78, 0.262)
      else if (j === 2 && opts.p && opts.p.partner >= 0 && opts.p.partner !== id)
        doll(carBody, opts.p.partner, x, 0.31, 0.78, 0.262)
      else box(carBody, joined ? ivory : blue, x, 0.35, 0.72, 0.46, 0.47, 0.018)
    }
    // Carriage-specific roof fittings stay visible when the train is rotated.
    const roof = group(carBody, 0, 1.05, 0)
    if (car === 0) {
      drum(roof, brass, -0.34, 0.16, 0, 0.09, 0.36)
      oval(roof, red, -0.34, 0.41, 0, 0.21)
      for (const x of [0.25, 0.6]) drum(roof, mint, x, 0.06, 0, 0.128, 0.12)
    } else if (car === 1) {
      const wheel = group(roof, 0, 0.32, 0)
      for (let j = 0; j < 4; j++)
        box(wheel, brass, 0, 0, 0, 0.21, 0.89, 0.12).rotation.z = (j * Math.PI) / 4
      drum(wheel, brass, 0, 0, 0, 0.34, 0.22, 'z')
      drum(wheel, navy, 0, 0, 0, 0.16, 0.25, 'z')
      anim.push((t) => (wheel.rotation.z = t))
    } else if (car === 2) {
      oval(roof, mint, 0, 0.12, 0, 0.48, 0.42, 0.48)
      drum(roof, brass, 0, 0.12, 0, 0.53, 0.07)
      for (const x of [-0.67, 0.67]) drum(roof, ivory, x, 0.18, 0, 0.07, 0.42)
    } else if (car === 3 || car === 6) {
      for (const x of [-0.59, 0.08, 0.76]) {
        const h = car === 3 ? 0.5 : 0.34
        if (car === 3) box(roof, '#c5743f', x, 0.23, 0, 0.59, h, 0.68)
        else drum(roof, brass, x, 0.16, 0, 0.27, h)
        box(roof, car === 3 ? brass : navy, x, h / 2, 0, 0.13, h + 0.03, 0.69)
      }
    } else if (car === 4) {
      oval(roof, ivory, 0, 0.17, 0, 0.62, 0.3, 0.36)
      for (const x of [-0.48, 0.48]) oval(roof, ivory, x, 0.27, 0, 0.22, 0.18, 0.22)
    } else if (car === 5) {
      plate(roof, brass, 0, 0.27, 0, 1.05, 0.64, 0.12)
      box(roof, blue, 0, 0.28, 0.08, 0.86, 0.46, 0.08)
      oval(roof, ivory, 0.22, 0.35, 0.13, 0.106)
    } else {
      drum(roof, navy, 0, 0.3, 0, 0.05, 0.76)
      box(roof, red, 0.27, 0.51, 0, 0.56, 0.31, 0.05)
      oval(roof, brass, 0, 0.75, 0, 0.08)
    }
    if (!joined && opts.car !== undefined) {
      carBody.position.x += 0.38
      anim.push((t) => (carBody.position.x = 2.22 + Math.sin(t * 2) * 0.09))
    }
  }
  function mixer() {
    plate(root, navy, 0, 0, 0, 5.48, 2.45, 1, 0.31)
    plate(root, brass, 0, 0, 0.52, 5.27, 2.23, 0.07, 0.27)
    plate(root, '#245571', 0, 0, 0.59, 5.12, 2.08, 0.08, 0.23)
    for (const side of [-1, 1]) {
      const x = side * 1.83
      drum(root, black, x, 0, 0.68, 0.682, 0.11, 'z')
      drum(root, brass, x, 0, 0.76, 0.607, 0.08, 'z')
      drum(root, navy, x, 0, 0.83, 0.544, 0.09, 'z')
      const dial = group(root, x, 0, 0.921)
      box(dial, ivory, 0, 0.338, 0, 0.079, 0.26, 0.069)
      for (let i = -5; i <= 5; i++) {
        const mark = group(root, x, 0, 0.66)
        mark.rotation.z = i * 0.413
        box(mark, i === 5 || i === -5 ? brass : ivory, 0, 0.795, 0, 0.026, 0.1, 0.021)
      }
      anim.push(
        (t, o) =>
          (dial.rotation.z =
            2.06 -
            (4.12 *
              (o.quiet ? 0 : side < 0 ? (o.prefs.effectsOff ? 0 : o.prefs.effects) : o.prefs.music)) /
              100),
      )
    }
    plate(root, black, 0, 0.24, 0.68, 1.88, 1.15, 0.08, 0.12)
    for (let i = -5; i <= 5; i++) {
      const bar = box(root, i > 2 ? brass : mint, i * 0.15, -0.14, 0.763, 0.087, 1, 0.055)
      anim.push((t, o) => {
        const v = o.quiet ? 0 : Math.max(o.prefs.effectsOff ? 0 : o.prefs.effects, o.prefs.music) / 100
        bar.scale.y = 0.04 + v * (0.57 + 0.33 * Math.sin(6 * t + i * 1.3))
        bar.position.y = -0.14 + bar.scale.y / 2
      })
    }
    for (let i = -2; i <= 2; i++)
      plate(root, i === 2 ? red : ivory, i * 0.355, -0.633, 0.717, 0.232, 0.21, 0.132, 0.034)
  }
  function stick() {
    plate(root, blue, 0, -0.7, 0, 5.04, 0.72, 1.88, 0.22)
    plate(root, brass, 0, -0.29, 0, 5.02, 0.102, 1.88, 0.052)
    const lever = group(root, -1.22, -0.23, 0),
      button = group(root, 1.22, -0.23, 0)
    drum(lever, navy, 0, 0, 0, 0.46, 0.27)
    drum(lever, ivory, 0, 0.65, 0, 0.111, 1.28)
    oval(lever, red, 0, 1.42, 0, 0.417)
    drum(button, navy, 0, 0.08, 0, 0.66, 0.21)
    drum(button, red, 0, 0.22, 0, 0.539, 0.32)
    anim.push((t, o) => {
      lever.position.x = o.prefs.swap ? 1.22 : -1.22
      button.position.x = -lever.position.x
      lever.rotation.z = 0.45 * Math.sin(t * o.prefs.speed * 0.024)
    })
  }
  const { kind, id = 2 } = opts
  if (kind === 'train') train()
  else if (kind === 'sound') mixer()
  else if (kind === 'stick') stick()
  else if (kind === 'toy' && id < 0) {
    // A common sealed parcel keeps unrevealed pet silhouettes out of the gallery.
    drum(root, navy, 0, -1.11, 0, 1.53, 0.23)
    drum(root, brass, 0, -0.97, 0, 1.51, 0.079)
    const parcel = group(root, 0, 0.02, 0)
    box(parcel, blue, 0, -0.16, 0, 1.53, 1.24, 1.37)
    box(parcel, mint, 0, 0.45, 0, 1.66, 0.31, 1.49)
    box(parcel, brass, 0, -0.06, 0, 0.25, 1.39, 1.53)
    box(parcel, brass, 0, -0.06, 0, 1.68, 1.39, 0.25)
    for (const side of [-1, 1])
      oval(parcel, brass, 0.33 * side, 0.8, 0, 0.45, 0.17, 0.18).rotation.z = side * 0.5
    drum(parcel, navy, 0, -0.13, 0.78, 0.36, 0.11, 'z')
    for (const [x, y] of [
      [-1, 1],
      [0, 1],
      [1, 1],
      [1, 0],
      [0, -1],
      [0, -3],
    ])
      box(parcel, ivory, x * 0.084, y * 0.084 - 0.045, 0.85, 0.085, 0.085, 0.04)
    anim.push((t) => (parcel.position.y = 0.1 + 0.065 * Math.sin(2 * t)))
  } else if (kind === 'toy') {
    drum(root, navy, 0, -1.11, 0, 1.53, 0.23)
    drum(root, brass, 0, -0.97, 0, 1.51, 0.079)
    // Fit the actual ears, tail and feet to the plinth, including wide bosses.
    const display = doll(root, id, 0, 0, 0, 1)
    const bounds = new T.Box3().setFromObject(display, true)
    const dims = bounds.getSize(new T.Vector3())
    const fit = Math.min(2.08 / dims.y, 2.95 / dims.x, 2.4 / dims.z)
    const centre = bounds.getCenter(new T.Vector3())
    display.scale.setScalar(fit)
    display.position.set(-centre.x * fit, -0.936 - bounds.min.y * fit, -centre.z * fit)
    const headY = display.position.y + bounds.max.y * fit
    if (opts.p?.partner === id) {
      for (let i = 0; i < 3; i++) {
        const buddy = group(root)
        oval(buddy, mint, 0, 0, 0, 0.067, 0.15, 0.067)
        oval(buddy, ivory, 0, 0, 0, 0.13, 0.05, 0.05)
        anim.push((t) => {
          const a = i * 2.094 + t * 1.55
          buddy.position.set(1.42 * Math.sin(a), -0.36 + 0.19 * Math.sin(3 * a + t), 1.42 * Math.cos(a))
        })
      }
    }
    if (opts.p && crowned(opts.p, id)) {
      const crown = group(root, 0, headY + 0.065, 0.15)
      drum(crown, brass, 0, 0, 0, 0.4, 0.17)
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5
        const x = Math.sin(angle) * 0.31,
          z = Math.cos(angle) * 0.31
        mesh(crown, cone, '#ffcd48', x, 0.16, z, 0.16, 0.38, 0.16)
        oval(crown, ivory, x, 0.36, z, 0.053)
      }
      oval(crown, '#ff3656', 0, 0.06, 0.39, 0.09, 0.108, 0.047)
    } else if (opts.p?.evolved[id]) {
      drum(root, '#ffb928', 0, headY + 0.06, 0, 0.42, 0.16)
      for (let j = -1; j <= 1; j++)
        oval(root, '#ffe669', j * 0.28, headY + 0.2, 0.08, 0.096, j === 0 ? 0.26 : 0.18, 0.1)
    }
  } else if (kind === 'gear') {
    const brass = paints[opts.p?.paint ?? 0][1]
    drum(root, navy, 0, 1.36, 0, 0.37, 1.3)
    for (let n = 0; n < motorMax; n++)
      drum(
        root,
        n < (opts.p?.motor ?? 0) ? mint : '#40576f',
        0,
        1.1 + (n * 0.86) / (motorMax - 1),
        0,
        0.39,
        0.034,
      )
    drum(root, brass, 0, 0.84, 0, 0.66, 0.35)
    for (let j = 0; j < 3; j++) {
      const arm = group(root, 0, 0.75, 0)
      arm.rotation.y = (j * Math.PI * 2) / 3
      const claw = group(arm, 0.42, 0, 0)
      box(claw, brass, 0.32, -0.34, 0, 0.21, 0.99, 0.21).rotation.z = 0.76
      box(claw, ivory, 0.63, -1, 0, 0.18, 0.86, 0.18)
      box(claw, brass, 0.36, -1.64, 0, 0.2, 0.86, 0.2).rotation.z = -0.79
      if (opts.p?.equipment === 0) {
        box(claw, j === 0 ? red : blue, 0.63, -1.14, 0, 0.25, 0.36, 0.25)
        box(claw, ivory, 0.63, -1.37, 0, 0.25, 0.12, 0.25)
        for (let i = 0; i < 3; i++) {
          const flux = oval(claw, mint, 0.56, -1.45, 0, 0.05)
          anim.push((t) => {
            const k = (t * 1.3 + i / 3) % 1
            flux.position.set(0.05 + 0.53 * k, -1.89 + 0.46 * k, 0.15)
            flux.scale.setScalar(0.065 * Math.sin(Math.PI * k))
          })
        }
      } else if (opts.p?.equipment === 1) {
        drum(claw, navy, 0.63, -0.9, 0, 0.23, 0.31, 'z')
        const spoke = box(claw, mint, 0.63, -0.9, 0.17, 0.37, 0.05, 0.04)
        anim.push((t) => (spoke.rotation.z = t * 1.5))
      } else if (opts.p?.equipment === 2) {
        for (let i = 0; i < 5; i++) drum(claw, mint, 0.63, -0.72 - i * 0.13, 0, 0.19, 0.062)
      }
      anim.push((t) => (claw.rotation.z = Math.sin(t * 2) * 0.22 - 0.12))
    }
    doll(root, id, 0, -0.86, 0, 0.73)
  } else if (opts.p && opts.car === undefined) {
    const theme = machine(stageNo(opts.p), district(opts.p))
    drum(root, navy, 0, -1.55, 0, 2.28, 0.14)
    drum(root, theme.trim, 0, -1.48, 0, 2.25, 0.05)
    const hidden = secretBoss(opts.p, theme.no)
    const roster = habitat(theme.no).filter(
      (id) => id !== lastDragon && (!hidden || id !== royalToy(theme.no)),
    )
    const boss = hidden ? roster[0] : royalToy(theme.no)
    cabinet(root, theme.shell, boss)
    // Echo the trim and side fixtures of the full-size cabinet.
    for (const side of [-1, 1]) {
      const x = side * 0.91
      for (let k = 0; k <= theme.bay; k++) {
        const y = 1.07 - k * 0.2
        if (theme.frame === 0 || theme.frame === 3) {
          drum(root, navy, x, y, 0.66, 0.086, 0.045, 'z')
          drum(root, theme.trim, x, y, 0.69, 0.058, 0.02, 'z')
        } else if (theme.frame === 5 || theme.frame === 9) {
          for (const d of [-1, 1])
            box(root, theme.trim, x + d * 0.054, y, 0.68, 0.04, 0.17, 0.038).rotation.z = 0.58 * d
        } else if (theme.frame >= 6) {
          const leaf = theme.frame === 8
          oval(root, theme.trim, x, y, 0.69, leaf ? 0.055 : 0.072, 0.085, 0.034).rotation.z =
            side * (leaf ? 0.65 : 0)
          if (!leaf) box(root, navy, x, y, 0.73, 0.071, 0.071, 0.014).rotation.z = 0.785
        } else
          box(root, theme.trim, x, y, 0.68, 0.15, theme.frame === 4 ? 0.15 : 0.064, 0.042).rotation.z =
            side * [0, 0.45, 1.06, 0, 0.785, 0][theme.frame]
      }
      box(root, theme.trim, side * 0.67, -1.02, 0.67, 0.065, 0.33, 0.033)
    }
    for (const d of [-1, 1]) {
      const buddy = group(root, d * 1.66, -0.91, 0.28)
      doll(buddy, roster.filter((n) => n !== boss)[d > 0 ? 1 : 0] ?? boss, 0, 0, 0, 0.52)
      anim.push((t) => (buddy.rotation.z = Math.sin(t * 2 + d) * 0.12))
    }
  } else cabinet(root, ['#8665cf', red, blue][opts.car ?? 0], id)
  const ground = use(
    new T.MeshBasicMaterial({
      color: 0x020718,
      alphaMap: surfaces.contact,
      opacity: 0.84,
      depthWrite: false,
      transparent: true,
    }),
  )
  const shadow = new T.Mesh(use(new T.PlaneGeometry(1, 1)), ground)
  shadow.rotation.x = -Math.PI / 2
  const [floor, width, depth] = {
    train: [-1.445, 9.7, 3.4],
    arcade: [-1.64, 6.7, 4.6],
    toy: [-0.929, 3.18, 2.41],
    stick: [-1.1, 6.8, 3.4],
    sound: [-1.27, 7.3, 2.9],
    gear: [-1.61, 3.4, 2.1],
  }[kind]
  shadow.position.set(0, floor, 0.04)
  shadow.scale.set(width, depth, 1)
  root.add(shadow)
  scene.add(new T.HemisphereLight(0xfff3dc, 0x9fbeff, 1.37))
  for (const [x, y, z, c, s] of [
    [-4, 6, 5, 0xffedd6, 2.54],
    [3, 3, -4, 0x93e4ff, 2.74],
  ]) {
    const light = new T.DirectionalLight(c, s)
    light.position.set(x, y, z)
    scene.add(light)
  }
  return {
    draw(w: number, h: number, t: number, yaw: number, tilt: number, opts: Props) {
      camera.aspect = w / h
      const dist = Math.max(
        kind === 'train' ? 5.05 : lobby ? 5.85 : 4.74,
        (kind === 'train' ? 9.76 : kind === 'toy' ? 4.45 : 8.26) / camera.aspect,
      )
      // The near rim of the lobby turntable projects farther down than its center.
      // Frame the whole disk, including at a quarter turn, clear of the letter button.
      const focus = lobby ? -0.4 : 0
      camera.position.set(0, focus + dist * (lobby ? 0.075 : 0.19), dist)
      camera.lookAt(0, focus, 0)
      camera.updateProjectionMatrix()
      root.rotation.y = (kind === 'train' ? 0.28 : kind === 'sound' ? -0.09 : 0.22) + yaw
      root.rotation.x = lobby ? 0 : tilt
      root.position.y = kind === 'train' ? -0.23 : 0
      for (const fn of anim) fn(t, opts)
      renderer.render(scene, camera)
    },
    dispose() {
      for (const el of own) el.dispose()
    },
  }
}

// One low-power renderer shared by the train and lobby. Idle motion is capped.
let panorama: any
export function DestinationWindow({ p, prefs }: { p: Journey; prefs: Preferences }) {
  const pane = useRef<HTMLCanvasElement>(null)
  const stop = stageNo(p),
    area = district(p)
  React.useLayoutEffect(() => {
    const canvas = pane.current!,
      host = canvas.parentElement!
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const theme = machine(stop, area)
    const fallback = () => {
      host.dataset.engine = 'flat'
      platformWindow(ctx, theme)
    }
    if (prefs.flat || !window.WebGL2RenderingContext) {
      fallback()
      return
    }
    const resources = new Set<any>()
    const own = (v: any) => {
      resources.add(v)
      return v
    }
    let frame = 0
    const release = () => {
      cancelAnimationFrame(frame)
      if (panorama?.domElement.parentElement === host) panorama.domElement.remove()
      for (const o of resources) o.dispose()
    }
    try {
      panorama ??= new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
      panorama.setSize(canvas.width, canvas.height, false)
      const aspect = canvas.width / canvas.height
      const scene = new T.Scene(),
        camera = new T.PerspectiveCamera(45, aspect, 1, 1400)
      const landscape = own(makeLandscape())
      landscape.build(theme)
      const reduced = prefs.still || matchMedia('(prefers-reduced-motion: reduce)').matches
      let last = -Infinity
      const light = new T.DirectionalLight(0xfff6df, 2.3)
      light.position.set(-3, 5, 4)
      const rim = new T.DirectionalLight(0xa2dfff, 2.3)
      rim.position.set(3, 2, -4)
      scene.add(landscape.root, new T.HemisphereLight(0xf2fbff, 0x8a9ad8, 1.36), light, rim)
      let x = 0,
        y = 0,
        dx = 0,
        dy = 0
      const render = (now = performance.now()) => {
        frame = 0
        if (!reduced) frame = requestAnimationFrame(render)
        if (
          last !== -Infinity &&
          (document.hidden || (now - last < 40 && Math.abs(x - dx) + Math.abs(y - dy) < 0.15))
        )
          return
        last = now
        x += (dx - x) * 0.24
        y += (dy - y) * 0.24
        camera.position.set(405 + x, -568 + y, 0)
        camera.lookAt(405, -568, -690)
        landscape.update(reduced ? 0 : now / 1000, x / 49)
        panorama.render(scene, camera)
      }
      const move = (e?: PointerEvent) => {
        const r = host.getBoundingClientRect()
        if (!r.width || !r.height) return
        const clamp = (v: number) => Math.min(0.5, Math.max(-0.5, v))
        dx = e ? clamp((e.clientX - r.left) / r.width - 0.5) * 98 : 0
        dy = e ? clamp(0.5 - (e.clientY - r.top) / r.height) * 44 : 0
        if (!frame) frame = requestAnimationFrame(render)
      }
      const reset = () => move()
      const surface = host.closest('.lobby,.vista') ?? host
      const events = surface as HTMLElement
      render()
      host.appendChild(panorama.domElement)
      host.dataset.engine = 'three'
      if (!reduced) {
        events.addEventListener('pointermove', move, { passive: true })
        events.addEventListener('pointerleave', reset)
        events.addEventListener('pointercancel', reset)
      }
      return () => {
        events.removeEventListener('pointermove', move)
        events.removeEventListener('pointerleave', reset)
        events.removeEventListener('pointercancel', reset)
        release()
      }
    } catch {
      release()
      fallback()
    }
  }, [stop, area, prefs.flat, prefs.still])
  return (
    <div className="destinationWindow" data-destination={stop} aria-hidden="true">
      <canvas width={920} height={590} ref={pane} />
    </div>
  )
}
export function Stage(props: Props) {
  const flatToy = useRef<HTMLCanvasElement>(null)
  const host = useRef<HTMLDivElement>(null),
    latest = useRef(props)
  latest.current = props
  const { kind, prefs, p, id, car, action, label } = props
  useEffect(() => {
    if (flatToy.current)
      portrait(
        flatToy.current.getContext('2d')!,
        id ?? 0,
        p?.evolved[id ?? 0],
        kind === 'arcade' && car === undefined ? 0 : p?.outfit[id ?? 0],
      )
    const el = host.current!
    if (prefs.flat || !window.WebGL2RenderingContext) return
    let model: ReturnType<typeof build> | undefined,
      frame = 0,
      drag = false,
      start = 0,
      prev = 0,
      yaw = 0,
      tilt = 0,
      dirty = true
    const reduced = prefs.still || matchMedia('(prefers-reduced-motion: reduce)').matches
    const draw = (now: number) => {
      if (!model || !el.isConnected) return
      const w = el.clientWidth,
        h = el.clientHeight
      if (w && h && !document.hidden) {
        if (
          renderer.domElement.width !== Math.round(w * Math.min(devicePixelRatio, 2)) ||
          renderer.domElement.height !== Math.round(h * Math.min(devicePixelRatio, 2))
        )
          renderer.setSize(
            Math.round(w * Math.min(devicePixelRatio, 2)),
            Math.round(h * Math.min(devicePixelRatio, 2)),
            false,
          )
        model.draw(w, h, reduced ? 0 : now / 1000, yaw, tilt, latest.current)
      }
    }
    function animate(now: number) {
      if (!drag) tilt *= 0.91
      if ((!reduced && now - prev >= 15) || dirty) {
        draw(now)
        prev = now
        dirty = false
      }
      frame = requestAnimationFrame(animate)
    }
    const down = (e: PointerEvent) => {
      drag = true
      start = e.clientX
      el.setPointerCapture?.(e.pointerId)
    }
    const move = (e: PointerEvent) => {
      if (drag) {
        const d = e.clientX - start
        start = e.clientX
        yaw += d * 0.012
        dirty = true
      } else if (!reduced && e.pointerType === 'mouse')
        tilt = ((e.clientY - el.getBoundingClientRect().top) / el.clientHeight - 0.5) * 0.21
    }
    const up = () => {
      drag = false
    }
    const invalid = () => {
      dirty = true
    }
    const size = new ResizeObserver(invalid)
    try {
      if (!renderer)
        renderer = new T.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
      if (renderer.getContext().isContextLost()) return
      model = build(props)
      el.appendChild(renderer.domElement)
      renderer.domElement.setAttribute('aria-hidden', 'true')
      draw(0)
      el.dataset.engine = 'three'
      size.observe(el)
      el.addEventListener('pointerdown', down)
      el.addEventListener('pointermove', move)
      el.addEventListener('lostpointercapture', up)
      el.addEventListener('pointercancel', up)
      el.addEventListener('pointerup', up)
      el.addEventListener('refresh', invalid)
      document.addEventListener('visibilitychange', invalid)
      frame = requestAnimationFrame(animate)
    } catch {
      el.dataset.engine = 'flat'
    }
    return () => {
      cancelAnimationFrame(frame)
      size.disconnect()
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('lostpointercapture', up)
      el.removeEventListener('pointercancel', up)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('refresh', invalid)
      document.removeEventListener('visibilitychange', invalid)
      model?.dispose()
      renderer?.domElement.remove()
      renderer?.renderLists.dispose()
      delete el.dataset.engine
    }
  }, [
    kind,
    prefs.flat,
    prefs.still,
    id,
    car,
    props.design,
    p?.staff,
    p?.partner,
    p?.fleet,
    p?.medals,
    p?.motor,
    p?.equipment,
    p?.levels.join(),
    p?.evolved[id ?? 0],
    p?.outfit.join(),
    p?.crowns,
    p?.paint,
    p?.contract,
    p?.trip,
  ])
  useEffect(() => {
    host.current?.dispatchEvent(new Event('refresh'))
  }, [prefs, props.quiet, props.expanded])
  return (
    <div className={'diorama ' + kind}>
      <div className="viewport" role="img" aria-label={label} ref={host}>
        <div className="flatBackdrop" aria-hidden="true">
          {(kind === 'sound' || kind === 'stick') && <Badge name={kind === 'sound' ? '소리' : '조작'} />}
          {kind === 'gear' && (
            <svg
              viewBox="0 0 200 220"
              stroke="#071731"
              strokeWidth="6"
              fill={paints[p?.paint ?? 0][1]}
              strokeLinejoin="round"
            >
              <path d="M85 12h30v53H85z" fill="#708bab" />
              {Array.from({ length: motorMax }, (_, n) => (
                <path
                  key={n}
                  d={`M83 ${59 - (45 * n) / (motorMax - 1)}h34`}
                  strokeWidth="1.25"
                  stroke={(p?.motor ?? 0) > n ? '#61ffe7' : '#203b5a'}
                />
              ))}
              <path d="M93 80h14v65l-7 15-7-15z" />
              {[1, -1].map((side) => (
                <g key={side} transform={side === 1 ? '' : 'translate(200 0) scale(-1 1)'}>
                  <path d="M83 90 43 128l4 35 29 25-13 4-37-23-5-49 48-47Z" />
                  <circle cx="32" cy="128" r="11" fill="#e1fcff" />
                  {p?.equipment === 0 ? (
                    <path d="M23 145h22v22H23z" fill={side > 0 ? '#ed3856' : '#5284ff'} />
                  ) : p?.equipment === 1 ? (
                    <circle cx="32" cy="128" r="15" fill="#50fcbd" />
                  ) : p?.equipment === 2 ? (
                    <path d="M20 135h28m-27 9h28m-27 9h28" stroke="#4edfc7" />
                  ) : null}
                </g>
              ))}
              <rect x="53" y="60" width="94" height="36" rx="12" />
              <path d="M64 70h71" stroke="#fff5bf" strokeWidth="5" />
            </svg>
          )}
          {kind === 'train' && (
            <svg
              viewBox="0 0 360 172"
              stroke="#292039"
              strokeLinejoin="round"
              strokeWidth="5"
              fill={(p?.medals ?? 0) >= 6 ? '#5437ba' : (p?.medals ?? 0) >= 2 ? '#15488c' : '#df4c49'}
            >
              <path d="M0 142h360" strokeWidth="9" />
              <path d="M39 77V38h-7V25h42v13h-6v39z" fill="#3c4563" />
              <path d="M17 115V81q0-18 20-18h53V24h72v90Z" />
              <rect x="101" y="36" width="46" height="39" rx="4" fill="#fff2af" />
              <path d="M80 28V12h90v16ZM14 99h156v16H14z" fill="#ffbd47" />
              <rect
                x="190"
                y="32"
                width="149"
                height="83"
                rx="11"
                fill={
                  [
                    '#419bd9',
                    '#ed4649',
                    '#8756c4',
                    '#798897',
                    '#439574',
                    '#df7731',
                    '#4871ab',
                    '#bc405e',
                  ][car ?? 0]
                }
              />
              <rect x="182" y="24" width="165" height="14" rx="7" fill="#ffe078" />
              {[203, 247, 291].map((x) => (
                <rect key={x} x={x} y="50" width="34" height="37" rx="6" fill="#fff2af" />
              ))}
              <path d="M15 113h325" strokeWidth="10" />
              {[39, 90, 140, 222, 308].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="119" r="21" fill="#5a587c" />
                  <circle cx={x} cy="119" r="10" fill="#ffcd5f" />
                </g>
              ))}
            </svg>
          )}
          {kind === 'arcade' && (
            <div
              className="flatCabinet"
              data-carton={p?.trip === 'road' && car === undefined && formatAt(p) !== '봉제'}
              style={
                {
                  '--hue':
                    car === undefined && p
                      ? machine(stageNo(p), district(p)).shell
                      : ['#8665cf', red, blue][car ?? 0],
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 88 60" aria-hidden="true">
                <path
                  d="M44 0v24L18 40l9 14m17-30 26 16-9 14"
                  fill="none"
                  stroke="#dff6fb"
                  strokeWidth="7"
                />
                <rect x="29" y="14" width="30" height="15" rx="5" fill="#ffbf58" />
              </svg>
              <canvas
                width={200}
                height={200}
                ref={flatToy}
                style={{ left: props.design ? Number(props.design[4]) * 23 + 4 + '%' : '27%' }}
              />
              {props.design && props.design[3] !== '0' && (
                <i className="bumperIcon" style={{ left: props.design[3] === '1' ? '5%' : '78%' }} />
              )}
            </div>
          )}
          {kind === 'toy' &&
            (id === -1 ? <Badge name="선물" /> : <canvas width={200} height={200} ref={flatToy} />)}
        </div>
      </div>
      {action &&
        (props.expanded !== undefined ? (
          <button
            type="button"
            className="stageAction inspectKey"
            onClick={action}
            aria-expanded={props.expanded}
            aria-label={props.expanded ? '목록 보기' : '크게 보기'}
          >
            <InspectIcon expanded={props.expanded} />
          </button>
        ) : (
          <button
            type="button"
            className={'stageAction previewKey' + (kind === 'sound' ? ' setting' : '')}
            role={kind === 'sound' ? 'switch' : undefined}
            aria-checked={props.checked}
            aria-label={kind === 'sound' ? label : undefined}
            disabled={kind === 'sound' && props.quiet}
            onClick={action}
          >
            <Badge name={kind === 'sound' ? '소리' : kind === 'stick' ? '조작' : '화면'} />
            {label}
            {kind === 'sound' && <i />}
          </button>
        ))}
    </div>
  )
}
