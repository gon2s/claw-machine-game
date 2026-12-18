import { test } from 'node:test'
import assert from 'node:assert/strict'
globalThis.__CLAW_V3__ = true
const {
  fresh,
  mission,
  restore,
  stageNo,
  names,
  habitat,
  remainingLives,
  routeLength,
  motorMax,
  royalToy,
  motorCost,
  act,
  report,
  regions,
} = await import('./claw-journey.ts')
const { practiceJourney, practiceById, shelves, entriesFor } = await import('./claw-catalog.ts')
const { press, step, prize, release, moveClaw, openingMove } = await import('./claw-engine.ts')
const { random, driftSurface } = await import('./claw-pile.ts')
const { floorAt } = await import('./claw-v3.ts')
const { patterns } = await import('./claw-creatures.ts')
const at = (stage, round) => practiceJourney({ stage, round, id: 'jump' })

const { bossScale, crownScale } = await import('./claw-art.ts')
test('V3 crown impact peaks on landing and respects reduced motion', () => {
  const s = { crownIntro: true, phase: 'roll', ticks: 30 }
  const base = crownScale(s, true)
  assert.ok(crownScale(s, false) > base)
  for (const ticks of [0, 29, 48, 90]) assert.equal(crownScale({ ...s, ticks }, false), base)
  assert.equal(crownScale({ ...s, phase: 'down' }, false), base)
})
test('V3 enlarges only the boss and matching decoys without changing rig stats', () => {
  for (let stage = 1; stage <= routeLength; stage++) {
    const { rig } = mission(at(stage, 4))
    const before = structuredClone(rig)
    const king = rig.bossIndex
    const scale =
      [38, 40, 42].includes(stage) || stage >= 43
        ? king === rig.giant
          ? 1.37
          : rig.boxed?.[king]
            ? 1.43
            : 1.55
        : king === rig.giant
          ? 1.22
          : rig.boxed?.[king]
            ? 1.26
            : 1.35
    assert.equal(bossScale(rig), scale)
    for (const i of rig.toys.keys()) {
      const royal = i === king || rig.event?.shadows?.includes(i)
      assert.equal(bossScale(rig, i), royal ? scale : 1)
    }
    assert.deepEqual(rig, before)
  }
  assert.equal(bossScale(mission(at(1, 1)).rig), 1)
})

