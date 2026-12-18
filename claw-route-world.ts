// @ts-expect-error Local pinned Three.js distribution.
import * as T from './claw-three.min.mjs'
import { landmark, landscapes, sculpture } from './claw-landscape.ts'
import { machine } from './claw-arcade.ts'
import { random } from './claw-pile.ts'
type Stop = { no: number; x: number; y: number; area: number }
let renderer: any

// Coordinates on the z=0 plane agree with the stations in the scrolling atlas.
// The lower canyon floor and near ridges move at different apparent speeds.
function valley(stop: Stop, material: any) {
  const { no, area } = stop,
    t = machine(no, area),
    rand = random(7919 * no)
  const root = new T.Group()
  const index = (no - 1) % 6,
    side = index >= 1 && index <= 3 ? -1 : 1
  const ice = no >= 13 && no <= 25,
    ocean = no >= 26 && no <= 37,
    space = t.frame === 4
  const dunes = t.room === 'desert',
    magma = ['inferno', 'forge', 'fossil', 'dragon'].includes(t.room)
  const meadow = ['grove', 'lantern', 'fair'].includes(t.room)
  const light = dunes
    ? '#ffca68'
    : ice
      ? '#dafaff'
      : ocean
        ? '#4ccec9'
        : magma
          ? '#ff7b45'
          : meadow
            ? '#85ce82'
            : t.trim
  const shade = dunes
    ? '#ba6436'
    : ice
      ? '#468bd4'
      : ocean
        ? '#166598'
        : magma
          ? '#822f51'
          : meadow
            ? '#206b66'
            : t.sky
  const geo = () => sculpture()
  const mesh = (g: any) => {
    const m = new T.Mesh(g, material)
    root.add(m)
    return m
  }
  // A continuous recessed gorge with overlapping boulders, water, and strata.
  const land = geo()
  const tone = (color: string, k: number) => '#' + new T.Color(color).multiplyScalar(k).getHexString()
  const base = tone(shade, 0.34),
    rock = tone(shade, 0.64),
    depth = tone(t.sky, 0.23)
  land.add('block', depth, 0, 0, -29, 174, 45, 3)
  for (let j = 0; j < 66; j++) {
    const x = rand() * 142 - 71,
      y = rand() * 43 - 21
    const r = 4 + rand() * 12
    land.add(
      'rock',
      j % 3 === 0 ? base : depth,
      x,
      y,
      -27 + rand() * 6,
      r,
      r * 0.82,
      r * 0.45,
      rand() * 3,
    )
    if (j % 3 === 0)
      land.add(
        'diamond',
        j % 2 ? light : t.shell,
        x,
        y,
        -13 + rand() * 6,
        0.15 + rand() * 0.29,
        0.32 + rand() * 0.4,
        0.26,
      )
  }
  for (const dir of [-1, 1]) {
    for (let j = 0; j < 9; j++) {
      const x = dir * (48 + rand() * 6),
        y = j * 5 - 20,
        z = -5 + rand() * 6
      const r = 6 + rand() * 7
      land.add('rock', j % 2 ? rock : base, x, y, z, r, r * 0.9, r * 0.62, rand() * 2)
      land.add(
        'rock',
        j % 3 ? shade : tone(light, 0.54),
        x,
        y + 1,
        z + r * 0.34,
        r * 0.79,
        r * 0.68,
        r * 0.36,
        rand() * 2,
      )
      if (ice || magma || ocean || t.room === 'crystal') {
        const h = 5 + rand() * 9
        land.add('diamond', j % 3 ? light : t.shell, x - dir * 6, y, z + 1, 2.6, h, 2.6, dir * 0.44, 0.54)
      } else if (!space) {
        land.add('block', rock, x - dir * 5, y, z + 3, 4, 4 + rand() * 4, 6, 0.18 * dir, 0.28)
        land.add('block', t.shell, x - dir * 5, y + 1, z + 6, 2.4, 0.6, 0.5, 0.18 * dir)
      }
    }
  }
  // A raised embankment under each station face, with paired running lights.
  const px = stop.x - 50
  land.add('drum', '#121b34', px, -1, -6, 12, 6, 10, 0, 1.19)
  land.add('drum', shade, px, 0, -3.7, 11, 3, 9.7, 0, 1.19)
  for (const d of [-1, 1]) {
    land.add('block', '#243250', px + d * 10, -1, -1, 1.6, 4, 2, 0, 0.4)
    land.add('block', '#ffe49a', px + d * 10, 0, 0.1, 1.2, 1.8, 1)
  }
  mesh(land.finish())
  const ledge = geo()
  ledge.add('drum', base, 0, -6, 0, 16, 6, 10.5)
  ledge.add('drum', shade, 0, -3.4, 0, 16.7, 2.8, 11.3)
  ledge.add('drum', light, 0, -2, 0, 16.5, 0.85, 11)
  for (let j = 0; j < 18; j++) {
    const a = j * 2.4,
      x = Math.cos(a) * 14,
      z = Math.sin(a) * 9
    const size = 1.4 + rand() * 1.9
    ledge.add('rock', j % 3 ? shade : light, x, -2, z, size, size * (z < 0 ? 1.4 : 0.6), size, a)
  }
  if (no === 7 || ocean) ledge.add('drum', '#2297dc', -3, -1.55, 2, 7, 0.35, 5)
  const anchor = new T.Group()
  root.add(anchor)
  anchor.position.set(side * 30.5, 1, -1.6)
  anchor.rotation.x = 0.52
  anchor.add(new T.Mesh(ledge.finish(), material))
  const pair = landscapes[t.room],
    primary = no === 7 ? 1 : no === 8 ? 0 : t.bay % 2
  const decor = []
  for (const j of [0, 1]) {
    const kind = pair[j ? 1 - primary : primary]
    const obj = mesh(landmark(kind, t).center())
    obj.rotation.y = side * (j ? -0.45 : 0.35)
    obj.rotation.x = 0.25
    if (['rocket', 'satellite', 'comet'].includes(kind)) obj.rotation.z = -0.35
    const size = new T.Box3().setFromObject(obj).getSize(new T.Vector3())
    const scale = Math.min((j ? 10 : 18) / size.x, (j ? 11 : 16) / size.y, 15 / size.z)
    obj.scale.setScalar(scale)
    const floating = [
      'planet',
      'sun',
      'moon',
      'sub',
      'ghost',
      'fish',
      'jelly',
      'satellite',
      'balloon',
      'comet',
      'rocket',
      'vortex',
    ].includes(kind)
    const y = (j ? -1 : -0.5) + size.y * scale * 0.5 + (floating ? 1.35 : 0)
    obj.position.set(side * (j ? 39 : 25), y, j ? 1 : 0)
    decor.push({ obj, y, floating, yaw: obj.rotation.y })
  }
  return {
    root,
    decor,
    dispose() {
      root.traverse((o: any) => o.geometry?.dispose())
    },
  }
}

