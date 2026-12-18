import { test } from 'node:test'
import assert from 'node:assert/strict'
globalThis.__CLAW_V2__ = true
const {
  mission,
  fresh,
  restore,
  report,
  act,
  petGrade,
  petOdds,
  stagePets,
  ticketPets,
  routeLength,
  regions,
  remainingLives,
  royalToy,
} = await import('./claw-journey.ts')
const { press, step, moveClaw, prize, release } = await import('./claw-engine.ts')
const { wardLayers } = await import('./claw-boss.ts')
const { trialStart } = await import('./claw-v2.ts')

function pilot(route) {
  const p = fresh()
  trialStart(p, route)
  return p
}
function grab(p, mode = 'target') {
  let s = press(mission(p))
  for (let i = 0; i < 110; i++) s = step(s)
  const r = s.rig
  const index =
    mode === 'bonus' ? r.event.gift.index : mode === 'fake' ? r.event.shadows[0] : (r.cover ?? r.bonus)
  const q = prize(r, s.ticks, index)
  moveClaw(s, q.x - s.cx, q.z - s.cz)
  assert.equal(s.pick, index)
  assert.ok(act(p, 'drop'))
  s = release(s, () => 0.999)
  for (let n = 0; n < 500 && s.phase !== 'result'; n++) s = step(s)
  if (mode === 'fake') assert.equal(s.failure, 'wrong')
  else assert.equal(s.outcome, 'escape')
  report(p, s)
  return restore(JSON.stringify(p))
}
test('V2 all 66 stops and 264 rounds are populated, with distinct kings and no pet overlap', () => {
  assert.equal(routeLength, 66)
  assert.ok(regions.every((r) => r.last - r.first === 5))
  assert.equal(new Set(Array.from({ length: 66 }, (_, i) => royalToy(i + 1))).size, 66)
  assert.ok(stagePets.every((i) => !ticketPets.includes(i)))
  assert.deepEqual(
    stagePets.filter((i) => petGrade(i) >= 2),
    [royalToy(66)],
  )
  assert.equal(petGrade(royalToy(66)), 2)
  assert.ok(ticketPets.every((i) => petGrade(i) >= 1))
  for (let contract = 11; contract <= 66; contract++) {
    const odds = petOdds({ ...fresh(), contract, road: contract * 4 })
    assert.equal(
      odds.reduce((sum, row) => sum + row.units, 0),
      10000,
    )
    assert.ok(odds.every((row) => ticketPets.includes(row.id) && row.units > 0))
  }
  for (let i = 0; i < 264; i++) {
    const p = { ...fresh(), road: i, contract: Math.floor(i / 4), done: i % 4, coached: true }
    const r = mission(p).rig
    assert.equal(r.toys.length, 14)
    assert.equal(r.theme.no, p.contract + 1)
    assert.ok(r.weights.every(Number.isFinite))
    assert.ok(r.toys.every(Number.isInteger))
    if (p.done === 3) assert.equal(r.toys[r.bossIndex], royalToy(p.contract + 1))
  }
})
test('V2 wheel ice costs a heart, stops motion and does not advance the step', () => {
  let p = pilot('wheel')
  let r = mission(p).rig
  assert.notEqual(prize(r, 0, r.bonus).z, prize(r, 90, r.bonus).z)
  p = grab(p, 'bonus')
  r = mission(p).rig
  assert.equal(p.road, 16)
  assert.equal(remainingLives(p), 2)
  assert.equal(r.event.gift, undefined)
  assert.deepEqual(prize(r, 0, r.bonus), prize(r, 90, r.bonus))
  p = grab(p)
  assert.equal(p.road, 17)
  assert.equal(p.run.frozen, false)
})
test('V2 a false wolf cannot win. Three captures persist and award only one wolf', () => {
  let p = grab(pilot('wolf'), 'fake')
  assert.equal(mission(p).rig.event.shadows.length, 1)
  assert.equal(remainingLives(p), 4)
  for (let i = 1; i <= 3; i++) {
    p = grab(p)
    assert.equal(p.road, i < 3 ? 23 : 24)
    assert.equal(p.run.phase, i % 3)
    assert.equal(p.pets[7], i === 3 ? 1 : 0)
  }
  assert.equal(p.contract, 6)
})
test('V2 wolf hints follow the visible clues and never ask for a chase on a frozen machine', async () => {
  const { wolfHint } = await import('./claw-v2.ts')
  const p = pilot('wolf')
  p.run.sealed = true
  assert.match(wolfHint(mission(p).rig.event), /분신 봉인/)
  p.run.phase = 1
  assert.match(wolfHint(mission(p).rig.event), /정지한/)
  p.run.sealed = false
  p.stageCards = [14]
  assert.match(wolfHint(mission(p).rig.event), /정지한/)
  p.run.phase = 2
  assert.match(wolfHint(mission(p).rig.event), /마지막/)
})
test('V2 cat needs its cover removed before the crown', () => {
  let p = grab(pilot('cat'))
  assert.equal(p.road, 11)
  assert.equal(mission(p).rig.cover, undefined)
  p = grab(p)
  assert.equal(p.road, 12)
})