const { bossTrial, attackPattern, landingTicks } = await import('./claw-boss.ts')
const { shotOf } = await import('./claw-impulse.ts')
const { previewFile } = await import('./claw-routes.mjs')
const { chapters } = await import('./claw-nightline.ts')
const { reliefs } = await import('./claw-scenery.ts')
test('V3 removes the fox seal even from existing saves and keeps crystal missions', () => {
  assert.equal(practiceById('seal'), undefined)
  for (let tab = 0; tab < shelves.length; tab++)
    for (const item of entriesFor(tab, true))
      assert.doesNotMatch(item.title + item.hint, /달빛 여우|보스 봉인/)
  const active = new Set()
  for (let stage = 1; stage <= routeLength; stage++) {
    for (let round = 1; round <= 3; round++) {
      const gift = mission(at(stage, round)).rig.event.gift
      if (gift) active.add(gift.id)
    }
  }
  assert.deepEqual([...active].sort(), [0, 1, 2, 3])
  for (const stage of [6, 12, 24, 36, 48, 60, 72, 84]) {
    const p = at(stage, 4)
    p.run.sealed = true
    const restored = restore(JSON.stringify(p))
    assert.equal(restored.run.sealed, false)
    const e = mission(restored).rig.event
    assert.equal(e.sealed, false)
    if (stage === 6) assert.equal(e.shadows.length, 2)
    if (stage === 84) assert.notEqual(e.trial.carrier, undefined)
  }
})
test('V3 extends the route without reusing a storage path or displacing the true final boss', () => {
  assert.equal(previewFile('/v3/'), './claw-v3.html')
  assert.equal(previewFile('/v2/'), './claw-v2.html')
  assert.equal(previewFile('/v3/../claw-v3.ts'), undefined)
  assert.equal(routeLength, 84)
  assert.equal(regions.length, 14)
  assert.equal(chapters.length, 14)
  assert.equal(bossTrial(84)[0], 'dragon')
  assert.equal(bossTrial(66)[0], 'crystal')
  assert.equal(practiceById('dragon').stage, 84)
  assert.equal(practiceById('duel').stage, 84)
  assert.equal(names[royalToy(84)], '암흑 드래곤')
  assert.equal(new Set(Array.from({ length: 18 }, (_, i) => royalToy(61 + i))).size, 18)
  const rooms = new Set()
  const stops = new Set()
  for (let stage = 61; stage <= 78; stage++) {
    const rig = mission(at(stage, 4)).rig
    rooms.add(rig.theme.room)
    stops.add(rig.theme.name)
    assert.equal(rig.toys[rig.bossIndex], royalToy(stage))
    assert.ok(habitat(stage).includes(royalToy(stage)))
    assert.equal(reliefs[rig.theme.series].length, 9)
    assert.ok(patterns[royalToy(stage)].length >= 9)
  }
  assert.equal(new Set(reliefs.map((r) => r.join(''))).size, 39)
  assert.equal(rooms.size, 6)
  assert.equal(stops.size, 18)
})
test('Four rounds per stop, accessible targets, clean save reloads, event spacing and sufficient load ceiling', () => {
  let count = 0,
    blank = 0,
    maxBlank = 0
  const totals = Array(14).fill(0)
  for (let stage = 1; stage <= 84; stage++) {
    let used = false
    for (let round = 1; round <= 4; round++) {
      const p = at(stage, round),
        r = mission(p).rig,
        e = r.event
      assert.equal(stageNo(p), stage)
      assert.equal(restore(JSON.stringify(p)).road, p.road)
      assert.equal(r.toys.length, 14)
      assert.ok(r.toys.every((id) => names[id] && patterns[id]))
      assert.ok(
        p.motor <= motorMax &&
          r.weights.every((n) => Number.isFinite(n) && n <= r.capacity + (r.overload ?? 1000)),
      )
      assert.equal(e.stage, stage)
      if (e.special === 'pair') assert.ok(r.boxed.every(Boolean))
      if (e.action || e.motion === 'attack') assert.equal(r.cover, undefined)
      if (
        round === 4 ||
        e.special === 'pair' ||
        e.special === 'rail' ||
        (e.exhibit && !e.exhibit.item.variant)
      ) {
        assert.equal(r.barrier, 0)
        assert.ok(!r.patrol)
      }
      if (e.exhibit) assert.ok(!e.action && !e.motion && !e.special && !e.trial && !e.wheel && !r.belt)
      if (
        e.action ||
        e.motion ||
        e.exhibit ||
        e.special ||
        e.trial ||
        r.belt ||
        e.wheel ||
        r.cover !== undefined ||
        e.shadows !== undefined
      ) {
        used = true
        count++
      }
    }
    if (used) {
      totals[Math.floor((stage - 1) / 6)]++
      blank = 0
    } else maxBlank = Math.max(maxBlank, ++blank)
  }
  assert.ok(
    totals.every((n, area) => (area === 0 ? n === 2 : n >= 3 && n <= 5)),
    totals.join(','),
  )
  assert.equal(count, 93)
  assert.ok(maxBlank <= 2)
})
test('Shake timing, landed crown and direct attacks use separate beats throughout V3', () => {
  let prev = Infinity,
    shake = Infinity
  let signatures = 0
  for (let stage = 1; stage <= 84; stage++) {
    if (stage < 11) {
      assert.equal(attackPattern(stage), undefined)
      continue
    }
    const { windup, interval, first } = attackPattern(stage)
    assert.ok(first > 0 && first <= 15)
    assert.ok(windup + interval <= prev && windup >= 72)
    prev = windup + interval
    let s = press(mission(at(stage, 4)))
    const e = s.rig.event
    if (!e.action && e.motion !== 'attack') continue
    signatures++
    assert.ok(shotOf(s.rig))
    const impacts = []
    let next = first
    for (let i = 0; i < 18000 && impacts.length < 21; i++) {
      const a = s.strike
      s = step(s)
      if (s.strike === a) continue
      if (s.strike.kind === 'warn') {
        assert.equal(s.ticks, next)
        if (a?.kind === 'shift') assert.ok(!s.rig.heights.some(Boolean))
      } else if (s.strike.kind === 'shift') {
        assert.equal(s.strike.impact, undefined)
        impacts.push(s.ticks)
        next = s.ticks + landingTicks
      } else next = s.ticks + interval
    }
    assert.equal(impacts.length, 21)
    const mean = (impacts.at(-1) - impacts[0]) / 20
    assert.ok(mean < shake, stage + ' ' + mean + ' ' + shake)
    shake = mean
  }
  assert.equal(signatures, 11)
})
test('Every active boss entrance prevents a drop until the first dodge or landing, excluding retries', () => {
  let count = 0
  for (let stage = 11; stage <= routeLength; stage++) {
    let s = press(mission(at(stage, 4), true))
    const e = s.rig.event
    if (e.frozen || e.sealed || e.chill) continue
    count++
    assert.equal(openingMove(s), '')
    s.crownIntro = true
    assert.ok(openingMove(s))
    for (let t = 0; t < 210 && openingMove(s); t++) {
      assert.equal(release(s), s)
      s = step(s)
    }
    assert.equal(openingMove(s), '', String(stage))
    assert.equal(s.strike.index, 1)
    assert.notEqual(s.strike.kind, 'warn')
    assert.ok(!s.rig.heights?.[s.rig.bossIndex])
    assert.equal(release(s).phase, 'down')
  }
  assert.ok(count > 60)
})
test('All regular exhibit and moving cabinet rules return and can launch from the main shelf', () => {
  const byMode = new Map()
  for (let stage = 1; stage <= 84; stage++)
    for (let round = 1; round < 4; round++) {
      const r = mission(at(stage, round)).rig,
        e = r.event
      const mode =
        e.exhibit?.item.id ??
        e.motion ??
        e.special ??
        (e.shadows
          ? 'clones'
          : r.reinforcement
            ? 'support'
            : e.wheel
              ? 'wheel'
              : r.belt
                ? 'belt'
                : undefined)
      if (!mode) continue
      const row = byMode.get(mode) ?? []
      row.push(stage)
      byMode.set(mode, row)
      const shelf = shelves.find((x) => x.start <= stage && x.end >= stage)
      assert.ok(
        shelf.items.some((x) => x.stage === stage && x.round === round && practiceById(x.id) === x),
        mode + ' ' + stage,
      )
    }
  assert.equal(byMode.size, 19)
  assert.deepEqual(byMode.get('rotate'), [31, 51, 71, 83])
  assert.deepEqual(byMode.get('clones'), [21, 32, 49, 63, 81])
  for (const [mode, stages] of byMode) assert.ok(new Set(stages).size >= 2, mode)
  assert.deepEqual(byMode.get('bridge'), [13, 36, 64])
})
test('Practice entries retain every special round in order', () => {
  for (let tab = 0; tab < 5; tab++) {
    const items = entriesFor(tab, true),
      { start, end } = shelves[tab]
    for (let stage = start; stage <= end; stage++)
      for (let round = 1; round <= 4; round++) {
        const r = mission(at(stage, round), true).rig,
          e = r.event
        if (
          !r.reinforcement &&
          !floorAt(stage, round - 1) &&
          !e.exhibit &&
          !e.motion &&
          !e.action &&
          !e.shadows &&
          !e.trial
        )
          continue
        assert.ok(
          items.some((i) => i.stage === stage && i.round === round),
          stage + '-' + round,
        )
      }
  }
})
const { lockAxis, sendCargo, unloading, scanning } = await import('./claw-special.ts')
const { guarded, socket, exposed, remainingArmor } = await import('./claw-armor.ts')
const { chargeGrip } = await import('./claw-engine.ts')
const {
  guidePoint,
  waterFollow,
  fixture,
  behavior,
  openingDefense,
  railOffset,
  bridgeRule,
  exhibitHint,
} = await import('./claw-exhibits.ts')
const { slimeFlow, visualSlot, tongueAt, guideResult } = await import('./claw-exhibits.ts')
test('Returning bridges keep the real gap, change leverage, and reload each turn and pull', () => {
  for (const [stage, drops, gap] of [
    [13, 2, 128],
    [36, 2, 128],
    [64, 3, 128],
    [14, 3, 0],
  ]) {
    let p = at(stage, 2)
    const road = p.road
    assert.equal(remainingLives(p), drops + 2)
    let progress = 0
    for (let n = 0; n < drops; n++) {
      let s = press(mission(p, true))
      const r = s.rig,
        f = r.event.exhibit
      assert.equal(f.progress, progress)
      if (gap) {
        assert.equal(railOffset(f.item) * 2 - 22, gap)
        assert.equal(bridgeRule(f.item).gap, gap)
      } else if (n === 1) assert.match(exhibitHint(s), /절반/)
      for (let k = 0; k < 60; k++) s = step(s)
      const q = prize(r, s.ticks, r.bonus)
      const pin = gap ? guidePoint('bridge', q, progress) : q
      moveClaw(s, pin.x - s.cx, pin.z - s.cz)
      assert.ok(act(p, 'drop'))
      s = release(chargeGrip(s, 780), () => 0.999)
      for (let k = 0; k < 620 && s.phase !== 'result'; k++) s = step(s)
      report(p, s)
      p = restore(JSON.stringify(p))
      if (n === drops - 1) {
        assert.equal(s.outcome, 'escape', String(stage))
        assert.equal(p.road, road + 1)
      } else {
        assert.equal(p.road, road)
        assert.equal(remainingLives(p), drops + 1 - n)
        assert.ok(s.progress > progress)
        progress = s.progress
        if (!gap) assert.equal(progress, (n + 1) / 2)
      }
    }
  }
})
test('Only a normal grab can hold the later slime, and failure tips agree with the actual pressure', () => {
  for (const [ms, expected] of [
    [100, undefined],
    [780, 'squeeze'],
    [1080, 'squeeze'],
  ]) {
    let s = press(mission(at(59, 2), true))
    for (let i = 0; i < 60; i++) s = step(s)
    assert.match(exhibitHint(s), /짧게/)
    const q = s.rig.slots[s.rig.bonus]
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    s = release(chargeGrip(s, ms), () => 0.999)
    for (let k = 0; k < 620 && s.phase !== 'result'; k++) s = step(s)
    assert.equal(s.attempt, expected)
    assert.equal(s.outcome, expected ? 'drop' : 'escape')
    if (expected) {
      assert.match(guideResult(s)[2], /짧게/)
      assert.doesNotMatch(guideResult(s)[2], /금색/)
    }
  }
})
test('Returning creatures keep the opening tell, then shorten the time to react', () => {
  for (const [a, b] of [
    [21, 74],
    [33, 76],
    [56, 70],
    [52, 75],
  ]) {
    const [early, late] = [a, b].map((stage) => {
      const s = press(mission(at(stage, stage === 56 ? 3 : 2), true))
      const f = s.rig.event.exhibit
      let visible = 0
      for (let i = 0; i < 1200; i++) {
        s.ticks = i
        if (f.item.id === 'chameleon') visible += Number(tongueAt(i, f.item) > 0)
        else {
          if (i < 48) assert.ok(openingDefense(s))
          visible += Number(!behavior(s).blocked)
        }
      }
      return visible
    })
    assert.ok(late > 0 && late < early, [a, b, early, late].join('/'))
  }
})
test('Slime slips as one continuous body, both grips fail, and the shape settles before the result', () => {
  for (const [ms, roll, expect] of [
    [1080, 0.999, 'squeeze'],
    [80, 0, 'slip'],
    [800, 0.999, 'squeeze'],
    [80, 0.999, 'escape'],
  ]) {
    let s = press(mission(practiceJourney(practiceById('slime')), true))
    const q = s.rig.slots[s.rig.bonus]
    assert.equal(release(s), s)
    for (let k = 0; k < 48; k++) s = step(s)
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    s = release(chargeGrip(s, ms), () => roll)
    let peak = 1,
      flattened = 1,
      prev = slimeFlow(s, false)
    for (let k = 0; k < 650 && s.phase !== 'result'; k++) {
      const old = s
      s = step(s)
      const f = slimeFlow(s, false)
      if (s.phase === 'fall' && s.outcome === 'drop') {
        peak = Math.max(peak, f.height)
        flattened = Math.min(flattened, f.height)
        assert.ok(Math.abs(f.height - prev.height) < 0.095)
        assert.ok(Math.abs(f.sink - prev.sink) < 4)
        assert.deepEqual(slimeFlow({ ...s, cy: s.cy - 150, cx: s.cx + 55 }, false), f)
        if (expect === 'squeeze' && old.phase === 'lift') {
          assert.ok(s.p.y - s.cy > 30)
          assert.ok(Math.abs(s.p.y - old.p.y) < 5)
          assert.ok(Math.abs(s.grip - old.grip) < 0.04)
        }
      }
      prev = f
    }
    if (expect === 'escape') {
      assert.equal(s.outcome, 'escape')
      assert.equal(peak, 1)
    } else {
      assert.equal(s.outcome, 'drop')
      assert.ok(peak > 1.1 && flattened < 0.8)
      assert.equal(s.attempt === 'squeeze', expect === 'squeeze')
      if (s.attempt) assert.match(guideResult(s)[1], ms >= 1000 ? /울트라/ : /파워/)
    }
    assert.equal(prev.height, 1)
  }
})
test('Chameleon copies a real neighbor until physical grip, with a short repeating tell', () => {
  let s = press(mission(practiceJourney(practiceById('chameleon')), true))
  const r = s.rig,
    i = r.bonus,
    copy = visualSlot(s, i),
    q = r.slots[i]
  assert.equal(release(s), s)
  assert.notEqual(r.toys[copy], r.toys[i])
  let visible = 0
  for (let k = 0; k < 362; k++) {
    s = step(s)
    assert.equal(visualSlot(s, i), copy)
    if (s.ticks === 20) assert.ok(tongueAt(s.ticks) > 0.9)
    if (s.ticks === 36) assert.equal(openingMove(s), '')
    if (tongueAt(s.ticks)) visible++
  }
  assert.ok(visible > 30 && visible < 55)
  moveClaw(s, q.x - s.cx, q.z - s.cz)
  s = release(chargeGrip(s, 770), () => 0.999)
  assert.equal(visualSlot(s, i), copy)
  for (let k = 0; k < 90 && !s.latched; k++) s = step(s)
  assert.ok(s.latched)
  assert.equal(visualSlot(s, i), i)
  assert.equal(names[r.toys[i]], '카멜레온')
})
test('Water machines stay directly catchable throughout the bob unless the ball actually intercepts', () => {
  for (const [stage, clean] of [
    [27, false],
    [62, false],
    [62, true],
  ]) {
    const p = at(stage, 2)
    if (clean) p.stageCards = [4]
    let jams = 0
    for (let n = 1; n < 540; n += 31) {
      let s = press(mission(p, true))
      const r = s.rig,
        i = r.bonus
      s.ticks = n
      const q = prize(r, n, i)
      assert.ok(Math.abs(q.x - 357) <= 8 && Math.abs(q.z + 156) <= 5 && Math.abs(q.y - 788) <= 12)
      moveClaw(s, q.x - s.cx, q.z - s.cz)
      s = release(chargeGrip(s, 780), () => 0.999)
      assert.equal(s.pick, i)
      const jam = s.jam
      assert.equal(s.hit.kind, jam ? 'miss' : 'deep')
      for (let k = 0; k < 550 && s.phase !== 'result'; k++) s = step(s)
      if (jam) {
        jams++
        assert.equal(s.failure, 'jam')
        assert.notEqual(s.outcome, 'escape')
      } else assert.equal(s.outcome, 'escape', stage + ' at ' + n + ' ' + s.failure)
    }
    assert.equal(jams > 0, stage === 62 && !clean)
    assert.ok(jams < 10)
  }
})
test('Sand and snow bury the entire pile, rise smoothly and stay raised across reloads', () => {
  assert.equal(mission(at(49, 2)).rig.event.exhibit, undefined)
  assert.equal(practiceById('boxbelt').stage, 49)
  assert.ok(mission(at(49, 2)).rig.belt)
  assert.ok(!mission(at(16, 2)).rig.belt)
  for (const [id, pulls] of [
    ['sand', 1],
    ['snow', 2],
  ]) {
    let p = practiceJourney(practiceById(id))
    assert.equal(remainingLives(p), 3 + pulls)
    for (let turn = 0; turn <= pulls; turn++) {
      let s = press(mission(p, true))
      const r = s.rig,
        i = r.bonus,
        pos = r.slots[i],
        rim = r.event.exhibit.sand
      assert.equal(r.event.exhibit.item.medium, id)
      if (!turn) {
        assert.equal(release(s), s)
        assert.ok(prize(r, 0, i).y < rim.y)
        for (let j = 0; j < 14; j++) {
          const { x, y, z } = prize(r, 50, j)
          assert.ok(y > driftSurface(x, z))
          assert.ok(!r.boxed?.[j])
        }
      }
      for (let k = 0; k < 60; k++) s = step(s)
      moveClaw(s, pos.x - s.cx, pos.z - s.cz)
      assert.ok(act(p, 'drop'))
      s = release(s, () => 0.999)
      const stops = []
      for (let k = 0; k < 620 && s.phase !== 'result'; k++) {
        const prev = s.p.y
        s = step(s)
        if (turn === pulls) continue
        assert.ok(Math.abs(s.p.y - prev) < 5)
        if (s.phase === 'lift' && s.t < 58) {
          assert.equal(s.grip, 1)
          assert.ok(Math.abs(s.p.y - s.cy - 19) < 0.01)
          if ([19, 40, 57].includes(s.t)) stops.push(s.p.y)
        }
      }
      if (turn === pulls) {
        assert.equal(s.outcome, 'escape')
        break
      }
      assert.equal(stops.length, 3)
      assert.ok(pos.y > stops[0] && stops[0] > stops[1] && stops[1] > stops[2])
      assert.equal(s.attempt, 'dig')
      assert.equal(s.progress, (turn + 1) / pulls)
      assert.ok(s.p.y < rim.y)
      report(p, s)
      p = restore(JSON.stringify(p))
      const retry = mission(p, true).rig
      assert.deepEqual(retry.event.exhibit.sand, rim)
      for (const tick of [0, 200]) assert.ok(Math.abs(prize(retry, tick, i).y - s.p.y) < 0.01)
    }
  }
})
test('Opening defenses start without approaching, block only the drop and respect ice', () => {
  for (const id of ['hedgehog', 'puffer', 'ghost']) {
    const p = practiceJourney(practiceById(id))
    let s = press(mission(p, true))
    const x = s.cx
    assert.ok(openingDefense(s), id)
    assert.equal(release(s), s)
    moveClaw(s, 15, 0)
    assert.notEqual(x, s.cx)
    for (let i = 1; i <= 48; i++) {
      s = step(s)
      if (i >= 10 && i <= 36) assert.equal(behavior(s).cover, 1)
      if (i < 48) assert.equal(release(s), s)
    }
    assert.equal(behavior(s).cover, 0)
    assert.equal(release(s).phase, 'down')
    p.stageCards.push(14)
    s = press(mission(p, true))
    assert.equal(openingDefense(s), false)
    assert.equal(release(s).phase, 'down')
  }
})
test('Hedgehogs and puffers repeatedly alternate guarded and catchable windows', () => {
  for (const [stage, round, mistake] of [
    [21, 2, 'curl'],
    [33, 2, 'inflate'],
    [74, 2, 'curl'],
    [76, 2, 'inflate'],
  ]) {
    const stageItem = practiceById(mistake === 'curl' ? 'hedgehog' : 'puffer')
    const p = stage < 70 ? practiceJourney(stageItem) : at(stage, round)
    let s = press(mission(p, true))
    const r = s.rig,
      q = r.slots[r.bonus]
    assert.equal(r.event.exhibit.item.id, stageItem.id)
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    let windows = 0,
      last = false
    for (let i = 0; i < 1100; i++) {
      s = step(s)
      const { blocked, cover } = behavior(s)
      if (cover === 1 && !last) {
        assert.equal(blocked, !r.kit?.wide || mistake === 'curl')
        if (openingDefense(s)) assert.equal(release(s), s)
        else if (s.jam) assert.equal(release(s, () => 0.999).hit.kind, 'miss')
        else if (blocked) assert.equal(release(s, () => 0.999).attempt, mistake)
        last = true
      }
      if (cover === 0 && last) {
        assert.equal(blocked, false)
        assert.equal(release(s, () => 0.999).attempt, undefined)
        last = false
        windows++
      }
    }
    assert.ok(windows >= 3, String(stage))
    p.stageCards.push(14)
    s = press(mission(p, true))
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    for (let i = 0; i < 500; i++) {
      s = step(s)
      assert.equal(behavior(s).cover, 0)
    }
  }
})
for (const practice of [true, false])
  test(
    practice
      ? 'All practice rounds can advance with precise aim and a favorable slip roll'
      : 'A fresh 84-stage campaign with earned parts and coin exchange can reach the next lap',
    () => {
      const rng = random(57417)
      let p = fresh()
      p.started = true
      let won = 0,
        drops = 0
      for (let stage = 1; stage <= 84; stage++)
        for (let round = 1; round <= 4; round++) {
          if (practice) p = at(stage, round)
          else {
            p = restore(JSON.stringify(p))
            if (p.offers.length)
              assert.ok(
                act(p, 'pass', [10, 14, 9, 11, 7].find((i) => p.offers.includes(i)) ?? p.offers[0]),
              )
            if (stage >= 4)
              for (let b = 0; b < motorMax && Number.isFinite(motorCost(p)); b++) {
                while (motorCost(p) > p.parts && act(p, 'exchange')) {}
                if (!act(p, 'motor')) break
              }
          }
          const road = p.road,
            notes = []
          assert.equal(road, 4 * (stage - 1) + round - 1)
          for (let k = 0; k < 8 && p.road === road && remainingLives(p) > 0; k++) {
            let s = press(mission(p, practice))
            const r = s.rig,
              e = r.event,
              f = e.exhibit,
              id = f?.item.id
            for (let t = 0; t < 60; t++) s = step(s)
            const armor = guarded(r)
            if (armor) for (let t = 0; t < 240 && !exposed(s); t++) s = step(s)
            const i = r.cover ?? e.trial?.carrier ?? r.bonus ?? 1
            const q = prize(r, s.ticks + (id === 'water' ? waterFollow : 0), i)
            if (scanning(s)) {
              for (let j = 0; j < 500 && scanning(s); j++) {
                if ((!s.axis && Math.abs(s.cx - q.x) < 5) || (s.axis === 1 && Math.abs(s.cz - q.z) < 5))
                  lockAxis(s)
                s = step(s)
              }
            } else {
              const g = armor
                ? socket(
                    r,
                    q,
                    armor.hp.findIndex((h) => h > 0),
                  )
                : fixture(id)
                  ? guidePoint(id, q, f.progress)
                  : q
              moveClaw(s, g.x - s.cx, g.z - s.cz)
            }
            if (stage >= 8 && id !== 'slime') s = chargeGrip(s, !practice && stage >= 12 ? 1070 : 800)
            if (!act(p, 'drop')) break
            s = release(s, () => 0.999)
            for (let n = 0; n < 940 && s.phase !== 'result'; n++) {
              if (unloading(s) && s.cx > 600) sendCargo(s)
              s = step(s)
            }
            if (s.phase !== 'result') throw Error(stage + '-' + round + ' ' + s.phase)
            report(p, s, rng)
            drops++
            notes.push([i, s.pick, s.outcome, s.failure || s.attempt || '', s.hit.kind].join('-'))
          }
          assert.equal(p.road, road + 1, stage + '-' + round + ' ' + notes.join(','))
          won++
        }
      assert.equal(won, 336)
      assert.ok(drops > 336)
      if (!practice) {
        assert.equal(p.loops, 1)
        assert.equal(stageNo(restore(JSON.stringify(p))), 1)
        assert.equal(p.royalBook[royalToy(84)], true)
      }
    },
  )

