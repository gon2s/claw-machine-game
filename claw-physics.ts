import { v3 } from './claw-v3.ts'
// @ts-expect-error The vendored ES module ships separately from its type declarations.
import * as C from './claw-cannon.mjs'
import { bedSurface, driftSurface, clamp, sizeOf, type Ball, type Slot } from './claw-pile.ts'
import { drift as exhibitPose, waterFollow, slipTick, settleGel } from './claw-exhibits.ts'
import { inChute } from './claw-special.ts'
import type { Rig, State } from './claw-engine.ts'

export function wrongPrize(r: Rig, pick: number) {
  if (r.event?.trial?.carrier !== undefined) return pick !== r.event.trial.carrier
  if (r.event?.gift?.index === pick) return false
  if (r.reinforcement) return pick !== r.cover
  if (r.order && r.bonus !== undefined)
    return r.order === 'species' ? r.toys[pick] !== r.toys[r.bonus] : pick !== r.bonus
  if (r.bossIndex === undefined) return false
  if (r.cover !== undefined) return pick !== r.cover && (r.sidePicks ?? 0) <= (r.covers?.length ?? 1)
  return !r.sidePicks && pick !== r.bossIndex
}
const V = C.Vec3,
  Quat = C.Quaternion
const clawGroup = 1,
  toyGroup = 2,
  wallGroup = 4,
  ballGroup = 8,
  spillGroup = 16
export const links = [
  [0, 0],
  [40, -37],
  [46, -96],
  [27, -131],
  [7, -139],
]
export const fingers = [Math.PI / 6, (5 * Math.PI) / 6, -Math.PI / 2]
export const pivotRadius = 43
export const jawAngle = (jumbo: boolean, wide: boolean) =>
  jumbo ? (wide ? 0.56 : 0.46) : wide ? 0.385 : 0.21
export const opening = (s: State) => jawAngle(s.rig?.giant !== undefined, !!s.rig?.kit?.wide)
// Distance between the centres of two open fingertips, in cabinet mm.
// The three hinges are equally spaced at 120 degrees.
export function jawSpan(jumbo: boolean, wide: boolean) {
  const angle = jawAngle(jumbo, wide)
  const [x, y] = links[links.length - 1]
  return Math.round(Math.sqrt(3) * (pivotRadius + x * Math.cos(angle) - y * Math.sin(angle)))
}
const unit = 100,
  dt = 1 / 60