test('V2 event cards freeze, rewind and lighten the actual prizes', () => {
  const p = pilot('wolf')
  const base = mission(p).rig
  const withCard = (id) => mission({ ...p, stageCards: [id] }).rig
  assert.ok(withCard(14).event.chill)
  assert.equal(withCard(15).reach, base.reach)
  assert.ok(withCard(16).event.rewind)
  assert.deepEqual(
    withCard(17).weights,
    base.weights.map((w) => Math.round(w * 0.8)),
  )
})

test('V2 ice locks every moving slot through the boss and expires at the next station', async () => {
  const { passGrade } = await import('./claw-nightline.ts')
  assert.equal(passGrade[14], 3)
  let p = grab(pilot('wheel'))
  p.offers = [14, 1, 7]
  assert.ok(act(p, 'pass', 14))
  for (let done = 1; done < 4; done++) {
    p = restore(JSON.stringify(p))
    const r = mission(p).rig
    assert.equal(p.done, done)
    assert.equal(r.event.chill, true)
    for (let i = 0; i < r.toys.length; i++) {
      for (const ticks of [0, 241, 600, 3600]) assert.deepEqual(prize(r, ticks, i), r.slots[i])
    }
    p = grab(p)
    if (p.offers.length) assert.ok(act(p, 'pass', p.offers[0]))
  }
  assert.equal(p.contract, 5)
  assert.ok(!mission(p).rig.event.chill)
  assert.ok(!p.stageCards.includes(14))
})

