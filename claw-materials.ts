import { natives, patterns, bead, glint } from './claw-creatures.ts'
import { costumeParts } from './claw-costumes.ts'
// @ts-expect-error Pinned Three.js ES module.
import * as T from './claw-three.min.mjs'

export const plushColors = [
  '#ffce40',
  '#c2a3ef',
  '#ff9e3e',
  '#98df5e',
  '#263d6a',
  '#a38b89',
  '#d7f3ff',
  '#353057',
  ...natives.map((n) => n.color),
]

// One small studio and a set of tileable material maps, shared by the two
// renderers. Linear values are intentional, including the neutral fabric tint.
function pixels(w: number, h: number, paint: (u: number, v: number, x: number, y: number) => number[]) {
  const bytes = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const rgb = paint((x + 0.5) / w, (y + 0.5) / h, x, y)
      const n = 4 * (y * w + x)
      bytes[n] = rgb[0]
      bytes[n + 1] = rgb[1]
      bytes[n + 2] = rgb[2]
      bytes[n + 3] = 255
    }
  const map = new T.DataTexture(new Uint8Array(bytes.buffer), w, h)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.wrapS = T.RepeatWrapping
  map.needsUpdate = true
  return map
}

function studioMaps() {
  // A broad key, a tall cool strip, black flags and amber kicker panels.
  const environment = pixels(256, 128, (u, v) => {
    const sky = 8 + 30 * v * v
    const window = (x: number, y: number, w: number, h: number) =>
      Math.exp(-(((u - x) / w) ** 8 + ((v - y) / h) ** 8))
    const key = window(0.16, 0.71, 0.095, 0.125) * 210 + window(0.56, 0.82, 0.21, 0.071) * 150
    const edge = window(0.7, 0.53, 0.023, 0.24) * 168 + window(0.31, 0.49, 0.012, 0.24) * 128
    const amber = window(0.9, 0.51, 0.044, 0.22) * 180 + window(0.54, 0.33, 0.115, 0.018) * 64
    return [
      sky + key + edge * 0.46 + amber,
      sky * 1.12 + key * 0.96 + edge * 0.85 + amber * 0.68,
      sky * 1.58 + key * 0.83 + edge + amber * 0.37,
    ]
  })
  environment.mapping = T.EquirectangularReflectionMapping
  const w = 512,
    h = 256
  const field = new Float32Array(w * h)
  let seed = 3229
  function random() {
    seed = Math.imul(seed, 1664525) + 1013904223
    return (seed >>> 0) / 4294967296
  }
  const index = (x: number, y: number) => (y & (h - 1)) * w + (x & (w - 1))
  for (let i = 0; i < field.length; i++) {
    const x = i % w,
      y = Math.floor(i / w)
    const value = random() - 0.5
    // Combed nap. Fibers lie in uneven, slightly overlapping tufts.
    for (let j = 0; j < 4; j++)
      field[index(x + Math.round(Math.sin(x * 0.05 + y * 0.03) * j * 0.55), y + j)] +=
        value * (1 - j * 0.21)
  }
  const fabric = pixels(w, h, (u, v, x, y) => {
    const l = 220 + field[index(x, y)] * 61
    return [l, l, l]
  })
  const panels = pixels(w, h, (u, v, x, y) => {
    // The center of the face is at u=.25 on a Three.js sphere.
    const seam = Math.abs(Math.abs((u % 0.5) - 0.25) - 0.156 + 0.014 * Math.cos(v * 6.283))
    const groove = Math.exp(-((seam / 0.0048) ** 2))
    const thread = seam > 0.005 && seam < 0.009 && y % 8 < 5
    const l = 220 + field[index(x, y)] * 61 - 88 * groove + (thread ? 45 : 0)
    const ao = 0.69 + 0.31 * Math.min(1, v * 2.6)
    return [l * ao, l * ao, l * ao]
  })
  const normal = pixels(w, h, (_u, _v, x, y) => {
    const du = field[index(x - 1, y)] - field[index(x + 1, y)]
    const dv = field[index(x, y - 1)] - field[index(x, y + 1)]
    return [128 + du * 70, 128 + dv * 70, 242]
  })
  const grain = pixels(128, 128, (_u, _v, x, y) => {
    const brushed = 178 + random() * 18 + Math.sin(y * 218.9) * 32 + Math.cos(y * 52 + x * 0.048) * 19
    return [brushed, brushed, brushed]
  })
  grain.wrapT = T.RepeatWrapping
  grain.repeat.set(1, 3)
  const contact = pixels(64, 64, (u, v) => {
    const d = (u - 0.5) ** 2 + (v - 0.5) ** 2
    const z = 255 * Math.max(0, 1 - 4 * d) ** 3
    return [z, z, z]
  })
  return { environment, normal, panels, fabric, grain, contact }
}
let maps: ReturnType<typeof studioMaps> | undefined
export function studio(scene: any) {
  const textures = (maps ??= studioMaps())
  scene.environment = textures.environment
  scene.environmentIntensity = 0.82
  return textures
}