test('Reinforcements arrive only on empty floors, grant one heart, and stay cleared on reload', async () => {
  const { callStages } = await import('./claw-v3.ts')
  assert.equal(callStages.length, 16)
  for (const [stage, round] of callStages) {
    const p = at(stage, round),
      road = p.road
    p.stageCards = []
    const start = remainingLives(p)
    assert.equal(start, 4)
    let s = press(mission(p, true))
    const r = s.rig,
      e = r.event
    assert.equal(r.bossIndex, undefined)
    assert.ok(
      r.reinforcement &&
        !e.motion &&
        !e.exhibit &&
        !e.special &&
        !e.gift &&
        !e.wheel &&
        !r.belt &&
        !r.barrier,
    )
    assert.equal(practiceById('support-' + stage).round, round)
    assert.ok(prize(r, 1, r.cover).y < prize(r, 56, r.cover).y - 300)
    assert.equal(release(s), s)
    for (let j = 0; j < 60; j++) s = step(s)
    assert.equal(openingMove(s), '')
    const q = prize(r, s.ticks, r.cover)
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    act(p, 'drop')
    s = release(chargeGrip(s, 780), () => 0.999)
    for (let k = 0; k < 700 && s.phase !== 'result'; k++) s = step(s)
    assert.equal(s.outcome, 'escape', String(stage))
    assert.equal(s.pick, r.cover)
    report(p, s)
    const saved = restore(JSON.stringify(p)),
      next = mission(saved, true).rig
    assert.equal(saved.road, road)
    assert.equal(remainingLives(saved), start - 1)
    assert.equal(next.cover, undefined)
    assert.equal(next.bonus, r.bonus)
    assert.equal(next.toys[next.bonus], r.toys[r.bonus])
    assert.equal(next.order, 'exact')
  }
})
test('Ghost starts in front once and preserves a landing behind the others', () => {
  for (const [n, m] of [
    [56, 3],
    [70, 2],
  ]) {
    const p = at(n, m),
      s = press(mission(p, true)),
      r = s.rig,
      q = r.slots[r.bonus]
    assert.ok(r.slots.every((b) => b === q || (b.z < q.z && Math.hypot(b.x - q.x, b.z - q.z) > 115)))
    s.live = r.slots.map((b) => ({ ...b }))
    s.live[r.bonus].z = -184
    s.phase = 'result'
    s.outcome = 'miss'
    report(p, s)
    const retry = mission(restore(JSON.stringify(p)), true).rig
    assert.equal(retry.slots[retry.bonus].z, -184)
  }
})
test('Armor is boss-only after halfway, saves partial damage, and unlocks the body without paying twice', () => {
  for (let n = 1; n <= 84; n++) {
    const r = mission(at(n, 4)).rig
    assert.equal(!!r.event.armor, [38, 40, 42].includes(n) || n > 42)
    if (r.event.armor) assert.ok(!r.boxed.some(Boolean), String(n))
    assert.equal(mission(at(n, 3)).rig.event.armor, undefined)
  }
  let p = at(43, 4)
  const road = p.road,
    before = remainingLives(p)
  for (let j = 0; j < 3; j++) {
    let s = press(mission(p, true))
    for (let k = 0; k < 60; k++) s = step(s)
    const r = s.rig,
      b = prize(r, s.ticks, r.bossIndex),
      q = socket(r, b, 0)
    moveClaw(s, q.x - s.cx + [130, 36, 0][j], q.z - s.cz)
    act(p, 'drop')
    s = release(j === 2 ? chargeGrip(s, 780) : s, () => 0.999)
    assert.equal(s.pull.broken, j === 2)
    assert.equal(s.pull.damage > 0, j !== 0)
    const hp = remainingArmor(r.event.armor)
    for (let k = 0; k < 200 && s.phase !== 'result'; k++) s = step(s)
    report(p, s)
    p = restore(JSON.stringify(p))
    assert.equal(remainingLives(p), before - j - 1)
    assert.equal(p.road, road)
    const next = mission(p, true).rig
    assert.equal(remainingArmor(next.event.armor), hp - s.pull.damage)
    assert.equal(!!guarded(next), j !== 2)
  }
})
test('Core access requires warning or freeze', () => {
  const s = press(mission(at(76, 4), true)),
    r = s.rig,
    b = prize(r, 1, r.bossIndex),
    q = socket(r, b, 0)
  moveClaw(s, q.x - s.cx, q.z - s.cz)
  assert.ok(!exposed(s))
  assert.equal(release(s).pull.damage, 0)
  r.event.chill = true
  assert.ok(exposed(s))
  assert.ok(release(chargeGrip(s, 780)).pull.broken)
})