const { lockAxis, sendCargo, unloading } = await import('./claw-special.ts')
function atRound(stage, done) {
  return {
    ...fresh(),
    contract: stage - 1,
    done,
    paidSteps: done,
    road: 4 * (stage - 1) + done,
    coached: true,
    started: true,
    gripTrained: true,
    ultraTrained: true,
    motor: 24,
    stageCards: [10, 7, 9].slice(0, done),
  }
}
function toss(p, index, ticks = 96, stopAt = 0) {
  let s = press(mission(p))
  for (let n = 0; n < ticks; n++) s = step(s)
  index ??= s.rig.bonus
  const q = prize(s.rig, s.ticks, index)
  moveClaw(s, q.x - s.cx, q.z - s.cz)
  assert.equal(s.pick, index)
  assert.ok(act(p, 'drop'))
  s = release(s, () => 0.999)
  for (let n = 0; n < 950 && s.phase !== 'result'; n++) {
    if (unloading(s) && s.cx >= stopAt) {
      assert.ok(sendCargo(s))
      assert.equal(sendCargo(s), false)
    }
    s = step(s)
  }
  assert.equal(s.phase, 'result')
  report(p, s)
  return s
}
test('V2 matching boxes bind the first number through mistakes and reloads', async () => {
  const { boxNumber, specialHint } = await import('./claw-special.ts')
  const { objectiveSlot } = await import('./claw-engine.ts')
  let p = atRound(7, 1)
  assert.equal(remainingLives(p), 4)
  const initial = mission(p).rig
  assert.deepEqual(
    initial.toys.map((_, i) => boxNumber(initial, i)),
    [1, 2, 3, 4, 5, 6, 7, 1, 2, 3, 4, 5, 6, 7],
  )
  assert.equal(toss(p, 1).outcome, 'escape')
  p = restore(JSON.stringify(p))
  assert.equal(p.road, 25)
  const r = mission(p).rig
  assert.equal(r.bonus, 8)
  assert.equal(objectiveSlot(r), undefined)
  assert.doesNotMatch(specialHint(r), /숫자|[0-9]번/)
  assert.ok(r.toys.every((_, i) => boxNumber(r, i) === undefined))
  assert.equal(toss(p, 3).failure, 'wrong')
  p = restore(JSON.stringify(p))
  assert.equal(remainingLives(p), 2)
  const retry = mission(p).rig
  assert.equal(retry.bonus, 8)
  assert.ok(retry.toys.every((_, i) => boxNumber(retry, i) === undefined))
  assert.equal(toss(p, 8).outcome, 'escape')
  assert.equal(p.road, 26)
  assert.equal(p.run.slot, -1)
})
test('V2 memory pairs keep all surviving boxes at their physical landing positions', async () => {
  const { boxNumber } = await import('./claw-special.ts')
  for (let stage = 7; stage <= 66; stage += 6) {
    const p = atRound(stage, 1)
    const first = toss(p, stage === 13 ? 0 : 1)
    assert.equal(first.outcome, 'escape')
    const r = mission(restore(JSON.stringify(p))).rig
    assert.ok(r.toys.every((_, i) => boxNumber(r, i) === undefined))
    for (const [i, pos] of first.live.entries()) {
      if (i === first.pick) continue
      assert.equal(r.slots[i].x, pos.x)
      assert.equal(r.slots[i].z, pos.z)
    }
  }
})
test('V2 former star stages allow immediate drops even on partially collected saves', () => {
  for (let stage = 4; stage <= 66; stage += 6) {
    const p = atRound(stage, 1)
    const base = mission(p).rig.capacity
    for (const stars of [0, 3, 7]) {
      p.run.stars = stars
      const saved = restore(JSON.stringify(p))
      const s = press(mission(saved))
      assert.equal(saved.run.stars, undefined)
      assert.equal(s.rig.event.special, undefined)
      assert.equal(s.rig.capacity, base)
      assert.equal(release(s).phase, 'down')
    }
  }
})
test('V2 timing rail locks x then z and still needs a real grab', () => {
  const p = atRound(14, 1)
  let s = press(mission(p))
  const q = prize(s.rig, 0, s.rig.bonus)
  for (let i = 0; i < 120 && Math.abs(q.x - s.cx) > 3; i++) s = step(s)
  lockAxis(s)
  const x = s.cx
  assert.equal(release(s).phase, 'roll')
  for (let i = 0; i < 120 && Math.abs(q.z - s.cz) > 3; i++) s = step(s)
  lockAxis(s)
  assert.equal(s.cx, x)
  assert.equal(s.hit.kind, 'deep')
  assert.equal(s.pick, s.rig.bonus)
  assert.equal(release(s).phase, 'down')
})
test('V2 every delivery requires the chute, even when the carry loops', () => {
  for (let stage = 9; stage <= 66; stage += 6) {
    const p = atRound(stage, 2)
    const off = toss(p, undefined, 110, 260)
    assert.equal(off.outcome, 'drop')
    assert.equal(off.failure, 'rim')
    assert.equal(remainingLives(p), 2)
    assert.equal(p.done, 2)
    const win = toss(atRound(stage, 2), undefined, 110, 580)
    assert.equal(win.outcome, 'escape')
    assert.ok(win.releasedAtExit)
  }
})
test('V2 crystal carriers must be physically rescued and progress persists through misses', () => {
  for (const [stage, total] of [
    [24, 1],
    [36, 1],
    [54, 2],
    [60, 1],
    [66, 2],
  ]) {
    let p = atRound(stage, 3)
    let first = mission(p).rig
    assert.equal(toss(p, first.bossIndex).failure, 'wrong', String(stage))
    p = restore(JSON.stringify(p))
    assert.equal(mission(p).rig.event.trial.carrier, first.event.trial.carrier)
    for (let i = 0; i < total; i++) {
      const r = mission(p).rig
      assert.equal(wardLayers({ rig: r }), total - i)
      assert.notEqual(r.event.trial.carrier, r.bossIndex)
      const result = toss(p, r.event.trial.carrier)
      assert.equal(result.outcome, 'escape', stage + ' gem ' + i + ' ' + result.failure)
      p = restore(JSON.stringify(p))
      assert.equal(p.run.rune, i + 1)
      assert.equal(p.road, stage * 4 - 1)
      assert.equal(remainingLives(p), total + 1 - i)
      assert.equal(p.pets[73], 0)
    }
    const final = mission(p).rig
    assert.equal(final.event.trial.carrier, undefined)
    assert.equal(wardLayers({ rig: final }), 0)
    if (total === 2) assert.equal(final.capacity, first.capacity + 80)
    const result = toss(p, final.bossIndex, 96, 600)
    assert.equal(result.outcome, 'escape', stage + ' boss ' + result.failure)
    if (stage === 66) assert.equal(p.pets[73], 1)
    assert.equal(p.road, stage * 4)
    assert.equal(p.run.rune, 0)
  }
  for (const n of [30, 48])
    assert.equal(toss(atRound(n, 3), undefined, 96, 600).outcome, 'escape', String(n))
  for (const stage of [12, 18, 42]) {
    const p = atRound(stage, 3)
    assert.equal(mission(p).rig.event.trial, undefined)
    // At tick 170 the moving blocker is clear of all three crowns.
    assert.equal(toss(p, undefined, 170).outcome, 'escape', String(stage))
  }
})
test('V2 rotation only includes claw-based cabinets and keeps bosses separate', () => {
  const count = {}
  for (let i = 0; i < 264; i++) {
    const r = mission(atRound(Math.floor(i / 4) + 1, i % 4)).rig
    const mode = r.event.special
    if (!mode || r.bossIndex !== undefined) continue
    count[mode] = (count[mode] ?? 0) + 1
    assert.equal(r.event.trial, undefined)
    assert.equal(r.event.gift, undefined)
    assert.equal(r.bossIndex, undefined)
    if (mode === 'pair') assert.ok(r.boxed.every(Boolean))
  }
  assert.deepEqual(count, { pair: 10, delivery: 10, rail: 9 })
})
test('V2 retired card is replaced in old saves, absent from all hands and cannot be equipped', async () => {
  const { draftPool } = await import('./claw-nightline.ts')
  assert.ok(!draftPool.includes(15))
  const p = atRound(6, 3)
  p.stageCards = [1, 15, 16]
  const saved = restore(JSON.stringify(p))
  assert.deepEqual(saved.stageCards, [1, 11, 16])
  const due = atRound(6, 2)
  due.stageCards = [1]
  due.offers = [15, 14, 17]
  const pending = restore(JSON.stringify(due))
  assert.equal(pending.offers.length, 3)
  assert.deepEqual(pending.offers.slice(1), [14, 17])
  assert.ok(!pending.offers.includes(15))
  assert.equal(act(pending, 'pass', 15), false)
})
test('V2 legacy merge data cannot change the crane, rewards or hearts', () => {
  const p = atRound(7, 0)
  const old = restore(
    JSON.stringify({ ...p, merge: { best: [5, 5, 5] }, fusion: { collected: [1, 2] } }),
  )
  assert.equal(old.merge, undefined)
  assert.equal(old.fusion, undefined)
  const a = mission(p).rig,
    b = mission(old).rig
  assert.equal(b.capacity, a.capacity)
  assert.equal(b.magnet, a.magnet)
  assert.equal(remainingLives(p), remainingLives(old))
  const win = toss(p)
  assert.equal(win.outcome, 'escape')
  assert.equal(p.merge, undefined)
})
test('V2 boss axes are independently rolled at all tiers and dodges never change the claw', async (t) => {
  let roll = 0
  const seq = [0.9, 0.52, 0.1, 0.499, 0.5]
  t.mock.method(Math, 'random', () => seq[roll++ % seq.length])
  const { attackPattern } = await import('./claw-boss.ts')
  for (let stage = 1; stage <= 66; stage++) {
    const p = atRound(stage, 3)
    const r = mission(p).rig
    const active = stage >= 11
    assert.equal(!!attackPattern(stage), active)
    const tier = [20, 35, 50, 65, 66].findIndex((limit) => stage <= limit)
    const windup = [104, 93, 84, 76, 72][tier]
    const interval = [42, 41, 35, 30, 28][tier]
    const a = press(mission(p))
    let s = a
    roll = 0
    let warned = 0,
      dodged = 0
    for (let i = 0; i < (active ? 1800 : 440); i++) {
      const before = s.strike
      s = step(s)
      if (s.strike === before) continue
      const k = s.strike
      if (k.kind === 'warn') {
        assert.equal(s.ticks, before ? before.since + (before.kind === 'shift' ? 68 : interval) : 100)
        assert.equal(k.axis, seq[warned % seq.length] < 0.5 ? 'x' : 'z')
        assert.equal(k.index, 1 + warned)
        if (r.event.action || r.event.motion === 'attack') {
          const period = stage <= 35 ? 2 : stage <= 50 ? 3 : 4
          assert.equal(!!(k.action || k.lean), warned % period === 0)
        }
        if (k.axis === 'x') moveClaw(s, s.cx < 400 ? 155 : -155, 0)
        else moveClaw(s, 0, s.cz < -128 ? 120 : -120)
        warned++
      } else {
        assert.equal(s.ticks - before.since, windup)
        assert.equal(k.axis, before.axis)
        assert.equal(k.kind, before.action || before.lean ? 'shift' : 'miss', String(stage))
        dodged++
      }
    }
    assert.ok(
      active ? dodged >= (r.event.action || r.event.motion === 'attack' ? 10 : 11) : dodged === 0,
      'stage ' + stage + ' dodges ' + dodged,
    )
    assert.equal(s.rig.capacity, r.capacity)
    assert.equal(s.rig.magnet, r.magnet)
    assert.equal(p.heartsSpent, 0)
  }
})
test('V2 boss attacks respect ice, seal and non-boss steps', () => {
  for (const mode of ['ice', 'seal', 'normal']) {
    const p = atRound(66, mode === 'normal' ? 2 : 3)
    if (mode === 'ice') p.stageCards = [14]
    if (mode === 'seal') p.run.sealed = true
    let s = press(mission(p))
    for (let i = 0; i < 520; i++) s = step(s)
    assert.equal(s.strike, undefined, mode)
  }
})