// A low segment rolled edge catches the strip lights even on the narrow rails.
export function rolledBox(bevel = 0.065) {
  const geo = new T.BoxGeometry(1, 1, 1, 3, 3, 3)
  const { position, normal } = geo.attributes
  const p = new T.Vector3(),
    n = new T.Vector3(),
    q = new T.Vector3()
  const b = 0.5 - bevel
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    for (const axis of ['x', 'y', 'z']) if (Math.abs(p[axis]) < 0.49) p[axis] = Math.sign(p[axis]) * b
    q.copy(p).clampScalar(-b, b)
    n.subVectors(p, q).normalize()
    p.copy(q).addScaledVector(n, bevel)
    position.setXYZ(i, p.x, p.y, p.z)
    normal.setXYZ(i, n.x, n.y, n.z)
  }
  return geo
}

// A softly stuffed, slightly flattened silhouette with two inset side seams.
export function cushion(detail = false) {
  const g = new T.SphereGeometry(1, detail ? 80 : 36, detail ? 56 : 24)
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    const seam = Math.abs((u % 0.5) - 0.25) - 0.156 + 0.014 * Math.cos(v * 6.283)
    const fillet = 1 - 0.029 * Math.exp(-((seam / 0.013) ** 2)) * Math.sin(v * Math.PI)
    const y = position.getY(i)
    const breadth = fillet * (1 - 0.052 * y + 0.045 * y * y)
    position.setXYZ(i, position.getX(i) * breadth, y * (1 - 0.08 * y * y), position.getZ(i) * breadth)
  }
  g.computeVertexNormals()
  return g
}
export function fleece(t: ReturnType<typeof studioMaps>, color: string, body = false, close = false) {
  const params = {
    color,
    roughness: 0.94,
    metalness: 0,
    map: body ? t.panels : t.fabric,
    normalMap: t.normal,
    normalScale: new T.Vector2(0.42, 0.42),
  }
  const material = close
    ? new T.MeshPhysicalMaterial({ ...params, sheen: 0.46, sheenColor: 0xfff0df, sheenRoughness: 0.78 })
    : new T.MeshStandardMaterial(params)
  // Use the untextured normal so the nap can't break the silhouette into speckles.
  // Ink stays inside the mesh, including when two toys touch.
  material.onBeforeCompile = (shader: { fragmentShader: string }) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `float facing = dot(normalize(vNormal), normalize(vViewPosition));
       float contour = 1.0 - smoothstep(0.14, 0.31, facing);
       outgoingLight = mix(outgoingLight, vec3(0.010, 0.012, 0.038), 0.76 * contour);
       #include <opaque_fragment>`,
    )
  }
  return material
}