test('Armor mounts follow the same shoulder through center crossings, wall stops and reloads', async () => {
  const { partPose, mountSide } = await import('./claw-armor.ts')
  for (let stage = 43; stage <= 84; stage++) {
    const p = at(stage, 4),
      s = press(mission(p, true)),
      r = s.rig,
      a = r.event.armor
    const base = r.slots[r.bossIndex]
    for (const i of a.hp.keys()) {
      let prev
      for (let x = 95; x <= 706; x += 0.5) {
        const pos = partPose(s, { ...base, x }, i)
        assert.equal(Math.sign(pos.a), mountSide(a, i))
        assert.ok(pos.x >= (r.wide ? 94 : 119) && pos.x <= (r.wide ? 706 : 681))
        if (prev) assert.ok(Math.abs(prev.x - pos.x) <= 0.500001)
        prev = pos
      }
    }
    if (a.hp.length === 1) {
      s.live = r.slots.map((q) => ({ ...q }))
      s.live[r.bossIndex].x = base.x < 405 ? 530 : 280
      s.phase = 'result'
      s.outcome = 'miss'
      report(p, s)
      assert.equal(mission(restore(JSON.stringify(p)), true).rig.event.armor.side, a.side)
    }
  }
})

test('Socket highlights stay anchored through descent and fade continuously after release', async () => {
  const { socketLight, snapAge } = await import('./claw-armor.ts')
  const { blend } = await import('./claw-engine.ts')
  for (const miss of [false, true]) {
    let s = press(mission(at(80, 4), true))
    for (let i = 0; i < 60; i++) s = step(s)
    const r = s.rig
    const q = socket(r, prize(r, s.ticks, r.bossIndex), 0)
    moveClaw(s, q.x - s.cx - (miss ? 100 : 0), q.z - s.cz)
    let last = socketLight(s, 0, false)
    s = release(chargeGrip(s, 780), () => 0.999)
    assert.equal(!!s.pull.damage, !miss)
    assert.deepEqual(socketLight(s, 0, false), last)
    while (s.phase !== 'result') {
      const next = step(s)
      const light = socketLight(next, 0, false)
      assert.ok(Math.abs(light.alpha - last.alpha) < 0.1)
      assert.ok(Math.abs(light.gleam - last.gleam) < 0.1)
      assert.equal(socketLight(next, 0, true).gleam, 0)
      assert.equal(socketLight(next, 0, true).load, 0)
      if (next.pull.age === snapAge) {
        assert.equal(light.load, miss ? 0 : 1)
        assert.equal(blend(s, next, 0.5).pull.age, snapAge - 0.5)
      }
      if (next.pull.age >= snapAge + 12) assert.equal(light.alpha, 0)
      s = next
      last = light
    }
  }
})