function machineRun(stage, round, cards = []) {
  const contract = stage - 1,
    done = round - 1
  return press(
    mission({
      ...fresh(),
      contract,
      done,
      road: 4 * contract + done,
      coached: true,
      motor: 60,
      stageCards: cards,
    }),
  )
}
function runUntil(s, tick) {
  while (s.ticks < tick) s = step(s)
  return s
}
test('moving cabinets keep screen axes through turns and lock onto the visible pose', async () => {
  const { cabinetPose, cabinetPoint } = await import('./claw-motion.ts')
  const { driveClaw } = await import('./claw-engine.ts')
  for (const [stage, round, kind] of [
    [8, 2, 'quarter'],
    [15, 2, 'rotate'],
    [25, 3, 'tilt'],
    [34, 4, 'attack'],
    [40, 2, 'orbit'],
    [50, 4, 'attack'],
    [55, 3, 'double'],
  ]) {
    const s = runUntil(machineRun(stage, round), 211)
    assert.equal(s.rig.event.motion, kind)
    const pose = cabinetPose(s)
    if (stage === 8) assert.ok(Math.abs(pose.yaw - Math.PI / 2) < 1e-6)
    const from = cabinetPoint(pose, s.cx, s.cy, s.cz)
    driveClaw(s, 15, 0)
    const to = cabinetPoint(pose, s.rail.x, s.cy, s.rail.z)
    assert.ok(to.x > from.x + 8)
    assert.ok(Math.abs(to.z - from.z) < 1e-6)
    const q = prize(s.rig, s.ticks, s.rig.bonus)
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    assert.equal(s.pick, s.rig.bonus)
    let next = release(s, () => 0.999)
    for (let i = 0; i < 10; i++) next = step(next)
    assert.deepEqual(cabinetPose(next), pose)
    for (let i = 0; i < 550 && next.phase !== 'result'; i++) next = step(next)
    assert.equal(next.outcome, 'escape', kind)
  }
})
test('tilt warning leads to a sliding pile, ice stops it and ordinary cabinets stay still', async () => {
  const { cabinetPose } = await import('./claw-motion.ts')
  const s = runUntil(machineRun(34, 4), 100)
  assert.equal(Math.abs(s.strike.lean), 1)
  const original = s.rig.slots.map((p) => p.x)
  const t = runUntil(s, 100 + s.strike.windup + 26)
  assert.ok(cabinetPose(t).tilt * s.strike.lean > 0.1)
  assert.ok(t.rig.slots.some((p, i) => (p.x - original[i]) * s.strike.lean > 5))
  for (const [stage, round] of [
    [34, 4],
    [25, 3],
    [15, 2],
    [55, 3],
    [40, 2],
    [8, 2],
    [9, 1],
  ]) {
    const ice = machineRun(stage, round, stage === 9 ? [] : [14])
    const after = runUntil(ice, 360)
    assert.equal(cabinetPose(after).tilt, 0)
    assert.equal(cabinetPose(after).yaw, 0)
    assert.deepEqual(after.rig.slots, ice.rig.slots)
  }
})