export type Rotation = [number, number, number, number]
export type Transform = { x: number; y: number; z: number; q: Rotation }
function transform(body: any): Transform {
  const { position: p, quaternion: q } = body
  return { x: p.x * unit, y: -p.y * unit, z: p.z * unit, q: [q.x, q.y, q.z, q.w] }
}
function pose(body: any): Slot {
  const { x, y, z, q } = transform(body)
  return {
    x,
    y,
    z,
    a: -Math.atan2(2 * (q[0] * q[1] + q[2] * q[3]), 1 - 2 * (q[1] * q[1] + q[2] * q[2])),
  }
}
const curve = (v: number) => {
  const u = clamp(v, 0, 1)
  return u * u * (3 - 2 * u)
}
const lerp = (a: number, b: number, t: number) => a + (b - a) * curve(t)
export function crane(s: State, initial: Slot[], balls: Ball[]) {
  const openAngle = opening(s)
  const district = s.rig?.inertia ? s.rig.district : 0
  const gravity =
    s.rig?.event?.motion === 'orbit'
      ? 19
      : district === 4
        ? 25
        : district === 5
          ? 27 + 5 * Math.sin(s.ticks * 0.06)
          : 30
  const world = new C.World({ gravity: new V(0, -gravity, 0), allowSleep: true })
  world.solver.iterations = 12
  const carton = new C.Material('carton'),
    plush = new C.Material('plush'),
    rubber = new C.Material('rubber'),
    pad = new C.Material('pad')
  const contact = (a: any, b: any, friction: number, restitution: number, stiffness: number) => {
    world.addContactMaterial(
      new C.ContactMaterial(a, b, {
        friction,
        restitution,
        contactEquationStiffness: stiffness,
        contactEquationRelaxation: 4,
      }),
    )
  }
  contact(carton, carton, 0.44, 0.03, 9500)
  contact(carton, plush, 0.52, 0.05, 7000)
  contact(carton, pad, 0.76, 0.01, 6000)
  contact(carton, rubber, 0.36, 0.24, 9600)
  contact(plush, plush, 0.54, 0.08, 6000)
  contact(plush, pad, district === 3 ? 0.84 : 1.28, 0.015, 5200)
  contact(rubber, plush, 0.42, 0.26, 9600)
  contact(rubber, pad, 0.63, 0.44, 13000)
  contact(rubber, rubber, 0.55, 0.55, 14000)
  const body = (options: any) => {
    const o = new C.Body(options)
    world.addBody(o)
    return o
  }
  const wall = (x: number, y: number, z: number, w: number, h: number, d: number) =>
    body({
      position: new V(x / 100, -y / 100, z / 100),
      shape: new C.Box(new V(w / 200, h / 200, d / 200)),
      collisionFilterGroup: wallGroup,
      collisionFilterMask: toyGroup | ballGroup | spillGroup,
    })
  const dx = s.rig?.wide ? 25 : 0,
    dz = s.rig?.wide ? 46 : 0
  wall(405, 1205, -175 - dz / 2, 735 + 2 * dx, 90, 520 + dz)
  const dividers = [
    wall(64 - dx, 956, -100 - dz / 2, 30, 700, 635 + dz),
    wall(734 + dx, 956, -100 - dz / 2, 30, 700, 635 + dz),
    wall(405, 956, -379 - dz, 735 + 2 * dx, 700, 30),
    wall(405, 956, 124, 735 + 2 * dx, 700, 30),
  ]
  if (s.rig?.giant !== undefined) {
    dividers.push(wall(505, 912, 0, 14, 526, 226))
    dividers.push(wall(623, 912, -103, 222, 526, 12))
  } else {
    dividers.push(wall(533, 981, 7, 14, 390, 200))
    dividers.push(wall(641, 981, -75, 207, 390, 12))
  }
  const makePrize = (p: Slot, r: number, i: number, obstacle: boolean) => {
    const b = body({
      mass: obstacle ? 0.16 : (s.rig!.weights?.[i] ?? 240 + 18 * (s.rig!.toys[i] % 4)) / 1000,
      shape:
        !obstacle && s.rig?.boxed?.[i]
          ? new C.Box(new V(r * 0.0084, r * 0.0084, r * 0.0084))
          : new C.Sphere(r / 100),
      material: obstacle ? rubber : s.rig?.boxed?.[i] ? carton : plush,
      position: new V(p.x / 100, -p.y / 100, p.z / 100),
      collisionFilterGroup: obstacle ? ballGroup : toyGroup,
      linearDamping: obstacle ? 0.23 : 0.45,
      angularDamping: obstacle ? 0.49 : 0.89,
      sleepTimeLimit: 0.3,
      sleepSpeedLimit: 0.09,
    })
    const rotation = !obstacle && s.cartonRotations?.[i]
    if (rotation) b.quaternion.set(...rotation)
    else b.quaternion.setFromAxisAngle(new V(0, 0, 1), -p.a)
    // A drop interrupts levitation. Floating plush fall to the real bed.
    if (obstacle || !s.rig?.heights?.[i]) b.sleep()
    return b
  }
  const sand = s.rig!.event?.exhibit?.sand
  const water = s.rig!.event?.exhibit?.item.id === 'water' ? s.rig!.bonus : undefined
  const toys = initial.map((p, i) =>
    makePrize(
      p,
      (s.rig!.giant === undefined ? 55 : 50) * sizeOf(i, s.rig!.toys[i], s.rig!.giant),
      i,
      false,
    ),
  )
  // Only the fully excavated target moves. Packed material supports the other
  // bodies even when the freed plush rolls over them on a missed delivery.
  if (sand)
    for (const [i, b] of toys.entries()) {
      if (i === s.rig!.bonus && s.rig!.event!.exhibit!.progress >= 1) continue
      b.type = C.Body.STATIC
      b.mass = 0
      b.updateMassProperties()
    }
  const loose = balls.map((p, i) => makePrize(p, p.radius, i, true))
  if (water !== undefined)
    initial[water] = exhibitPose(s.rig!, s.ticks + waterFollow, water, s.rig!.slots![water])
  const target = toys[s.pick]
  const decoy = v3 && s.rig!.event?.shadows?.includes(s.pick)
  // A clone has to be gripped just like the real prize. Only its lift
  // breaks the disguise. Missing the wolf must not consume a decoy.
  function nearestPlush() {
    const rig = s.rig!
    let copy = -1,
      best = Infinity
    for (const [j, q] of initial.entries()) {
      if (j === (rig.bossIndex ?? rig.bonus) || rig.event?.shadows?.includes(j) || rig.boxed?.[j])
        continue
      const d = Math.hypot(q.x - initial[s.pick].x, q.z - initial[s.pick].z)
      if (d < best) {
        best = d
        copy = j
      }
    }
    return copy
  }
  if (s.attempt === 'phase') target.collisionFilterMask = 0
  const palm = body({
    type: C.Body.KINEMATIC,
    position: new V(s.cx / 100, -s.cy / 100, s.cz / 100),
    collisionFilterMask: 0,
  })
  const joints = fingers.map((phi) => {
    const radial = new Quat().setFromAxisAngle(new V(0, 1, 0), -phi)
    const pivot = radial.vmult(new V(pivotRadius / unit, 0.86, 0))
    const axis = new V(0, 0, 1)
    const arm = body({
      mass: 0.095,
      material: pad,
      position: palm.position.vadd(pivot),
      collisionFilterGroup: clawGroup,
      collisionFilterMask: toyGroup | ballGroup,
      quaternion: radial.mult(new Quat().setFromAxisAngle(axis, openAngle)),
      allowSleep: false,
    })
    for (let j = 1; j < links.length; j++) {
      const [x, y] = links[j - 1],
        [u, v] = links[j]
      const shape = new C.Box(new V(Math.hypot(x - u, y - v) / 200 + 0.014, 0.075, 0.103))
      arm.addShape(
        shape,
        new V((x + u) / 200, (y + v) / 200, 0),
        new Quat().setFromAxisAngle(axis, Math.atan2(v - y, u - x)),
      )
    }
    const hinge = new C.HingeConstraint(palm, arm, {
      pivotA: pivot,
      axisA: radial.vmult(axis),
      axisB: axis,
      collideConnected: false,
    })
    hinge.enableMotor()
    world.addConstraint(hinge)
    return { arm, hinge, radial, pivot, axis, inv: radial.inverse() }
  })
  const obstacle = balls.find((b) => Math.hypot(b.x - s.cx, b.z - s.cz) < b.radius + 12)
  // While the claw descends an airborne prize falls back to the foam.
  const floor = obstacle ? obstacle.y - 9 : s.aimY! + (s.rig?.heights?.[s.pick] ?? 0)
  const atX = s.cx,
    atZ = s.cz,
    home = s.cy
  const across = 9 + Math.round(Math.abs(652 - atX) / 15)
  const toward = 7 + Math.round(Math.abs(atZ) / 12)
  const end = across + 3 + toward
  const manual = s.rig?.event?.special === 'delivery'
  let unloadAt = 0,
    releaseX = 0
  const capacity = s.rig?.capacity ?? 270
  // Cannon clamps solver impulses. Multiply by the fixed step to cap
  // the actual motor torque (equation.multiplier) in simulation units.
  const extraFrames = s.rig?.mod === 3 ? ((s.rig.tier ?? 0) >= 2 ? 17 : 29) : 0
  const liftEnd = 44 + extraFrames
  const rigAtDrop = s.rig!
  const drift =
    rigAtDrop.belt && !rigAtDrop.brake ? Math.cos(s.ticks * 0.0475 * rigAtDrop.speed) * 0.16 : 0
  let beltShift = 0
  let strain = 0
  let pinch: any,
    held = false,
    dropped = false,
    travel = 0
  const touched = new Set<any>()
  const previous = toys.map((b) => b.position.clone())
  const pile = new Set(toys)
  const contactFrames = new Map<any, number>()
  let resting = 0,
    settlingTicks = 0
  const slime = v3 && s.rig?.event?.exhibit?.item.id === 'slime' && s.pick === s.rig.bonus
  const squeezing = slime && s.attempt === 'squeeze'
  let releaseY = home
  function spill(guardExit = true) {
    // A squeezed blob slips down between the jaws instead of inheriting their upward launch.
    if (slime && held) {
      target.velocity.y = Math.min(target.velocity.y, -0.8)
      target.angularVelocity.scale(0.18, target.angularVelocity)
    }
    letGo()
    dropped = true
    // Neither a claw, a temporary bumper nor the upper lip of a hidden guide
    // may support a saved prize. Keep only the vertical boundary of the chute.
    for (const divider of dividers) world.removeBody(divider)
    // A loose giant can sit ON the old rear panel (y=606) or fall behind
    // it. Extend the glass above the rail, with all inner faces unchanged.
    wall(-71 - dx, 540, -100 - dz / 2, 300, 1600, 840 + dz)
    wall(869 + dx, 540, -100 - dz / 2, 300, 1600, 840 + dz)
    wall(405, 540, -514 - dz, 1035 + 2 * dx, 1600, 300)
    wall(405, 540, 259, 1035 + 2 * dx, 1600, 300)
    const jumbo = s.rig?.giant !== undefined
    const guard = wall(jumbo ? 643 : 657, 620, 16, jumbo ? 262 : 234, 1450, jumbo ? 226 : 168)
    guard.collisionFilterMask = spillGroup
    for (const b of toys) {
      b.wakeUp()
      b.allowSleep = false
      if (b !== target || !touched.size || obstacle) {
        b.linearDamping = 0.995
        b.angularDamping = 0.9999
      }
      b.collisionFilterMask &= ~(clawGroup | ballGroup)
      if (guardExit || b !== target) b.collisionFilterGroup = spillGroup
    }
    // Fabric slips past the pads with only part of the rail's lateral speed.
    target.velocity.x *= 0.34
    target.velocity.z *= 0.34
    if (!s.rig?.boxed?.[s.pick]) target.angularVelocity.z -= target.velocity.x / target.boundingRadius
  }
  // The underside of a tilted carton is its lowest corner, not its centre.
  function depthInFoam(b: any) {
    b.updateAABB()
    const x = b.position.x * unit,
      z = b.position.z * unit
    if (sand && b.type === C.Body.STATIC) return 0
    const floor = sand ? driftSurface(x, z) : bedSurface(x, z)
    return -b.aabb.lowerBound.y - floor / unit
  }
  function onFoam(b: any) {
    const depth = depthInFoam(b)
    if (depth < -0.012) return
    const push = Math.max(0, Math.min(0.085, depth + 0.012) * 1550 - b.velocity.y * 42)
    b.force.y += b.mass * push
  }
  function settled() {
    // Only a continuous chain of load-bearing contacts down to the lining
    // counts. Sleeping in midair, grazing a side wall or a bounce cannot pass.
    settlingTicks++
    const supported = new Set<any>()
    for (const b of toys) {
      const depth = depthInFoam(b)
      if (depth >= -0.012) supported.add(b)
      // Contact projection under a heavy stack. Limit each correction to
      // 3 cabinet units so the lining cannot launch a buried box upwards.
      if (depth > 0.1) {
        b.position.y += Math.min(0.03, depth - 0.1)
        b.velocity.y = Math.max(0, b.velocity.y)
        b.aabbNeedsUpdate = true
      }
    }
    for (let n = 0; n < toys.length; n++) {
      const before = supported.size
      for (const { bi, bj, ni } of world.contacts) {
        if (ni.y > 0.15 && supported.has(bi) && pile.has(bj)) supported.add(bj)
        if (ni.y < -0.15 && supported.has(bj) && pile.has(bi)) supported.add(bi)
      }
      if (supported.size === before) break
    }
    // Break a sideways pinch between two walls if a prize has no support.
    if (settlingTicks > 80 && supported.size < toys.length) {
      for (const b of toys)
        if (!supported.has(b) && Math.abs(b.velocity.y) < 0.15) {
          b.velocity.y = -0.35
          b.velocity.x += (4 - b.position.x) * 0.03
        }
    }
    let still = supported.size === toys.length
    for (const b of supported) {
      if (slime && b === target && b.velocity.y > 0) b.velocity.y *= 0.18
      const frames = (contactFrames.get(b) ?? 0) + 1
      contactFrames.set(b, frames)
      const drag = frames < 10 && b === target && !obstacle ? 0.94 : frames < 24 ? 0.6 : 0.28
      if (frames > 20 && Math.abs(b.velocity.y) < 0.7) b.velocity.y *= settlingTicks > 100 ? 0.28 : 0.68
      b.velocity.x *= drag
      b.velocity.z *= drag
      b.angularVelocity.scale(drag, b.angularVelocity)
      if (b.velocity.length() > 0.21 || b.angularVelocity.length() > 0.42) still = false
    }
    for (const [i, b] of toys.entries()) {
      if (settlingTicks > 60 && supported.has(b)) {
        // Resolve small continuing solver corrections in a compressed pile
        // without freezing unsupported pieces or skipping the tumble.
        const before = previous[i]
        if (before.distanceTo(b.position) < 0.03 && b.velocity.length() < 0.4 && depthInFoam(b) < 0.1) {
          before.lerp(b.position, 0.12, b.position)
          b.aabbNeedsUpdate = true
        }
      }
      if (previous[i].distanceTo(b.position) > 0.004) still = false
      previous[i].copy(b.position)
    }
    resting = still ? resting + 1 : 0
    return resting >= 6
  }
  // A damped support force models the compressible bed under the pile. Rolling
  // and lateral motion come from contacts, not a teleport back to the old slot.
  function bed(b: any, p: Slot, soft: boolean) {
    if (
      b.sleepState === C.Body.SLEEPING ||
      (b === target && (held || dropped || (travel > 44 && b.position.x > 5.47 && b.position.z > -0.96)))
    )
      return
    const depth = -b.position.y - p.y / 100
    // Weight compresses the bed farther around a heavy prize. The pocket
    // still resists lateral drift while the prongs skim under its lower half.
    const seated = soft && !!s.rig?.slots && !travel && !dropped
    const compression = seated ? Math.min(0.49, 0.28 + Math.max(0, b.mass - 0.3)) : 0
    if (depth >= -0.02 - compression) {
      const spring = Math.max(0, 30 + depth * 710 - b.velocity.y * 33)
      b.force.y += b.mass * spring
      // Compression holds each plush in a pocket until the jaws close.
      // Release the lateral spring for lifting, sliding and falling.
      const buried = seated
      if (buried) {
        b.force.x += b.mass * (p.x / 100 + (soft ? beltShift : 0) - b.position.x) * 410
        b.force.z += b.mass * (p.z / 100 - b.position.z) * 410
      }
      const drag = buried ? 34 : soft ? 19 : 6
      b.force.x -= b.mass * drag * b.velocity.x
      b.force.z -= b.mass * drag * b.velocity.z
    }
  }
  function letGo() {
    if (pinch) world.removeConstraint(pinch)
    pinch = undefined
    held = false
  }
  function advance(old: State): State {
    const t = old.t + 1,
      v = { ...old, t }
    let angle = openAngle,
      x = old.cx,
      y = old.cy,
      z = old.cz
    const enter = (phase: State['phase']) => {
      if (phase === 'fall') {
        v.releaseTick = travel
        releaseY = y
      }
      v.phase = phase
      v.t = 0
    }
    const boost =
      old.phase === 'lift'
        ? (s.liftBonus ?? 0)
        : old.phase === 'carry' && s.rig?.mod === 3 && s.rig.tier === 3 && t <= 42
          ? 35
          : 0
    const torque = s.rig?.capacity ? (68 * (capacity + boost)) / 270 : 9 / dt
    v.boostNow = boost
    switch (old.phase) {
      case 'down':
        beltShift = (drift * t) / 39
        y = lerp(home, floor, t / 39)
        if (t === 39) enter('close')
        break
      case 'close':
        angle = lerp(openAngle, -0.48, t / 16)
        if (t === 21) enter('lift')
        break
      case 'lift':
        y = lerp(floor, home, t / liftEnd)
        angle = dropped || (!held && t > 6) ? openAngle : -0.48
        if (squeezing && held) {
          // Ease the hoist to a stop while the grip point migrates through the jaws.
          y = lerp(floor, lerp(floor, home, 0.55), t / slipTick)
          const u = clamp((t - 10) / (slipTick - 10), 0, 1)
          pinch.pivotA.y = -0.08 - 0.48 * u * u
          angle = lerp(-0.48, -0.13, u)
        }
        if (t === liftEnd && held) enter('carry')
        break
      case 'carry':
        x = lerp(atX, manual ? 190 : 652, t / across)
        z = lerp(atZ, 0, (t - across - 3) / toward)
        if (manual) {
          angle = -0.48
          if (t < end) break
          v.unload = true
          if (!old.sent) {
            const rate =
              (v3
                ? 0.022 + (s.rig!.event!.stage - 23) * 0.00023
                : s.rig!.event!.stage < 24
                  ? 0.025
                  : 0.032) *
              (s.rig!.brake
                ? Math.min(0.75, s.rig!.pace ?? 1)
                : (s.rig!.pace ?? (s.rig!.kit?.slow ? 0.75 : 1)))
            x = 421 - 231 * Math.cos((t - end) * rate)
            break
          }
          if (!unloadAt) {
            unloadAt = t
            releaseX = old.cx
          }
          const age = t - unloadAt
          const inside = inChute(releaseX)
          x = lerp(releaseX, inside ? 652 : Math.min(472, releaseX), age / 13)
          if (age < 13) break
          angle = lerp(-0.48, s.rig!.boxed?.[s.pick] ? 0.48 : openAngle, (age - 13) / 9)
          if (age === 21 && held) {
            if (inside) {
              v.releasedAtExit = true
              letGo()
            } else {
              spill()
              v.outcome = 'drop'
              v.failure = 'rim'
            }
          }
          if (age === 23) enter('fall')
          break
        }
        angle = lerp(-0.48, s.rig?.boxed?.[s.pick] ? 0.48 : openAngle, (t - end) / 9)
        if (t === end + 8 && held) {
          v.releasedAtExit = true
          letGo()
        }
        if (t === end + 10) enter('fall')
        break
      case 'fall':
        if (s.rig?.boxed?.[s.pick]) angle = 0.48
        if (slime && old.outcome === 'drop') {
          y = lerp(releaseY, home, t / 32)
          angle = lerp(squeezing ? -0.13 : -0.48, openAngle, t / 18)
        } else y = lerp(old.cy, home, t / 15)
        break
    }
    if (old.phase === 'lift' || old.phase === 'carry') travel++
    if (decoy && held && old.phase === 'lift' && t === 15) {
      const copy = nearestPlush()
      if (copy >= 0) {
        const { x, y, z } = pose(target)
        v.decoyPop = { copy, x, y, z }
      }
      spill()
      v.failure = 'wrong'
      v.outcome = 'miss'
      angle = openAngle
      enter('fall')
    }
    if (held && s.slip !== undefined && travel === s.slip + (s.slip > 44 ? extraFrames : 0)) {
      spill()
      v.outcome = 'drop'
      v.failure = s.slipCause ?? 'slip'
      if (!slime) angle = openAngle
      enter('fall')
    }
    if (old.phase === 'close' && t === 1 && obstacle) {
      const b = loose[balls.indexOf(obstacle)]
      const dx = obstacle.x - s.cx,
        dz = obstacle.z - s.cz
      const phi = Math.hypot(dx, dz) < 1 ? obstacle.a : Math.atan2(dz, dx)
      b.wakeUp()
      b.applyImpulse(new V(Math.cos(phi) * 0.54, 0.29, Math.sin(phi) * 0.54), new V(0, 0.22, 0))
    }
    palm.velocity.set(
      (x / 100 - palm.position.x) / dt,
      (-y / 100 - palm.position.y) / dt,
      (z / 100 - palm.position.z) / dt,
    )
    for (const { arm, hinge, inv } of joints) {
      const q = inv.mult(arm.quaternion)
      const a = 2 * Math.atan2(q.z, q.w)
      hinge.setMotorMaxForce(angle < 0 ? torque * dt : 16)
      hinge.setMotorSpeed(clamp((a - angle) * 27, -6, 6))
    }
    // The surrounding fabric settles toward the space left by a lifted prize.
    if (old.phase === 'lift' && t === 12 && held) {
      for (const b of toys) {
        if (b === target) continue
        const dx = atX / 100 - b.position.x,
          dz = atZ / 100 - b.position.z,
          d = Math.hypot(dx, dz)
        if (d < 0.3 || d > 1.8) continue
        const pull = ((1.8 - d) * b.mass * 2.15) / d
        b.wakeUp()
        b.applyImpulse(new V(dx * pull, 0, dz * pull), new V(0, 0.34, 0))
      }
    }
    if (
      old.phase === 'lift' &&
      t === 16 &&
      held &&
      s.rig?.freshCover &&
      s.pick === s.rig.cover &&
      (s.rig.mod === 2 || s.rig.rex)
    ) {
      const rig = s.rig
      v.roar = rig.rex
      v.burst = rig.mod === 2
      const around = toys
        .map((b, i) => ({ b, i, x: b.position.x - atX / 100, z: b.position.z - atZ / 100 }))
        .filter((q) => q.i !== s.pick && q.i !== rig.bossIndex && !rig.covers?.includes(q.i))
      const distance = (q: (typeof around)[number]) => Math.hypot(q.x, q.z)
      const push = (q: (typeof around)[number], force: number) => {
        const k = (force * q.b.mass) / Math.max(0.05, distance(q))
        q.b.wakeUp()
        q.b.applyImpulse(new V(q.x * k, 0.15 * q.b.mass, q.z * k), new V(0, 0.26, 0))
      }
      if (v.burst)
        around
          .sort((a, b) => distance(a) - distance(b))
          .slice(0, [2, 3, 3, 4][rig.tier ?? 0])
          .forEach((q) => push(q, 2.8))
      if (v.roar)
        around
          .sort((a, b) => a.b.mass - b.b.mass || distance(a) - distance(b))
          .slice(0, 2)
          .forEach((q) => push(q, 2))
    }
    if (dropped) toys.forEach(onFoam)
    else toys.forEach((b, i) => bed(b, s.rig?.heights?.[i] ? s.rig.slots![i] : initial[i], true))
    loose.forEach((b, i) => bed(b, balls[i], false))
    if (water !== undefined && old.phase === 'down' && t <= waterFollow) {
      const p = exhibitPose(s.rig!, s.ticks + t, water, s.rig!.slots![water])
      const b = toys[water]
      b.position.set(p.x / 100, -p.y / 100, p.z / 100)
      b.aabbNeedsUpdate = true
    }
    world.step(dt)
    if (old.phase === 'close') {
      for (const c of world.contacts) {
        const other = c.bi === target ? c.bj : c.bj === target ? c.bi : null
        if (other?.collisionFilterGroup === clawGroup) touched.add(other)
      }
      // Rubber pads press into the fabric. Once opposing fingers have made
      // contact, cap the shear force with a compliant, breakable grip.
      if (
        !pinch &&
        (decoy || !wrongPrize(s.rig!, s.pick)) &&
        touched.size >= 2 &&
        s.hit.kind !== 'miss' &&
        t >= 6
      ) {
        const gap = target.position.distanceTo(palm.position)
        if (gap < 0.94) {
          pinch = new C.PointToPointConstraint(
            palm,
            new V(0, -0.08, 0),
            target,
            new V(),
            Math.max(48, capacity * 0.18),
          )
          for (const eq of pinch.equations) eq.setSpookParams(6500, 4, dt)
          world.addConstraint(pinch)
          target.wakeUp()
          held = true
        }
      }
    }
    // The pads tolerate short load peaks. Sustained overload peels the grip
    // even when the separate random slip check succeeded.
    if (held && old.phase === 'lift' && s.rig?.capacity) {
      const deficit = target.mass * 1000 - (capacity + boost)
      strain += dt * Math.max(0, deficit / capacity - 0.6)
    }
    // Let the jaws visibly take the weight, but never carry a locked load.
    const stalled = strain > 0.023 || (s.overloaded && old.phase === 'lift' && t >= 10)
    if (held && (stalled || target.position.distanceTo(palm.position) > 1.08)) {
      spill()
      v.outcome = 'drop'
      v.failure = stalled || s.overloaded ? 'strain' : 'lost'
      enter('fall')
    }
    if (
      slime &&
      old.phase === 'fall' &&
      old.outcome === 'drop' &&
      old.slimeImpact === undefined &&
      (depthInFoam(target) >= -0.012 ||
        (target.velocity.y > -2.2 &&
          world.contacts.some(
            (contact: any) =>
              (contact.bi === target && contact.ni.y < -0.25 && pile.has(contact.bj)) ||
              (contact.bj === target && contact.ni.y > 0.25 && pile.has(contact.bi)),
          )))
    )
      v.slimeImpact = t
    const poses = toys.map(pose)
    v.cx = x
    v.cy = y
    v.cz = z
    v.grip = clamp((openAngle - angle) / (openAngle + 0.48), 0, 1)
    v.live = poses
    if (s.rig?.boxed?.some(Boolean))
      v.cartonRotations = toys.map((b, i) => (s.rig!.boxed![i] ? transform(b).q : undefined))
    v.p = poses[s.pick]
    v.pz = poses[s.pick].z
    if (held && angle < 0)
      for (const { hinge } of joints)
        v.peakTorque = Math.max(v.peakTorque ?? 0, Math.abs(hinge.motorEquation.multiplier))
    v.gripForce = torque
    v.latched = held
    v.contacts = touched.size
    // Render the hinge's one degree of freedom. Contact impulses can nudge
    // the simulated pivot off-axis, but the pin is rigidly mounted on the palm.
    const closed = held && v.grip === 1 && (v.phase === 'lift' || v.phase === 'carry')
    v.claws = joints.map(({ arm, radial, pivot, axis, inv }, i): Transform => {
      const prev = old.claws?.[i]
      const pin = { x: x + pivot.x * unit, y: y - pivot.y * unit, z: z + pivot.z * unit }
      if (closed && old.latched && prev) return { ...pin, q: prev.q }
      const local = inv.mult(arm.quaternion)
      const angle = 2 * Math.atan2(local.z, local.w)
      const q = radial.mult(new Quat().setFromAxisAngle(axis, angle))
      return { ...pin, q: [q.x, q.y, q.z, q.w] }
    })
    v.balls = loose.map((b, i) => ({ ...pose(b), radius: balls[i].radius }))
    if (old.phase === 'lift' && t >= liftEnd && !held && !dropped) {
      v.outcome = 'miss'
      if (slime) v.attempt = undefined
      const rig = s.rig!
      v.failure = obstacle
        ? 'jam'
        : (rig.target !== undefined && s.pick !== rig.target) || wrongPrize(rig, s.pick)
          ? 'wrong'
          : s.hit.kind === 'miss'
            ? 'miss'
            : 'contact'
      spill()
      enter('fall')
    }
    if (old.phase === 'fall') {
      // A carton can roll off an open finger before falling through the chute.
      // Extra settling time applies only to a normal release at the exit.
      const timeout = v.releasedAtExit && s.rig?.boxed?.[s.pick] ? 72 : 57
      // The exit only accepts a normal release, never a loose prize bouncing in.
      const chute =
        // A second prize can jam the chute until spill(false) frees the pile.
        // An early slip never sets releasedAtExit, even when it rolls into the sensor.
        v.releasedAtExit &&
        v.p.x > 546 &&
        v.p.x < 750 &&
        v.pz > -69 &&
        v.pz < 108 &&
        // A second plush can stop the center above the sensor. Count the leading edge.
        (v.p.y >= 998 || (t >= 50 && v.p.y + target.boundingRadius * unit >= 998))
      if (!chute && !dropped && t >= timeout) spill(false)
      const flowing = slime && v.slimeImpact !== undefined && t - v.slimeImpact < settleGel
      if (chute || (dropped && settled() && !flowing && (!v.decoyPop || t >= 45))) {
        v.outcome = chute ? 'escape' : v.outcome === 'miss' ? 'miss' : 'drop'
        if (!chute) {
          v.failure ??= 'rim'
          v.landing = poses[s.pick]
        }
        enter('result')
      }
    }
    return v
  }
  return advance
}
