import {
  partPose,
  socketLight,
  exposed,
  socket,
  mountSide,
  barrierState,
  type Armor,
} from './claw-armor.ts'
import {
  visualSlot,
  slimeFlow,
  pufferGrowth,
  behavior,
  bridge,
  railOffset,
  fixture,
  ledge,
} from './claw-exhibits.ts'
import { actionPose, type Pose as AttackPose } from './claw-impulse.ts'
import { cabinetPose, cabinetPoint, bossTug, tugPoint, type Tug } from './claw-motion.ts'
import { wardLayers } from './claw-boss.ts'
import { makeLandscape } from './claw-landscape.ts'
import { studio, rolledBox, plushMaker, plushColors } from './claw-materials.ts'
import { stageEffects } from './claw-fx.ts'
import { machine, paints } from './claw-arcade.ts'
// @ts-expect-error The pinned browser build is distributed without TypeScript declarations.
import * as T from './claw-three.min.mjs'
import { W, H, piece, type State } from './claw-engine.ts'
import { v3 } from './claw-v3.ts'
import { clamp, sizeOf, bedSurface, driftSurface } from './claw-pile.ts'
import { fingers, links, opening, pivotRadius } from './claw-physics.ts'
import { skins, crownLift, bossScale, crownScale, armorGripHeight } from './claw-art.ts'