test('moving machines never award a dodge and keep the physical landing on a failed grab', async () => {
  const { cabinetPose } = await import('./claw-motion.ts')
  for (const [stage, round] of [
    [8, 2],
    [15, 2],
    [25, 3],
    [34, 4],
    [40, 2],
    [50, 4],
    [55, 3],
  ]) {
    const p = atRound(stage, round - 1)
    const lives = remainingLives(p)
    let s = runUntil(press(mission(p)), 950)
    const q = prize(s.rig, s.ticks, s.rig.bonus)
    assert.ok(q.x >= 94 && q.x <= 706 && q.z >= -358 && q.z <= 56)
    assert.equal(s.phase, 'roll')
    moveClaw(s, 800, 600)
    assert.equal(s.hit.kind, 'miss')
    assert.ok(act(p, 'drop'))
    s = release(s, () => 0)
    for (let i = 0; i < 550 && s.phase !== 'result'; i++) s = step(s)
    assert.equal(s.outcome, 'miss')
    report(p, s)
    assert.equal(p.done, round - 1)
    assert.equal(remainingLives(p), lives - 1)
    const retry = mission(restore(JSON.stringify(p)))
    const r = retry.rig
    assert.equal(cabinetPose(retry).yaw, cabinetPose(s).yaw)
    assert.ok(r.resumed)
    for (const [i, pos] of s.live.entries()) {
      const next = prize(r, 0, i)
      for (const key of ['x', 'y', 'z']) assert.equal(next[key], pos[key])
    }
  }
})

