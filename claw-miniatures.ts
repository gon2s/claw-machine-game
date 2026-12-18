// Orthographic product shots of the in-game meshes. Bake once instead of
// allocating a WebGL context per menu cell on mobile.
import { plushMaker, studio, rolledBox } from './claw-materials.ts'
import { patterns } from './claw-creatures.ts'
import { formTitles } from './claw-costumes.ts'
// @ts-expect-error Pinned local Three.js build.
import * as T from './claw-three.min.mjs'

window.addEventListener('load', () => {
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true })
  const scene = new T.Scene()
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 400)
  camera.position.z = 200
  const maker = plushMaker(studio(scene), (x) => x, true)
  scene.add(new T.HemisphereLight(0xfff1e6, 0xacc3fa, 1.26))
  for (const [x, y, z, c, i] of [
    [-4, 7, 5, 0xffefd5, 2.28],
    [3, 4, -3, 0x81e5ff, 3.2],
    [3, -1, 4, 0xffdfdf, 0.6],
  ]) {
    const light = new T.DirectionalLight(c, i)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const cube = rolledBox(0.085),
    ball = new T.SphereGeometry(1, 28, 16),
    drum = new T.CylinderGeometry(1, 1, 1, 48)
  const mats = new Map()
  function mesh(
    g: any,
    geo: any,
    col: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    if (!mats.has(col))
      mats.set(col, new T.MeshStandardMaterial({ color: col, metalness: 0.28, roughness: 0.35 }))
    const part = new T.Mesh(geo, mats.get(col))
    part.scale.set(w, h, d)
    part.position.set(x, y, z)
    g.add(part)
    return part
  }
  const steel = '#bedafa',
    navy = '#1c3256',
    gold = '#ffae1a',
    red = '#ff405b',
    mint = '#38decc',
    cream = '#fff8d6'
  function crane(g: any, i: number) {
    const pet = new T.Group()
    maker(pet, 2, 1)
    const beat = Math.sin((i * Math.PI) / 4)
    pet.rotation.set(0.07, beat * 0.18 - 0.13, -beat * 0.06)
    pet.position.set(0, -0.61, 0)
    g.add(pet)
    mesh(g, drum, navy, 0, 1.66, 0, 0.108, 0.99, 0.108)
    mesh(g, drum, gold, 0, 1.06, 0, 0.61, 0.45, 0.61)
    for (const y of [0.8, 1.31]) mesh(g, drum, steel, 0, y, 0, 0.57, 0.085, 0.57)
    mesh(g, cube, navy, 0, 1.06, 0.61, 0.53, 0.21, 0.08)
    mesh(g, cube, mint, 0, 1.06, 0.66, 0.31, 0.069, 0.035)
    for (const sign of [-1, 1]) {
      const link = (x: number, y: number, a: number, b: number, color: string, z: number) => {
        mesh(
          g,
          cube,
          color,
          (sign * (x + a)) / 2,
          (y + b) / 2,
          z,
          0.18,
          Math.hypot(x - a, y - b) + 0.08,
          0.22,
        ).rotation.z = -sign * Math.atan2(a - x, b - y)
      }
      link(0.42, 1, 1.13, 0.2, steel, -0.03)
      link(1.13, 0.2, 1.04, -0.63, steel, 0.13)
      link(1.04, -0.63, 0.75, -0.98, gold, 0.42)
      mesh(g, ball, navy, sign * 1.13, 0.2, 0.11, 0.2, 0.2, 0.18)
      mesh(g, ball, gold, sign * 1.13, 0.2, 0.24, 0.125, 0.125, 0.11)
      mesh(g, ball, steel, sign * 1.04, -0.63, 0.3, 0.136, 0.136, 0.19)
    }
    g.rotation.y = 0.045 * beat
  }
  function voxels(g: any, id: number) {
    const train = id === 56,
      w = train ? 152 : 32,
      h = train ? 18 : 32
    const ctx = document.createElement('canvas').getContext('2d')!
    ctx.drawImage(
      document.getElementById(train ? 'commuter' : 'items') as HTMLImageElement,
      train ? 0 : (id % 8) * 32,
      train ? 0 : Math.floor(id / 8) * 32,
      w,
      h,
      0,
      0,
      w,
      h,
    )
    const data = ctx.getImageData(0, 0, w, h).data
    const blocks = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ roughness: 0.57, metalness: 0.1 }),
      w * h,
    )
    let n = 0
    for (let j = 0; j < data.length; j += 4) {
      if (!data[j + 3]) continue
      const x = (j / 4) % w,
        y = Math.floor(j / 4 / w)
      const shade = (data[j] + data[j + 1] + data[j + 2]) / 765
      const depth =
        3 +
        Math.round(shade * 3) +
        (train ? 0 : Math.max(0, 2 - Math.round(Math.hypot(x - 15, y - 15) / 5)))
      blocks.setMatrixAt(
        n,
        new T.Matrix4().makeScale(1.005, 1.005, depth).setPosition(x - w / 2, h / 2 - y, depth * 0.5),
      )
      blocks.setColorAt(
        n++,
        new T.Color((data[j] << 16) + (data[j + 1] << 8) + data[j + 2]).multiplyScalar(0.84),
      )
    }
    blocks.count = n
    g.add(blocks)
    g.rotation.set(train ? 0.1 : 0.19, train ? -0.02 : -0.28, 0)
  }
  function equipment(g: any, id: number) {
    const rod = (color: string, x: number, y: number, z: number, w: number, h: number, angle = 0) => {
      mesh(g, cube, color, x, y, z, w, h, 0.47).rotation.z = angle
    }
    function disc(color: string, r: number, z: number, h: number) {
      mesh(g, drum, color, 0, 0, z, r, h, r).rotation.x = Math.PI / 2
    }
    if (id === 8 || id === 9 || id === 12) {
      const coin = id === 8,
        body = coin ? gold : id === 9 ? steel : mint
      if (!coin)
        for (let j = 0; j < 8; j++) {
          const a = (j * Math.PI) / 4
          rod(body, Math.sin(a) * 0.85, Math.cos(a) * 0.85, 0, 0.37, 0.47, -a)
        }
      disc(body, 0.91, 0, 0.44)
      disc(coin ? '#df7121' : navy, 0.68, 0.235, 0.08)
      disc(coin ? gold : body, 0.54, 0.286, 0.06)
      if (coin) {
        rod(cream, 0, 0, 0.165, 0.21, 0.76)
        rod(cream, 0, 0, 0.165, 0.68, 0.21)
      } else disc(navy, 0.28, 0.32, 0.03)
    } else if ([15, 30, 32].includes(id)) {
      const body = id === 32 ? gold : id === 15 ? '#b980fd' : steel
      for (const s of [-1, 1]) rod(navy, s * 0.72, 0, -0.32, 0.53, 1.3)
      disc(body, 0.88, -0.25, 1.08)
      disc(steel, 0.78, 0.305, 0.12)
      disc(navy, 0.67, 0.39, 0.08)
      if (id === 30) disc(mint, 0.38, 0.457, 0.08)
      else {
        rod(body, 0.05, 0.2, 0.32, 0.24, 0.64, -0.52)
        rod(body, 0, 0, 0.32, 0.57, 0.18)
        rod(body, -0.05, -0.2, 0.32, 0.24, 0.64, -0.52)
      }
    } else if (id === 33) {
      for (const sign of [-1, 1]) {
        mesh(
          g,
          new T.TorusGeometry(0.58, 0.155, 16, 36),
          sign === 1 ? gold : steel,
          sign * 0.34,
          sign * 0.36,
          0,
          1,
          1,
          1,
        ).rotation.y = sign * 0.76
      }
    } else if (id === 29) {
      const arc = mesh(g, new T.TorusGeometry(0.66, 0.29, 16, 40, Math.PI), red, 0, -0.06, 0, 1, 1, 1)
      arc.rotation.z = Math.PI
      for (const sign of [-1, 1]) {
        mesh(g, drum, red, sign * 0.66, 0.26, 0, 0.29, 0.66, 0.29)
        mesh(g, drum, steel, sign * 0.66, 0.78, 0, 0.3, 0.4, 0.3)
      }
    } else if (id === 34) {
      mesh(g, ball, red, 0, 0, 0, 0.88, 0.88, 0.88)
      rod(cream, 0, 0, 0.82, 1.65, 0.24, -Math.PI * 0.25)
    } else if (id === 35) {
      disc(navy, 0.77, 0, 0.42)
      disc(mint, 0.59, 0.25, 0.15)
      for (const sign of [-1, 1])
        for (const d of [-1, 1]) rod(gold, sign * 0.94, d * 0.22, 0.2, 0.25, 0.72, sign * d * 0.62)
    } else if (id === 37) {
      for (const sign of [-1, 1]) {
        rod(steel, sign * 0.69, 0.24, 0, 0.3, 1.46, sign * 0.26)
        rod(gold, sign * 0.6, -0.59, 0, 0.31, 0.63, -sign * 0.68)
        mesh(g, ball, navy, sign * 0.87, 0.91, 0.1, 0.26, 0.26, 0.26)
        rod(mint, sign * 0.33, 0.12, 0, 0.36, 0.16)
      }
    } else return voxels(g, id)
    g.rotation.set(0.2, -0.34, 0.08)
  }
  function bake(
    count: number,
    columns: number,
    w: number,
    h: number,
    make: (g: any, i: number) => void,
  ) {
    const atlas = document.createElement('canvas')
    atlas.width = w * columns
    atlas.height = h * Math.ceil(count / columns)
    const ctx = atlas.getContext('2d')!
    renderer.setSize(w, h, false)
    for (let i = 0; i < count; i++) {
      const model = new T.Group()
      make(model, i)
      const bounds = new T.Box3().setFromObject(model, true)
      const size = bounds.getSize(new T.Vector3())
      const center = bounds.getCenter(new T.Vector3())
      model.position.sub(center)
      const half = Math.max(size.y, (size.x * h) / w) * 0.533
      camera.top = half
      camera.bottom = -half
      camera.right = (half * w) / h
      camera.left = -camera.right
      camera.updateProjectionMatrix()
      scene.add(model)
      renderer.render(scene, camera)
      ctx.drawImage(renderer.domElement, (i % columns) * w, Math.floor(i / columns) * h)
      scene.remove(model)
      model.traverse((o: any) => {
        if (o.isInstancedMesh) {
          o.geometry.dispose()
          o.material.dispose()
          o.dispose()
        }
      })
    }
    return atlas.toDataURL()
  }
  const pet = (g: any, id: number, form = 0) => {
    maker(g, id, 1, undefined, form)
    g.rotation.set(0.12, -0.25, 0.035)
  }
  const sheets = {
    portraits: bake(patterns.length, 11, 160, 160, (g, i) => pet(g, i)),
    outfits: bake((formTitles.length - 1) * 8, 16, 96, 96, (g, i) =>
      pet(g, i % 8, 1 + Math.floor(i / 8)),
    ),
    badges: bake(56, 8, 96, 96, (g, i) => (i < 8 ? pet(g, i) : equipment(g, i))),
    rescue: bake(8, 8, 266, 350, crane),
    express: bake(1, 1, 608, 72, (g) => voxels(g, 56)),
  }
  ;(window as any).out = JSON.stringify(sheets)
})
