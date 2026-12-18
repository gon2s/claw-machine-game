// node claw-render.mjs --map. Render the actual cabinet geometry once, so a
// route with 84 stops doesn't keep 84 WebGL contexts or animation loops alive.
import * as T from './claw-three.min.mjs'
import { landscapes, landmark } from './claw-landscape.ts'
import { machine } from './claw-arcade.ts'
const w = 288,
  h = 192
const renderer = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true })
renderer.setSize(w, h, false)
const sheet = document.createElement('canvas')
sheet.width = w * 12
sheet.height = h * 7
const ctx = sheet.getContext('2d')!
const camera = new T.OrthographicCamera(-180, 180, 120, -120, 10, 1200)
camera.position.set(0, 242, 720)
camera.lookAt(0, 0, 0)
const scene = new T.Scene()
const sun = new T.DirectionalLight('#fff2cc', 2.1)
sun.position.set(-4, 8, 5)
const rim = new T.DirectionalLight('#85e9ff', 2)
rim.position.set(5, 3, -4)
scene.add(sun, rim, new T.HemisphereLight('#fffaff', '#93adf1', 1.68))
const finish = new T.MeshStandardMaterial({ flatShading: true, vertexColors: true, roughness: 0.7 })
const plinth = new T.CylinderGeometry(1, 0.82, 1, 10)
const rock = new T.IcosahedronGeometry(1, 0)
const cube = new T.BoxGeometry()
for (let n = 1; n <= 84; n++) {
  const theme = machine(n, Math.floor((n - 1) / 6))
  const group = new T.Group()
  scene.add(group)
  const cache = new Map<string, any>()
  const solid = (
    shape: any,
    color: string,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
  ) => {
    if (!cache.has(color)) cache.set(color, new T.MeshStandardMaterial({ color, flatShading: true }))
    const piece = new T.Mesh(shape, cache.get(color))
    piece.position.set(x, y, z)
    piece.scale.set(sx, sy, sz)
    group.add(piece)
    return piece
  }
  const ice = n >= 13 && n <= 25
  const desert = theme.room === 'desert'
  const water = n >= 26 && n <= 37
  const base = desert ? '#ffce76' : ice ? '#dbf6ff' : water ? '#52e4d4' : theme.trim
  const ridge = desert ? '#b86b3d' : ice ? '#61aede' : water ? '#326fac' : theme.sky
  const face = n % 2 === 0 ? -1 : 1
  solid(plinth, '#192641', 0, -62, 0, 146, 23, 92)
  solid(plinth, ridge, 0, -48, 0, 152, 19, 94)
  solid(plinth, base, 0, -38, 0, 151, 7, 94)
  for (let j = 0; j < 15; j++) {
    const a = j * 2.399 + n * 0.6,
      x = Math.cos(a) * 131,
      z = Math.sin(a) * 71
    const s = 8 + ((j * 19 + n) % 12)
    solid(
      j % 3 === 0 ? cube : rock,
      j % 3 === 0 ? theme.shell : j % 2 ? base : ridge,
      x,
      -35,
      z,
      s,
      s * (z > 0 ? 0.58 : 1.26),
      s * 0.84,
    ).rotation.y = a
  }
  if (n === 7 || water) solid(plinth, '#269bd0', -40, -32, 22, 66, 4, 34)
  const pair = landscapes[theme.room]
  const main = n === 7 ? 1 : n === 8 ? 0 : theme.bay % 2
  for (const j of [0, 1]) {
    const type = pair[j ? 1 - main : main]
    const model = new T.Mesh(landmark(type, theme), finish)
    model.geometry.center()
    model.rotation.y = face * (j ? 0.36 : -0.28)
    if (type === 'satellite' || type === 'rocket') model.rotation.z = -0.32
    const max = new T.Box3().setFromObject(model).getSize(new T.Vector3())
    const scale = Math.min((j ? 88 : 154) / max.x, (j ? 86 : 139) / (max.y + 0.3 * max.z))
    model.scale.setScalar(scale)
    model.position.set(face * (j ? 85 : -40), -34 + max.y * scale * 0.5, j ? 7 : -8)
    if (
      ['planet', 'moon', 'balloon', 'comet', 'satellite', 'ghost', 'jelly', 'vortex', 'rocket'].includes(
        type,
      )
    )
      model.position.y += j ? 22 : 8
    group.add(model)
  }
  renderer.render(scene, camera)
  ctx.drawImage(renderer.domElement, ((n - 1) % 12) * w, Math.floor((n - 1) / 12) * h)
  for (const model of group.children) if (model.material === finish) model.geometry.dispose()
  for (const m of cache.values()) m.dispose()
  scene.remove(group)
}
;(window as any).out = JSON.stringify({ islands: sheet.toDataURL() })