test('Resistance shield follows the latch, steps down, and vanishes before the body is catchable', async () => {
  const { barrierState, snapAge } = await import('./claw-armor.ts')
  for (const stage of [43, 80]) {
    const p = at(stage, 4)
    for (let j = 0; j < (stage === 43 ? 1 : 3); j++) {
      let s = press(mission(p, true))
      const r = s.rig
      for (let k = 0; k < 60; k++) s = step(s)
      const before = barrierState(s)
      const q = socket(r, prize(r, s.ticks, r.bossIndex), j)
      moveClaw(s, q.x - s.cx, q.z - s.cz)
      act(p, 'drop')
      s = release(chargeGrip(s, 780), () => 0.999)
      assert.ok(s.pull.broken)
      while (s.phase !== 'result') {
        s = step(s)
        const age = s.pull.age - snapAge,
          bubble = barrierState(s)
        if (age < 0) assert.equal(bubble.left, before.left)
        if (age === 0) {
          assert.equal(bubble.left, before.left - 100)
          assert.equal(bubble.flash, 1)
        }
        if (age === 21 && before.left === 100) assert.equal(bubble, undefined)
      }
      report(p, s)
    }
    assert.equal(barrierState(press(mission(p, true))), undefined)
  }
})

test('Collection rewards survive reload, pay once per 50 and continue after 300', () => {
  const old = at(76, 1)
  delete old.rescues
  delete old.medals
  old.boarded = 99
  const p = restore(JSON.stringify(old))
  assert.equal(p.rescues, 99)
  assert.ok(act(p, 'medal', 1))
  assert.equal(act(p, 'medal', 2), false)
  p.rescues = 100
  const { parts, petTickets } = p
  assert.ok(act(p, 'medal', 2))
  assert.equal(p.parts, parts + 20)
  assert.equal(p.petTickets, petTickets + 1)
  const saved = restore(JSON.stringify(p))
  assert.equal(saved.medals, 2)
  assert.equal(act(saved, 'medal', 2), false)
  saved.rescues = 300
  assert.equal(act(saved, 'medal', 6), false)
  for (let j = 3; j <= 5; j++) assert.ok(act(saved, 'medal', j))
  const tickets = saved.petTickets
  assert.ok(act(saved, 'medal', 6))
  assert.equal(saved.petTickets, tickets + 3)
  assert.equal(act(saved, 'medal', 7), false)
  saved.rescues = 350
  assert.ok(act(saved, 'medal', 7))
})
test('A replayed real rescue counts, a removed enemy and a missed grab do not', () => {
  const p = at(19, 3)
  const r = mission(p).rig
  report(p, { rig: r, pick: r.cover, outcome: 'escape', ticks: 100 })
  assert.equal(p.rescues, 0)
  const next = mission(p).rig
  report(p, { rig: next, pick: next.bonus, outcome: 'miss', ticks: 60 })
  assert.equal(p.rescues, 0)
  p.paidSteps = p.done + 1
  report(p, { rig: next, pick: next.bonus, outcome: 'escape', ticks: 60 })
  assert.equal(p.rescues, 1)
  assert.equal(restore(JSON.stringify(p)).rescues, 1)
})

