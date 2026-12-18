// Offline art pass. Render at 2x in WebGL 2, then downsample to one transparent
// 8 × 7 sheet. No renderer, shaders or shadow maps from this file ship at runtime.
import * as T from './claw-three.min.mjs'
import { studio, rolledBox, plushMaker } from './claw-materials.ts'

export function renderCatalog() {
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 1792
  const ctx = sheet.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(512, 512, false)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.22
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 30)
  camera.position.z = 8
  const maps = studio(scene),
    own = (o) => o
  scene.environmentIntensity = 1.15
  const plush = plushMaker(maps, own, true)
  const light = new T.DirectionalLight(0xfff1da, 3.15)
  light.position.set(-3, 5, 5)
  light.castShadow = true
  light.shadow.mapSize.set(1024, 1024)
  Object.assign(light.shadow.camera, { left: -1.26, right: 1.26, top: 1.26, bottom: -1.26 })
  light.shadow.camera.updateProjectionMatrix()
  light.shadow.bias = -0.00035
  light.shadow.normalBias = 0.008
  scene.add(light, new T.HemisphereLight(0xfff2df, 0xa8b6e7, 1.04))
  const rim = new T.DirectionalLight(0xa9efff, 3.68)
  rim.position.set(3, 2, -3)
  scene.add(rim)
  const materials = new Map()
  const gold = 0xffad24,
    steel = 0xc1d6e6,
    cream = 0xffedbd,
    red = 0xe73428,
    mint = 0x42e8ce,
    blue = 0x2478c4,
    navy = 0x172548,
    purple = 0x8156d9,
    black = 0x101124
  const cube = rolledBox(0.11),
    sphere = new T.SphereGeometry(1, 40, 28)
  for (let i = 0; i < 56; i++) {
    const root = new T.Group(),
      g = new T.Group()
    root.add(g)
    scene.add(root)
    g.rotation.set(0.21, -0.28, -0.045)
    function add(shape, color, x, y, z, w = 1, h = 1, d = 1, angle = 0) {
      if (!materials.has(color))
        materials.set(
          color,
          new T.MeshStandardMaterial({
            color,
            metalness: color === gold || color === steel ? 0.67 : 0.14,
            roughness: color === navy ? 0.46 : 0.31,
            roughnessMap: maps.grain,
          }),
        )
      const mesh = new T.Mesh(shape, materials.get(color))
      mesh.position.set(x, y, z)
      mesh.scale.set(w, h, d)
      mesh.rotation.z = angle
      g.add(mesh)
      return mesh
    }
    const box = (c, ...args) => add(cube, c, ...args)
    const ball = (c, x, y, z, w, h = w, d = w, a = 0) => add(sphere, c, x, y, z, w, h, d, a)
    const ring = (c, x, y, z, r, d, arc = Math.PI * 2) =>
      add(new T.TorusGeometry(r, d, 16, 64, arc), c, x, y, z)
    const drum = (c, x, y, z, r, h, front = false, b = r) => {
      const m = add(new T.CylinderGeometry(r, b, h, 48), c, x, y, z)
      if (front) m.rotation.x = Math.PI / 2
      return m
    }
    function line(c, r, pts) {
      const curve = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
      return add(new T.TubeGeometry(curve, 48, r, 12, false), c, 0, 0, 0)
    }
    function slab(c, points, z, depth = 0.15) {
      const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
      shape.closePath()
      return add(
        new T.ExtrudeGeometry(shape, { depth, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4 }),
        c,
        0,
        0,
        z,
      )
    }
    function star(c, r, z) {
      slab(
        c,
        Array.from({ length: 10 }, (_, k) => [
          Math.sin(k * 0.62832) * r * (k % 2 ? 0.51 : 1),
          Math.cos(k * 0.62832) * r * (k % 2 ? 0.51 : 1),
        ]),
        z,
      )
    }
    const sides = [-1, 1]
    if (i < 8) {
      g.rotation.set(0.073, -0.12, 0.02)
      plush(g, i, 1)
    } else if (i === 8 || i === 38) {
      if (i === 8) {
        drum(gold, 0, 0, 0, 0.88, 0.25, true)
        ring(cream, 0, 0, 0.13, 0.76, 0.075)
        drum(0xce6416, 0, 0, 0.13, 0.68, 0.034, true)
      }
      star(gold, i === 8 ? 0.565 : 0.87, 0.16)
    } else if (i === 9 || i === 12) {
      const body = i === 9 ? 0x429df5 : steel
      ring(body, 0, 0, 0, 0.514, 0.248)
      for (let j = 0; j < 8; j++)
        box(
          body,
          0.748 * Math.sin((j * Math.PI) / 4),
          0.748 * Math.cos((j * Math.PI) / 4),
          0,
          0.35,
          0.35,
          0.34,
          (-j * Math.PI) / 4,
        )
      ring(i === 9 ? steel : gold, 0, 0, 0.19, 0.34, 0.088)
    } else if (i === 10) {
      slab(
        gold,
        [
          [-0.85, 0.51],
          [-0.37, 0.12],
          [0, 0.78],
          [0.37, 0.12],
          [0.85, 0.51],
          [0.66, -0.53],
          [-0.66, -0.53],
        ],
        -0.15,
        0.35,
      )
      box(gold, 0, -0.53, 0, 1.51, 0.24, 0.56)
      box(red, 0, -0.12, 0.245, 0.31, 0.31, 0.12, Math.PI / 4)
      for (const j of [-1, 0, 1]) ball(cream, 0.85 * j, j ? 0.54 : 0.79, 0, 0.105)
    } else if (i === 11 || i === 18) {
      const body = i === 11 ? red : blue
      box(body, 0, -0.1, 0, 1.44, 1.15, 1.17)
      box(body, 0, 0.34, 0, 1.56, 0.35, 1.29)
      box(gold, 0, -0.08, 0, 0.29, 1.24, 1.33)
      box(gold, 0, -0.08, 0, 1.59, 1.24, 0.24)
      if (i === 11) for (const d of sides) ring(gold, d * 0.233, 0.698, 0, 0.23, 0.082).scale.y = 0.77
    } else if (i === 13) {
      g.rotation.z = -0.72
      box(steel, 0, 0, 0, 0.37, 1.54, 0.3)
      box(0x476787, 0, -0.03, 0.15, 0.16, 0.96, 0.04)
      ring(steel, 0, -0.76, 0, 0.24, 0.123)
      ring(steel, 0, 0.694, 0, 0.36, 0.17, 4.75).rotation.z = 2.33
    } else if (i === 14) {
      box(red, 0, 0.092, 0, 1.48, 1.38, 0.83)
      box(navy, 0, 0.3, 0.41, 1.24, 0.64, 0.13)
      box(mint, 0, 0.31, 0.48, 1.14, 0.48, 0.05)
      box(steel, 0, 0.31, 0.53, 0.08, 0.52, 0.06)
      box(gold, 0, 0.8, 0, 1.6, 0.18, 0.96)
      box(navy, 0, -0.55, 0.23, 1.57, 0.2, 0.72)
      for (const d of sides) {
        ball(cream, d * 0.44, -0.25, 0.432, 0.145)
        box(steel, d * 0.51, -0.65, 0.18, 0.14, 0.68, 0.13, 0.38 * d)
      }
    } else if (i === 15) {
      for (const d of sides) ring(gold, d * 0.59, 0.46, 0, 0.3, 0.089)
      drum(gold, 0, 0.37, 0, 0.667, 0.88, false, 0.271)
      drum(gold, 0, -0.32, 0, 0.13, 0.65)
      drum(gold, 0, 0.829, 0, 0.715, 0.09)
      drum(0xb8651c, 0, 0.879, 0, 0.58, 0.031)
      box(navy, 0, -0.69, 0, 0.96, 0.33, 0.76)
      box(gold, 0, -0.68, 0.381, 0.55, 0.21, 0.03)
    } else if (i === 16 || i === 17 || i === 19) {
      for (const d of sides) {
        box(i === 19 ? mint : red, d * 0.395, 0, 0, 0.808, 1.38, 0.26).rotation.y = -d * 0.215
        box(cream, d * 0.395, 0.045, 0.16, 0.733, 1.17, 0.133).rotation.y = -d * 0.215
        for (let j = 0; j < 3; j++)
          box(
            i === 19 ? blue : gold,
            d * 0.407,
            0.384 - 0.305 * j,
            0.232,
            0.436,
            0.076,
            0.034,
          ).rotation.y = -d * 0.215
      }
      if (i === 17) box(steel, 0, 0.642, 0.266, 0.83, 0.273, 0.192)
      if (i === 19) {
        slab(
          red,
          [
            [-0.329, 0.4],
            [0, -0.26],
            [0.329, 0.4],
          ],
          0.3,
        )
        ring(red, 0, 0.467, 0.41, 0.286, 0.118)
        ball(cream, 0, 0.448, 0.44, 0.16)
      }
    } else if (i === 20 || i === 23) {
      if (i === 20) {
        drum(blue, 0, 0, 0, 0.858, 0.33, true)
        ring(mint, 0, 0, 0.13, 0.778, 0.08)
        line(cream, 0.101, [
          [-0.274, 0.23, 0.21],
          [-0.172, 0.404, 0.21],
          [0.158, 0.415, 0.21],
          [0.251, 0.176, 0.21],
          [0.014, -0.063, 0.21],
          [0, -0.17, 0.21],
        ])
        ball(cream, 0, -0.449, 0.214, 0.108)
      } else {
        box(purple, 0, 0, 0, 1.9, 1.11, 0.258)
        g.rotation.z = 0.3
        ring(cream, 0, 0, 0.16, 0.326, 0.068, 4.67)
        slab(
          cream,
          [
            [0.175, 0.216],
            [0.43, 0.205],
            [0.353, -0.004],
          ],
          0.16,
          0.07,
        )
      }
    } else if (i === 21 || i === 37) {
      drum(steel, 0, 0.773, 0, 0.087, 0.58)
      drum(gold, 0, 0.47, 0, 0.502, 0.433)
      drum(navy, 0, 0.27, 0, 0.482, 0.163)
      for (const d of sides) {
        const w = i === 21 ? 0.688 : 0.958
        line(steel, 0.109, [
          [d * 0.248, 0.271, 0],
          [d * w, -0.183, 0],
          [d * w * 0.887, -0.54, 0],
          [d * 0.338, -0.894, 0],
        ])
        ball(gold, d * w, -0.213, 0, 0.137)
      }
    } else if (i === 22) {
      box(cream, 0, -0.153, 0, 1.283, 1.081, 0.96)
      box(blue, 0, -0.387, 0.48, 0.428, 0.62, 0.105)
      for (const d of sides) box(red, 0.413 * d, 0.524, 0, 1.19, 0.27, 1.23, -d * 0.64)
    } else if (i === 24) {
      box(blue, -0.523, 0, 0, 0.611, 0.694, 0.719)
      slab(
        mint,
        [
          [-0.415, 0.27],
          [0.04, 0.7],
          [0.04, -0.7],
          [-0.415, -0.27],
        ],
        -0.245,
        0.48,
      )
      for (const j of [0, 1]) ring(gold, 0.113, 0, 0, 0.422 + j * 0.337, 0.069, 1.55).rotation.z = -0.775
    } else if (i === 25) {
      box(steel, 0, 0.11, 0, 1.67, 0.895, 0.523)
      for (const d of sides) box(steel, d * 0.686, -0.239, 0, 0.436, 1.03, 0.531, d * 0.29)
      for (const a of [0, Math.PI / 2]) box(navy, -0.45, 0.08, 0.278, 0.534, 0.15, 0.115, a)
      ball(red, 0.351, -0.045, 0.297, 0.121)
      ball(blue, 0.588, 0.208, 0.297, 0.125)
    } else if (i === 26) {
      box(steel, 0, 0.16, 0, 1.844, 1.296, 0.33)
      box(blue, 0, 0.16, 0.179, 1.611, 1.048, 0.114)
      box(steel, 0, -0.64, 0, 0.223, 0.507, 0.18)
      box(navy, 0, -0.829, 0, 1.091, 0.12, 0.551)
      box(mint, -0.36, 0.219, 0.258, 0.125, 0.7, 0.052, -0.656)
    } else if (i === 27) {
      for (let j = 0; j < 4; j++) {
        const w = 1.74 - 0.186 * j,
          y = -0.814 + j * 0.52
        box(purple, 0, y, 0, w, 0.51, w * 0.71)
        box(j === 3 ? gold : steel, 0, y + 0.259, 0, w + 0.171, 0.129, w * 0.79)
        for (const d of sides) box(mint, d * w * 0.28, y, w * 0.36, 0.188, 0.231, 0.055)
      }
      drum(steel, 0, 1.239, 0, 0.031, 0.603)
      box(red, 0.24, 1.39, 0, 0.46, 0.3, 0.101)
    } else if (i === 28) {
      for (const d of sides) {
        const c = d === 1 ? gold : mint
        ball(c, d * 0.42, 0.34, 0.21 * d, 0.381)
        ball(c, d * 0.42, -0.334, 0.21 * d, 0.523, 0.326, 0.374)
      }
    } else if (i === 29) {
      ring(red, 0, 0, 0, 0.638, 0.238, Math.PI).rotation.z = Math.PI
      for (const d of sides) {
        drum(red, d * 0.638, 0.182, 0, 0.239, 0.39)
        drum(steel, d * 0.638, 0.486, 0, 0.239, 0.285)
      }
      g.rotation.z = -0.43
    } else if (i === 30 || i === 32) {
      g.rotation.set(0.277, i === 30 ? -0.92 : -0.43, 0.49)
      drum(i === 30 ? steel : gold, 0, 0, 0, 0.617, 1.21, true)
      for (const d of sides) drum(navy, 0, 0, 0.578 * d, 0.685, 0.15, true)
      drum(gold, 0, 0, 0.679, 0.539, 0.121, true)
      drum(black, 0, 0, 0.769, 0.397, 0.146, true)
      if (i === 32)
        slab(
          gold,
          [
            [0.086, 0.277],
            [-0.211, -0.003],
            [-0.026, -0.003],
            [-0.114, -0.257],
            [0.215, 0.055],
            [0.055, 0.055],
          ],
          0.854,
          0.04,
        )
      else drum(mint, 0, 0, 0.832, 0.182, 0.067, true)
    } else if (i === 31) {
      for (const d of sides) drum(steel, 0, d * 0.801, 0, 0.64, 0.153)
      line(
        mint,
        0.102,
        Array.from({ length: 97 }, (_, j) => [
          0.513 * Math.sin(j * 0.262),
          j / 64 - 0.75,
          0.513 * Math.cos(j * 0.262),
        ]),
      )
    } else if (i === 33) {
      ring(gold, 0, -0.19, 0, 0.537, 0.141)
      ring(steel, 0, 0.396, 0, 0.361, 0.129, 4.9).rotation.z = 2.31
      box(steel, 0.3, 0.354, 0, 0.12, 0.481, 0.186, 0.48)
    } else if (i === 34) {
      ball(red, 0, 0, 0, 0.782)
      box(cream, 0, 0, 0.764, 1.097, 0.213, 0.115, -0.722)
      ring(steel, 0, 0, 0.571, 0.871, 0.117)
    } else if (i === 35) {
      ball(mint, 0, 0, 0, 0.417)
      for (const d of sides)
        slab(
          gold,
          [
            [0.962 * d, 0.054],
            [0.627 * d, 0.32],
            [0.627 * d, -0.248],
          ],
          0,
        )
      ring(steel, 0, 0, 0, 0.523, 0.063)
    } else if (i === 36 || i === 39) {
      const shape = new T.Shape()
      shape.moveTo(0, -0.778)
      shape.bezierCurveTo(-1.838, 0.44, -0.55, 1.276, 0, 0.499)
      shape.bezierCurveTo(0.55, 1.276, 1.838, 0.44, 0, -0.778)
      add(
        new T.ExtrudeGeometry(shape, {
          depth: 0.22,
          bevelSegments: 6,
          bevelSize: 0.095,
          bevelThickness: 0.14,
        }),
        red,
        0,
        0,
        0,
      )
      if (i === 36) for (const a of [0, 1.571]) box(cream, 0, 0.075, 0.406, 0.865, 0.219, 0.127, a)
    } else if (i < 46) {
      g.rotation.set(0.41, -0.545, 0)
      drum(navy, 0, -0.73, 0, 1.307, 0.353)
      drum(gold, 0, -0.519, 0, 1.283, 0.098)
      drum(i === 43 ? mint : blue, 0, -0.45, 0, 1.218, 0.095)
      if (i === 43) {
        for (let j = 0; j < 5; j++)
          add(
            new T.ConeGeometry(0.411, 1.6, 5),
            j % 2 ? steel : mint,
            Math.cos(j * 1.257) * 0.68,
            0.12,
            Math.sin(j * 1.257) * 0.665,
            1,
            0.661 + j * 0.147,
            1,
            j * 0.158 - 0.309,
          )
      } else if (i === 45) {
        ball(purple, 0, 0.525, 0, 0.8)
        ring(gold, 0, 0.531, 0, 1.071, 0.106).rotation.x = 1.235
        ball(mint, 0.883, 1.243, 0, 0.23)
      } else if (i === 44) {
        ball(mint, 0, 0.146, 0, 0.816, 0.665, 0.816)
        ring(steel, 0, 0.035, 0, 0.819, 0.074).rotation.x = 1.57
        for (const d of sides) {
          drum(gold, d * 0.748, 0.364, 0, 0.116, 1.402)
          ball(red, d * 0.748, 1.116, 0, 0.171)
        }
      } else {
        box(i === 40 ? red : blue, 0, 0.086, 0, 1.63, 1.042, 1.055)
        for (let j = -1; j <= 1; j++) box(cream, j * 0.485, 0.12, 0.537, 0.302, 0.393, 0.044)
        if (i === 41) {
          box(navy, 0, 0.589, 0, 1.962, 0.177, 1.344)
          drum(cream, 0, 0.931, 0, 0.541, 0.36, true)
          ring(gold, 0, 0.931, 0.189, 0.493, 0.091)
          box(navy, 0, 1.081, 0.244, 0.086, 0.361, 0.057)
          box(navy, 0.114, 0.85, 0.244, 0.291, 0.082, 0.061, -0.523)
        } else {
          for (const d of sides) {
            drum(steel, 0.471 * d, 0.707, 0, 0.177, 1.243)
            drum(red, 0.471 * d, 1.207, 0, 0.195, 0.187)
          }
          if (i === 40) box(gold, -0.25, 1.204, 0.18, 2.176, 0.115, 0.208, 0.17)
        }
      }
    } else if (i === 48 || i === 49) {
      g.rotation.set(0.32, -0.34, -0.038)
      const open = i === 49
      box(red, 0, -0.277, 0, 1.775, 0.89, 1.211)
      box(navy, 0, 0.174, 0, 1.65, 0.066, 1.035)
      box(gold, 0, 0.106, 0, 1.845, 0.146, 1.288)
      box(gold, 0, -0.649, 0, 1.849, 0.186, 1.284)
      for (const d of sides) {
        box(gold, d * 0.695, -0.296, 0, 0.164, 0.872, 1.29)
        for (const y of [-0.501, -0.046]) ball(cream, d * 0.694, y, 0.656, 0.048)
      }
      const lid = (c, x, w) => {
        const m = box(
          c,
          x,
          open ? 0.737 : 0.445,
          open ? -0.46 : 0,
          w,
          c === red ? 0.535 : 0.582,
          c === red ? 1.175 : 1.224,
        )
        if (open) m.rotation.x = -1.21
      }
      lid(red, 0, 1.76)
      for (const d of sides) lid(gold, d * 0.695, 0.166)
      if (open) {
        for (let j = 0; j < 12; j++)
          drum(
            gold,
            0.591 * Math.sin(j * 1.07),
            0.209 + 0.026 * j,
            0.284 * Math.cos(j * 1.07),
            0.202,
            0.074,
          )
        ball(cream, -0.291, 0.538, 0.123, 0.157)
        ball(mint, 0.337, 0.562, 0, 0.206)
        ball(red, -0.09, 0.728, -0.072, 0.204)
      }
      box(gold, 0, -0.088, 0.702, 0.412, 0.432, 0.122)
      box(navy, 0, -0.088, 0.774, 0.105, 0.23, 0.048)
    } else if (i === 50) {
      ball(blue, 0, 0.27, 0, 0.911, 0.522, 0.711)
      drum(gold, 0, 0.086, 0, 0.802, 0.162)
      ball(navy, 0, -0.115, 0.41, 0.764, 0.092, 0.658)
      ball(gold, 0, 0.372, 0.692, 0.189, 0.19, 0.072)
    } else if (i === 51) {
      ring(steel, 0, 0.397, 0, 0.48, 0.149)
      box(gold, 0, -0.24, 0, 1.651, 1.139, 0.65)
      ball(navy, 0, -0.104, 0.34, 0.173, 0.164, 0.056)
      box(navy, 0, -0.319, 0.34, 0.165, 0.39, 0.075)
    } else if (i === 52) {
      drum(steel, 0, 0.601, 0, 0.224, 0.785)
      drum(mint, 0, -0.236, 0, 0.225, 1.041, false, 0.774)
      drum(blue, 0, -0.598, 0, 0.606, 0.429, false, 0.823)
      drum(gold, 0, 0.934, 0, 0.319, 0.155)
      for (let j = 0; j < 3; j++) ball(cream, -0.286 + j * 0.24, -0.611 + j * 0.07, 0.729, 0.081)
    } else if (i === 53) {
      g.rotation.z = 0.621
      ring(gold, 0, 0, 0, 0.627, 0.235, 4.57).rotation.z = 1.013
      ball(cream, 0.555, 0.299, 0, 0.172)
    } else if (i === 54) {
      g.rotation.z = -0.568
      drum(gold, 0, -0.284, 0, 0.169, 1.563)
      box(steel, 0, 0.547, 0, 1.43, 0.512, 0.658)
      box(navy, -0.686, 0.547, 0, 0.266, 0.589, 0.718)
    } else if (i === 55) {
      box(blue, 0, 0, 0, 1.919, 1.286, 0.771)
      box(steel, 0, 0.65, 0, 0.781, 0.297, 0.635)
      box(gold, 0, 0.226, 0.41, 1.776, 0.149, 0.076)
      drum(black, 0, -0.109, 0.487, 0.53, 0.21, true)
      ring(cream, 0, -0.109, 0.608, 0.432, 0.064)
      ball(mint, 0, -0.109, 0.601, 0.341, 0.341, 0.173)
      ball(cream, -0.136, 0.019, 0.764, 0.066)
    } else {
      g.rotation.z = -0.29
      drum(steel, 0, 0, 0, 0.532, 1.617)
      drum(i === 46 ? mint : gold, 0, -0.067, 0, 0.541, 1.219)
      drum(navy, 0, 0.931, 0, 0.217, 0.284)
      ball(cream, 0, 0.017, 0.513, 0.198, 0.262, 0.092)
    }
    root.updateMatrixWorld(true)
    const bounds = new T.Box3().setFromObject(g, true)
    const extent = bounds.getSize(new T.Vector3())
    const scale = 1.828 / Math.max(extent.x, extent.y)
    g.position.copy(bounds.getCenter(new T.Vector3())).negate()
    root.scale.setScalar(scale)
    g.traverse((o) => {
      if (o.isMesh) o.castShadow = o.receiveShadow = true
    })
    renderer.render(scene, camera)
    ctx.drawImage(renderer.domElement, (i % 8) * 256, Math.floor(i / 8) * 256, 256, 256)
    scene.remove(root)
  }
  renderer.dispose()
  return sheet
}
