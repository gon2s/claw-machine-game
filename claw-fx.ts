// @ts-expect-error Pinned Three.js browser distribution.
import * as T from './claw-three.min.mjs'
import { v3 } from './claw-v3.ts'
import type { State } from './claw-engine.ts'

// Draw the grab and impact sparks with the cabinet, directly into the antialiased canvas.
export function stageEffects(renderer: any, world: any, parent = world) {
  const crystal = new T.OctahedronGeometry(1),
    light = new T.MeshBasicMaterial({ color: 0xffdb55, depthWrite: false })
  const sparks = new T.InstancedMesh(crystal, light, 42),
    pose = new T.Object3D()
  sparks.frustumCulled = false
  parent.add(sparks)
  let last = false,
    start = -10,
    x = 0,
    y = 0,
    z = 0
  return {
    draw(camera: any, s: State, t: number, reduced: boolean) {
      const held = !!s.latched
      if (held !== last && (held || s.phase === 'carry')) {
        start = t
        x = s.p.x
        y = -s.p.y
        z = s.pz + 42
        light.color.set(held ? 0xffc440 : 0x5cfff6)
      }
      last = held
      if (reduced || s.phase === 'roll' || s.phase === 'ready') start = -10
      const strike = !reduced && s.phase === 'roll' ? s.strike : undefined
      const hit = strike?.impact
      const age = hit && strike ? (s.ticks - strike.since) / 24 : (t - start) / 0.52
      sparks.visible = age >= 0 && age < 1
      if (sparks.visible) {
        if (hit) light.color.set(0xffa22c)
        const punch = v3 ? (hit ? 1.28 : 1.18) : 1
        const travel = hit ? 1 - (1 - age) ** 2 : age
        for (let i = 0; i < sparks.count; i++) {
          const angle = i * 2.4,
            r = 32 + travel * (90 + 17 * (i % 9)) * punch
          pose.position.set(
            (hit ? hit.x : x) + r * Math.sin(angle),
            (hit ? -s.cy : y) + r * Math.cos(angle) + age * 70 - age * age * (hit ? 205 : 135),
            (hit ? hit.z + 50 : z) + Math.sin(i) * r * 0.54,
          )
          pose.rotation.z = -angle
          pose.scale.set(3, 9 + (i % 7), 3).multiplyScalar(punch * (hit ? 1.55 : 1) * (1 - age))
          pose.updateMatrix()
          sparks.setMatrixAt(i, pose.matrix)
        }
        sparks.instanceMatrix.needsUpdate = true
      }
      renderer.render(world, camera)
    },
    dispose() {
      parent.remove(sparks)
      sparks.dispose()
      light.dispose()
      crystal.dispose()
    },
  }
}