test('Shared aim grants a smaller universal margin without doubling the box pet', async () => {
  const { aimBonus } = await import('./claw-engine.ts')
  const { companionEffect } = await import('./claw-journey.ts')
  for (const stage of [13, 43, 62, 80]) {
    const p = at(stage, stage === 13 || stage === 62 ? 2 : 4)
    p.stageCards = []
    const plain = mission(p).rig
    p.partner = 6
    const box = mission(p).rig
    const mm = parseInt(companionEffect(p, 6)[1])
    assert.equal(aimBonus(box, true) - aimBonus(plain, true), mm)
    assert.equal(aimBonus(box, false) - aimBonus(plain, false), Math.floor(mm / 2))
    p.partner = 4
    p.stageCards = [7]
    assert.equal(
      aimBonus(mission(p).rig, false) - aimBonus(plain, false),
      4 + Math.round(parseInt(companionEffect(p, 4)[1]) / 10),
    )
  }
})
test('Shared timing stacks by level, leaves boss impacts and opening cues intact', () => {
  const p = at(74, 2)
  p.stageCards = [12]
  assert.equal(mission(p).rig.event.exhibit.slow, 0.75)
  p.partner = 2
  const slow = mission(p).rig.event.exhibit.slow
  assert.ok(slow < 0.75)
  p.crewLevels[2] = 5
  assert.ok(mission(p).rig.event.exhibit.slow < slow)
  p.stageCards = [14]
  assert.equal(mission(p).rig.event.exhibit.slow, 0)
  for (const stage of [11, 55, 80, 84]) {
    const b = at(stage, 4)
    b.stageCards = [12]
    let s = press(mission(b))
    const pattern = attackPattern(stage)
    for (let i = 0; i < pattern.first; i++) s = step(s)
    assert.equal(s.strike.kind, 'warn')
    assert.equal(s.strike.windup, Math.round(pattern.windup * 1.15))
  }
})
test('Shared bumpers overlay several mechanics with playable gaps and a useful cleaner', async () => {
  const { bumperAt, cleanerAvailable } = await import('./claw-journey.ts')
  const kinds = new Set()
  for (let n = 1; n <= 84; n++) {
    assert.equal(bumperAt(n, 3), undefined)
    for (let j = 0; j < 3; j++) {
      const p = at(n, j + 1)
      if (!bumperAt(n, j)) continue
      const practice = mission(p, true)
      assert.ok(practice.balls.length && mission(p).balls.length)
      if (j) assert.ok(cleanerAvailable(p))
      const e = practice.rig.event
      if (e.exhibit || floorAt(n, j)) {
        kinds.add(e.exhibit?.item.id ?? floorAt(n, j))
        let s = press(practice),
          best = 0,
          streak = 0
        for (let k = 0; k < 440; k++) {
          s = step(s)
          const q = prize(s.rig, s.ticks, s.rig.bonus)
          const free = Math.hypot(q.x - s.balls[0].x, q.z - s.balls[0].z) > 54
          streak = free && (!e.exhibit || !behavior(s).blocked) ? streak + 1 : 0
          best = Math.max(best, streak)
        }
        assert.ok(best >= 24, n + '-' + (j + 1) + ' gap ' + best)
      }
      p.stageCards = [4]
      const clean = mission(p, true)
      assert.equal(clean.balls.length, 0)
      assert.equal(clean.rig.event.exhibit?.item.id, e.exhibit?.item.id)
    }
  }
  assert.ok(kinds.size >= 5 && kinds.has('delivery'), [...kinds].join())
  const b = at(80, 4)
  b.offers = [4, 9, 6]
  b.stageCards = [10, 7]
  assert.ok(!restore(JSON.stringify(b)).offers.includes(4))
  assert.ok(!act(b, 'pass', 4))
})