const distance = H / 2 / Math.tan(Math.PI / 8)
export function cameraAt(x = 0, y = 0) {
  const camera = new T.PerspectiveCamera(45, W / H, 100, 3700)
  shift(camera, x, y)
  return camera
}
function shift(camera: any, x: number, y: number) {
  // Off-axis projection locks the z=0 mechanics plane to screen pixels, even at the edges.
  camera.position.set(W / 2 + x, -H / 2 + y, distance)
  camera.setViewOffset(W, H, -x, y, W, H)
  camera.updateMatrixWorld()
}
// Blend viewpoints at the physical phase boundaries, keeping the held prize in frame.
export function directCamera(camera: any, s: State, dx: number, dy: number, reduced: boolean) {
  const ease = (n: number) => {
    const u = Math.max(0, Math.min(1, n))
    return u * u * (3 - 2 * u)
  }
  camera.zoom = 1
  if (reduced || s.phase === 'roll' || s.phase === 'ready' || s.phase === 'result') {
    camera.rotation.set(0, 0, 0)
    shift(camera, dx, dy)
    return
  }
  const down = s.phase === 'down' ? ease(s.t / 39) : 1
  const close = s.phase === 'down' ? 0 : s.phase === 'close' ? ease(s.t / 21) : 1
  // On early slips, start tracking the fall from the actual release angle.
  const fall = s.phase === 'fall' ? ease(s.t / 44) : 0
  const sinceLift =
    s.phase === 'fall'
      ? (s.releaseTick ?? 67)
      : s.phase === 'carry'
        ? 44 + s.t
        : s.phase === 'lift'
          ? s.t
          : 0
  const pulling = s.pull || (s.attempt === 'dig' && s.rig?.event?.exhibit?.sand)
  const rise = pulling ? 0.4 * ease(sinceLift / 60) : ease(sinceLift / 44)
  const turn = pulling ? 0 : ease((sinceLift - 44) / 23)
  const k = (down * 0.54 + close * 0.15 - rise * 0.21) * (1 - 0.24 * fall)
  camera.position.set(
    405 + dx * (1 - down) + 145 * down + 44 * close - 330 * rise + 62 * turn + 120 * fall,
    -720 + dy * (1 - down) + 125 * down - 90 * close + 65 * rise + 90 * fall,
    distance - 185 * down - 125 * close + 160 * rise - 40 * turn,
  )
  const fy = pulling
    ? s.cy + 35 + (s.p.y - s.cy - 35) * down
    : s.cy + 35 + (Math.min(1070, s.p.y) - s.cy - 35) * ease(fall * 4)
  const aim = cabinetPoint(cabinetPose(s), s.cx, fy, s.cz)
  camera.lookAt(405 + (aim.x - 405) * k, -720 - (aim.y - 720) * k, aim.z * k)
  camera.setViewOffset(W, H, -dx * (1 - down), dy * (1 - down), W, H)
  camera.updateMatrixWorld()
}
export function cabinet(canvas: HTMLCanvasElement) {
  const context = canvas.getContext('webgl2', {
    alpha: false,
    antialias: true,
    powerPreference: 'low-power',
  })
  if (!context) return
  const renderer = new T.WebGLRenderer({ canvas, context, antialias: true })
  const room = new T.Scene(),
    pivot = new T.Group(),
    scene = new T.Group(),
    camera = cameraAt()
  room.add(pivot)
  pivot.add(scene)
  pivot.position.set(405, -720, -128)
  scene.position.set(-405, 720, 128)
  const effects = stageEffects(renderer, room, scene)
  room.background = new T.Color(0x0d223b)
  const owned = new Set<any>()
  const own = (v: any) => {
    owned.add(v)
    return v
  }
  const surfaces = studio(room)
  const makePlush = plushMaker(surfaces, own)
  const sphere = own(new T.SphereGeometry(1, 22, 16)),
    cube = own(rolledBox(0.047)),
    plane = own(new T.PlaneGeometry()),
    cylinder = own(new T.CylinderGeometry(1, 1, 1, 32)),
    cone = own(new T.ConeGeometry(1, 1, 16))
  const materials = new Map<string, any>()
  function mat(color: string, metalness = 0, roughness = 0.84) {
    const key = color + ' ' + metalness + ' ' + roughness
    if (!materials.has(key))
      materials.set(
        key,
        own(
          new T.MeshStandardMaterial({
            color,
            metalness,
            roughness,
            roughnessMap: metalness >= 0.25 ? surfaces.grain : null,
          }),
        ),
      )
    return materials.get(key)
  }
  const paint = (color: string) => own(new T.MeshBasicMaterial({ color }))
  const gold = mat('#ffb13a', 0.75, 0.34),
    steel = mat('#b5e0fd', 0.82, 0.32),
    navy = mat('#243e58', 0.4, 0.35),
    orange = mat('#fa6929', 0.29, 0.33),
    ink = mat('#151c34', 0.05, 0.38),
    cream = mat('#fff5d7'),
    lamp = paint('#fff5ab'),
    cyan = paint('#72ffec')
  function group(parent = scene) {
    const g = new T.Group()
    parent.add(g)
    return g
  }
  // All model coordinates are cabinet units. Local y increases toward the floor.
  function mesh(
    parent: any,
    shape: any,
    m: any,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    const v = new T.Mesh(shape, m)
    v.scale.set(w, h, d)
    v.position.set(x, -y, z)
    parent.add(v)
    return v
  }
  const box = (p: any, m: any, x: number, y: number, z: number, w: number, h: number, d: number) =>
    mesh(p, cube, m, x, y, z, w, h, d)
  const ball = (p: any, m: any, x: number, y: number, z: number, w: number, h = w, d = w) =>
    mesh(p, sphere, m, x, y, z, w, h, d)
  const drum = (p: any, m: any, x: number, y: number, z: number, r: number, h: number) =>
    mesh(p, cylinder, m, x, y, z, r, h, r)
  function field(fn: (u: number, v: number) => number) {
    const pixels = new Uint8Array(128 * 128 * 4)
    for (let i = 0; i < 128 * 128; i++) {
      const f = fn((i % 128) / 63.5 - 1, Math.floor(i / 128) / 63.5 - 1)
      pixels.set([255 * f, 255 * f, 255 * f, 255 * f], i * 4)
    }
    const texture = own(new T.DataTexture(pixels, 128, 128))
    texture.magFilter = texture.minFilter = T.LinearFilter
    texture.needsUpdate = true
    return texture
  }
  const soft = field((u, v) => Math.max(0, 1 - u * u - v * v) ** 2)
  const ao = field((u, v) => 1 - 0.78 * Math.max(Math.abs(u) ** 6, Math.abs(v) ** 7))
  function shade(
    parent: any,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    opacity: number,
    color = '#00091c',
  ) {
    const m = own(
      new T.MeshBasicMaterial({ color, transparent: true, opacity, alphaMap: soft, depthWrite: false }),
    )
    return mesh(parent, plane, m, x, y, z, w, h, 1)
  }
  const light = new T.HemisphereLight(0xfff3eb, 0x96b6ee, 1.12)
  room.add(light)
  for (const [hex, power, x, y, z] of [
    [0xffe4b6, 2.15, -3, 5, 4],
    [0x89ddff, 2.9, 4, 2, -3],
    [0xd9fbff, 0.64, 3, 1, 4],
  ]) {
    const sun = new T.DirectionalLight(hex, power)
    sun.position.set(x, y, z)
    room.add(sun)
  }
  const environment = group()
  const enamel = own(orange.clone()),
    clawPaint = own(orange.clone())
  const landscape = own(makeLandscape())
  room.add(landscape.root)
  const bed = own(
    new T.MeshStandardMaterial({
      color: '#486787',
      roughness: 0.58,
      metalness: 0.29,
      aoMap: ao,
      aoMapIntensity: 1.15,
    }),
  )
  const fascia = own(navy.clone())
  const cabinetFrame = group()
  mesh(cabinetFrame, plane, bed, 405, 1160, -94, 758, 600, 1).rotation.x = -Math.PI / 2
  for (let i = 0; i < 12; i++) box(cabinetFrame, navy, 46 + i * 65, 1160, -92, 3, 2, 600)
  for (const z of [-245, -151, 117]) {
    box(cabinetFrame, navy, 405, 1160, z, 730, 3, 9)
    box(cabinetFrame, steel, 405, 1159, z, 730, 2, 3)
  }
  // Distant commuter line behind the play shelf.
  const train = group(room)
  const warmPane = paint('#ffbb68'),
    coldPane = paint('#80d6ff')
  for (let i = -1; i < 5; i++) {
    const x = 30 + 211 * i
    box(train, navy, x, 1015, -390, 206, 210, 95)
    box(train, steel, x, 916, -390, 208, 13, 98)
    box(train, orange, x, 1005, -340, 206, 10, 6)
    for (let j = -2; j <= 2; j++) {
      box(train, ink, x + j * 39, 960, -340, 34, 53, 6)
      box(
        train,
        (j + i) % 4 === 0 ? coldPane : (j + i) % 3 === 0 ? lamp : warmPane,
        x + j * 39,
        960,
        -336,
        27,
        45,
        5,
      )
      box(train, navy, x + j * 39, 948, -331, 28, 3, 3)
    }
    box(train, navy, x, 966, -332, 3, 95, 3)
  }
  for (const side of [-1, 1]) {
    const x = 405 + side * 361
    const pendant = 405 + side * 262
    drum(cabinetFrame, ink, pendant, 294, -156, 5, 149)
    drum(cabinetFrame, navy, pendant, 355, -156, 20, 34)
    drum(cabinetFrame, enamel, pendant, 372, -156, 36, 14)
    ball(cabinetFrame, lamp, pendant, 385, -156, 26, 11, 26)
    const wall = mesh(cabinetFrame, plane, bed, x, 688, -110, 604, 953, 1)
    wall.rotation.y = (-side * Math.PI) / 2
    for (const z of [-341, -139, 100]) {
      box(cabinetFrame, navy, x, 686, z, 46, 963, 44)
      box(cabinetFrame, steel, x - side * 24, 688, z, 5, 963, 24)
      for (let i = 0; i < 5; i++)
        box(cabinetFrame, i % 2 ? cyan : lamp, x - side * 29, 343 + i * 167, z, 6, 71, 12)
    }
    box(cabinetFrame, fascia, x - side * 27, 691, 140, 29, 1016, 54)
    box(cabinetFrame, enamel, x - side * 43, 691, 149, 6, 996, 16)
    for (let i = 0; i < 7; i++) ball(cabinetFrame, steel, x - side * 28, 310 + i * 128, 173, 7)
    shade(cabinetFrame, x - side * 80, 1160, 0, 216, 448, 0.77).rotation.x = -Math.PI / 2
  }
  box(cabinetFrame, navy, 405, 233, 0, 760, 55, 140)
  box(cabinetFrame, steel, 405, 246, 71, 760, 9, 5)
  for (let i = 0; i < 22; i++) ball(cabinetFrame, lamp, 65 + i * 32, 230, 74, 5)
  box(cabinetFrame, navy, 405, 1189, 132, 786, 67, 60)
  box(cabinetFrame, gold, 405, 1167, 160, 786, 8, 9)
  for (let i = 0; i < 23; i++)
    box(cabinetFrame, enamel, 33 + i * 35, 1192, 165, 18, 35, 3).rotation.z = -0.55
  // The front of the chute occludes the prize as it falls through the exit.
  box(environment, enamel, 640, 1117, 109, 195, 153, 18)
  box(environment, gold, 640, 1038, 109, 205, 22, 32)
  box(environment, navy, 640, 1091, 122, 149, 62, 8)
  box(environment, enamel, 547, 1118, 15, 12, 148, 186)
  box(environment, enamel, 638, 1106, -92, 194, 147, 22)
  shade(environment, 573, 1157, 2, 201, 305, 0.82).rotation.x = -Math.PI / 2
  // Group static pieces by material to keep the draw count low on phones.
  function batch(root: any) {
    const batches = new Map<string, any[]>()
    for (const part of root.children) {
      if (!part.isMesh || part.material.transparent) continue
      const key = part.geometry.id + ':' + part.material.id
      if (!batches.has(key)) batches.set(key, [])
      batches.get(key)!.push(part)
    }
    for (const list of batches.values()) {
      if (list.length < 2) continue
      const m = own(new T.InstancedMesh(list[0].geometry, list[0].material, list.length))
      list.forEach((o, i) => {
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
        root.remove(o)
      })
      root.add(m)
    }
  }
  // Reuse the cabinet's geometry/material pool. Only build the active kit.
  const socketRing = own(new T.TorusGeometry(1, 0.2, 10, 32))
  const facet = own(new T.OctahedronGeometry(1))
  const parts = group()
  const kitModels = new Map<string, any>()
  const localEye = new T.Vector3()
  const gripFace = paint('#76fff1'),
    closedFace = paint('#ff803c'),
    gripEdge = paint('#f4ffff')
  const sockets = [0, 1, 2].map(() => {
    const root = group(parts)
    // One continuous reflection across the enamel facets, clipped by their actual
    // depth and silhouette. Uniforms are per socket, never shared with the cabinet.
    const finish = own(
      new T.MeshStandardMaterial({ metalness: 0.3, roughness: 0.35, roughnessMap: surfaces.grain }),
    )
    const reflection = { value: new T.Vector3() }
    finish.onBeforeCompile = (shader: { fragmentShader: string; uniforms: Record<string, unknown> }) => {
      shader.uniforms.socketReflection = reflection
      shader.fragmentShader =
        'uniform vec3 socketReflection;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `float bevel = dot(normal, vec3(-0.58, 0.78, 0.22));
         float grazing = 1.0 - smoothstep(0.06,0.45,dot(normal,normalize(vViewPosition)));
         float shade = max(grazing, 1.0 - smoothstep(-0.39,-0.08,bevel));
         float ridge = smoothstep(0.42,0.82,bevel);
         outgoingLight = mix(outgoingLight, diffuseColor.rgb, 0.32);
         outgoingLight = mix(outgoingLight, vec3(0.008,0.017,0.04), shade * 0.87);
         outgoingLight += ridge * vec3(0.36,0.47,0.52);
         float d = abs(dot(-vViewPosition.xy, vec2(1.0, 0.43)) - socketReflection.x);
         float glint = 1.0 - smoothstep(0.0, 10.0, d);
         outgoingLight += vec3(0.86,0.97,1.0) * (glint * socketReflection.y + socketReflection.z) * (1.0 - shade * 0.7);
         #include <opaque_fragment>`,
        )
    }
    const strap = mesh(parts, cylinder, navy, 0, 0, 0, 9, 1, 9)
    // A raised, open bail leaves the enamel visible between the two feet.
    // The grip strip contrasts against its own recessed channel in every biome.
    const hook = group(root)
    // An open U-shaped grip: raised crossbar, contrasting shoulders, and
    // inward-pointing cuts moulded into its face. Keep the socket clear.
    for (const side of [-1, 1]) {
      box(hook, ink, 23 * side, -18, 24, 11, 36, 17).rotation.z = side * 0.12
      box(hook, steel, 24 * side, -5, 16, 14, 10, 37)
      box(hook, gripEdge, 24 * side, -6, 35, 8, 4, 2)
      box(hook, ink, 31 * side, -37, 30, 10, 29, 22)
      box(hook, steel, 31 * side, -37, 42, 5, 20, 4)
    }
    box(hook, ink, 0, -37, 29, 63, 27, 23)
    const strip = box(hook, gripFace, 0, -37, 42, 55, 18, 5)
    box(hook, gripEdge, 0, -45, 45, 52, 3, 2)
    const cuts = group(hook),
      lock = group(hook)
    for (const d of [-1, 1]) {
      for (const j of [-1, 1]) box(cuts, ink, d * 16, -37 + 4 * j, 46, 4, 11, 2).rotation.z = d * j * 0.82
      box(lock, ink, 0, -37, 46, 4, 21, 2).rotation.z = d * 0.79
    }
    batch(cuts)
    batch(lock)
    batch(hook)
    const gleam = box(hook, gripEdge, 0, -37, 45, 6, 14, 1)
    return { root, strap, hook, strip, finish, reflection, cuts, lock, gleam }
  })
  const stem = new T.Vector3(),
    upAxis = new T.Vector3(0, 1, 0)
  function equipment(a: Armor) {
    const key = a.shape + ':' + a.color
    if (kitModels.has(key)) return kitModels.get(key)
    const body = group()
    const tint = mat('#' + a.color.toString(16).padStart(6, '0'), 0.48, 0.29)
    const shard = (x: number, y: number, z: number, w: number, h: number, angle: number, m = tint) => {
      const p = mesh(body, facet, m, x, y, z, w, h, 14)
      p.rotation.z = angle
      return p
    }
    const spike = (x: number, y: number, w: number, h: number, angle: number, m = tint) => {
      mesh(body, cone, m, x, y, 0, w, h, w).rotation.z = angle
    }
    switch (a.shape) {
      case 'wing':
        for (let j = 0; j < 4; j++) {
          shard(16 + j * 8, 3 - j * 9, -5, 10, 31 - j * 2, -0.92 + j * 0.13, j % 2 ? tint : gold)
          shard(16 + j * 8, 1 - j * 9, 0, 7, 28 - j * 2, -0.92 + j * 0.13)
        }
        break
      case 'comet':
        ball(body, tint, 0, 0, -3, 24)
        for (let j = 0; j < 3; j++)
          spike(24, -10 + j * 11, 10, 54 - j * 7, -1 + j * -0.28, j === 1 ? gold : tint)
        break
      case 'fin':
        for (let j = 0; j < 3; j++)
          shard(19, 16 * j - 16, -6, 16, 32, -0.85 - j * 0.52, j === 1 ? gold : tint)
        break
      case 'hook':
        mesh(body, socketRing, tint, 10, 11, -4, 23, 25, 23)
        box(body, steel, 10, -15, -5, 10, 40, 10)
        spike(23, 18, 10, 36, -0.9, gold)
        break
      case 'thorn':
        for (let j = -1; j < 2; j++)
          spike(
            9 + j * 17,
            -22 + Math.abs(j) * 9,
            12,
            49 - j * 6,
            -0.27 - j * 0.55,
            j === 0 ? gold : tint,
          )
        break
      case 'fang':
        for (let j = 0; j < 3; j++)
          spike(18 * j - 9, 15, 10, 50 - j * 6, 3.35 - j * 0.18, j === 1 ? cream : tint)
        box(body, gold, 9, -5, -6, 55, 14, 22)
        break
      case 'sun':
      case 'dial':
        for (let j = 0; j < 10; j++) {
          const angle = (j * Math.PI) / 5
          box(
            body,
            j % 2 ? gold : tint,
            Math.sin(angle) * 24,
            Math.cos(angle) * 24,
            -4,
            9,
            a.shape === 'sun' ? 26 : 12,
            10,
          ).rotation.z = angle
        }
        drum(body, tint, 0, 0, -4, 25, 16).rotation.x = Math.PI / 2
        break
      case 'shield':
        box(body, gold, 3, -4, -6, 50, 36, 16)
        box(body, tint, 3, 5, -4, 37, 37, 17).rotation.z = Math.PI / 4
        for (const x of [-14, 20]) ball(body, steel, x, -13, 6, 4)
        break
      case 'orb':
        ball(body, tint, 0, 0, -4, 28)
        for (const side of [-1, 1])
          box(body, steel, 24 * side, 10, 0, 10, 26, 18).rotation.z = -side * 0.48
        break
      case 'bell':
        spike(0, 0, 32, 63, 0)
        drum(body, gold, 0, 24, 0, 30, 9)
        ball(body, tint, 0, 31, 0, 10)
        break
      case 'gem':
        shard(0, 0, 0, 25, 44, -0.34)
        shard(21, 9, 0, 13, 26, -0.94, gold)
        shard(-17, 3, -7, 11, 21, 0.33)
        break
    }
    batch(body)
    body.tint = tint
    scene.remove(body)
    kitModels.set(key, body)
    return body
  }
  const surfaceCentre = new T.Vector3()
  function drawParts(s: State, reduced: boolean) {
    const r = s.rig!,
      a = r.event?.armor
    parts.visible = !!a && r.bossIndex !== undefined && s.phase !== 'result'
    if (!parts.visible || !a) return
    const base = piece(s, r.bossIndex!)
    const open = exposed(s)
    scene.worldToLocal(localEye.copy(camera.position))
    sockets.forEach(({ root, strap, hook, strip, finish, reflection, cuts, lock, gleam }, i) => {
      root.visible = !!a.hp[i]
      strap.visible = false
      if (!root.visible) return
      const q = partPose(s, base, i),
        broken = q.breakTime >= 0
      const side = mountSide(a, i) || 1
      const model = equipment(a)
      if (root.userData.model !== model) {
        if (root.userData.shell) root.remove(root.userData.shell)
        root.userData.model = model
        root.userData.shell = model.clone()
        finish.color.copy(model.tint.color)
        for (const part of root.userData.shell.children) {
          if (part.material === model.tint) part.material = finish
        }
        root.add(root.userData.shell)
      }
      const shell = root.userData.shell
      const size = a.hp.length === 1 ? 1.48 : 1.32
      shell.scale.set(side * size, size, 1.12)
      shell.rotation.z = (1 - a.hp[i] / 100) * side * 0.48
      const active = a.kind !== 'cover' && a.kind !== 'ward'
      const unlatched = active && open
      const light = socketLight(s, i, reduced)
      const k = broken ? clamp((q.breakTime - 20) / 13, 0, 1) : 0
      const dissolve = k * k * (3 - 2 * k)
      root.scale.setScalar((1 - dissolve) * (r.giant === undefined ? 1 : 1.12))
      root.rotation.set(0.08, side * 0.12, -q.a)
      root.position.set(q.x, -q.y, q.z)
      // Surface mount along the actual camera ray. The projected centre stays
      // exactly over the physics socket through zoom, parallax and cabinet rotation.
      // Clear the raised ears, fabric and the near wall of the shield, including
      // the middle socket on three-part bosses. The socket itself never moves.
      const relief = (mountSide(a, i) ? 103 : 142) * (r.giant === undefined ? 1 : 1.3)
      root.position.lerp(localEye, relief / root.position.distanceTo(localEye))
      surfaceCentre
        .copy(root.position)
        .applyMatrix4(scene.matrixWorld)
        .applyMatrix4(camera.matrixWorldInverse)
      reflection.value.set(
        surfaceCentre.x + 0.43 * surfaceCentre.y + light.sweep,
        unlatched ? light.gleam * 0.85 : 0,
        light.load * 0.26,
      )
      hook.visible = active
      strip.material = unlatched ? gripFace : closedFace
      cuts.visible = unlatched
      lock.visible = !unlatched
      gleam.visible = unlatched && !reduced && light.alpha > 0 && Math.abs(light.sweep) < 68
      gleam.position.x = light.sweep * 0.34
      gleam.scale.x = 3 + light.gleam * 6
      hook.scale.y = armorGripHeight(s, reduced)
      const start = socket(r, base, i)
      if (!broken) {
        const x = base.x + (start.x - base.x) * 0.42,
          y = base.y - 16,
          z = base.z + 28
        stem.set(root.position.x - x, root.position.y + y, root.position.z - z)
        strap.visible = true
        strap.position.set(x, -y, z).addScaledVector(stem, 0.5)
        strap.scale.y = stem.length()
        strap.quaternion.setFromUnitVectors(upAxis, stem.normalize())
      }
    })
  }
  // Decorative rails are behind the rear glass. They never enter the
  // playable X/Z range or add physics bodies to the prize pile.
  const edgeLight = paint('#ffefe0')
  const trims = Array.from({ length: 10 }, (_, style) => {
    const mount = group(cabinetFrame)
    for (const side of [-1, 1]) {
      const x = 405 + side * 298
      box(mount, fascia, x, 597, -449, 65, 534, 32)
      box(mount, enamel, x - side * 28, 605, -426, 7, 482, 16)
      for (let k = 0; k < 3; k++) {
        const y = 449 + k * 120
        if (style === 0) {
          // Marquee bulbs in brass sockets.
          box(mount, enamel, x, y, -418, 49, 88, 32)
          ball(mount, edgeLight, x, y, -401, 14, 23, 12)
        } else if (style === 1) {
          for (let j = 0; j < 3; j++)
            box(mount, j === 1 ? edgeLight : enamel, x, y + j * 28, -421, 53, 14, 18).rotation.z =
              side * 0.4
        } else if (style === 2) {
          mesh(mount, cone, enamel, x, y, -415, 27, 86, 22).rotation.z = side * 0.22
          mesh(mount, cone, edgeLight, x - side * 9, y - 19, -402, 12, 60, 12).rotation.z =
            Math.PI + side * 0.22
        } else if (style === 3) {
          drum(mount, enamel, x, y, -419, 39, 27).rotation.x = Math.PI / 2
          drum(mount, fascia, x, y, -401, 29, 12).rotation.x = Math.PI / 2
          ball(mount, edgeLight, x, y, -391, 17, 17, 9)
        } else if (style === 4) {
          box(mount, enamel, x, y, -410, 55, 56, 15).rotation.z = Math.PI / 4
          box(mount, edgeLight, x, y, -398, 26, 26, 9).rotation.z = Math.PI / 4
        } else if (style === 6) {
          // Sandstone pilasters, inset turquoise scarabs and gilded collars.
          box(mount, enamel, x, y - 41, -411, 71, 14, 22)
          ball(mount, fascia, x, y, -405, 22, 29, 12)
          for (const d of [-1, 1])
            ball(mount, edgeLight, x + d * 9, y, -394, 7, 18, 5).rotation.z = -d * 0.18
          ball(mount, enamel, x, y + 24, -397, 9, 8, 6)
        } else if (style === 7) {
          // Fossil vertebrae and paired ribs.
          ball(mount, enamel, x, y, -407, 22, 18, 14)
          for (const d of [-1, 1]) {
            box(mount, edgeLight, x + side * 8, y + d * 20, -408, 52, 11, 12).rotation.z = side * d * 0.54
            ball(mount, edgeLight, x + side * 30, y + d * 33, -407, 9, 9, 7)
          }
        } else if (style === 8) {
          const tilt = side * (k % 2 ? 1 : -1)
          box(mount, enamel, x, y, -405, 11, 129, 14).rotation.z = 0.32 * tilt
          for (const d of [-1, 1])
            ball(mount, edgeLight, x + d * 14, y + d * 23, -394, 11, 31, 7).rotation.z = 0.72 * d
        } else if (style === 9) {
          for (const d of [-1, 1])
            mesh(mount, cone, enamel, x + d * 18, y + 12, -409, 16, 72, 18).rotation.z = d * 0.56
          box(mount, fascia, x, y, -397, 41, 41, 16).rotation.z = 0.785
          ball(mount, edgeLight, x, y, -382, 14, 10, 7)
          ball(mount, navy, x, y, -375, 4, 11, 4)
        } else {
          for (const d of [-1, 1])
            box(mount, enamel, x + d * 18, y, -406, 17, 86, 15).rotation.z = d * 0.44
          mesh(mount, cone, edgeLight, x, y + 8, -391, 11, 43, 12).rotation.z = Math.PI
        }
      }
    }
    batch(mount)
    mount.visible = false
    return mount
  })
  batch(cabinetFrame)
  batch(environment)
  batch(train)
  const trolley = group(),
    head = group(),
    arms: any[] = []
  box(trolley, navy, 0, 246, 32, 120, 55, 138)
  box(trolley, gold, 0, 247, 111, 102, 36, 9)
  for (const d of [-1, 1]) ball(trolley, steel, d * 37, 248, 120, 10)
  const cable = drum(trolley, steel, 0, 0, 0, 9, 10)
  drum(head, navy, 0, -186, 0, 24, 43)
  drum(head, gold, 0, -163, 0, 44, 19)
  ball(head, clawPaint, 0, -129, 0, 76, 48, 64)
  drum(head, navy, 0, -102, 0, 76, 31)
  drum(head, gold, 0, -91, 0, 78, 11)
  drum(head, steel, 0, -76, 0, 45, 19)
  // Machined lip, countersunk fasteners and short cooling slots.
  drum(head, steel, 0, -117, 0, 72, 3)
  drum(head, ink, 0, -85, 0, 67, 4)
  for (const d of [-1, 1]) {
    drum(head, steel, d * 47, -143, 44, 5, 4).rotation.x = Math.PI / 2
    for (let i = 0; i < 3; i++)
      box(head, ink, d * (12 + i * 9), -137, 62 - i * 1.9, 4, 14, 2).rotation.z = -d * 0.23
  }
  const pips = [-1, 1].flatMap((side) =>
    [0, 1, 2].map((n) => ball(head, cyan, side * (37 + n * 13), -102, 66 - n * 9, 5, 7, 5)),
  )
  const dragonGem = ball(head, gold, 0, -102, 72, 9, 11, 6)
  const gantry = group()
  box(gantry, steel, 405, 241, 0, 736, 22, 27)
  box(gantry, navy, 405, 223, 0, 735, 24, 30)
  box(gantry, cyan, 405, 246, 15, 711, 4, 4)
  for (const phi of fingers) {
    const arm = group()
    arms.push(arm)
    ball(arm, steel, 0, 0, 0, 15)
    for (let j = 1; j < links.length; j++) {
      const [x, y] = links[j - 1],
        [u, v] = links[j]
      const bar = box(
        arm,
        j === 1 ? steel : j === 2 ? navy : gold,
        (x + u) / 2,
        -(y + v) / 2,
        0,
        Math.hypot(u - x, v - y) + 3,
        16,
        21,
      )
      bar.rotation.z = Math.atan2(v - y, u - x)
      ball(arm, j === 1 ? gold : j === links.length - 1 ? ink : steel, u, -v, 0, 10)
    }
    batch(arm)
  }
  // Permanent fixtures attach to the head and to the very same hinges Cannon drives.
  const motor = group(head),
    stabilizer = group(head),
    extensions = group(head)
  const purple = paint('#c8a4ff'),
    green = paint('#80ffa9'),
    azure = paint('#5bdfff'),
    hot = paint('#ff5064')
  drum(motor, navy, 0, -178, 0, 53, 35)
  drum(motor, lamp, 0, -182, 0, 56, 9)
  for (const d of [-1, 1]) {
    drum(motor, gold, d * 68, -143, 0, 22, 72)
    for (const h of [-165, -148, -131]) drum(motor, lamp, d * 68, h, 0, 24, 6)
    box(stabilizer, steel, d * 85, -95, 0, 45, 17, 26)
    ball(stabilizer, azure, d * 106, -95, 0, 14)
    box(extensions, purple, d * 65, -79, 0, 50, 13, 38)
  }
  batch(motor)
  const tune = group(head)
  const stamps = [azure, green, purple, gold].map((m, i) =>
    ball(tune, m, (i - 1.5) * 18, -81, 69, 7, 9, 6),
  )
  const wings = [-1, 1].map((sign) => {
    const g = group(head)
    for (let j = 0; j < 4; j++)
      box(g, purple, sign * (120 + j * 17), -72 - j * 14, 0, 65 - j * 7, 14, 12).rotation.z = sign * 0.5
    return g
  })
  const tail = group(head)
  for (let j = 0; j < 9; j++)
    ball(tail, j > 5 ? lamp : azure, 80 - j * 13, 60 + j * 12, 48, 17 + j, 25, 21)
  const pulse = drum(head, gold, 0, 74, 0, 130, 6)
  const ram = drum(head, gold, 0, -155, 0, 35, 35)
  const fittings = arms.map((arm, i) => {
    const keeper = group(arm),
      poles = group(arm),
      pad = group(arm),
      widen = group(arm)
    box(keeper, green, 18, 136, 0, 42, 13, 29).rotation.z = -0.33
    box(keeper, navy, 1, 130, 0, 14, 22, 29)
    const band = i === 0 ? hot : azure
    box(poles, band, 46, 79, 0, 23, 45, 27)
    box(poles, cream, 46, 101, 0, 24, 11, 29)
    box(widen, purple, 22, 20, 0, 49, 22, 27).rotation.z = -0.75
    // Leave the middle link free for the two magnetic poles.
    box(widen, purple, 36, 113, 0, 22, 42, 27).rotation.z = -0.5
    for (const x of [16, 28]) box(widen, cream, x, x - 2, 0, 5, 24, 29).rotation.z = -0.75
    batch(widen)
    box(pad, cyan, 15, 140, 0, 32, 14, 32).rotation.z = 0.38
    return { keeper, poles, widen, pad }
  })
  const coil = group(head)
  box(coil, hot, 0, -102, 81, 45, 13, 8)
  for (const d of [-1, 1]) {
    box(coil, d < 0 ? hot : azure, 16 * d, -119, 81, 13, 26, 8)
    box(coil, cream, 16 * d, -137, 81, 14, 10, 9)
  }
  batch(coil)
  const fieldLoops = [0, 1, 2].map(() => {
    const m = own(
      new T.MeshBasicMaterial({
        color: 0x70eeff,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    )
    const loop = mesh(head, own(new T.TorusGeometry(1, 0.022, 5, 40)), m, 0, 0, 0, 1, 1, 1)
    loop.rotation.x = Math.PI / 2 - 0.15
    return loop
  })
  ball(head, gold, 0, -119, 64, 33, 33, 8)
  ball(head, navy, 0, -119, 71, 26, 26, 7)
  const emblem = new T.Shape()
  for (let j = 0; j < 10; j++) {
    const a = (j * Math.PI) / 5,
      r = j % 2 ? 10 : 21
    if (j === 0) emblem.moveTo(0, r)
    else emblem.lineTo(Math.sin(a) * r, Math.cos(a) * r)
  }
  emblem.closePath()
  const led = mesh(head, own(new T.ShapeGeometry(emblem)), lamp, 0, -119, 80, 1, 1, 1)
  // Deep, irregular foam bed. Only the movable, faced plushes are prizes.
  const padding = group()
  const lining = [mat('#284261'), mat('#334e69'), mat('#455073'), mat('#6b5160')]
  // Bridge gaps between tufts with the same support surface as the simulation.
  const foam = own(new T.PlaneGeometry(726, 520, 36, 26))
  foam.rotateX(-Math.PI / 2)
  const pos = foam.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 405,
      z = pos.getZ(i) - 150
    pos.setY(i, -(x > 515 && z > -105 ? 1160 : bedSurface(x, z)))
  }
  foam.computeVertexNormals()
  mesh(padding, foam, lining[0], 405, 0, -150, 1, 1, 1)
  for (let j = 0; j < 76; j++) {
    const x = 83 + ((j * 183.13) % 635),
      z = -344 + ((j * 97.35) % 435)
    if (x > 515 && z > -103) continue
    ball(padding, lining[j % 4], x, bedSurface(x, z) + 52 + 7 * Math.sin(j * 1.211), z, 69, 56, 68)
  }
  batch(padding)
  // The turntable follows the same sloped bed that supports the toys.
  // Dedicated fixtures share the cabinet's local coordinates and camera.
  const railBed = group(),
    cliffBed = group(),
    dune = group(),
    tank = group()
  const stripe = mat('#ffba38', 0.4, 0.32),
    glacier = mat('#94e5ff', 0.12, 0.34)
  const sand = mat('#edad54'),
    sunSand = mat('#ffda81')
  const pool = own(
    new T.MeshStandardMaterial({
      color: '#13c0e7',
      transparent: true,
      opacity: 0.22,
      roughness: 0.24,
      depthWrite: false,
    }),
  )
  const bridgeSides = [-1, 1].map((d) => {
    const side = group(railBed)
    const x = bridge.x + d * bridge.rail
    drum(side, steel, x, bridge.y + 54, bridge.z, 11, 508).rotation.x = Math.PI / 2
    for (const end of [-1, 1]) {
      const z = bridge.z + end * 241
      drum(side, stripe, x, bridge.y + 54, z, 16, 30).rotation.x = Math.PI / 2
      box(side, navy, x, 1020, z, 29, 320, 26)
    }
    box(side, cyan, x, 1141, bridge.z, 7, 8, 390)
    box(side, navy, bridge.x + d * 209, 1148, bridge.z, 252, 30, 465)
    for (let k = 0; k < 5; k++)
      box(side, k % 2 ? navy : stripe, x, bridge.y + 54, bridge.z + 64 + k * 18, 23, 24, 9)
    batch(side)
    return { side, d }
  })
  box(railBed, ink, bridge.x, 1159, bridge.z, 140, 20, 427)
  box(cliffBed, navy, 286, 1026, -142, 436, 244, 463)
  box(cliffBed, glacier, 286, 900, -142, 436, 31, 463)
  box(cliffBed, orange, ledge.edge - 8, 893, -142, 16, 27, 463)
  for (let j = 0; j < 8; j++) {
    box(cliffBed, j % 2 ? glacier : steel, 94 + j * 54, 941, 76, 48, 75 + (j % 3) * 28, 38)
    box(cliffBed, j % 2 ? navy : stripe, ledge.edge - 24, 882, 62 - j * 54, 28, 9, 32)
  }
  // A continuous opaque bank intersects all 14 bodies. Use the same height
  // field as the landing solver so a released toy rests on the visible slope.
  const bankShape = own(new T.PlaneGeometry(726, 520, 74, 54))
  bankShape.rotateX(-Math.PI / 2)
  const bankPos = bankShape.attributes.position
  for (let i = 0; i < bankPos.count; i++) {
    // Fold the outer row down to the floor. The low front camera can see
    // under a single surface as the claw rises.
    const col = i % 75,
      row = Math.floor(i / 75)
    const x = (clamp(col - 1, 0, 72) * 726) / 72 - 363,
      z = clamp(row - 1, 0, 52) * 10 - 260
    const edge = col === 0 || col === 74 || row === 0 || row === 54
    bankPos.setXYZ(i, x, edge ? -1160 : -driftSurface(x + 405, z - 150), z)
  }
  bankShape.computeVertexNormals()
  const bankMat = own(new T.MeshStandardMaterial({ roughness: 1, flatShading: true, vertexColors: true }))
  const bankTint = new T.BufferAttribute(new Float32Array(bankPos.count * 3), 3)
  bankShape.setAttribute('color', bankTint)
  mesh(dune, bankShape, bankMat, 405, 0, -150, 1, 1, 1)
  // Small clumps and grains sit on the surface, not on the lifted plush.
  for (let n = 0; n < 205; n++) {
    const x = 61 + ((n * 293) % 679),
      z = -381 + ((n * 71 + n * n * 37) % 472)
    if (x > 493 && z > -118) continue
    const size = n % 8 ? 3 + (n % 6) : 13 + (n % 11)
    box(
      dune,
      n % 3 ? sunSand : sand,
      x,
      driftSurface(x, z) + size * 0.08,
      z,
      size * 1.6,
      size * 0.57,
      size,
    ).rotation.y = n * 1.71
  }
  let bankTheme = ''
  function tintBank(snow: boolean) {
    const key = snow ? 'snow' : 'sand'
    if (key === bankTheme) return
    bankTheme = key
    sand.color.set(snow ? '#9ddafa' : '#d89742')
    sunSand.color.set(snow ? '#f4fdff' : '#ffe49a')
    const shade = new T.Color(snow ? '#7fb5e1' : '#cb7536'),
      tone = new T.Color()
    for (let i = 0; i < bankPos.count; i++) {
      const x = bankPos.getX(i),
        z = bankPos.getZ(i)
      const band = Math.sin(0.064 * z + 0.85 * Math.cos(x * 0.024)) * 0.11
      tone
        .copy(shade)
        .lerp(sunSand.color, 0.52 + band + 0.105 * Math.cos(x * 0.16 + z * 0.31) + z * 0.0009)
      bankTint.setXYZ(i, tone.r, tone.g, tone.b)
    }
    bankTint.needsUpdate = true
  }
  box(tank, pool, 400, 931, -136, 680, 458, 503)
  for (let j = 0; j < 13; j++) {
    box(tank, j % 2 ? cyan : glacier, 88 + 52 * j, 702, 116, 49, 5, 6)
    box(tank, glacier, 85, 730 + 27 * j, 116, j % 3 ? 13 : 25, 4, 7)
  }
  for (const g of [railBed, cliffBed, dune, tank]) batch(g)
  const gate = group()
  const track = v3 ? undefined : group()
  if (track) {
    for (let j = 0; j < 40; j++) {
      const a = (j * Math.PI) / 20,
        x = 312 + 184 * Math.cos(a),
        z = -143 + 184 * Math.sin(a)
      box(track, navy, x, bedSurface(x, z) - 7, z, 20, 28, 32).rotation.y = -a
      box(track, j % 5 === 0 ? cyan : gold, x, bedSurface(x, z) - 24, z, 14, 7, 24).rotation.y = -a
    }
    batch(track)
  }
  // The moon gate sits against the rear glass, behind the three wolves.
  for (let j = 0; j < 24; j++) {
    const a = (j * Math.PI) / 12
    box(
      gate,
      j % 4 === 0 ? cyan : purple,
      184 * Math.cos(a),
      184 * Math.sin(a),
      0,
      j % 4 === 0 ? 24 : 10,
      39,
      12,
    ).rotation.z = -a
  }
  batch(gate)
  gate.position.set(405, -726, -412)
  ball(gate, cream, 0, 0, -19, 102, 102, 19)
  ball(gate, navy, 37, -26, 5, 92, 92, 12)
  const satellites = group(gate)
  for (let j = 0; j < 8; j++) {
    const a = (j * Math.PI) / 4
    box(satellites, lamp, 145 * Math.cos(a), 145 * Math.sin(a), 12, 12, 12, 12).rotation.z = Math.PI / 4
  }
  batch(satellites)
  const red = mat('#f14c35', 0.15, 0.35)
  const patrolCable = drum(environment, steel, 0, 0, 0, 3, 1)
  const bumpers = [0, 1].map(() => {
    const g = group()
    ball(g, red, 0, 0, 0, 1)
    for (const d of [-1, 1]) drum(g, gold, 0, d * 0.24, 0, 0.998, 0.15)
    ball(g, navy, 0, 0, 0.97, 0.37, 0.37, 0.1)
    box(g, cream, 0, 0, 1.08, 0.47, 0.11, 0.05)
    return g
  })
  // The pane reflects a cube map of the arcade tubes outside the cabinet.
  const mirrors = Array.from({ length: 6 }, (_, face) => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')!
    g.fillStyle = '#020716'
    g.fillRect(0, 0, 256, 256)
    if (face === 4 || face === 5) {
      g.translate(128, 128)
      g.rotate(0.36)
      for (const d of [-1, 1]) {
        g.fillStyle = d < 0 ? '#9dfcff' : '#ffe1b5'
        g.fillRect(d * 22, -60, 3, 120)
        g.fillRect(d * 28, -60, 1, 120)
      }
    }
    return c
  })
  const reflections = own(new T.CubeTexture(mirrors))
  reflections.colorSpace = T.SRGBColorSpace
  reflections.needsUpdate = true
  const glass = own(
    new T.MeshPhongMaterial({
      color: 0x071427,
      envMap: reflections,
      combine: T.AddOperation,
      reflectivity: 0.68,
      specular: 0xa3cced,
      shininess: 96,
      transparent: true,
      opacity: 0.075,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  const frontGlass = mesh(scene, plane, glass, 405, 720, 200, 728, 1010, 1)
  frontGlass.renderOrder = 5
  // Through-glass view on every side. The usual opaque side walls would
  // obscure the entire pile after a quarter turn.
  const cage = group()
  box(cage, navy, 405, 1176, -128, 756, 42, 582)
  for (const d of [-1, 1]) {
    const x = 405 + d * 374,
      z = -128 + d * 289
    const side = mesh(cage, plane, glass, x, 702, -128, 578, 907, 1)
    side.rotation.y = (d * Math.PI) / 2
    const face = mesh(cage, plane, glass, 405, 702, z, 748, 907, 1)
    if (d < 0) face.rotation.y = Math.PI
    side.renderOrder = face.renderOrder = 5
    for (const y of [243, 1159]) {
      box(cage, fascia, x, y, -128, 24, 34, 592)
      box(cage, fascia, 405, y, z, 769, 34, 24)
      box(cage, cyan, x + d * 13, y, -128, 4, 6, 575)
      box(cage, d > 0 ? gold : cyan, 405, y, z + d * 13, 746, 6, 4)
    }
    for (const sign of [-1, 1]) {
      const depth = -128 + sign * 289
      box(cage, steel, x, 701, depth, 9, 910, 9)
      box(cage, sign > 0 ? gold : cyan, x + d * 6, 701, depth, 3, 910, 5)
      for (const y of [265, 1138]) {
        box(cage, enamel, x, y, depth, 39, 66, 39)
        box(cage, lamp, x, y, depth, 41, 9, 41)
      }
    }
  }
  batch(cage)
  const tubes = [-1, 1].map((d) => {
    const glow = d < 0 ? '#58e8fc' : '#ff9668',
      x = 405 + d * 301
    const rail = paint(glow)
    const tube = box(scene, rail, x, 676, 141, 5, 866, 8)
    const light = new T.PointLight(glow, 0.85, 480, 0)
    light.position.set(x, -820, 80)
    scene.add(light)
    return { rail, light, glow, tube }
  })
  function doll(id: number, skin: number, boxed: boolean, form = 0, wolfEyes?: 'lit' | 'dim') {
    const g = group()
    makePlush(g, id, id < 0 ? 69 : 77, id < 0 ? skins[skin] : undefined, form, wolfEyes)
    if (boxed) {
      // Recess the small plush portrait behind a raised frame and folded lid.
      for (const part of g.children) {
        part.position.multiplyScalar(0.44)
        part.position.z += 28
        part.position.y -= 3
        part.scale.multiplyScalar(0.44)
      }
      box(g, mat(plushColors[id], 0.06, 0.64), 0, 0, -9, 94, 94, 74)
      box(g, navy, 0, 0, 27, 89, 89, 4)
      for (const side of [-1, 1]) {
        box(g, cream, side * 43, 0, 37, 8, 90, 20)
        box(g, cream, 0, side * 43, 37, 94, 8, 20)
        box(g, gold, side * 47, 0, 0, 3, 92, 14)
      }
      box(g, orange, 0, -43, 0, 99, 12, 98)
      box(g, gold, 0, -50, 0, 16, 3, 98)
      box(g, gold, 0, -50, 0, 98, 3, 15)
    }
    scene.remove(g)
    for (const part of g.children) part.updateMatrix()
    return g
  }
  // One faceted shell per remaining key. Share geometry and retain the depth test
  // so the claw and closer plushes can pass in front of the seal.
  const wardShape = own(new T.IcosahedronGeometry(1, 1))
  const wardEdges = own(new T.EdgesGeometry(wardShape))
  const wards = ['#bc80ff', '#ff639b'].map((color) => {
    const root = group()
    const skin = own(
      new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, opacity: 0.14 }),
    )
    const lines = own(
      new T.LineBasicMaterial({ color, transparent: true, depthWrite: false, opacity: 0.65 }),
    )
    root.add(new T.Mesh(wardShape, skin), new T.LineSegments(wardEdges, lines))
    root.visible = false
    return { root, skin, lines }
  })
  // A thin Fresnel rim keeps the face visible through the shell. The moving
  // band lives on the sphere surface, so parallax follows the doll.
  const barrierShader = own(
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { power: { value: 1 }, fade: { value: 1 }, flash: { value: 0 }, sweep: { value: 0 } },
      vertexShader: `varying vec3 n; varying vec3 eye; varying float h;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.0);eye=-p.xyz;n=normalMatrix*normal;h=position.y;gl_Position=projectionMatrix*p;}`,
      fragmentShader: `varying vec3 n; varying vec3 eye; varying float h;
    uniform float power,fade,flash,sweep;
    void main(){
      float rim=pow(1.0-clamp(dot(normalize(n),normalize(eye)),0.,1.),2.);
      float line=1.-smoothstep(0.,.075,abs(h-sweep));
      float k=(.42+.58*power);
      float a=(.055+rim*1.65+line*.18+flash*.32)*k;
      vec3 c=mix(vec3(.08,.34,1.),vec3(.46,1.,1.),min(1.,rim*2.+line*.45+flash));
      gl_FragColor=vec4(c,fade*min(.93,a));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  const guardBubble = new T.Mesh(sphere, barrierShader)
  guardBubble.visible = false
  scene.add(guardBubble)
  const crown = group()
  drum(crown, gold, 0, 0, 0, 43, 16)
  drum(crown, orange, 0, 6, 0, 46, 6)
  for (let i = 0; i < 6; i++) {
    const az = (i * Math.PI) / 3,
      x = 34 * Math.cos(az),
      z = 34 * Math.sin(az)
    mesh(crown, cone, gold, x, -17, z, 16, 34, 15)
    ball(crown, i % 2 ? cyan : lamp, x, -34, z, 6)
  }
  ball(crown, orange, 0, -3, 44, 10, 12, 6)
  // Two shared draw calls for the articulated arms and luminous suction cups.
  const segmentShape = own(new T.SphereGeometry(1, 12, 8))
  const sleeve = own(
    new T.InstancedMesh(segmentShape, own(new T.MeshStandardMaterial({ roughness: 0.68 })), 128),
  )
  const cups = own(new T.InstancedMesh(segmentShape, paint('#ffffff'), 32))
  const jointPose = new T.Matrix4()
  for (const mesh of [sleeve, cups]) {
    mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
  }
  function reachPost(s: State, tug: Tug | undefined) {
    sleeve.visible = cups.visible = !!tug
    if (!tug) return
    const origin = piece(s, s.rig!.bossIndex!)
    sleeve.count = cups.count = 0
    sleeve.material.color.set(tug.color)
    cups.material.color.set(tug.accent)
    for (let arm = 0; arm < tug.arms; arm++) {
      for (let i = 0; i < 64; i++) {
        const { x, y, z, radius: r } = tugPoint(origin, tug, arm, i / 63)
        sleeve.setMatrixAt(sleeve.count++, jointPose.makeScale(r, r, r).setPosition(x, -y, z))
        if (i % 4 === 3)
          cups.setMatrixAt(
            cups.count++,
            jointPose.makeScale(r * 0.49, r * 0.4, r * 0.24).setPosition(x, -y - r * 0.22, z + r * 0.91),
          )
      }
    }
    sleeve.instanceMatrix.needsUpdate = cups.instanceMatrix.needsUpdate = true
  }
  const models = new Map<string, any>()
  // Batch repeated plush parts across the entire bin, including duplicate species.
  const batches = new Map<string, any>()
  const matrix = new T.Matrix4()
  const wingPivot = new T.Matrix4(),
    hinge = new T.Matrix4()
  function submit(g: any, fold = 0, attack?: AttackPose) {
    g.updateMatrix()
    for (const part of g.children) {
      const joint = part.userData.joint
      if (joint) {
        part.updateMatrix()
        if (attack) {
          const side = Math.sign(part.position.x)
          if (joint === 'foot' && side === attack.side)
            part.matrix.premultiply(hinge.makeTranslation(0, 34 * attack.prep, 12 * attack.prep))
          if (joint === 'arm') {
            const x = side * 24
            wingPivot
              .makeTranslation(x, 0, 0)
              .multiply(hinge.makeRotationZ(side * 1.42 * attack.charge))
              .multiply(hinge.makeTranslation(-x, 0, 0))
            part.matrix.premultiply(wingPivot)
          }
          if (joint === 'tail') {
            const angle =
              attack.side * (0.65 * attack.prep - 0.96 * attack.hit) + side * 0.18 * attack.charge
            part.matrix.premultiply(hinge.makeRotationZ(angle))
          }
        }
      }
      if (part.userData.wing) {
        const side = Math.sign(part.position.x)
        part.updateMatrix()
        wingPivot
          .makeTranslation(side * 32, 0, 0)
          .multiply(hinge.makeRotationY(side * fold))
          .multiply(hinge.makeTranslation(-side * 32, 0, 0))
        part.matrix.premultiply(wingPivot)
      }
      const key = part.geometry.id + ':' + part.material.id
      if (!batches.has(key)) {
        const batch = own(new T.InstancedMesh(part.geometry, part.material, 14 * 10))
        batch.count = 0
        batch.frustumCulled = false
        batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
        scene.add(batch)
        batches.set(key, batch)
      }
      const batch = batches.get(key)
      batch.setMatrixAt(batch.count++, matrix.multiplyMatrices(g.matrix, part.matrix))
    }
  }
  const clothTint = new T.Color()
  const shadows = Array.from({ length: 14 }, () => {
    const q = shade(scene, 0, 1156, 0, 246, 219, 0.81)
    q.rotation.x = -Math.PI / 2
    return q
  })
  let resolution = 900,
    slow = 0,
    fast = 0,
    rush = false
  let district = -1,
    dx = 0,
    dy = 0,
    tx = 0,
    ty = 0,
    time = 0
  const pointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return
    const b = canvas.getBoundingClientRect()
    if (!b.width) return
    tx = Math.max(-1, Math.min(1, ((e.clientX - b.left) / b.width) * 2 - 1)) * 65
    ty = Math.max(-1, Math.min(1, ((e.clientY - b.top) / b.height) * 2 - 1)) * 39
  }
  const reset = () => {
    tx = ty = 0
  }
  window.addEventListener('pointermove', pointer)
  window.addEventListener('blur', reset)
  document.addEventListener('pointerleave', reset)
  // Keep the number attached to a moving box through the lift and carry camera cuts.
  const projected = new T.Vector3()
  // Copy the crowned model transform before another instance reuses its mesh.
  const caster = new T.Matrix4()
  function iris(side: number) {
    projected
      .set(side * 31, 17, 64)
      .multiplyScalar(0.0097 * 77)
      .applyMatrix4(caster)
    return projectBox(projected.x, -projected.y, projected.z)
  }
  function projectBox(x: number, y: number, z: number) {
    projected.set(x, -y, z).applyMatrix4(scene.matrixWorld).project(camera)
    return { x: ((1 + projected.x) * W) / 2, y: ((1 - projected.y) * H) / 2, k: 1 }
  }
  return {
    view: () => ({ dx, dy, projectBox, iris }),
    draw(s: State, t: number, skin: number, width: number, height: number, reduced: boolean) {
      if (context.isContextLost()) return false
      const frame = t - time
      if (frame > 0 && frame < 0.12) {
        slow = frame > 0.022 ? slow + 1 : Math.max(0, slow - 1)
        fast = frame < 0.018 ? fast + 1 : 0
        if (slow >= 18) {
          resolution = Math.max(600, resolution - 100)
          slow = 0
        }
        if (fast >= 180) {
          resolution = Math.min(900, resolution + 60)
          fast = 0
        }
      }
      const scale = Math.min(1, resolution / width)
      if (canvas.width !== Math.round(width * scale) || canvas.height !== Math.round(height * scale))
        renderer.setSize(Math.round(width * scale), Math.round(height * scale), false)
      const r = s.rig!
      const moving = !!(r.event?.motion || r.event?.action || r.event?.exhibit?.item.id === 'bridge'),
        pose = cabinetPose(s)
      pivot.rotation.set(pose.pitch ?? 0, pose.yaw, -pose.tilt, 'ZXY')
      pivot.scale.setScalar(pose.scale)
      cage.visible = moving
      cabinetFrame.visible = frontGlass.visible = !moving
      for (const { tube } of tubes) tube.visible = !moving
      cabinetFrame.scale.set(r.wide ? 1.075 : 1, 1, r.wide ? 1.09 : 1)
      cabinetFrame.position.set(405 * (1 - cabinetFrame.scale.x), 0, 140 * (1 - cabinetFrame.scale.z))
      const key = r.district * 100 + (r.theme?.no ?? 0)
      dragonGem.visible = (r.evolution ?? 0) >= 7
      for (let i = 0; i < pips.length; i++)
        pips[i].visible = (i % 3) * 2 + Math.floor(i / 3) < (r.evolution ?? 0)
      clawPaint.color.set(paints[r.paint ?? 0][1])
      if (rush !== !!r.gold || district !== key) {
        rush = !!r.gold
        for (const { rail, light, glow } of tubes) {
          rail.color.set(rush ? '#ffda50' : (r.theme?.trim ?? glow))
          light.color.copy(rail.color)
        }
      }
      if (district !== key) {
        district = key
        train.visible = r.district === 1 && (!r.theme || r.theme.no <= 5)
        edgeLight.color.set(r.theme?.trim ?? '#ffefe0')
        fascia.color.setHSL((r.theme?.hue ?? 200) / 360, 0.48, 0.24)
        for (const [i, wing] of trims.entries()) {
          wing.visible = i === r.theme?.frame
          if (wing.visible) {
            wing.scale.x = 0.97 + (r.theme?.bay ?? 0) * 0.035
            wing.position.x = 405 * (1 - wing.scale.x)
            wing.position.y = 28 * ((r.theme?.bay ?? 0) - 1)
          }
        }
        enamel.color.set(r.theme?.shell ?? '#fa6929')
        for (let j = 0; j < lining.length; j++)
          lining[j].color.setHSL((((r.theme?.hue ?? 190) + j * 14) % 360) / 360, 0.46, 0.28 + 0.055 * j)
        bed.color.set(r.theme?.sky ?? '#344b68')
        landscape.build(r.theme ?? machine([1, 5, 15, 30, 46, 57, 92][r.district] ?? 1, r.district))
      }
      const alpha = 1 - Math.exp(-9 * Math.max(0, Math.min(0.08, t - time)))
      time = t
      dx = reduced ? 0 : dx + (tx - dx) * alpha
      dy = reduced ? 0 : dy + (ty - dy) * alpha
      directCamera(camera, s, dx, dy, reduced)
      landscape.update(reduced ? 0 : t, reduced ? 0 : dx / 65)
      train.position.x = reduced ? 0 : Math.sin(t * 0.23) * 84
      const act = r.event?.exhibit ? behavior(s) : undefined
      const spec = act?.id
      railBed.visible = spec === 'bridge'
      if (railBed.visible) {
        const offset = railOffset(r.event!.exhibit!.item) - bridge.rail
        for (const { side, d } of bridgeSides) side.position.x = d * offset
      }
      cliffBed.visible = spec === 'cliff'
      tank.visible = spec === 'water'
      dune.visible = !!r.event?.exhibit?.sand
      if (dune.visible) tintBank(r.event!.exhibit!.item.medium === 'snow')
      padding.visible = !!r.toys.length && !fixture(spec) && !dune.visible
      if (track) track.visible = !!r.event?.wheel
      gate.visible = r.event?.stage === 6 && r.bossIndex !== undefined
      satellites.rotation.z = reduced ? 0 : t * 0.55
      const rail = s.phase === 'roll' ? s.rail : undefined
      gantry.position.z = rail?.z ?? s.cz
      const bumper = r.patrol && s.phase === 'roll' ? s.balls?.[0] : undefined
      patrolCable.visible = !!bumper
      if (bumper) {
        patrolCable.position.set(bumper.x, -(bumper.y + 264) / 2, bumper.z)
        patrolCable.scale.y = bumper.y - 264
      }
      bumpers.forEach((g, i) => {
        const p = s.balls?.[i]
        g.visible = !!p
        if (p) {
          g.position.set(p.x, -p.y, p.z)
          g.scale.setScalar(p.radius)
          g.rotation.z = -p.a
        }
      })
      head.position.set(s.cx, -s.cy, s.cz)
      const kit = r.kit
      tune.visible = (r.mod ?? -1) >= 0
      stamps.forEach((a, i) => (a.visible = i <= (r.tier ?? 0)))
      tail.visible = !!s.foxSaved && (s.phase === 'lift' || s.phase === 'carry')
      wings.forEach((g, i) => {
        g.visible = !!s.wings && s.phase === 'lift'
        g.rotation.z = (i ? 1 : -1) * Math.sin(t * 16) * 0.23
      })
      pulse.visible = !!(s.roar || s.burst) && s.phase === 'lift'
      pulse.scale.setScalar(0.5 + Math.max(0, s.t - 15) / 22)
      ram.visible = r.mod === 3
      ram.position.y = -155 - (s.boostNow ? 25 : 0)
      motor.visible = !!kit?.motor
      stabilizer.visible = !!kit?.stabilizer || r.mod === 1
      extensions.visible = !!kit?.wide
      coil.visible = !!kit?.magneticCard
      led.visible = !coil.visible
      fittings.forEach(({ keeper, poles, widen, pad }) => {
        pad.visible = !!kit?.pad
        keeper.visible = !!kit?.lock
        poles.visible = !!kit?.magnet
        widen.visible = !!kit?.wide
      })
      fieldLoops.forEach((loop, i) => {
        const charged = !!kit?.magneticCard
        loop.visible =
          (charged || (r.gear === 0 && i === 0)) && ['roll', 'down', 'close'].includes(s.phase)
        if (!loop.visible) return
        const active = charged && !!s.assistedBy
        const k = ((reduced ? 0.16 : t * (active ? 2.6 : 1.32)) + i / 3) % 1
        loop.position.y = -128 + 132 * k
        loop.scale.setScalar(
          (charged ? 139 - 93 * k : (r.mod === 0 ? 0.72 : 1) * (88 - 44 * k)) * (1 - s.grip * 0.37),
        )
        loop.material.opacity =
          (charged ? 1 : 0.46) * (active ? 0.94 : 0.18 + 0.64 * Math.sin(k * Math.PI))
      })
      const railX = rail?.x ?? s.cx,
        railZ = rail?.z ?? s.cz
      trolley.position.set(railX, 0, railZ)
      const length = s.cy - 440,
        lagX = s.cx - railX,
        lagZ = s.cz - railZ
      cable.scale.y = Math.hypot(length, lagX, lagZ)
      cable.position.set(lagX / 2, -243 - length / 2, lagZ / 2)
      cable.rotation.set(-Math.atan2(lagZ, length), 0, Math.atan2(lagX, length))
      led.material = (!r.toys.length && s.hit.kind === 'deep') || r.gold ? cyan : lamp
      arms.forEach((arm, i) => {
        const joint = s.claws?.[i],
          phi = fingers[i]
        if (joint) {
          arm.position.set(joint.x, -joint.y, joint.z)
          arm.quaternion.set(...joint.q)
        } else {
          arm.position.set(
            s.cx + pivotRadius * Math.cos(phi),
            -s.cy + 86,
            s.cz + pivotRadius * Math.sin(phi),
          )
          arm.rotation.set(0, -phi, opening(s) - s.grip * (opening(s) + 0.48), 'YXZ')
        }
      })
      drawParts(s, reduced)
      const shield = barrierState(s)
      guardBubble.visible = !!shield
      if (shield) {
        const p = piece(s, r.bossIndex!),
          u = barrierShader.uniforms
        const flash = reduced ? 0 : shield.flash
        const radius = bossScale(r) * (r.giant !== undefined ? 108 : 84)
        const pulse = reduced ? 0 : Math.sin(t * 3) * 0.013
        guardBubble.position.set(p.x, -p.y, p.z)
        guardBubble.scale.setScalar(
          radius *
            (1 + pulse + 0.045 * flash + (!shield.left && !reduced ? 0.25 * (1 - shield.fade) : 0)),
        )
        u.power.value = shield.power
        u.fade.value = shield.fade
        u.flash.value = flash
        u.sweep.value = reduced ? -2 : ((t * 0.92) % 2.5) - 1.25
      }
      const layers = wardLayers(s)
      for (let i = 0; i < wards.length; i++) {
        const { root, skin, lines } = wards[i]
        root.visible = i < layers && r.bossIndex !== undefined && s.phase !== 'result'
        if (!root.visible) continue
        const king = piece(s, r.bossIndex!)
        root.position.set(king.x, -king.y, king.z)
        root.scale.setScalar(bossScale(r) * (r.giant === undefined ? 80 : 109) + i * 18)
        root.rotation.set(0.22 + i, reduced ? 0 : t * (i ? -0.38 : 0.3), 0.24)
        const block = s.pick === r.bossIndex && (s.phase === 'down' || s.phase === 'close')
        skin.opacity = block ? 0.26 : 0.13
        lines.opacity = block ? 0.95 : 0.55
      }
      const attack = actionPose(s, reduced)
      const tug = bossTug(s, reduced)
      reachPost(s, tug)
      const hiddenKing = r.event?.trial?.carrier !== undefined || !!r.event?.shadows?.length
      crown.visible = r.bossIndex !== undefined && !hiddenKing
      if (r.bossIndex !== undefined) {
        const at = piece(s, r.bossIndex)
        const scale = bossScale(r)
        crown.position.set(
          at.x,
          -at.y +
            crownLift(s, reduced) +
            scale *
              (r.cover !== undefined
                ? 40
                : r.boxed?.[r.bossIndex]
                  ? 56
                  : r.bossIndex === r.giant
                    ? 111
                    : 80),
          at.z + (r.cover !== undefined ? 68 : 9),
        )
        crown.scale.setScalar(crownScale(s, reduced))
        crown.rotation.z = reduced ? 0 : 0.11 * Math.sin(t * 2)
        if (attack) {
          crown.rotation.z -= attack.roll * 0.5
          crown.position.y += 78 * scale * (attack.swell - attack.squash)
        }
        if (tug) {
          crown.rotation.z -= tug.roll
          crown.position.x += 55 * scale * tug.roll
          crown.position.y -= 19 * scale * tug.load
        }
      }
      for (const batch of batches.values()) batch.count = 0
      shadows.forEach((q) => (q.visible = false))
      const flow =
        spec === 'slime' && (s.phase === 'roll' || s.pick === r.bonus) ? slimeFlow(s, reduced) : undefined
      for (const [j, realId] of (r.toys.length ? r.toys : [-1]).entries()) {
        const visual = visualSlot(s, j)
        const id = r.toys[visual] ?? realId
        const focus = act && j === r.bonus ? act : undefined
        if (fixture(spec) && !focus) continue
        const p = piece(s, j)
        const boxed = !!r.boxed?.[j]
        const form = r.forms?.[visual] ?? 0
        const spirit =
          visual === j &&
          !!r.event?.shadows?.length &&
          (j === (r.bossIndex ?? r.bonus) || r.event.shadows.includes(j))
        const wolfEyes = spirit ? (v3 || j === r.bossIndex ? 'lit' : 'dim') : undefined
        const key =
          id < 0 ? 'rabbit' + skin : String(id) + ':' + form + (boxed ? 'box' : '') + (wolfEyes ?? '')
        const tintOnly = spec === 'chameleon' && r.event?.exhibit?.mimic === undefined
        const hostile = !!r.reinforcement && j === r.cover
        const isolate = hostile || (focus && (spec === 'ghost' || tintOnly))
        const cacheKey =
          focus && flow ? key + '-flow' : hostile ? key + '-hostile' : isolate ? key + spec : key
        if (!models.has(cacheKey)) {
          const model = doll(id, skin, boxed, form, wolfEyes)
          if (isolate) {
            const copies = new Map()
            for (const part of model.children) {
              const original = part.material
              if (!copies.has(original)) {
                const copy = own(original.clone())
                if (hostile) {
                  copy.color.lerp(new T.Color('#c62135'), 0.32)
                  copy.emissive?.setHex(0x930417)
                }
                if (spec === 'ghost') {
                  copy.transparent = true
                  copy.depthWrite = false
                }
                copies.set(original, copy)
              }
              part.material = copies.get(original)
              part.userData.base = original.color
            }
          }
          models.set(cacheKey, model)
        }
        const g = models.get(cacheKey)
        if (hostile)
          for (const part of g.children)
            if (part.material.emissive)
              part.material.emissiveIntensity = reduced ? 0.4 : 0.45 + 0.25 * Math.cos(6 * t)
        const size = spirit ? 1.05 : sizeOf(visual, id, r.giant) * (j === r.bossIndex ? 1.11 : 1)
        const scale = bossScale(r, visual)
        g.scale.setScalar(size * scale)
        g.position.set(p.x, -p.y, p.z)
        g.rotation.z = -p.a
        g.rotation.y =
          (405 - p.x) * 0.00058 +
          (id < 0 ? (reduced ? 0 : 0.055 * Math.sin(t * 2)) : 0.48 * Math.sin(1.8 * j + p.a))
        g.rotation.x = id < 0 ? 0 : -0.22 + 0.21 * Math.cos(j * 7.9)
        if (tug && j === r.bossIndex) {
          g.rotation.z += tug.roll
          g.rotation.y += tug.side * 0.28 * tug.load
          g.scale.x *= 1 + tug.load * 0.15
          g.scale.y *= 1 - tug.load * 0.17
        }
        const move = j === r.bossIndex ? attack : undefined
        if (move) {
          g.rotation.z += move.roll
          g.scale.x *= 1 + move.swell + move.squash
          g.scale.y *= 1 + move.swell - move.squash
          g.scale.z *= 1 + move.swell
          if (move.kind === 'alien') {
            g.rotation.y *= 1 - move.charge
            g.rotation.x *= 1 - move.charge
          }
        }
        if (spirit) {
          g.rotation.y = 0
          g.rotation.x = -0.1
        }
        if (boxed) {
          g.rotation.y = 0
          g.rotation.x = 0
          const rotation = s.cartonRotations?.[j]
          if (rotation) g.quaternion.fromArray(rotation)
        }
        // Fold at the shoulders, then spread both wings during the crown reveal.
        if (focus) {
          const amount = focus.cover
          if (dune.visible && r.event!.exhibit!.progress < 1) {
            g.rotation.x = 0
            g.rotation.y = 0
          } else if (spec === 'bridge') {
            g.scale.set(bridge.length / 98, 0.86, bridge.width / 94)
            g.rotation.set(0, ((s.progress ?? r.event!.exhibit!.progress) * Math.PI) / 2, -p.a, 'YXZ')
          } else if (spec === 'cliff') g.rotation.y = 0
          else if (spec === 'hedgehog') {
            g.rotation.x -= amount * 1.85
            g.scale.multiplyScalar(1 + amount * 0.17)
            g.scale.y *= 1 - 0.14 * amount
            g.rotation.z += amount * 0.35
          } else if (spec === 'puffer') {
            g.scale.multiplyScalar(1 + amount * pufferGrowth)
            g.rotation.z += amount * 0.14
          } else if (flow) {
            g.position.y -= flow.sink
            g.scale.set(size * flow.width, size * flow.height, size * flow.width)
            // The face follows the same cross-sections as the body. Do not change
            // the shared model: other prizes can use the very same toy ID.
            for (const part of g.children) {
              const k = 1 - flow.taper * ((part.position.y + 12) / 66)
              part.updateMatrix()
              part.matrix.premultiply(hinge.makeScale(k, 1, k))
            }
          } else if (spec === 'ghost') {
            for (const part of g.children) part.material.opacity = 1 - amount * 0.83
          } else if (tintOnly) {
            const neighbor = r.toys[(j + 1) % r.toys.length]
            const color = clothTint.set(plushColors[neighbor])
            for (const part of g.children) {
              const base = part.userData.base
              if (base && part.position.z < 36) part.material.color.copy(base).lerp(color, amount * 0.98)
            }
          }
        }
        const fold =
          !reduced && !spirit && j === r.bossIndex && s.crownIntro && s.phase === 'roll'
            ? 0.92 * Math.max(0, 1 - s.ticks / 68) ** 2
            : 0
        submit(g, move?.kind === 'gust' ? 1.25 * move.prep + 0.48 * move.hit : fold, move)
        if (move?.kind === 'alien') caster.copy(g.matrix)
        const q = shadows[j],
          floor = id < 0 ? 1156 : (dune.visible ? driftSurface : bedSurface)(p.x, p.z) - 4
        q.visible = !fixture(spec) && p.y < floor && (v3 || !r.event?.shadows?.includes(j))
        q.position.set(p.x, -floor, p.z)
        q.scale.set(246 * scale, 219 * scale, 1)
        q.material.opacity = 0.84 * Math.exp(-Math.abs(floor - 56 - p.y) / 150)
      }
      for (const batch of batches.values()) if (batch.count) batch.instanceMatrix.needsUpdate = true
      effects.draw(camera, s, t, reduced)
      return true
    },
    dispose() {
      window.removeEventListener('pointermove', pointer)
      window.removeEventListener('blur', reset)
      document.removeEventListener('pointerleave', reset)
      for (const o of owned) o.dispose()
      effects.dispose()
      renderer.dispose()
    },
  }
}
