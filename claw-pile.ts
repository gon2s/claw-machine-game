// X and Z form the bed. Y increases downwards. All distances are in cabinet units.
export type Slot = { x: number; y: number; z: number; a: number }
export const backLimit = -312
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x))
const { hypot, sin, cos } = Math
export function project(x: number, y: number, z: number, dx = 0, dy = 0) {
  const distance = 720 / Math.tan(Math.PI / 8),
    k = distance / (distance - z)
  return { x: 405 + dx + (x - 405 - dx) * k, y: 720 - dy + (y - 720 + dy) * k, k }
}
// The surface beneath the soft toys rises toward an off-centre crest.
export function mound(x: number, z: number) {
  const crest = 86 * Math.exp(-(((x - 364) / 171) ** 2 + ((z + 194) / 154) ** 2))
  return 1065 + 0.535 * z - crest + 13 * sin(x * 0.028 + z * 0.018) + 10 * cos(z * 0.05 - x * 0.011)
}
// The foam lining follows one continuous surface, even between the visible tufts.
export const bedSurface = (x: number, z: number) => Math.min(1160, mound(x, z) + 60)
// The entire cabinet is filled up to this surface. Leave the delivery chute open.
export function driftSurface(x: number, z: number) {
  const front = clamp((z + 126) / 40, 0, 1) * clamp((x - 487) / 42, 0, 1)
  const y = 1014 + z * 0.65 + 9 * sin(x * 0.031 + z * 0.02) + 6 * cos(z * 0.045 - x * 0.024)
  return y + (1160 - y) * front
}
export function sizeOf(i: number, id: number, giant?: number) {
  if (giant !== undefined && id >= 0) return 1.32
  return id < 0 ? 1 : 0.937 + 0.085 * sin(7.45 * i + id * 1.76 + 2.2)
}
export function random(seed: number) {
  let bits = (seed * 2654435761 + 1013904223) >>> 0
  return () => {
    bits = (Math.imul(bits, 1664525) + 1013904223) >>> 0
    return bits / 4294967296
  }
}
function inside(x: number, z: number, wide = false) {
  return (
    x >= (wide ? 106 : 131) &&
    x <= (wide ? 698 : 673) &&
    z >= (wide ? -358 : backLimit) &&
    z <= 49 &&
    (x < 478 || z < -106)
  )
}
// A few exposed prizes for the opening lesson and the three record-machine targets.
// The remainder are packed into gaps using both top-down clearance and face visibility.
const opening: Record<number, Slot> = {
  0: { x: 149, z: -218, y: 929, a: -1.14 },
  2: { x: 397, z: -277, y: 811, a: 0.54 },
  6: { x: 282, z: -119, y: 966, a: -0.65 },
  7: { x: 408, z: -169, y: 917, a: 1.33 },
  8: { x: 532, z: -127, y: 982, a: -0.44 },
  12: { x: 361, z: 30, y: 1092, a: 0.17 },
}
function distance(a: Slot, b: Slot) {
  return hypot(a.x - b.x, a.z - b.z)
}
function clearance(a: Slot, others: Slot[]) {
  const screen = project(a.x, a.y, a.z)
  let min = Infinity
  for (const b of others) {
    const other = project(b.x, b.y, b.z)
    min = Math.min(
      min,
      distance(a, b),
      hypot(screen.x - other.x, screen.y - other.y) * 1.14,
      hypot(a.x - b.x, a.y - b.y, a.z - b.z) * 0.88,
    )
  }
  return min
}
function fill(others: Slot[], rand: () => number, avoidStart = false) {
  let best: Slot | undefined,
    score = -Infinity
  for (let n = 0; n < 128; n++) {
    const x = 132 + rand() * 538,
      z = -305 + rand() * 350
    if (!inside(x, z) || (avoidStart && hypot(x - 340, z + 48) < 68)) continue
    const a = (rand() - 0.5) * 2.85 + (rand() < 0.115 ? Math.PI : 0)
    const next = { x, y: clamp(mound(x, z) + (rand() - 0.5) * 92, 786, 1098), z, a }
    const merit = Math.min(128, clearance(next, others)) + rand() * 13
    if (merit > score) {
      best = next
      score = merit
    }
  }
  return best!
}
let cached = -1,
  base: Slot[] = []