test('V2 showcase covers every special machine, gift and attack without lessons, covers or red balls', async () => {
  const { shelves, entriesFor, practiceJourney, practiceById } = await import('./claw-catalog.ts')
  const { attackPattern } = await import('./claw-boss.ts')
  const pages = shelves.slice(0, -1)
  const primary = pages.flatMap((_, i) => entriesFor(i, false))
  const full = pages.flatMap((_, i) => entriesFor(i, true))
  const seen = new Set(full.map((b) => b.stage * 10 + b.round))
  assert.equal(new Set(full.map((b) => b.id)).size, full.length)
  assert.deepEqual(
    full,
    [...full].sort((a, b) => a.stage - b.stage || a.round - b.round),
  )
  const gifts = new Set(),
    motions = new Set(),
    traits = new Set(),
    trials = new Set()
  for (const item of full) {
    const p = practiceJourney(item)
    const { rig: r, balls } = mission(p, true)
    assert.equal(balls.length, 0, item.id)
    assert.equal(r.cover, undefined, item.id)
    assert.ok(p.gripTrained && p.ultraTrained)
    if (!primary.includes(item)) continue
    assert.equal(practiceById(item.id), item)
    const e = r.event
    if (e.gift) gifts.add(e.gift.id)
    if (e.motion) motions.add(e.motion)
    if (e.trial) trials.add(e.stage)
    if (r.trait !== undefined) traits.add(r.trait)
  }
  assert.deepEqual([...gifts].sort(), [0, 1, 2, 3, 4])
  assert.deepEqual([...traits].sort(), [0, 1, 2, 3, 4, 6, 7])
  assert.deepEqual([...motions].sort(), ['attack', 'double', 'orbit', 'quarter', 'rotate', 'tilt'])
  assert.deepEqual([...trials], [24, 30, 36, 48, 54, 60, 66])
  for (let stage = 1; stage <= 66; stage++)
    for (let done = 0; done < 4; done++) {
      const r = mission(atRound(stage, done)).rig,
        e = r.event
      const key = stage * 10 + done + 1
      if (r.cover !== undefined || key === 81 || key === 121) assert.ok(!seen.has(key))
      else if (
        e.special ||
        e.motion ||
        e.trial ||
        e.gift ||
        e.wheel ||
        r.belt ||
        r.giant !== undefined ||
        (done === 3 && attackPattern(stage))
      )
        assert.ok(seen.has(key), 'missing ' + stage + '-' + (done + 1))
    }
  assert.ok(mission(atRound(10, 2)).balls.length)
  assert.equal(practiceJourney({ stage: 8, round: 1, id: 'jump' }).gripTrained, false)
})

test('tentacles catch the post before a tilt, retract on drop and finish pulling before the next warning', async () => {
  const { bossTug, tugPoint, cabinetPose } = await import('./claw-motion.ts')
  for (const stage of [34, 50]) {
    for (const side of [-1, 1]) {
      let s = machineRun(stage, 4)
      moveClaw(s, side * 140, 0)
      s = runUntil(s, 100)
      const hit = 100 + s.strike.windup
      s = runUntil(s, hit - 5)
      const tug = bossTug(s)
      assert.equal(tug.side, side)
      assert.equal(tug.arms, stage === 50 ? 2 : 1)
      assert.equal(tug.reach, 1)
      assert.ok(tug.load > 0.8)
      assert.equal(Math.abs(bossTug(s, true).roll), 0)
      assert.equal(cabinetPose(s).tilt, 0)
      const p = prize(s.rig, s.ticks, s.rig.bossIndex)
      for (let i = 0; i < tug.arms; i++) {
        const point = tugPoint(p, tug, i, 0.72)
        assert.equal(point.x, 405 + side * 350)
        assert.equal(point.z, 161)
      }
      let drop = release(s, () => 0.999)
      for (let i = 0; i < 12; i++) drop = step(drop)
      assert.equal(bossTug(drop), undefined)
      assert.equal(cabinetPose(drop).tilt, 0)
      s = runUntil(s, hit + 12)
      assert.ok(bossTug(s).load < 0)
      assert.ok(cabinetPose(s).tilt * side > 0)
      s = runUntil(s, hit + (stage === 34 ? 41 : 35))
      assert.equal(s.strike.kind, 'shift')
      assert.equal(s.strike.index, 1)
      assert.ok(bossTug(s).reach > 0)
      assert.ok(cabinetPose(s).tilt * side > 0.17)
      s = runUntil(s, hit + 87)
      assert.equal(bossTug(s), undefined)
      assert.ok(Math.abs(cabinetPose(s).tilt) < 1e-8)
      assert.equal(s.strike.kind, 'warn')
    }
    assert.equal(bossTug(runUntil(machineRun(stage, 4, [14]), 165)), undefined)
  }
})
test('slower cabinets leave a stable aiming window and preserve extra slow effects', async () => {
  const { cabinetPose } = await import('./claw-motion.ts')
  const q = runUntil(machineRun(8, 2), 200)
  assert.equal(cabinetPose(q).yaw, Math.PI / 2)
  assert.equal(cabinetPose(runUntil(q, 420)).yaw, Math.PI / 2)
  const ice = runUntil(machineRun(25, 3), 190)
  const end = runUntil(ice, 249)
  assert.equal(cabinetPose(end).tilt, 0)
  assert.deepEqual(ice.rig.slots, end.rig.slots)
  assert.ok(cabinetPose(runUntil(end, 290)).tilt < 0)
  const full = cabinetPose(runUntil(machineRun(15, 2), 900))
  assert.equal(full.yaw, Math.PI)
  assert.ok(cabinetPose(runUntil(machineRun(15, 2, [12]), 900)).yaw < full.yaw)
})