export function mountRouteWorld(port: HTMLElement, stops: Stop[], height: number, still: boolean) {
  if (!window.WebGL2RenderingContext) return
  const host = port.parentElement!,
    atlas = port.firstElementChild as HTMLElement
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(45, 1, 1, 420)
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.78,
    metalness: 0.06,
  })
  const key = new T.DirectionalLight('#fff2c9', 2.05),
    rim = new T.DirectionalLight('#b6ebff', 2.2)
  key.position.set(-4, 7, 5)
  rim.position.set(4, 1, -3)
  scene.add(key, rim, new T.HemisphereLight('#e3f4ff', '#9d94e9', 1.45))
  scene.background = new T.Color('#102342')
  const visible = new Map<number, ReturnType<typeof valley>>()
  let raf = 0,
    prev = -Infinity,
    dirty = true,
    unit = 1,
    h = 1,
    w = 1,
    ratio = 1,
    viewport = 1,
    buffer = 0,
    lean = 0,
    goal = 0,
    dead = false
  const reduced = still || matchMedia('(prefers-reduced-motion: reduce)').matches
  const scroll = () => {
    dirty = true
    if (!raf && !dead) raf = requestAnimationFrame(draw)
  }
  const move = (e: PointerEvent) => {
    goal =
      e.type === 'pointerleave' ? 0 : ((e.clientX - port.getBoundingClientRect().left) / w - 0.5) * 0.22
    scroll()
  }
  function resize() {
    const a = atlas.getBoundingClientRect(),
      b = port.getBoundingClientRect()
    unit = a.height / height
    if (!unit || !b.width || !b.height) return
    w = a.width
    viewport = b.height
    buffer = Math.min(140, Math.ceil(viewport * 0.19))
    h = viewport / unit
    ratio = a.width / (100 * unit)
    camera.aspect = w / b.height
    camera.position.z = h / (2 * Math.tan(Math.PI / 8))
    camera.updateProjectionMatrix()
    // Overscan travels with the track, even between WebGL frames. Clamp
    // the window at both ends to keep the atlas scroll range unchanged.
    const canvas = renderer.domElement
    canvas.style.height = viewport + 2 * buffer + 'px'
    renderer.setSize(Math.round(w), Math.round(viewport + 2 * buffer), false)
    scroll()
  }
  const observer = new ResizeObserver(resize)
  function dispose() {
    if (dead) return
    dead = true
    cancelAnimationFrame(raf)
    observer.disconnect()
    port.removeEventListener('scroll', scroll)
    port.removeEventListener('pointermove', move)
    port.removeEventListener('pointerleave', move)
    renderer?.domElement.removeEventListener('webglcontextlost', dispose)
    if (renderer?.domElement.parentNode === atlas) renderer.domElement.remove()
    delete host.dataset.world
    for (const v of visible.values()) v.dispose()
    visible.clear()
    mat.dispose()
  }
  function draw(time: number) {
    raf = 0
    if (dead) return
    if (!reduced) raf = requestAnimationFrame(draw)
    if (!dirty && (document.hidden || (time - prev < 40 && Math.abs(goal - lean) < 0.001))) return
    prev = time
    dirty = false
    const y = Math.max(0, Math.min(height * unit - viewport, port.scrollTop))
    const top = Math.max(0, Math.min(height * unit - viewport - 2 * buffer, y - buffer))
    const center = y / unit + h / 2
    renderer.domElement.style.transform = 'translate3d(0,' + top + 'px,0)'
    camera.setViewOffset(w, viewport, 0, top - y, w, viewport + 2 * buffer)
    const seconds = reduced ? 0 : time * 0.001
    camera.position.y = -center
    lean += (goal - lean) * 0.22
    for (const stop of stops) {
      const delta = stop.y - center
      let v = visible.get(stop.no)
      if (Math.abs(delta) > h * 0.72 + 38 + (v ? 32 : 0)) {
        if (v) {
          scene.remove(v.root)
          v.dispose()
          visible.delete(stop.no)
        }
        continue
      }
      if (!v) {
        v = valley(stop, mat)
        visible.set(stop.no, v)
        scene.add(v.root)
      }
      v.root.position.y = -stop.y
      v.root.scale.x = ratio
      for (const [i, d] of v.decor.entries()) {
        const phase = seconds * 1.25 + i + stop.no
        d.obj.rotation.y =
          d.yaw + lean + (!reduced ? (delta / h) * 0.22 : 0) + (d.floating ? 0.19 * Math.sin(phase) : 0)
        d.obj.position.y = d.y + (d.floating ? 0.55 * Math.cos(phase) : 0)
      }
    }
    renderer.render(scene, camera)
    if (host.dataset.world !== 'three') host.dataset.world = 'three'
  }
  try {
    if (!renderer || renderer.getContext().isContextLost())
      renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'low-power' })
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1))
    const canvas = renderer.domElement
    canvas.className = 'routeWorld'
    canvas.setAttribute('aria-hidden', 'true')
    atlas.prepend(canvas)
    canvas.addEventListener('webglcontextlost', dispose)
    port.addEventListener('scroll', scroll, { passive: true })
    if (!reduced) {
      port.addEventListener('pointermove', move)
      port.addEventListener('pointerleave', move)
    }
    observer.observe(port)
    resize()
    cancelAnimationFrame(raf)
    draw(performance.now())
    return dispose
  } catch {
    dispose()
  }
}