export function slot(i: number, seed: number): Slot {
  if (seed !== cached || !base.length) {
    const rand = random(seed + 31)
    base = []
    if (seed === 0) for (const [key, p] of Object.entries(opening)) base[+key] = p
    for (let j = 0; j < 14; j++) base[j] ??= fill(base.filter(Boolean), rand, true)
    cached = seed
  }
  return { ...base[i] }
}
// Memory pairs must stay where the player saw them settle, even when close together.
export function refillBox(pile: Slot[], removed: number, seed: number) {
  const next = pile.slice()
  next[removed] = fill(
    pile.filter((_, i) => i !== removed),
    random(seed),
  )
  return next
}
// Keep the settled positions unless a prize has been flung out of reach or
// another plush is covering it completely. Refill the most open gap last.
export function pack(pile: Slot[], removed: number, seed: number, wide = false, preserveStacks = false) {
  const rand = random(seed + Math.round(pile[0].x * 119))
  if (preserveStacks) {
    const next = pile.map((q) => ({
      ...q,
      x: clamp(q.x, wide ? 107 : 132, q.z > -106 ? 477 : wide ? 695 : 670),
      z: clamp(q.z, wide ? -358 : backLimit, 47),
    }))
    next[removed] = fill(
      next.filter((_, i) => i !== removed),
      rand,
    )
    return next
  }
  const out: Slot[] = []
  for (const [i, p] of pile.entries()) {
    if (i === removed) continue
    const q = {
      x: clamp(p.x, wide ? 107 : 132, wide ? 695 : 670),
      y: clamp(p.y, 779, 1100),
      z: clamp(p.z, wide ? -358 : backLimit, 47),
      a: p.a,
    }
    // Don't carry an interpenetrating pair into the next physics step. At
    // rest two compressed plush cores still need one small toy diameter.
    const separate = out.every((b) => hypot(q.x - b.x, q.y - b.y, q.z - b.z) >= 94)
    if (separate && inside(q.x, q.z, wide) && clearance(q, out.filter(Boolean)) > 68) out[i] = q
  }
  for (let i = 0; i < pile.length; i++) out[i] ??= fill(out.filter(Boolean), rand)
  return out
}
export type Ball = Slot & { radius: number }
function support(x: number, z: number, radius: number, pile: Slot[]) {
  let top = mound(x, z) + 12
  for (const p of pile) {
    const d = (radius + 54) ** 2 - (x - p.x) ** 2 - (z - p.z) ** 2
    if (d > 0) top = Math.min(top, p.y - Math.sqrt(d))
  }
  return Math.max(725, top)
}
export function blockers(
  pile: Slot[],
  anchor: number,
  second: boolean,
  seed: number,
  prior: Ball[] = [],
) {
  const rand = random(seed + anchor)
  const list: Ball[] = []
  for (let i = 0; i < (second ? 2 : 1); i++) {
    const radius = i ? 35 : 43
    let best: Ball | undefined,
      score = -Infinity
    const old = prior[i]
    for (let n = 0; n < 100; n++) {
      const reuse = n === 0 && old
      const x = reuse ? old.x : 132 + 534 * rand(),
        z = reuse ? old.z : -292 + rand() * 329
      if (!inside(x, z) || list.some((b) => hypot(x - b.x, z - b.z) < 130)) continue
      const free = Math.min(...pile.map((p) => hypot(p.x - x, p.z - z)))
      const y = support(x, z, radius, pile)
      const q = project(x, y, z)
      const visible = Math.min(
        ...pile.map((p) => {
          const v = project(p.x, p.y, p.z)
          return hypot(q.x - v.x, q.y - v.y)
        }),
      )
      const merit =
        Math.min(86, free) +
        Math.min(78, visible) * 0.57 -
        0.069 * Math.abs(x - (i ? 810 - anchor : anchor)) +
        (reuse && free >= radius + 15 ? 140 : 0) +
        rand() * 6
      if (merit > score) {
        best = { x, y, z, a: reuse ? old.a : rand() * 4 - 2, radius }
        score = merit
      }
    }
    if (best) list.push(best)
  }
  return list
}