test('eight V2 crown encounters relocate the crown before resuming the next attack', async () => {
  const { actionPose } = await import('./claw-impulse.ts')
  const { cabinetPose } = await import('./claw-motion.ts')
  const { shelves, entriesFor } = await import('./claw-catalog.ts')
  const featured = shelves.slice(0, -1).flatMap((_, i) => entriesFor(i, false))
  const stages = []
  for (let stage = 1; stage <= 66; stage++)
    for (let done = 0; done < 4; done++) {
      const initial = mission(atRound(stage, done))
      const r = initial.rig,
        e = r.event
      if (!e.action && e.motion !== 'attack') continue
      assert.equal(done, 3)
      assert.ok(featured.some((b) => b.stage === stage && b.round === 4))
      assert.equal(r.cover, undefined)
      assert.equal(r.boxed[r.bossIndex], false)
      stages.push(stage)
      if (!e.action) continue
      const before = structuredClone(r.slots)
      let s = press(initial)
      while (s.ticks < 100) s = step(s)
      assert.equal(s.strike.action, e.action)
      const impact = s.ticks + s.strike.windup
      while (s.ticks < impact + 14) s = step(s)
      assert.ok(actionPose(s))
      const pose = cabinetPose(s)
      assert.ok(Math.abs(pose.tilt) + Math.abs(pose.pitch) > 0.005)
      assert.ok(s.rig.slots.some((p, i) => Math.hypot(p.x - before[i].x, p.z - before[i].z) > 5))
      assert.deepEqual(r.slots, before)
      while (s.ticks < impact + 74) s = step(s)
      assert.ok(s.rig.heights.every((h) => h === 0))
      assert.equal(actionPose(s), undefined)
      assert.equal(cabinetPose(s).tilt, 0)
      assert.equal(s.strike.index, 2)
      assert.equal(s.strike.kind, 'warn')
      assert.equal(s.strike.action, undefined)
      const moved = s.rig.slots.map((p, i) => Math.hypot(p.x - before[i].x, p.z - before[i].z))
      assert.ok(moved.filter((d) => d > 10).length >= 10)
      assert.ok(moved[r.bossIndex] > 150)
    }
  assert.deepEqual(stages, [12, 22, 34, 39, 42, 50, 55, 64])
})

test('alien levitation respects mass, freeze and seal and can be interrupted by the claw', async () => {
  const { nativeOf, stageKing } = await import('./claw-creatures.ts')
  const p = atRound(39, 3)
  const r = mission(p).rig
  assert.equal(nativeOf(r.toys[r.bossIndex]).name, '외계인')
  p.landings.road = {
    key: '38:3',
    slots: r.slots,
    bonus: r.bonus,
    toys: r.toys.map((id, i) => (i === r.bossIndex ? stageKing(59) : id)),
  }
  assert.deepEqual(mission(p).rig.toys, r.toys)
  assert.deepEqual(mission(p).rig.slots, r.slots)
  for (const mode of ['chill', 'frozen', 'sealed']) {
    const q = atRound(39, 3)
    if (mode === 'chill') q.stageCards = [14]
    else q.run[mode] = true
    let s = press(mission(q))
    for (let i = 0; i < 250; i++) s = step(s)
    assert.equal(s.strike, undefined)
    assert.equal(s.rig.heights, undefined)
  }
  function lift(mass) {
    let s = press(mission(p))
    const i = s.rig.bossIndex
    s.rig.weights[i] = mass
    while (s.ticks < 180) s = step(s)
    const base = s.rig.slots[i]
    assert.equal(s.strike.kind, 'warn')
    return base.y - prize(s.rig, s.ticks, i).y
  }
  assert.ok(lift(500) > lift(950) * 1.6)
  assert.equal(toss(p, undefined, 174).outcome, 'escape')
})

test('repeated shakes keep the entire slide outside the chute and clear every airborne offset', () => {
  for (const stage of [12, 22, 34, 39, 42, 50, 55, 64]) {
    let s = machineRun(stage, 4)
    for (let i = 0; i < 5400; i++) {
      s = step(s)
      for (const p of s.rig.slots) assert.ok(p.x <= 477.001 || p.z <= -105.999, stage + ' at ' + s.ticks)
      if (s.shake && s.ticks - s.shake.since - s.shake.windup > 68)
        assert.ok(!s.rig.heights?.some(Boolean))
    }
  }
})

const { exhibits, behavior, guidePoint, guideResult, waterFollow, exhibitHint } =
  await import('./claw-exhibits.ts')