test('V3 support needs charge, even after upgrades, and a failed shove never removes it', async () => {
  const { callStages } = await import('./claw-v3.ts')
  const { liftReading, powerGain } = await import('./claw-engine.ts')
  for (const [stage, round] of callStages) {
    const p = at(stage, round)
    p.motor = motorMax
    let s = press(mission(p, true))
    for (let j = 0; j < 60; j++) s = step(s)
    const r = s.rig,
      i = r.cover
    const gap = liftReading(r, i).needed
    assert.ok(gap > 30 && gap <= powerGain)
    assert.equal(liftReading(chargeGrip(s, 780).rig, i).needed, 0)
    if (r.ultraReady) assert.equal(liftReading(chargeGrip(s, 1070).rig, i).needed, 0)
    const q = prize(r, s.ticks, i)
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    act(p, 'drop')
    s = release(s, () => 0.999)
    assert.ok(s.overloaded)
    for (let k = 0; k < 700 && s.phase !== 'result'; k++) s = step(s)
    assert.notEqual(s.outcome, 'escape', String(stage))
    if (s.live) s.live[i].x = s.live[r.bonus].x + 125
    report(p, s)
    assert.equal(p.run.supportCleared, false)
    assert.equal(mission(restore(JSON.stringify(p)), true).rig.reinforcement, true)
  }
})

test('V3 manuscript matches every live crown, and story unlocks depend on clears and owned letters', async () => {
  const { readFileSync } = await import('node:fs')
  const { voices, journal, letters, passenger } = await import('./claw-story.ts')
  const lines = readFileSync('claw-v3-story.md', 'utf8')
    .split('\n')
    .filter((x) => /^\| \d+ /.test(x))
  assert.equal(lines.length, routeLength)
  assert.equal(voices.length, routeLength)
  assert.equal(letters.length, regions.length)
  const p = fresh()
  for (const { first, last, area } of regions) {
    p.contract = first - 1
    assert.equal(journal(p, area).count, 0)
    p.letters[area] = 0
    for (let n = first; n <= last; n++) {
      const boss = royalToy(n)
      assert.equal(lines[n - 1].split('|')[2].trim(), names[boss])
      assert.equal(passenger(p, boss).scene, 0)
      assert.equal(journal(p, area).postscript, '')
      p.contract++
      assert.equal(passenger(p, boss).scene, n)
      assert.equal(journal(p, area).count, n - first + 1)
    }
    assert.ok(journal(p, area).postscript)
    p.letters[area] = -1
    assert.equal(journal(p, area).postscript, '')
  }
})