// Fill from the same fourteen prizes. Pick separated footprints before
// moving any upper layers so a busy foreground can't empty the back row.
export function spreadStacks(
  slots: Slot[],
  toys: number[],
  boxed: boolean[],
  boss: number,
  covers: number[],
  seed: number,
  wide: boolean,
) {
  const rand = random(4703 + seed * 79)
  const available = slots.map((_, i) => i).filter((i) => i !== boss && !covers.includes(i))
  const anchors = [boss]
  const radii = toys.map((id, i) => 55 * sizeOf(i, id) * (boxed[i] ? 0.84 : 1))
  const heights = covers.length === 3 ? [3, 2] : [2, 1, 1]
  const take = (score: (i: number) => number) => {
    let best = 0,
      value = -Infinity
    for (const [j, i] of available.entries()) {
      const v = score(i)
      if (v > value) {
        best = j
        value = v
      }
    }
    return available.splice(best, 1)[0]
  }
  for (const height of heights) {
    const root = take((i) => {
      const p = slots[i]
      const gap = Math.min(...anchors.map((j) => distance(p, slots[j])))
      const lateral = Math.min(...anchors.map((j) => Math.abs(p.x - slots[j].x)))
      // Leave the claw enough room to open above a tall stack.
      const room = bedSurface(p.x, p.z) - radii[i] - height * 102
      return (
        Math.min(gap, 300) + Math.min(lateral, 204) * 0.72 - Math.max(0, 685 - room) * 2.5 + rand() * 18
      )
    })
    anchors.push(root)
  }
  // Use crowded neighbours for the raised prizes; leave isolated ones down.
  const keep = anchors.slice()
  const singles = available.length - heights.reduce((a, b) => a + b, 0)
  for (let i = 0; i < singles; i++)
    keep.push(take((j) => Math.min(...keep.map((k) => distance(slots[j], slots[k]))) + rand() * 14))
  for (const [k, height] of heights.entries()) {
    const root = anchors[k + 1],
      base = slots[root]
    if (base.z > -106) base.x = Math.min(477, base.x)
    base.y = bedSurface(base.x, base.z) - radii[root]
    base.a = boxed[root] ? (rand() - 0.5) * 0.12 : (rand() - 0.5) * 1.8
    const direction = rand() * Math.PI * 2
    let below = root
    for (let n = 0; n < height; n++) {
      const i = available.pop()!
      const theta = direction + n * 2.26,
        offset = 12 + rand() * 15
      // Stay on the same side of the chute corner as the supporting prize.
      const z = clamp(
        base.z + offset * Math.sin(theta),
        wide ? -358 : backLimit,
        base.x > 477 ? -107 : 47,
      )
      const x = clamp(
        base.x + offset * Math.cos(theta),
        wide ? 106 : 131,
        z > -106 || base.z > -106 ? 477 : wide ? 698 : 673,
      )
      const lower = slots[below]
      const span = radii[i] + radii[below]
      const offsetSq = (x - lower.x) ** 2 + (z - lower.z) ** 2
      const y =
        lower.y - (boxed[i] || boxed[below] ? span : Math.sqrt(Math.max(0, span * span - offsetSq)))
      slots[i] = { x, y, z, a: (rand() - 0.5) * (boxed[i] ? 0.22 : 2.2) }
      below = i
    }
  }
}

// Derive the exposed prizes again after a fall. A sideways roll frees
// whatever was underneath, without adding a second objective or extra hearts.
export function coveredSlots(slots: Slot[], boss: number, covers: number[]) {
  const ordinary = slots.map((_, i) => i).filter((i) => i !== boss && !covers.includes(i))
  return ordinary.filter((i) =>
    ordinary.some((j) => slots[j].y + 48 < slots[i].y && distance(slots[i], slots[j]) < 57),
  )
}