const { practiceJourney, practiceById } = await import('./claw-catalog.ts')
const { chargeGrip } = await import('./claw-engine.ts')
function exhibitGrab(p, mistake) {
  let s = press(mission(p, true))
  const r = s.rig,
    n = r.bonus,
    f = r.event.exhibit,
    id = f.item.id
  s = runUntil(s, mistake && ['puffer', 'ghost'].includes(id) ? 160 : 60)
  const q = prize(r, s.ticks, n)
  const g =
    mistake === 'center'
      ? q
      : ['bridge', 'cliff'].includes(id)
        ? guidePoint(id, q, f.progress)
        : id === 'water'
          ? prize(r, s.ticks + waterFollow, n)
          : q
  moveClaw(s, g.x - s.cx, g.z - s.cz)
  if (id === 'hedgehog' && mistake) s = runUntil(s, s.ticks + 29)
  if (id === 'slime' && mistake) s = chargeGrip(s, 1110)
  assert.ok(act(p, 'drop'))
  s = release(s, () => 0.999)
  for (let j = 0; j < 800 && s.phase !== 'result'; j++) s = step(s)
  assert.equal(s.phase, 'result')
  assert.equal(s.pick, n)
  report(p, s)
  return s
}
for (const item of exhibits) {
  test('V2 tactic and physical win in practice and matching story round: ' + item.id, () => {
    const { stage, round, id } = item
    const story = mission(atRound(stage, round - 1)).rig
    assert.equal(story.event.exhibit.item.id, id)
    assert.ok(!story.event.action && !story.event.motion)
    let p = practiceJourney(practiceById(id))
    const road = p.road,
      lives = remainingLives(p)
    const first = {
      bridge: 'rotate',
      cliff: 'push',
      sand: 'dig',
      hedgehog: 'curl',
      puffer: 'inflate',
      ghost: 'phase',
      slime: 'squeeze',
    }[id]
    if (first) {
      const miss = exhibitGrab(p, true)
      assert.equal(miss.attempt, first)
      assert.notEqual(miss.outcome, 'escape')
      assert.equal(guideResult(miss).length, 3)
      assert.equal(p.road, road)
      assert.equal(remainingLives(p), lives - 1)
      const progress = p.run.exhibitProgress
      if (['rotate', 'dig', 'push'].includes(first)) assert.ok(progress > 0)
      p = restore(JSON.stringify(p))
      assert.equal(mission(p, true).rig.event.exhibit.progress, progress)
      assert.equal(remainingLives(p), lives - 1)
    }
    const win = exhibitGrab(p, false)
    assert.equal(win.outcome, 'escape')
    assert.equal(p.road, road + 1)
    assert.equal(p.run.exhibitProgress, 0)
  })
}
test('centering on a bridge or cliff does not advance the fixture', () => {
  for (const id of ['bridge', 'cliff']) {
    const p = practiceJourney(practiceById(id))
    const s = exhibitGrab(p, 'center')
    assert.equal(s.attempt, id === 'bridge' ? 'center' : 'wide')
    assert.equal(p.run.exhibitProgress, 0)
    assert.equal(s.outcome, 'miss')
  }
})
test('exhibit counters and timing hints follow the actual grip state', () => {
  for (const id of ['ghost', 'puffer', 'water', 'hedgehog']) {
    let p = practiceJourney(practiceById(id))
    p.stageCards = [14]
    const s = runUntil(press(mission(p, true)), 145)
    assert.equal(behavior(s).blocked, false)
    assert.match(exhibitHint(s), /시간 정지/)
    if (id === 'water') assert.deepEqual(prize(s.rig, 0, s.rig.bonus), prize(s.rig, 145, s.rig.bonus))
  }
  const wide = runUntil(machineRun(33, 2, [9]), 145)
  assert.ok(behavior(wide).cover > 0.5)
  assert.equal(behavior(wide).blocked, false)
  assert.match(exhibitHint(wide), /넓은 집게/)
})
test('all eight bosses move beyond the old grab area, land, then fire from their new pocket', async () => {
  const { shotOf } = await import('./claw-impulse.ts')
  const kinds = new Set()
  for (const stage of [12, 22, 34, 39, 42, 50, 55, 64]) {
    let s = runUntil(machineRun(stage, 4), 100)
    kinds.add(shotOf(s.rig))
    const i = s.rig.bossIndex
    for (let j = 0; j < 6; j++) {
      for (let n = 0; n < 720 && !(s.strike.kind === 'warn' && (s.strike.action || s.strike.lean)); n++)
        s = step(s)
      const start = s.rig.slots[i]
      const at = s.strike.since + s.strike.windup
      s = runUntil(s, at)
      assert.equal(s.strike.kind, 'shift')
      assert.equal(s.strike.impact, undefined)
      s = runUntil(s, at + 67)
      const end = s.rig.slots[i]
      assert.ok(Math.hypot(start.x - end.x, start.z - end.z) > 150, String(stage))
      assert.equal(s.strike.kind, 'shift')
      assert.ok(!s.rig.heights.some(Boolean))
      const check = { ...s }
      moveClaw(check, end.x - check.cx, end.z - check.cz)
      assert.equal(check.pick, i)
      assert.equal(check.hit.kind, 'deep')
      s = step(s)
      assert.equal(s.strike.kind, 'warn')
      assert.ok(!s.strike.action && !s.strike.lean)
      s = runUntil(s, s.ticks + s.strike.windup)
      assert.equal(s.strike.kind, 'hit')
      assert.ok(s.strike.impact)
    }
  }
  assert.equal(kinds.size, 8)
})