test('V3 retires every turntable and keeps cabinet rotation independent of the prizes', async () => {
  const { cabinetPose } = await import('./claw-motion.ts')
  const { cabinetLabel } = await import('./claw-journey.ts')
  const { encounterName, trials } = await import('./claw-v2.ts')
  assert.ok(!trials.includes('wheel'))
  for (const id of ['wheel', 'wheelbox', 'cartons', 'double']) assert.equal(practiceById(id), undefined)
  for (let tab = 0; tab < shelves.length; tab++)
    for (const item of entriesFor(tab, true))
      assert.doesNotMatch(item.title + item.hint, /회전판|이중 회전/)
  for (let stage = 1; stage <= 84; stage++)
    for (let round = 1; round <= 4; round++) {
      const p = at(stage, round),
        s = press(mission(p, true)),
        r = s.rig
      assert.ok(!r.event.wheel && !r.event.ring && r.event.motion !== 'double')
      assert.doesNotMatch(cabinetLabel(p) + encounterName(stage), /회전판|이중 회전/)
      if ([51, 54, 112, 413].includes(stage * 10 + round)) assert.equal(r.event.motion, undefined)
      if (round !== 2 || ![15, 31, 40, 51, 61, 69, 71, 83].includes(stage)) continue
      if (stage === 71) assert.equal(r.barrier, 0)
      if (stage === 83) assert.ok(r.barrier)
      const pose = cabinetPose({ ...s, ticks: 240 })
      assert.ok(Math.abs(pose.yaw) > 0.1)
      for (const i of r.toys.keys()) {
        const a = prize(r, 0, i),
          b = prize(r, 240, i)
        assert.equal(a.x, b.x)
        assert.equal(a.z, b.z)
      }
    }
})
test('Former wheel rounds preserve the physical landing on retry', () => {
  for (const key of [51, 54, 112, 413, 712, 832]) {
    const p = at(Math.floor(key / 10), key % 10)
    let s = press(mission(p, true))
    const r = s.rig
    for (let t = 0; t < 120; t++) s = step(s)
    const pos = prize(r, s.ticks, r.bonus)
    moveClaw(s, pos.x - s.cx, pos.z - s.cz)
    act(p, 'drop')
    s = release(s, () => 0)
    for (let t = 0; t < 600 && s.phase !== 'result'; t++) s = step(s)
    assert.equal(s.phase, 'result')
    assert.notEqual(s.outcome, 'escape', String(key))
    report(p, s)
    const retry = mission(restore(JSON.stringify(p)), true).rig
    assert.equal(retry.bonus, r.bonus)
    for (const [i, q] of s.live.entries()) {
      assert.deepEqual(prize(retry, 0, i), q)
      for (const t of [1, 12, 32, 90, 280]) {
        const a = prize(retry, t, i),
          b = prize(retry, t - 1, i)
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) < 7)
      }
    }
  }
})
test('Each clone lane can be real across all six stages. Decoys pop on lift, return to nearby plush and never score', async () => {
  const { wolfHint } = await import('./claw-v2.ts')
  const { objectiveSlot } = await import('./claw-engine.ts')
  for (const stage of [6, 21, 32, 49, 63, 81])
    for (const lane of [0, 1, 2]) {
      let p = at(stage, stage === 6 ? 4 : 3)
      const start = p.road
      p.run.wolfLane = lane
      for (let n = 0; n <= 2; n++) {
        let s = press(mission(p, true))
        const r = s.rig,
          e = r.event,
          i = e.shadows[0] ?? r.bonus
        assert.equal(e.shadows.length, 2 - n)
        assert.equal(r.toys[r.bonus], royalToy(stage))
        assert.equal(r.toys.filter((t) => t === royalToy(stage)).length, 3 - n)
        assert.equal(objectiveSlot(r), n < 2 ? undefined : r.bonus)
        assert.equal(r.barrier, 0)
        if (!n) assert.equal(r.slots[r.bonus].x, 210 + lane * 177)
        for (const decoy of e.shadows) {
          assert.equal(bossScale(r, decoy), bossScale(r, r.bonus))
          assert.equal(r.weights[decoy], r.weights[r.bonus])
          assert.equal(r.boxed[decoy], false)
        }
        assert.doesNotMatch(wolfHint(e), /금빛|발 아래|그림자/)
        assert.equal(r.weights[i], r.weights[r.bonus])
        for (let j = 0; j < 60; j++) s = step(s)
        const q = prize(r, s.ticks, i)
        moveClaw(s, q.x - s.cx, q.z - s.cz)
        assert.equal(s.hit.kind, 'deep')
        act(p, 'drop')
        s = release(s, () => 0.999)
        let popped = 0
        for (let j = 0; j < 650 && s.phase !== 'result'; j++) {
          s = step(s)
          if (s.decoyPop && s.phase === 'fall') popped++
        }
        report(p, s)
        p = restore(JSON.stringify(p))
        if (n < 2) {
          assert.ok(popped >= 45)
          assert.equal(s.outcome, 'miss')
          assert.equal(p.road, start)
          assert.equal(remainingLives(p), 2 - n)
          assert.notEqual(r.toys[s.decoyPop.copy], r.toys[r.bonus])
          assert.equal(mission(p, true).rig.toys[i], r.toys[s.decoyPop.copy])
        } else {
          assert.equal(s.outcome, 'escape')
          assert.equal(p.road, start + 1)
        }
      }
    }
})

test('Overhead uses every settled pose, even former covers, without leaking unused fixture slots', async () => {
  const { overheadPile } = await import('./claw-art.ts')
  for (let stage = 1; stage <= 84; stage++)
    for (let round = 1; round <= 4; round++) {
      const p = at(stage, round)
      const s = press(mission(p, true)),
        r = s.rig
      const item = r.event.exhibit?.item
      if (fixture(item?.id)) {
        assert.equal(overheadPile(s).length, 0)
        if (item.id === 'cliff')
          assert.doesNotMatch(item.tip + item.goal + exhibitHint(s), /왼쪽|노란 원/)
        continue
      }
      const slots = overheadPile(s)
      assert.equal(new Set(slots.map((a) => a.i)).size, r.toys.length)
      for (const { p: q, i, opacity } of slots) {
        assert.ok(opacity > 0)
        assert.ok([q.x, q.y, q.z].every(Number.isFinite))
        assert.deepEqual(q, prize(r, s.ticks, i))
      }
    }
})