// Both scenes use the same cut pattern. Pieces stay flat in the group for
// the cabinet's instanced renderer. Sizes here are relative to the head radius.
export function plushMaker(
  t: ReturnType<typeof studioMaps>,
  own: (resource: any) => any,
  close = false,
) {
  const body = own(cushion(close))
  const bit = own(new T.SphereGeometry(1, close ? 36 : 18, close ? 24 : 12))
  const tip = own(new T.ConeGeometry(1, 1, close ? 32 : 16, 4))
  const cloths = new Map<string, any>()
  const cloth = (color: string, main = false) => {
    const key = color + main
    if (!cloths.has(key)) cloths.set(key, own(fleece(t, color, main, close)))
    return cloths.get(key)
  }
  const eye = own(
    new T.MeshStandardMaterial({
      color: '#0f0b19',
      roughness: 0.14,
      metalness: 0.03,
      envMapIntensity: 1.6,
    }),
  )
  let orbit: any
  const highlight = own(new T.MeshBasicMaterial({ color: '#fffdf1' }))
  const amber = own(new T.MeshBasicMaterial({ color: '#ffbc27' }))
  return (
    g: any,
    id: number,
    r: number,
    rabbit?: { base: string; ear: string },
    form = 0,
    wolfEyes?: 'lit' | 'dim',
  ) => {
    const fur = rabbit?.base ?? (form === 1 && id === 1 ? '#e0f6ff' : plushColors[id]) ?? plushColors[2]
    const base = cloth(fur),
      patch = cloth('#fff0cf'),
      blush = cloth('#ff9089'),
      thread = cloth('#341e2e')
    const frog = id === 3 || id === 7,
      beak = id === 0 || id === 4
    const piece = (
      m: any,
      x: number,
      y: number,
      z: number,
      w: number,
      h = w,
      d = w,
      angle = 0,
      geo = bit,
    ) => {
      const p = new T.Mesh(geo, m)
      p.position.set(x * r, y * r, z * r)
      p.scale.set(w * r, h * r, d * r)
      p.rotation.z = angle
      g.add(p)
      return p
    }
    const pattern = !form && patterns[id]
    if (pattern) {
      // Hull, muzzle, limbs and tail are modelled together. No base doll
      // underneath the creature, and no accessory layer in the cabinet.
      for (const { c, x, y, z, w, h, d, a, cut, wing, joint } of pattern) {
        // The standard wolf already has amber irises. V3 uses identical eyes for all three wolves.
        const iris = id === 7 && wolfEyes && c === '#ffd360'
        const pupil = id === 7 && wolfEyes && c === bead && y > 0
        const material = iris
          ? wolfEyes === 'lit'
            ? amber
            : cloth('#827da7')
          : pupil && wolfEyes === 'lit'
            ? highlight
            : cut === 'body'
              ? cloth(c, true)
              : c === bead
                ? eye
                : c === glint
                  ? highlight
                  : cloth(c, false)
        const panel = piece(
          material,
          x * 0.0097,
          y * 0.0097,
          z * 0.0097,
          w * 0.0097,
          h * 0.0097 * (cut === 'point' ? 2 : 1),
          d * 0.0097,
          a,
          cut === 'body' ? body : cut === 'point' ? tip : bit,
        )
        if (wing) panel.userData.wing = true
        if (joint) panel.userData.joint = joint
      }
      return
    }
    piece(cloth(fur, true), 0, 0, 0, 1, 0.93, 0.8, 0, body)
    if (id === 4) piece(patch, 0, -0.15, 0.49, 0.72, 0.64, 0.36)
    const muzzle = id === 1 || id === 2 || id === 5 || id === 6
    if (muzzle) piece(patch, 0, -0.18, 0.697, 0.39, 0.244, 0.16)
    for (const d of [-1, 1]) {
      if (rabbit) {
        piece(base, 0.24 * d, 1.86, 0, 0.25, 1.23, 0.25)
        piece(cloth(rabbit.ear), 0.24 * d, 1.91, 0.16, 0.14, 1, 0.12)
      } else if (id === 2 || id === 6) {
        piece(base, 0.57 * d, 0.8, 0, 0.4, 0.91, 0.43, -d * 0.28, tip)
        piece(blush, 0.58 * d, 0.8, 0.2, 0.236, 0.58, 0.25, -d * 0.28, tip)
      } else if (id === 0) piece(base, 0.105 * d, 0.85, 0.01, 0.133, 0.25, 0.12, d * 0.52)
      else if (id !== 4) {
        piece(base, d * 0.61, 0.6, 0, 0.382)
        if (!frog) piece(blush, d * 0.61, 0.62, 0.21, 0.215, 0.213, 0.125)
      }
      if (id === 5) piece(cloth('#3b304d'), 0.358 * d, 0.035, 0.695, 0.316, 0.221, 0.132, d * 0.21)
      const x = d * (frog ? 0.612 : 0.34),
        y = frog ? 0.62 : 0.025,
        z = frog ? 0.371 : id === 5 ? 0.823 : id === 4 ? 0.806 : 0.755
      if (id === 1) {
        piece(thread, x, y, z, 0.105, 0.028, 0.034, d * 0.08)
      } else {
        piece(eye, x, y, z, 0.133, 0.165, 0.103)
        piece(highlight, x - 0.036, y + 0.062, z + 0.091, 0.042, 0.048, 0.017)
        piece(highlight, x + 0.044, y - 0.061, z + 0.09, 0.018, 0.019, 0.012)
      }
      const cheek = piece(
        blush,
        d * 0.532,
        -0.174,
        id === 4 ? 0.729 : 0.661,
        0.135,
        0.069,
        0.034,
        d * 0.06,
      )
      cheek.rotation.y = d * 0.44
      piece(base, d * 0.417, -0.693, 0.377, 0.284, 0.19, 0.263, d * 0.16)
      piece(patch, d * 0.419, -0.721, 0.605, 0.153, 0.078, 0.046, d * 0.16)
      if (!beak) piece(thread, 0.068 * d, -0.235, muzzle ? 0.853 : 0.767, 0.095, 0.022, 0.032, d * 0.34)
    }
    if (id === 2) {
      const scarf = cloth('#0babb4')
      piece(scarf, 0, -0.533, 0.54, 0.648, 0.108, 0.173, 0.07)
      piece(scarf, -0.63, -0.604, 0.53, 0.26, 0.096, 0.119, 0.51)
      for (let k = -1; k <= 1; k++)
        piece(cloth('#b34a2d'), k * 0.207, 0.571, 0.559, 0.066, 0.169, 0.063, k * 0.17).rotation.x =
          -0.61
    }
    if (form === 1) {
      // Ribbed earmuffs and a scarf, clear of the crown and face.
      const knit = cloth('#d83953')
      for (const d of [-1, 1]) {
        piece(patch, d * 0.92, 0.07, 0, 0.23, 0.35, 0.33)
        piece(knit, d * 1.02, 0.07, 0.05, 0.18, 0.29, 0.32)
      }
      piece(knit, 0, -0.56, 0.56, 0.81, 0.16, 0.22, -0.06)
      piece(knit, 0.63, -0.77, 0.63, 0.17, 0.36, 0.12, 0.32)
      piece(patch, 0.7, -0.93, 0.72, 0.17, 0.05, 0.055, 0.32)
    } else if (form === 2) {
      // Paired fins and a luminous lure curving toward the front.
      const fin = cloth('#00a8b6'),
        light = cloth('#96ffe8')
      for (const d of [-1, 1]) {
        piece(fin, d * 0.97, -0.11, 0.1, 0.26, 0.52, 0.19, -d * 0.81)
        piece(light, d * 1.05, -0.04, 0.22, 0.1, 0.34, 0.08, -d * 0.81)
      }
      piece(fin, 0.21, 0.91, 0.46, 0.055, 0.36, 0.06, -0.63)
      piece(light, 0.42, 1.16, 0.51, 0.18)
      piece(highlight, 0.42, 1.16, 0.67, 0.08)
    } else if (form === 3) {
      // A tilted planetary ring, a tiny satellite and a double star.
      const trim = cloth('#fec74c')
      orbit ??= own(new T.TorusGeometry(1, 0.062, 6, 32))
      piece(trim, 0, -0.28, 0, 1.33, 0.95, 1.33, 0.29, orbit).rotation.set(1.39, 0, 0.29, 'ZXY')
      piece(trim, -1.17, -0.61, 0.1, 0.18)
      for (const d of [-1, 1]) piece(highlight, d * 0.41, 0.36, 0.69, 0.035, 0.13, 0.03, 0.07)
      for (const d of [-1, 1]) piece(highlight, d * 0.41, 0.36, 0.69, 0.1, 0.035, 0.03, 0.07)
    }
    for (const [color, x, y, z, w, h, depth, angle] of costumeParts[form] ?? [])
      piece(cloth(color), x / 100, y / 100, z / 100, w / 100, h / 100, depth / 100, angle)
    if (id === 7) piece(cloth('#76fff3'), 0, 0.81, 0.21, 0.128)
    if (beak) piece(cloth('#ff9336'), 0, -0.144, id === 4 ? 0.865 : 0.798, 0.211, 0.111, 0.123)
    else piece(thread, 0, -0.151, muzzle ? 0.872 : 0.802, 0.094, 0.059, 0.052)
  }
}
