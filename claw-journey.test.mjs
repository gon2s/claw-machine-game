import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { arcade } from './claw-server.mjs'
import { jawSpan } from './claw-physics.ts'
import {
  aimBonus,
  press,
  step,
  release,
  ready,
  prize,
  moveClaw,
  aim,
  obstacles,
  slipRisk,
} from './claw-engine.ts'
import {
  mission,
  stageExtra,
  motorMax,
  motorCost,
  report,
  fresh,
  valid,
  custom,
  act,
  rate,
  settle,
  restore,
  switchTrip,
} from './claw-journey.ts'

function solve(s, choice = undefined) {
  s = press(s)
  for (let i = 0; i < 500; i++) {
    s = step(s)
    if (s.rig?.toys.length) {
      const q = prize(s.rig, s.ticks, choice ?? s.rig.target ?? 0)
      moveClaw(s, q.x - s.cx, q.z - s.cz)
      if (s.ticks < 35) continue
    }
    if (s.hit.kind === 'deep') return s
  }
  throw Error('unreachable ' + JSON.stringify(s.rig))
}
test('aim bonus matches the actual jaw span and only signals on a corrected grip', () => {
  assert.deepEqual(
    [jawSpan(false, false), jawSpan(false, true), jawSpan(true, false), jawSpan(true, true)],
    [137, 176, 192, 213],
  )
  const play = (stageCards) =>
    mission({ ...fresh(), contract: 7, road: 29, done: 1, coached: true, motor: 4, stageCards })
  const base = play([]).rig
  for (const [id, toy, box] of [
    [9, 16, 24],
    [1, 12, 12],
    [11, 6, 6],
    [0, 18, 18],
  ]) {
    const game = play([id])
    const r = game.rig
    assert.equal(aimBonus(r, false) - aimBonus(base, false), toy)
    assert.equal(aimBonus(r, true) - aimBonus(base, true), box)
    assert.equal(r.kit.magneticCard, id === 1)
    assert.equal(r.kit.pad, id === 11)
    const s = solve(game, r.bonus)
    assert.equal(release(s, () => 0.999).assistedBy, undefined)
    moveClaw(s, s.p.x - s.cx + (s.cx < 400 ? 1 : -1) * (s.aimRadius - 3), s.pz - s.cz)
    assert.equal(s.hit.kind, 'deep')
    assert.equal(s.assistedBy, undefined)
    assert.ok(release(s, () => 0.999).assistedBy > 0)
    const without = aim({ ...s, rig: base }, base)
    assert.notEqual(without.hit.kind, 'deep')
  }
})
function finish(s, luck = 0.999) {
  s = release(s, () => luck)
  for (let i = 0; i < 480 && s.phase !== 'result'; i++) s = step(s)
  return s
}
test('every legal machine has a winning timing and identical fixed trajectory across themes', () => {
  let checked = 0
  for (let i = 0; i < 8; i++)
    for (let speed = 0; speed < 4; speed++)
      for (let belt = 0; belt < 3; belt++)
        for (let gate = 0; gate < 3; gate++)
          for (let pos = 0; pos < 3; pos++) {
            const code = [i, speed, belt, gate, pos, 0].join('')
            assert.ok(valid(code))
            const s = solve(ready(0, custom(code)))
            assert.equal(finish(s).outcome, 'escape')
            for (const theme of [0, 1, 2]) {
              const r = custom(code.slice(0, 5) + theme)
              assert.deepEqual({ ...r, district: 0 }, s.rig)
              checked++
            }
          }
  assert.equal(checked, 2592)
  assert.equal(valid('999999'), false)
})
// Route walkers spend actual earnings on permanent upgrades.
function upgradeForLateStages(p) {
  if (p.contract === 3 && !p.done) {
    while (p.motor < 2) assert.ok(act(p, 'motor'))
  }
  if (p.contract >= 8) {
    // Spend only what the campaign has earned. Exchange coins when short.
    while (p.motor < motorMax) {
      const needed = Math.ceil((motorCost(p) - p.parts) / 2)
      if (needed > 0 && p.coins < 30 * needed) break
      for (let i = 0; i < needed; i++) assert.ok(act(p, 'exchange'))
      assert.ok(act(p, 'motor'))
    }
  }
  if (p.contract === 7 && !p.done && !p.spent) {
    for (const i of [0, 1]) if (!p.levels[i]) assert.ok(act(p, 'upgrade', i))
    while (p.motor < 3) assert.ok(act(p, 'motor'))
    if (p.partner !== 3 && p.pets[3]) assert.ok(act(p, 'partner', 3))
  }
}
test('old and new control preferences can complete the entire line; crew, gear and progress persist', () => {
  for (const direct of [false, true]) {
    let p = fresh()
    p.direct = direct
    for (let n = 0; n < 610 && !p.loops; n++) {
      upgradeForLateStages(p)
      const m = mission(p)
      const choice = m.rig.order ? m.rig.bonus : (m.rig.bossIndex ?? (n <= 7 ? 5 : n % 5))
      const s = finish(solve(m, choice))
      assert.equal(s.outcome, 'escape', [n, p.contract, p.done, s.failure, s.pick].join(' '))
      if (direct) assert.ok(s.rig.toys.length)
      report(p, s)
      if (p.road === 12 && !p.levels[0]) assert.ok(act(p, 'upgrade', 0))
      if (p.road === 20 && p.partner < 0) assert.ok(act(p, 'partner', 0))
      if (p.road === 52) assert.ok(act(p, 'evolve', 0))
      if (n === 30) p = restore(JSON.stringify(p))
    }
    assert.equal(p.loops, 1)
    assert.equal(p.contract, 99)
    assert.equal(p.boarded, 396 + 7 + 3 * 2 + 2 * 3)
    assert.equal(p.crew.filter(Boolean).length, 99)
  }
})
test('offline income is capped, can only be collected once and grows with staff and a verified cabinet', () => {
  const p = fresh()
  assert.equal(act(p, 'car', 0), false)
  p.road = 88
  p.crew[0] = 2
  assert.ok(act(p, 'car', 0))
  const initial = rate(p)
  assert.equal(act(p, 'install'), false)
  switchTrip(p, 'test')
  report(p, finish(solve(mission(p))))
  assert.ok(act(p, 'install'))
  assert.ok(act(p, 'staff', 0))
  assert.ok(rate(p) > initial)
  const value = rate(p)
  settle(p, p.last + 86400000)
  assert.equal(p.bank, value * 120)
  const cash = p.coins
  assert.ok(act(p, 'collect'))
  assert.equal(p.coins, cash + 120 * value)
  assert.equal(act(p, 'collect'), false)
})
test('tower rewards, card draft, tenth floor, shield consumption and defeat', () => {
  const p = fresh()
  p.road = 102
  switchTrip(p, 'tower')
  for (let n = 0; n < 10; n++) {
    const m = mission(p)
    if (n === 9) assert.equal(m.rig.bonus, 2)
    report(p, finish(solve(m)), () => 0.999)
    assert.equal(new Set(p.cards).size, 3)
    assert.ok(act(p, 'card', n === 9 ? 7 : 5))
  }
  assert.equal(p.record, 10)
  const fail = () => report(p, finish(press(mission(p))))
  fail()
  assert.equal(p.shields, 0)
  assert.equal(p.trip, 'tower')
  fail()
  assert.equal(p.trip, 'road')
  switchTrip(p, 'tower')
  assert.equal(p.floor, 1)
  assert.equal(p.buffs[5], 0)
})
test('local arcade verifies wins, rejects duplicate codes and records attempts without accepting client outcome', async (t) => {
  const server = arcade(':memory:')
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port
  const post = (v) =>
    fetch(url + '/machines', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(v),
    })
  const code = '301111',
    solved = solve(ready(0, custom(code))),
    ticks = solved.ticks
  const body = { action: 'publish', name: '실험 기계', code, ticks, x: solved.cx, z: solved.cz }
  assert.equal((await post({ ...body, ticks: 1 })).status, 400)
  assert.equal((await post({ ...body, z: 30 })).status, 400)
  assert.equal((await post(body)).status, 200)
  assert.equal((await post(body)).status, 409)
  const r = await post({ action: 'play', code, ticks: 1, x: 340, z: -48, win: true })
  const [first] = await r.json()
  assert.equal(first.plays, 2)
  assert.equal(first.wins, 1)
  assert.equal((await fetch(url + '/claw-machines.sqlite')).status, 404)
})

test('requested deliveries grant extras, off-duty income survives a slower crew and local progress survives 1000 rounds', async () => {
  const p = fresh()
  p.direct = true
  p.road = 4
  const { requested } = await import('./claw-journey.ts')
  let filled = 0
  for (let i = 0; i < 1000; i++) {
    upgradeForLateStages(p)
    for (let layer = 0; layer < 3 && mission(p).rig.cover !== undefined; layer++) {
      const top = mission(p)
      report(p, finish(solve(top, top.rig.cover)))
    }
    const m = mission(p),
      j = requested(p, m)
    const s = solve(m, j < 0 ? (m.rig.order ? m.rig.bonus : (m.rig.bossIndex ?? 0)) : j)
    assert.ok(s.ticks < 500, 'unreachable passenger order at ' + p.road)
    const resolved = finish(s)
    assert.equal(resolved.outcome, 'escape', [p.contract, p.done, resolved.failure].join(' '))
    if (s.pick === j) filled++
    report(p, resolved)
  }
  assert.ok(filled > 500)
  assert.equal(p.deliveries, filled)
  assert.equal(restore(JSON.stringify(p)).road, 1004)
  act(p, 'car', 0)
  act(p, 'staff', 0)
  settle(p, p.last + 7200000)
  const accrued = p.bank
  act(p, 'partner', 0)
  settle(p, p.last + 60000)
  assert.equal(p.bank, accrued)
})
test('level gates enforce prerequisites and retain legacy unlocks', async () => {
  const { available, progress, ranks } = await import('./claw-journey.ts')
  const p = fresh()
  p.parts = 200
  p.coins = 2000
  p.crew[0] = 2
  assert.equal(act(p, 'upgrade', 0), false)
  assert.equal(act(p, 'partner', 0), false)
  assert.equal(act(p, 'evolve', 0), false)
  assert.equal(switchTrip(p, 'tower'), false)
  assert.equal(switchTrip(p, 'test'), false)
  for (const [i, r] of ranks.entries()) {
    if (i === 0) continue
    p.road = r.wins - 1
    assert.equal(available(p, r.key), false)
    assert.equal(progress(p).remaining, 1)
    p.road++
    assert.equal(available(p, r.key), true)
    assert.equal(progress(p).level, i + 1)
  }
  const legacy = restore(JSON.stringify({ ...p, version: 1, road: 9 }))
  assert.equal(legacy.version, 2)
  assert.equal(legacy.road, 9)
  assert.equal(legacy.coins, 2000)
  assert.ok(available(legacy, 'tower'))
  assert.ok(available(legacy, 'train'))
  assert.ok(available(restore(JSON.stringify(legacy)), 'test'))
})
test('14 slots respect upper layers throughout a 396-win run including moving barriers and orders', () => {
  const p = fresh()
  p.direct = true
  for (let n = 0; n < 396; n++) {
    upgradeForLateStages(p)
    for (let layer = 0; layer < 3; layer++) {
      const top = mission(p)
      if (top.rig.cover === undefined) break
      const aimed = solve(top, top.rig.bossIndex)
      assert.equal(aimed.pick, top.rig.cover)
      report(p, finish(aimed))
    }
    const m = mission(p)
    assert.equal(m.rig.toys.length, 14)
    for (let j = 0; j < 14; j++) {
      let s = press(m)
      for (let t = 0; t < 240; t++) {
        s = step(s)
        const q = prize(s.rig, s.ticks, j)
        moveClaw(s, q.x - s.cx, q.z - s.cz)
        if (s.hit.kind === 'deep' && s.pick === j) break
      }
      if (m.rig.buried?.includes(j)) {
        assert.notEqual(s.pick, j)
        assert.ok(!m.rig.buried.includes(s.pick))
      } else {
        assert.equal(s.pick, j, 'slot ' + j + ' at win ' + n + ': ' + JSON.stringify(m.rig))
        assert.equal(s.hit.kind, 'deep', 'win ' + n + ' slot ' + j)
      }
    }
    report(p, finish(solve(m, m.rig.bonus)))
  }
  assert.equal(p.road, 396)
})
test('a bumper rolls on impact, depth distinguishes prizes and a good aim can slip on the trip out', () => {
  const p = fresh()
  p.direct = true
  p.road = 2
  p.coached = true
  const m = mission(p)
  const withBalls = mission({ ...fresh(), contract: 9, road: 36 })
  const v = press(withBalls)
  const bar = obstacles(withBalls.rig, 0)[0]
  moveClaw(v, bar.x - v.cx, bar.z - v.cz)
  assert.equal(v.jam, true)
  const impact = finish(v)
  assert.equal(impact.outcome, 'miss')
  assert.equal(impact.failure, 'jam')
  assert.ok(Math.hypot(impact.balls[0].x - bar.x, impact.balls[0].z - bar.z) > 4)
  const aimed = solve(m, 2)
  assert.equal(aimed.hit.kind, 'deep')
  const wrong = aim({ ...aimed, cz: -48 }, m.rig)
  assert.notEqual(wrong.pick, 2)
  assert.notEqual(wrong.hit.kind, 'deep')
  const before = mission(p).rig
  let s = release(aimed, () => 0.001)
  const phases = new Set()
  for (let n = 0; n < 480 && s.phase !== 'result'; n++) {
    phases.add(s.phase)
    s = step(s)
  }
  assert.ok(phases.has('carry'))
  assert.ok(phases.has('fall'))
  assert.equal(s.outcome, 'drop')
  report(p, s)
  assert.equal(p.road, 2)
  assert.equal(
    p.crew.reduce((a, b) => a + b),
    0,
  )
  const retry = mission(restore(JSON.stringify(p)))
  assert.equal(retry.rig.toys[s.pick], before.toys[s.pick])
  assert.equal(retry.rig.slots[s.pick].x, s.p.x)
  assert.equal(retry.rig.slots[s.pick].z, s.pz)
  assert.notEqual(s.p.x, before.slots[s.pick].x)
  const won = finish(solve(retry, 2))
  report(p, won)
  const next = mission(p)
  assert.deepEqual(
    next.rig.toys.filter((_, i) => i !== 2),
    before.toys.filter((_, i) => i !== 2),
  )
  assert.notEqual(next.rig.toys[2], before.toys[2])
  assert.equal(p.crew[before.toys[2]], 1)
})
test('only the first rescue protects centre grabs, later retries retain slip risk', () => {
  const p = fresh()
  p.direct = true
  for (const [road, losses] of [
    [0, 0],
    [1, 0],
    [4, 2],
  ]) {
    p.road = road
    p.losses = losses
    p.coached = road > 0
    const s = solve(mission(p), 0)
    assert.equal(finish(s, 0).outcome, road === 0 ? 'escape' : 'drop')
    moveClaw(s, 32, 0)
    assert.equal(s.hit.kind, 'shallow')
    assert.equal(finish(s).outcome, 'drop')
  }
})

test('three jaws make contact and lift through two distinct rail movements, disturbing the pile', () => {
  const p = fresh()
  p.direct = true
  const readyState = solve(mission(p), 2)
  let s = release(readyState, () => 0.999)
  let x = false,
    z = false,
    carried = false
  for (let n = 0; n < 480 && s.phase !== 'result'; n++) {
    const before = s
    s = step(s)
    assert.equal(s.claws.length, 3)
    if (s.phase === 'carry') {
      assert.ok(s.contacts >= 2)
      assert.ok(s.p.y < 680)
      carried = true
      if (s.cx !== before.cx) {
        assert.equal(z, false)
        x = true
      }
      if (s.cz !== before.cz) {
        assert.equal(x, true)
        assert.equal(s.cx, 652)
        z = true
      }
    }
  }
  assert.ok(x && z && carried)
  assert.equal(s.outcome, 'escape')
  assert.ok(
    s.live.some(
      (v, i) => i !== s.pick && Math.hypot(v.x - s.rig.slots[i].x, v.z - s.rig.slots[i].z) > 1,
    ),
  )
})
test('three marked rescues start three double payouts, saved across reload and unaffected by misses', () => {
  let p = { ...fresh(), contract: 1, road: 4, coached: true }
  p.direct = true
  for (let i = 1; i <= 3; i++) {
    const m = mission(p)
    report(p, finish(solve(m, m.rig.bonus)))
    assert.equal(p.stars, i % 3)
  }
  p = restore(JSON.stringify(p))
  assert.equal(p.fever, 3)
  const m = press(mission(p))
  moveClaw(m, -500, 500)
  report(p, finish(m))
  assert.equal(p.fever, 3)
  for (let i = 0; i < 3; i++) {
    const twin = structuredClone(p)
    twin.fever = 0
    const m = mission(p),
      before = p.coins
    assert.ok(m.rig.gold)
    assert.equal(m.rig.assisted, mission(twin).rig.assisted)
    const s = finish(solve(m, m.rig.bonus))
    report(p, s)
    report(twin, s)
    assert.equal(p.coins - before, 2 * (twin.coins - before))
    assert.equal(p.fever, 2 - i)
  }
  assert.equal(mission(p).rig.gold, false)
})
test('motor, fixed stage weight and time-limited boost change the real slip roll', async () => {
  const { loadLimit, motorCost, weight } = await import('./claw-journey.ts')
  const { slipRisk } = await import('./claw-engine.ts')
  let p = fresh()
  p.direct = true
  p.parts = 4
  assert.equal(act(p, 'motor'), false)
  p.road = 12
  p.contract = 3
  p.coached = true
  const a = solve(mission(p), 2),
    heavy = slipRisk(a)
  assert.equal(a.rig.weights[2], weight(4, a.rig.toys[2]) + stageExtra(p) + 8)
  assert.ok(a.rig.weights[2] > loadLimit(p))
  assert.equal(act(p, 'motor'), true)
  assert.equal(p.parts, 0)
  assert.equal(act(p, 'motor'), false)
  const b = solve(mission(p), 2)
  assert.ok(slipRisk(b) < heavy)
  const roll = (heavy + slipRisk(b)) / 2
  assert.ok(release(a, () => roll).slip)
  assert.equal(release(b, () => roll).slip, undefined)
  p.done = 1
  p.offers = [6, 2, 4]
  assert.equal(act(p, 'pass', 1), false)
  assert.ok(act(p, 'pass', 6))
  assert.equal(loadLimit(p), 430)
  assert.equal(act(p, 'pass', 2), false)
  p = restore(JSON.stringify(p))
  assert.equal(loadLimit(p), 430)
  p.parts = 9999
  while (p.motor < motorMax) assert.ok(act(p, 'motor'))
  assert.equal(motorCost(p), Infinity)
  assert.equal(act(p, 'motor'), false)
})
test('a passenger unlocks a station letter once, awards a choice and does not consume tickets on misses', () => {
  let p = fresh()
  p.direct = true
  const grab = () => {
    const m = mission(p)
    report(p, finish(solve(m, m.rig.bonus)), () => 0.999)
  }
  grab()
  assert.equal(p.boarded, 1)
  assert.equal(p.letters[0], 2)
  assert.deepEqual(p.offers, [])
  for (let i = 0; i < 4; i++) grab()
  assert.deepEqual(p.offers, [10, 1, 7])
  assert.equal(act(p, 'redraw'), false)
  p = restore(JSON.stringify(p))
  assert.equal(act(p, 'pass', 1), true)
  assert.equal(mission(p).rig.magnet, 12)
  assert.equal(mission(p).balls.length, 0)
  report(p, finish(press(mission(p))))
  assert.equal(p.stageCards.length, 1)
  assert.equal(p.boarded, 5)
  for (let i = 0; i < 3; i++) grab()
  assert.equal(p.letters.filter((i) => i >= 0).length, 1)
  assert.deepEqual(p.stageCards, [])
  assert.equal(p.offers.length, 0)
  assert.equal(p.contract, 2)
  assert.equal(mission(p).balls.length, 0)
  grab()
  assert.equal(new Set(p.offers).size, 3)
  p.road = 68
  assert.ok(act(p, 'car', 0))
  assert.equal(rate(p), 3 + p.letters.filter((v) => v >= 0).length)
})

test('pass effects apply to road rescues only and older journeys keep progress', async () => {
  const raw = fresh()
  raw.road = 36
  raw.contract = 1
  delete raw.progression
  raw.direct = true
  for (const prop of ['motor', 'boarded', 'lastToy', 'letters', 'pass', 'rides', 'offers'])
    delete raw[prop]
  const base = restore(JSON.stringify(raw))
  assert.equal(base.road, 36)
  assert.equal(base.motor, 0)
  assert.equal(base.offers.length, 0)
  const selected = (i) => {
    const p = structuredClone(base)
    p.done = 1
    p.offers = [i, 4, 6]
    assert.ok(act(p, 'pass', i))
    return p
  }
  const equipped = selected(0)
  assert.ok(mission(equipped).rig.safety)
  assert.equal(mission(selected(1)).rig.magnet, 12)
  assert.ok(switchTrip(equipped, 'visit', '121010'))
  report(equipped, finish(solve(mission(equipped))))
  assert.deepEqual(equipped.stageCards, [0])
  const legacy = (id) => restore(JSON.stringify({ ...base, done: 1, stageCards: [id] }))
  const coins = legacy(2),
    parts = selected(3),
    stars = legacy(5)
  const m = mission(base)
  const s = finish(solve(m, m.rig.bonus))
  for (const p of [base, coins, parts, stars]) report(p, s)
  assert.equal(coins.coins, base.coins + 20)
  assert.equal(parts.parts, base.parts + 3)
  assert.equal(stars.stars, 2)
  assert.deepEqual(coins.stageCards, [2])
})
test('only a crowned rescue clears the fourth step, with two optional assists that survive a reload', () => {
  let p = fresh()
  p.direct = true
  p.done = 3
  p.road = 3
  p.stageCards = [6]
  const first = mission(p)
  const crown = first.rig.bossIndex
  assert.equal(crown, first.rig.bonus)
  const initial = first.rig.weights[crown]
  const other = crown === 0 ? 1 : 0
  for (let i = 1; i <= 2; i++) {
    const s = finish(solve(mission(p), other))
    assert.equal(s.outcome, 'escape')
    report(p, s)
    p = restore(JSON.stringify(p))
    assert.deepEqual([p.contract, p.done, p.road, p.stageCards.length], [0, 3, 3, 1])
    assert.equal(mission(p).rig.weights[crown], initial)
    assert.equal(mission(p).rig.bossIndex, crown)
  }
  const blocked = press(mission(p)),
    q = prize(blocked.rig, 0, other)
  moveClaw(blocked, q.x - blocked.cx, q.z - blocked.cz)
  assert.equal(blocked.hit.kind, 'miss')
  const boss = finish(solve(mission(p), crown))
  assert.equal(boss.outcome, 'escape')
  report(p, boss)
  assert.deepEqual([p.contract, p.done, p.road, p.stageCards.length, p.support], [1, 0, 4, 0, 0])
  assert.equal(mission(p).rig.bossIndex, undefined)
})
test('boss retries preserve the pass and progress, while a direct grab finishes without assists', () => {
  const p = fresh()
  p.direct = true
  p.done = 3
  p.road = 3
  p.stageCards = [2]
  const m = mission(p)
  assert.ok(Number.isInteger(m.rig.bossIndex))
  const v = press(m)
  moveClaw(v, -500, 500)
  report(p, finish(v))
  assert.deepEqual([p.done, p.road, p.stageCards.length, p.support], [3, 3, 1, 0])
  report(p, finish(solve(mission(p), m.rig.bossIndex)))
  assert.deepEqual([p.done, p.contract, p.stageCards, p.support], [0, 1, [], 0])
  assert.ok(p.coins >= 62)
})
test('stage load increases across the first four stops and the next stage raises its baseline', () => {
  const p = fresh()
  p.direct = true
  for (let i = 0; i < 8; i++) {
    p.contract = Math.floor(i / 4)
    p.done = i % 4
    p.road = i
    const m = mission(p)
    assert.equal(m.rig.bossIndex !== undefined, i % 4 === 3)
    if (i % 4 === 0 && i) assert.ok(m.rig.weights[0] > 240)
    if (i % 4 > 0) {
      const prev = mission({ ...p, done: p.done - 1, road: p.road - 1 })
      assert.ok(m.rig.weights[0] > prev.rig.weights[0])
      assert.ok(m.rig.difficulty > prev.rig.difficulty)
    }
  }
})

test('the second boss pays a stage challenge once, the next machine changes scenery and the player can redraw cards', () => {
  const p = fresh()
  p.direct = true
  const start = mission(p)
  let m
  for (let i = 0; i < 4; i++) {
    m = mission(p)
    const v = finish(solve(m, m.rig.bonus))
    report(p, v, () => 0.23)
  }
  assert.equal(p.redraws, 0)
  m = mission(p)
  assert.notEqual(start.rig.theme.sky, m.rig.theme.sky)
  assert.notEqual(start.rig.theme.shell, m.rig.theme.shell)
  report(p, finish(solve(m, 2)), () => 0.2)
  assert.ok(!act(p, 'redraw'))
  assert.ok(act(p, 'pass', 1))
  for (let i = 0; i < 3; i++) {
    m = mission(p)
    report(p, finish(solve(m, m.rig.bonus)))
  }
  assert.equal(p.redraws, 1)
  m = mission(p)
  report(p, finish(solve(m, m.rig.bonus)))
  const before = p.offers.slice()
  assert.ok(act(p, 'redraw'))
  assert.equal(p.redraws, 1)
  const afterFree = p.offers.slice()
  assert.ok(afterFree.every((id) => !before.includes(id)))
  assert.ok(act(p, 'ticket'))
  assert.equal(p.redraws, 0)
  // A second replacement may bring back the original hand. The immediately
  // previous three cards must always be gone on this first choice.
  assert.ok(p.offers.every((id) => !afterFree.includes(id)))
  assert.equal(new Set(p.offers).size, 3)
  assert.equal(act(p, 'ticket'), false)
  assert.ok(act(p, 'pass', p.offers[0]))
  assert.equal(p.stageCards.length, 1)
})
test('daily rewards require active play, survive reloads and cannot be claimed twice', () => {
  let p = fresh()
  p.dailyMs = 299999
  assert.equal(act(p, 'milestone', 0), false)
  p.dailyMs = 300000
  const parts = p.parts
  assert.ok(act(p, 'milestone', 0))
  assert.ok(p.parts > parts)
  p = restore(JSON.stringify(p))
  assert.equal(act(p, 'milestone', 0), false)
  assert.equal(act(p, 'paint', 2), false)
  p.dailyMs = 900000
  assert.ok(act(p, 'milestone', 2))
  assert.ok(act(p, 'paint', 2))
  p.direct = true
  assert.equal(mission(p).rig.paint, 2)
  p.road = 70
  switchTrip(p, 'visit', '121010')
  assert.equal(mission(p).rig.paint, undefined)
})
test('each step starts with three hearts, each launch costs one and the last heart can win', async () => {
  const { remainingLives } = await import('./claw-journey.ts')
  for (const contract of [0, 1, 2, 5, 7, 8]) {
    let p = { ...fresh(), contract, road: 4 * contract, motor: 5, coached: true }
    assert.equal(remainingLives(p), 3)
    p.heartsSpent = 2
    assert.ok(act(p, 'drop'))
    assert.equal(remainingLives(p), 0)
    const m = mission(p)
    report(p, finish(solve(m, m.rig.bonus)))
    assert.equal(remainingLives(p), 3)
    p.offers = [8, 4, 6]
    assert.ok(act(p, 'pass', 8))
    assert.equal(remainingLives(p), 4)
    for (const left of [3, 2, 1, 0]) {
      assert.ok(act(p, 'drop'))
      report(p, { ...mission(p), pick: -1, outcome: 'miss' })
      p = restore(JSON.stringify(p))
      assert.equal(remainingLives(p), left)
    }
    assert.equal(act(p, 'drop'), false)
    assert.ok(act(p, 'restart'))
    assert.deepEqual(
      [p.done, p.contract, p.motor, remainingLives(p), p.stageCards],
      [0, contract, 5, 3, []],
    )
  }
})
test('suspended bumpers keep a continuous sweep even as a prize crosses the cabinet center', () => {
  for (let contract = 9; contract < 99; contract++) {
    for (const done of [2, 3]) {
      let s = press(mission({ ...fresh(), contract, done, road: 4 * contract + done }))
      const r = s.rig
      const slot = r.cover ?? r.bonus
      r.slots[slot].x = 400
      aim(s, r)
      for (let i = 0; i < 240; i++) {
        const a = s.balls[0]
        s = step(s)
        const b = s.balls[0]
        assert.ok(
          Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 16,
          [contract, done, i, b.x - a.x].join(' '),
        )
      }
    }
  }
})
test('regional upgrades persist, change the actual grip, and stay out of ranked machines', async () => {
  const { slipRisk } = await import('./claw-engine.ts')
  const p = fresh()
  p.direct = true
  p.road = 8
  p.contract = 2
  assert.equal(mission(p).rig.magnet, 4)
  p.contract = 8
  p.road = 32
  p.motor = 8
  const s = solve(mission(p), 2)
  assert.equal(s.rig.evolution, 2)
  assert.ok(s.rig.weights[s.pick] <= s.rig.capacity)
  const before = slipRisk({ ...s, rig: { ...s.rig, evolution: 1 } })
  assert.ok(before > 0)
  assert.ok(Math.abs(slipRisk(s) - before * 0.8) < 0.00001)
  // Better pads reduce lateral slip but cannot cancel motor overload.
  const overloaded = solve(mission({ ...p, motor: 0 }), 2)
  assert.ok(overloaded.rig.weights[overloaded.pick] > overloaded.rig.capacity)
  assert.equal(
    slipRisk(overloaded),
    slipRisk({ ...overloaded, rig: { ...overloaded.rig, evolution: 1 } }),
  )
  assert.ok(slipRisk(overloaded) > slipRisk(s))
  p.contract = 99
  p.road = 396
  const newLap = mission(restore(JSON.stringify(p)))
  assert.equal(newLap.rig.evolution, 7)
  assert.ok(switchTrip(p, 'visit', '121010'))
  assert.equal(mission(p).rig.evolution, undefined)
})
test('99 machines have complete room names, colorways and side challenges', async () => {
  const { sideQuest } = await import('./claw-journey.ts')
  const p = fresh()
  p.direct = true
  const names = new Set(),
    colors = new Set()
  for (let i = 0; i < 99; i++) {
    p.contract = i
    const theme = mission(p).rig.theme
    assert.doesNotMatch(theme.name, /undefined/)
    names.add(theme.name)
    colors.add(theme.shell)
    assert.ok(sideQuest(p).text)
  }
  assert.equal(names.size, 99)
  assert.equal(colors.size, 99)
})
test('first session excludes later sessions while today’s timer can resume', async () => {
  const { trackPlay } = await import('./claw-journey.ts')
  const p = fresh()
  trackPlay(p, 30000, 'a', 50000)
  trackPlay(p, 5000, 'a', 55000)
  trackPlay(p, 25000, 'a', 1855001)
  trackPlay(p, 4000, 'b', 1859001)
  assert.equal(p.firstSessionMs, 35000)
  assert.equal(p.stats.ms, 64000)
  assert.equal(p.dailyMs, 64000)
  assert.equal(act(p, 'milestone', 0), false)
})

test('old saves and every tower floor start with a full crane cabinet', () => {
  const p = fresh()
  p.road = 72
  p.direct = false
  assert.equal(mission(restore(JSON.stringify(p))).rig.toys.length, 14)
  switchTrip(p, 'tower')
  for (let i = 1; i <= 10; i++) {
    p.floor = i
    assert.equal(mission(p).rig.toys.length, 14)
  }
})
test('motor torque holds the same heavy prize through the turn with random slip disabled', () => {
  const p = fresh()
  p.direct = true
  p.road = 28
  p.coached = true
  p.parts = 1000
  function grab() {
    const m = mission(p)
    m.rig.weights[2] = 450
    const s = solve(m, 2)
    return finish(s, 0.9999)
  }
  const weak = grab()
  for (let j = 0; j < 8; j++) assert.ok(act(p, 'motor'))
  const strong = grab()
  assert.equal(weak.slip, undefined)
  assert.equal(strong.slip, undefined)
  assert.ok(weak.contacts >= 2 && strong.contacts >= 2)
  assert.equal(weak.outcome, 'drop')
  assert.equal(weak.failure, 'strain')
  assert.equal(strong.outcome, 'escape')
  assert.ok(strong.gripForce > weak.gripForce)
})

test('the first two-pad latch freezes only presentation for 48 ms, without changing payout or trajectory', async () => {
  const { Clock, STEP } = await import('./claw-engine.ts')
  const take = () => release(solve(mission(fresh()), 2), () => 0.999)
  let taps = 0
  const fx = new Clock(),
    plain = new Clock()
  fx.onImpact = () => taps++
  fx.set(take(), 0)
  plain.set(take(), 0)
  for (let i = 1; i < 90 && !taps; i++) fx.advance(i * STEP)
  assert.equal(taps, 1)
  const contact = fx.current
  assert.ok(contact.latched)
  fx.advance(fx.time + 44)
  assert.equal(fx.current, contact)
  for (let i = 90; i < 350; i++) {
    fx.advance(i * STEP + 48)
    plain.advance(i * STEP)
  }
  assert.equal(taps, 1)
  assert.equal(fx.current.outcome, 'escape')
  assert.deepEqual(fx.current.p, plain.current.p)
})
test('every motor level increases rated torque; the real hinge reaches a higher peak after upgrades', () => {
  const p = fresh()
  p.road = 28
  p.coached = true
  p.parts = 4000
  let last = 0,
    baseline
  for (let i = 0; i <= motorMax; i++) {
    const m = mission(p)
    m.rig.weights[2] = 450
    const actual = finish(solve(m, 2))
    assert.ok(actual.gripForce > last)
    assert.ok(actual.peakTorque <= actual.gripForce + 1e-6)
    if (!i) baseline = actual.peakTorque
    else assert.ok(actual.peakTorque > baseline)
    last = actual.gripForce
    if (i < motorMax) assert.ok(act(p, 'motor'))
  }
})

test('three drafts stack through assistance, and expire together on boss clear', () => {
  let p = { ...fresh(), contract: 1, road: 4, coached: true }
  function win(slot) {
    const m = mission(p),
      s = finish(solve(m, slot ?? m.rig.bonus))
    assert.equal(s.outcome, 'escape')
    report(p, s, () => 0.92)
  }
  for (let i = 0; i < 3; i++) {
    win()
    p = restore(JSON.stringify(p))
    assert.equal(p.done, i + 1)
    assert.equal(p.offers.length, 3)
    assert.equal(act(p, 'drop'), false)
    assert.ok(p.offers.every((id) => !p.stageCards.includes(id)))
    const pick = p.offers[0]
    assert.ok(act(p, 'pass', pick))
    assert.ok(!act(p, 'pass', pick))
    assert.equal(p.stageCards.length, i + 1)
  }
  assert.equal(p.stageCards[0], 10)
  const cards = p.stageCards.slice()
  assert.equal(mission(p).rig.capacity, 320)
  const crown = mission(p).rig.bossIndex
  win(crown === 0 ? 1 : 0)
  assert.deepEqual(p.stageCards, cards)
  assert.equal(p.offers.length, 0)
  assert.equal(act(p, 'restart'), false)
  p = restore(JSON.stringify(p))
  assert.deepEqual(p.stageCards, cards)
  win(crown)
  assert.deepEqual(p.stageCards, [])
  assert.deepEqual(p.offers, [])
  assert.equal(mission(p).rig.capacity, 290)
})
test('stage curve increases every step and relaxes after a boss without losing permanent progress', () => {
  const p = { ...fresh(), coached: true },
    gauges = []
  for (let i = 0; i <= 4; i++) {
    p.contract = Math.floor(i / 4)
    p.done = i % 4
    p.road = i
    const a = mission(p),
      r = a.rig
    gauges.push([r.difficulty, r.sway, Math.max(...r.weights), r.speed])
  }
  for (let i = 1; i <= 3; i++)
    assert.ok(
      gauges[i].every((v, j) => v > gauges[i - 1][j]),
      JSON.stringify(gauges),
    )
  assert.ok(gauges[3].every((v, j) => v > gauges[4][j]))
  assert.ok(gauges[4][0] > gauges[0][0])
})
test('all 7920 final redraws replace the entire hand and prefer distinct card effects', async () => {
  const { deal, draftPool } = await import('./claw-nightline.ts')
  assert.deepEqual(
    [...draftPool].sort((a, b) => a - b),
    [0, 1, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13],
  )
  const sets = (ids, count) =>
    count === 0
      ? [[]]
      : ids.flatMap((id, i) => sets(ids.slice(i + 1), count - 1).map((tail) => [id, ...tail]))
  let count = 0
  for (const held of sets(draftPool, 2)) {
    const rest = draftPool.filter((i) => !held.includes(i))
    for (const value of [0, 0.3, 0.65, 0.999]) {
      const hand = deal(false, () => value, held)
      assert.equal(new Set(hand).size, 3)
      assert.ok(hand.every((i) => rest.includes(i)))
      assert.ok(!(hand.includes(1) && hand.includes(9)))
      assert.ok(hand.filter((i) => [6, 10, 13].includes(i)).length <= 1)
    }
    for (const old of sets(rest, 3)) {
      const hand = deal(false, () => 0.99, held, old)
      assert.equal(new Set(hand).size, 3)
      assert.ok(hand.every((i) => rest.includes(i) && !old.includes(i)))
      count++
    }
  }
  assert.equal(count, 7920)
})

test('old offers replace retired slots only, keeping history and equipped effects until the crown', () => {
  const old = {
    ...fresh(),
    contract: 10,
    done: 3,
    road: 43,
    stageCards: [5, 2],
    offers: [1, 6, 4],
    redraws: 1,
  }
  const equipped = restore(JSON.stringify(old))
  assert.deepEqual(equipped.stageCards, [5, 2])
  assert.deepEqual(equipped.offers, [1, 6, 4])
  assert.ok(act(equipped, 'pass', 6))
  const boss = mission(equipped)
  report(equipped, finish(solve(boss, boss.rig.bossIndex)))
  assert.deepEqual(equipped.stageCards, [])
  assert.deepEqual(restore(JSON.stringify(equipped)).logbook.at(-1).cards, [5, 2, 6])
  const pending = { ...old, stageCards: [7, 1], offers: [2, 4, 5] }
  for (const id of [2, 5]) assert.equal(act(pending, 'pass', id), false)
  const saved = JSON.stringify(pending)
  const updated = restore(saved)
  assert.equal(updated.offers[1], 4)
  assert.equal(updated.redraws, 1)
  assert.ok(updated.offers.every((id) => ![2, 5, 7, 1].includes(id)))
  assert.equal(new Set(updated.offers).size, 3)
  assert.deepEqual(restore(saved).offers, updated.offers)
  assert.deepEqual(restore(JSON.stringify(updated)).offers, updated.offers)
  assert.ok(act(updated, 'redraw'))
  assert.ok(updated.offers.every((id) => !restore(saved).offers.includes(id)))
})
test('last draft redraw excludes active cards and old offers even during double coins', () => {
  const p = { ...fresh(), contract: 6, road: 27 }
  p.done = 3
  p.stageCards = [0, 2]
  p.offers = [1, 3, 4]
  p.redraws = 2
  p.fever = 2
  const q = restore(JSON.stringify(p))
  assert.ok(act(q, 'redraw'))
  assert.equal(new Set(q.offers).size, 3)
  assert.ok(q.offers.every((id) => [6, 7, 8, 9, 10, 11, 12, 13].includes(id)))
  const chosen = q.offers[0]
  assert.ok(act(q, 'pass', chosen))
  assert.equal(act(q, 'redraw'), false)
  assert.equal(mission(q).rig.safety, true)
  assert.deepEqual(restore(JSON.stringify(q)).stageCards, [0, 2, chosen])
})
test('old active card migrates once, stage effects compose and stay off ranked machines', () => {
  const old = { ...fresh(), road: 104, done: 2, pass: 6, rides: 2 }
  delete old.stageCards
  const p = restore(JSON.stringify(old))
  assert.deepEqual(p.stageCards, [6])
  assert.equal(p.pass, undefined)
  p.done = 3
  p.stageCards = [6, 1, 7]
  const plain = mission({ ...p, stageCards: [] }).rig
  const r = mission(p).rig
  assert.equal(r.capacity, plain.capacity + 100)
  assert.equal(r.magnet, plain.magnet + 12)
  assert.equal(r.sway, plain.sway / 2)
  assert.ok(switchTrip(p, 'tower'))
  assert.deepEqual(mission(p).rig, mission({ ...p, stageCards: [] }).rig)
})
test('each stage has a rising difficulty and the next machine restarts below the previous boss', async () => {
  const { weight } = await import('./claw-journey.ts')
  const p = { ...fresh(), coached: true }
  let previous
  for (let stage = 0; stage < 99; stage++) {
    p.contract = stage
    for (let step = 0; step < 4; step++) {
      p.road = 4 * stage + step
      p.done = step
      const r = mission(p).rig
      const gauges = [
        r.difficulty,
        r.sway,
        r.speed,
        r.weights[0] - (stage < 3 ? 0 : weight(1, r.toys[0]) - 240) - (r.giant !== undefined ? 35 : 0),
      ]
      if (previous)
        assert.ok(
          gauges.every((x, i) =>
            step ? x > previous[i] : i === 3 && stage === 3 ? x > previous[i] : x < previous[i],
          ),
          [stage, step, gauges, previous].join(' '),
        )
      previous = gauges
    }
  }
})

test('live and legacy cards keep their hardware and reward cues, including expanded hinges', async () => {
  const { passes } = await import('./claw-nightline.ts')
  const { opening } = await import('./claw-physics.ts')
  const cues = [
    ['lock'],
    ['magnet', 'magneticCard'],
    ['coin'],
    ['parts'],
    [], // No bumpers in 1-3.
    ['twin'],
    ['motor', 'extra'],
    ['stabilizer'],
    ['extra'],
    ['wide'],
    ['motor'],
    ['pad'],
    ['stabilizer'],
    ['motor'],
  ]
  // V2 keeps the retired card's slot so saved cards retain their IDs.
  assert.deepEqual(
    passes
      .slice(cues.length)
      .map(([name]) => name)
      .filter(Boolean),
    ['얼음 시계', '시간 역행', '중력 제어'],
  )
  const p = { ...fresh(), road: 2, done: 2 }
  for (const [i, flags] of cues.entries()) {
    const m = mission({ ...p, stageCards: [i] })
    assert.deepEqual(
      Object.keys(m.rig.kit).filter((k) => m.rig.kit[k]),
      flags,
    )
  }
  const s = mission(p),
    boosted = mission({ ...p, stageCards: [1, 9] })
  assert.ok(opening(boosted) > opening(s))
  const early = release(solve(s), () => 0.999)
  const wide = release(solve(boosted), () => 0.999)
  assert.notDeepEqual(step(wide).claws[0].q, step(early).claws[0].q)
  assert.equal(finish(solve(boosted)).outcome, 'escape')
})
test('magnet and widening cards actually add 12 and 16 units of deep aim tolerance', () => {
  function radius(cards, equipment = -1) {
    const p = { ...fresh(), road: 2, done: 2, stageCards: cards, equipment, levels: [5, 0, 0] }
    const s = press(mission(p))
    const r = s.rig
    r.toys = [0]
    r.slots = [{ x: 345, y: 900, z: -130, a: 0 }]
    s.balls = []
    for (let d = 0; d < 95; d++) {
      moveClaw(s, 345 + d - s.cx, -130 - s.cz)
      if (s.hit.kind !== 'deep') return d - 1
    }
  }
  const base = radius([])
  assert.equal(radius([1]), base + 12)
  assert.equal(radius([9]), base + 16)
  assert.equal(radius([1, 9]), base + 28)
  assert.equal(radius([1, 9], 0), base + 48)
})

test('a slip near the exit cannot become a clear even when the prize rolls into the bin', () => {
  const p = { ...fresh(), road: 6, contract: 1, done: 2, stageCards: [4] }
  function attempt(luck) {
    const s = step(press(mission(p))),
      q = prize(s.rig, s.ticks, 9)
    moveClaw(s, q.x - s.cx, q.z - s.cz)
    let v = release(s, () => luck),
      lost = false
    while (v.phase !== 'result') {
      if (v.outcome === 'drop') lost = true
      v = step(v)
    }
    return { v, lost }
  }
  const ok = attempt(0.999)
  assert.equal(ok.v.outcome, 'escape')
  assert.equal(ok.v.releasedAtExit, true)
  const { v, lost } = attempt(0)
  assert.ok(lost)
  assert.ok(!v.releasedAtExit)
  assert.equal(v.outcome, 'drop')
  assert.ok(v.failure)
  report(p, v)
  assert.deepEqual([p.road, p.done, p.coins, p.spent, p.offers.length], [6, 2, 0, 1, 0])
})

test('the same grab and roll only trigger a weight slip when the toy exceeds capacity', () => {
  const p = { ...fresh(), road: 10, contract: 2, done: 2 }
  const m = mission(p),
    target = m.rig.bonus
  const s = solve(m, target)
  s.rig.weights[target] = s.rig.capacity
  const safe = slipRisk(s)
  const heavy = { ...s, rig: { ...s.rig, weights: [...s.rig.weights] } }
  heavy.rig.weights[target] += 50
  const risk = slipRisk(heavy)
  assert.ok(risk > safe)
  const sameRoll = (safe + risk) / 2
  assert.equal(finish(s, sameRoll).outcome, 'escape')
  const failed = finish(heavy, sameRoll)
  assert.equal(failed.outcome, 'drop')
  assert.equal(failed.failure, 'weight')
})

test('a stacked plush or carton intercepts the claw, persists when missed, and uncovers a constant-weight crown', () => {
  for (const stage of [3, 8]) {
    let p = {
      ...fresh(),
      contract: stage - 1,
      road: stage * 4 - 1,
      done: 3,
      stageCards: [1, 6, 9],
      pets: [0, 1],
      partner: 1,
    }
    const m = mission(p),
      r = m.rig,
      lower = r.bossIndex,
      top = r.cover
    assert.notEqual(top, undefined)
    assert.ok(r.slots[top].y < r.slots[lower].y - 95)
    assert.equal(r.boxed[top], stage === 8)
    const mass = r.weights[lower]
    const missed = press(m)
    moveClaw(missed, -500, 500)
    report(p, finish(missed))
    assert.equal(mission(p).rig.cover, top)
    const take = solve(mission(p), lower)
    assert.equal(take.pick, top)
    const got = finish(take)
    assert.equal(got.outcome, 'escape')
    if (r.boxed[top]) assert.equal(got.cartonRotations[top].length, 4)
    report(p, got)
    assert.equal(p.done, 3)
    assert.equal(p.spent, 2)
    p = restore(JSON.stringify(p))
    const next = mission(p)
    assert.equal(next.rig.cover, undefined)
    assert.equal(next.rig.weights[lower], mass)
    report(p, finish(solve(next, lower)))
    assert.equal(p.contract, stage)
    assert.equal(p.uncovered, false)
    assert.deepEqual(p.logbook.at(-1), {
      cards: [1, 6, 9],
      buddy: 1,
      boxed: r.boxed[lower],
      win: true,
      boss: true,
    })
    assert.deepEqual(p.stageCards, [])
  }
})
test('carton specialist and wide prongs stack, safety loop leaves overload for the motor', () => {
  const p = { ...fresh(), road: 16, contract: 4, done: 1 }
  const grab = (i, buddy = -1, cards = []) =>
    solve(mission({ ...p, partner: buddy, stageCards: cards }), i)
  for (const i of [0, 3]) {
    const base = grab(i),
      box = base.rig.boxed[i]
    assert.equal(box, i === 3)
    assert.ok(Math.abs(grab(i, 6).aimRadius - base.aimRadius - (box ? 8 : 0)) < 1e-8)
    assert.ok(Math.abs(grab(i, 6, [9]).aimRadius - base.aimRadius - (box ? 32 : 16)) < 1e-8)
    const safe = grab(i, -1, [0])
    safe.rig.weights[i] = safe.rig.capacity + 60
    assert.ok(slipRisk(safe) > 0)
    assert.equal(release(safe, () => 0.02).slipCause, 'weight')
    safe.rig.capacity += 100
    assert.equal(slipRisk(safe), 0)
  }
})
test('personal history is local to campaign attempts, bounded, and optional on older saves', () => {
  const p = fresh()
  delete p.logbook
  const q = restore(JSON.stringify(p))
  assert.deepEqual(q.logbook, [])
  q.logbook = Array(200).fill({ buddy: 0, cards: [1], boxed: false, boss: false, win: true })
  report(q, finish(solve(mission(q))))
  assert.equal(q.logbook.length, 200)
  assert.deepEqual(q.logbook.at(-1).cards, [])
  const prev = JSON.stringify(q.logbook)
  q.road = 112
  assert.ok(switchTrip(q, 'tower'))
  report(q, finish(solve(mission(q))))
  assert.equal(JSON.stringify(q.logbook), prev)
})

test('four fixed card grades have weighted tickets and a curated opening', async () => {
  const { drawGrade, deal, passGrade, towerGrade, passes } = await import('./claw-nightline.ts')
  assert.equal(passGrade.length, passes.length)
  assert.equal(towerGrade.length, 8)
  assert.deepEqual(
    deal(true, Math.random)
      .map((i) => passGrade[i])
      .sort(),
    [0, 0, 1],
  )
  assert.deepEqual(
    Array.from({ length: 15 }, (_, i) => drawGrade([0, 1, 2, 3], [0, 1, 2, 3], () => (i + 0.5) / 15)),
    [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3],
  )
  for (const rand of [0, 0.2, 0.8, 0.9999]) {
    const eligible = deal(false, () => rand, [0, 1], [6, 8, 9])
    assert.equal(new Set(eligible).size, 3)
    assert.ok(eligible.every((i) => [3, 4, 7, 10, 11, 12, 13].includes(i)))
  }
})

test('crown collection follows the advertised boss, persists, and only boosts an equipped royal on the fourth round', async () => {
  const { royalToy, crowned, roundCapacity, loadLimit } = await import('./claw-journey.ts')
  const p = { ...fresh(), done: 3, road: 3, coached: true, stageCards: [6, 4, 0] }
  const m = mission(p)
  assert.equal(m.rig.toys[m.rig.bossIndex], royalToy(1))
  assert.equal(new Set(Array.from({ length: 8 }, (_, i) => royalToy(i + 1))).size, 8)
  const other = finish(solve(m, 0))
  report(p, other)
  assert.equal(p.crowns, 0)
  const next = mission(p)
  report(p, finish(solve(next, next.rig.bossIndex)))
  const q = restore(JSON.stringify(p))
  assert.ok(crowned(q, 1))
  assert.equal(q.contract, 1)
  assert.equal(q.partner, -1)
  assert.ok(!act(q, 'partner', 1))
  q.road = 20
  q.pets[1] = 1
  q.contract = 5
  assert.ok(act(q, 'partner', 1))
  assert.equal(q.partner, 1)
  assert.equal(mission(q).rig.capacity, loadLimit(q))
  q.done = 3
  q.road = 23
  assert.equal(mission(q).rig.capacity, loadLimit(q) + 20)
  assert.equal(roundCapacity(q), mission(q).rig.capacity)
  assert.equal(mission({ ...q, crowns: 0 }).rig.capacity, loadLimit(q))
  assert.equal(mission({ ...q, trip: 'tower' }).rig.capacity, undefined)
  assert.equal(restore(JSON.stringify({ ...q, crowns: -1 })).crowns, 0)
})

test('the grip timing window changes the actual release risk and hinge force without mutating the rig', async () => {
  const { chargeGrip } = await import('./claw-engine.ts')
  const p = { ...fresh(), contract: 1, road: 4, done: 2, coached: true }
  const m = mission(p)
  const i = m.rig.weights.indexOf(Math.max(...m.rig.weights))
  const normal = solve(m, i),
    boosted = chargeGrip(normal, 800)
  assert.equal(chargeGrip(normal, 599), normal)
  assert.equal(chargeGrip(normal, 1001), normal)
  assert.equal(chargeGrip(boosted, 800).rig.capacity, normal.rig.capacity + 40)
  assert.ok(slipRisk(boosted) < slipRisk(normal))
  const force = (s) => step(release(s, () => 0.999)).gripForce
  assert.ok(force(boosted) > force(normal))
  assert.equal(normal.rig.capacity, 280)
})

test('per-step budget resets after a win and draft, no double payment on stage restart', async () => {
  const { remainingLives } = await import('./claw-journey.ts')
  const p = { ...fresh(), road: 8, contract: 2, coached: true }
  const take = () => {
    const m = mission(p)
    assert.ok(act(p, 'drop'))
    report(p, finish(solve(m, m.rig.bonus)))
  }
  assert.equal(remainingLives(p), 3)
  take()
  assert.equal(remainingLives(p), 3)
  assert.ok(act(p, 'pass', p.offers[0]))
  const saved = [p.road, p.coins, p.parts, p.boarded]
  p.heartsSpent = 3 + Number(p.stageCards.includes(8))
  assert.ok(act(p, 'restart'))
  assert.deepEqual([p.done, p.stageCards.length, p.spent], [0, 0, 0])
  take()
  assert.deepEqual([p.road, p.coins, p.parts, p.boarded], saved)
  assert.equal(p.offers.length, 3)
  assert.equal(restore(JSON.stringify(p)).spent, 1)
})
test('orders distinguish a species from an exact slot and keep slip risk', () => {
  const p = { ...fresh(), contract: 2, done: 1, road: 9 }
  let m = mission(p),
    r = m.rig
  const other = r.toys.findIndex((x) => x !== r.toys[r.bonus])
  assert.equal(finish(solve(m, other)).failure, 'wrong')
  const similar = r.toys.findIndex((x, i) => i !== r.bonus && x === r.toys[r.bonus])
  assert.equal(finish(solve(m, similar)).outcome, 'escape')
  p.done = 2
  p.road++
  m = mission(p)
  r = m.rig
  const duplicate = r.toys.findIndex((x, i) => i !== r.bonus && x === r.toys[r.bonus])
  assert.equal(finish(solve(m, duplicate)).failure, 'wrong')
  assert.ok(slipRisk(solve(m, r.bonus)) > 0)
})
test('old stage saves retain only the non-combat skill flags', () => {
  const p = {
    ...fresh(),
    road: 8,
    contract: 2,
    coached: true,
    defense: { hp: 2, distance: 0, used: 31 },
  }
  delete p.stageUses
  const q = restore(JSON.stringify(p))
  assert.equal(q.stageUses, 28)
  assert.equal(q.defense, undefined)
  assert.equal(restore(JSON.stringify(q)).stageUses, 28)
  assert.ok(act(q, 'drop'))
})
test('the sweep actually crosses the marked slot and leaves an opening', () => {
  const m = press(mission({ ...fresh(), contract: 10, road: 42, done: 2 }))
  const states = new Set()
  for (let i = 0; i < 220; i++) {
    const q = prize(m.rig, i, m.rig.bonus)
    m.ticks = i
    m.cx = q.x
    m.cz = q.z
    aim(m, m.rig)
    states.add(m.jam)
  }
  assert.deepEqual(states, new Set([true, false]))
})
test('rail stops without oscillation and stabilization reduces lag', async () => {
  const { driveClaw } = await import('./claw-engine.ts')
  function drive(cards) {
    let s = press(mission({ ...fresh(), contract: 3, road: 13, done: 1, stageCards: cards }))
    const x = s.cx
    for (let i = 0; i < 10; i++) {
      driveClaw(s, 6, 0)
      s = step(s)
    }
    const gap = Math.abs(s.cx - x - 60)
    for (let i = 0; i < 80; i++) {
      const prev = s.cx
      s = step(s)
      assert.ok(s.cx >= prev && s.cx <= x + 60)
    }
    assert.equal(s.cx, x + 60)
    return gap
  }
  assert.ok(drive([]) > drive([7]))
})

test('boss bonus increases with the stage and is added once on clear', async () => {
  const { bossParts } = await import('./claw-journey.ts')
  assert.deepEqual(
    Array.from({ length: 9 }, (_, contract) => bossParts({ ...fresh(), contract })),
    [0, 0, 3, 5, 7, 7, 9, 12, 12],
  )
  const p = { ...fresh(), contract: 5, road: 23, done: 3, spent: 4, stageCards: [1, 6, 4] }
  const m = mission(p)
  const caught = finish(solve(m, m.rig.bossIndex))
  assert.equal(caught.outcome, 'escape')
  report(p, caught)
  assert.equal(p.contract, 6)
  assert.equal(p.parts, 11)
  assert.equal(p.spent, 0)
})
test('stacked boss never forces a restart before a miss', () => {
  const p = { ...fresh(), contract: 2, road: 11, done: 3, spent: 5, stageCards: [0, 1, 6] }
  assert.equal(act(p, 'restart'), false)
  p.heartsSpent = 3
  assert.equal(act(p, 'restart'), false)
  p.heartsSpent = 4
  assert.equal(act(p, 'restart'), false)
  p.heartsSpent = 5
  assert.equal(act(p, 'restart'), true)
  assert.equal(p.done, 0)
  assert.equal(p.spent, 0)
  assert.equal(act(p, 'restart'), false)
})
test('abandoning an in-flight grab spends a chance once', () => {
  const p = { ...fresh(), contract: 2, road: 8 }
  assert.ok(act(p, 'drop'))
  const q = restore(JSON.stringify(p))
  assert.equal(q.heartsSpent, 1)
  assert.equal(restore(JSON.stringify(q)).heartsSpent, 1)
})
test('a veteran save keeps the boss and three cards on shared ticket migration', async () => {
  const { remainingLives } = await import('./claw-journey.ts')
  const p = { ...fresh(), contract: 12, road: 51, done: 3, stageCards: [0, 8, 4], spent: 4, motor: 4 }
  delete p.paidSteps
  delete p.stageFailures
  delete p.defense
  const q = restore(JSON.stringify(p))
  assert.deepEqual([q.done, q.motor, q.road, q.stageCards], [3, 4, 51, [0, 8, 4]])
  assert.ok(remainingLives(q) >= 2)
})

test('only the first two grabs are coached and the full first stage stays free of drafts and pets', () => {
  let p = fresh()
  for (let i = 0; i < 4; i++) {
    const m = mission(p)
    assert.equal(p.coached, i >= 2)
    assert.equal(m.rig.assisted, i < 2)
    assert.equal(m.rig.sway === 0, i < 2)
    const grab = finish(solve(m, m.rig.bonus), i < 2 ? 0 : 0.999)
    assert.equal(grab.outcome, 'escape')
    report(p, grab)
    p = restore(JSON.stringify(p))
    assert.equal(p.road, i + 1)
    assert.deepEqual(p.offers, [])
    assert.equal(p.partner, -1)
    assert.equal(p.stars, 0)
    assert.equal(p.fever, 0)
    assert.ok(!act(p, 'upgrade', 0))
  }
  assert.ok(p.coached)
  assert.equal(mission(p).rig.capacity, 280)
  for (const contract of [1, 4, 8]) {
    const rig = mission({ ...p, contract, road: contract * 4 }).rig
    assert.ok(!('vault' in rig))
    assert.ok(!('doubleLock' in rig))
  }
})
test('first stage retry and older saves release control on 1-3 and 1-4 without a draft', () => {
  let p = restore(
    JSON.stringify({
      ...fresh(),
      started: true,
      road: 3,
      done: 3,
      paidSteps: 3,
      heartsSpent: 3,
      coached: false,
    }),
  )
  assert.equal(p.coached, true)
  assert.ok(act(p, 'restart'))
  for (let i = 0; i < 3; i++) {
    assert.equal(p.coached, i >= 2)
    const m = mission(p)
    report(p, finish(solve(m, m.rig.bonus)))
    p = restore(JSON.stringify(p))
    assert.equal(p.done, i + 1)
    assert.deepEqual(p.offers, [])
  }
  assert.equal(p.coached, true)
  assert.equal(p.road, 3)
  assert.equal(p.coins, 0)
})

test('stage eight admits the basic claw and its boss has no combat lock', () => {
  const p = { ...fresh(), contract: 7, road: 28, coached: true }
  for (let i = 0; i < 4; i++) {
    const m = mission(p),
      r = m.rig
    assert.ok(act(p, 'drop'))
    assert.equal('locked' in r, false)
    const s = finish(solve(m, r.cover ?? r.bonus))
    assert.equal(s.outcome, 'escape')
    report(p, s, () => 0.99)
    if (p.offers.length) assert.ok(act(p, 'pass', p.offers[0]))
  }
  const boss = mission(p)
  assert.equal(boss.rig.cover, undefined)
  assert.ok(act(p, 'drop'))
  report(p, finish(solve(boss, boss.rig.bossIndex)))
  assert.equal(p.contract, 8)
  assert.ok(!mission(p).rig.belt)
})
test('penguin reduces sway and cat refunds the cover', () => {
  const p = { ...fresh(), contract: 2, road: 9, done: 1, crowns: 255, partner: 4 }
  const plain = mission({ ...p, crowns: 0 }).rig.sway
  assert.ok(plain > 0)
  assert.ok(Math.abs(mission(p).rig.sway - plain * 0.8) < 1e-6)
  const q = {
    ...fresh(),
    contract: 2,
    road: 11,
    done: 3,
    spent: 3,
    crowns: 255,
    partner: 2,
    stageCards: [6, 4, 0],
  }
  const c = mission(q)
  report(q, finish(solve(c, c.rig.cover)))
  assert.equal(q.heartsSpent, 0)
  assert.ok(q.uncovered)
})
test('pilot legacy mid-run eight can finish without a lock and new stages keep fixed weight', () => {
  const p = { ...fresh(), road: 31, contract: 7, done: 3, spent: 4, uncovered: true }
  delete p.growthVersion
  const q = restore(JSON.stringify(p))
  assert.equal(q.contract, 7)
  assert.ok(!mission(q).rig.locked)
  assert.ok(act(q, 'drop'))
  assert.deepEqual(mission({ ...q, road: 120 }).rig.weights, mission(q).rig.weights)
})

test('pilot top parcel on 4-1 refunds once without skipping the first card', () => {
  const p = { ...fresh(), contract: 3, road: 12, coached: true, crowns: 255, partner: 2 }
  const m = mission(p)
  assert.equal(typeof m.rig.parcel, 'number')
  assert.ok(act(p, 'drop'))
  const s = finish(solve(m, m.rig.parcel))
  assert.equal(s.outcome, 'escape')
  report(p, s)
  assert.equal(p.spent, 1)
  assert.equal(p.done, 1)
  assert.equal(p.offers.length, 3)
  assert.equal(mission(p).rig.parcel, undefined)
})
test('a stage eight rescue always allows the earned card selection', () => {
  const p = { ...fresh(), contract: 7, road: 28, coached: true }
  const m = mission(p)
  assert.ok(act(p, 'drop'))
  report(p, finish(solve(m, m.rig.bonus)))
  assert.equal(act(p, 'restart'), false)
  assert.equal(p.done, 1)
  assert.equal(p.offers.length, 3)
  assert.ok(act(p, 'pass', p.offers[0]))
})
test('the conveyor keeps the brake and awards an ordinary marked rescue', () => {
  const p = { ...fresh(), contract: 15, road: 60, coached: true, motor: 5, crowns: 255, partner: 7 }
  const m = mission(p)
  assert.equal(m.rig.brake, true)
  assert.ok(m.rig.belt)
  const b = solve(m, m.rig.bonus)
  assert.equal(finish(b).outcome, 'escape')
})
test('bear and frog reward powered and precise grabs', async () => {
  const { chargeGrip } = await import('./claw-engine.ts')
  for (const partner of [1, 3]) {
    const p = { ...fresh(), contract: 6, road: 24, coached: true, crowns: 255, partner, motor: 5 }
    const q = { ...structuredClone(p), crowns: 0 }
    const m = mission(p)
    const grab = solve(m, m.rig.bonus)
    const s = finish(partner === 1 ? chargeGrip(grab, 800) : grab)
    report(p, s)
    report(q, s)
    assert.equal(p.coins - q.coins, 20)
  }
})
test('pilot support skills modify real slip, star bonus and boss payout', () => {
  const p = { ...fresh(), coached: true, crowns: 255, contract: 4, road: 16, partner: 0 }
  const a = mission(p)
  report(p, finish(solve(a, a.rig.bonus)))
  const b = mission(p)
  const i = b.rig.toys.findIndex((id, j) => j !== b.rig.bonus && id === b.rig.toys[b.rig.bonus])
  assert.ok(i >= 0)
  report(p, finish(solve(b, i)))
  assert.equal(p.stars, 2)
  const q = { ...fresh(), contract: 3, road: 14, done: 2, partner: 6, crowns: 255, motor: 6 }
  const f = mission(q)
  const grab = solve(f, f.rig.bonus)
  assert.ok(release(grab, () => 0).foxSaved)
  const w = { ...fresh(), contract: 5, road: 23, done: 3, partner: 5, crowns: 255 }
  const z = mission(w)
  report(w, finish(solve(z, z.rig.bossIndex)))
  assert.equal(w.parts, 17) // base 2 + epic companion 3 + clear 2 + boss 7 + royal 3
})
test('retired recovery keeps the earned parts and replaces only the unusable early cleaner', () => {
  const p = restore(
    JSON.stringify({
      ...fresh(),
      trip: 'salvage',
      job: { tier: 0, spent: 2, earned: 2 },
      parts: 2,
      contract: 2,
      road: 9,
      spent: 1,
      done: 1,
      offers: [1, 4, 6],
      coached: true,
    }),
  )
  assert.equal(p.trip, 'road')
  assert.equal(p.parts, 2)
  assert.deepEqual(p.offers, [1, 7, 6])
  assert.equal(p.spent, 1)
  assert.equal(p.job, undefined)
  assert.equal(switchTrip(p, 'salvage', '0'), false)
})
test('pilot no fake bonus vault on an already paid replay', () => {
  const p = { ...fresh(), contract: 4, road: 17, done: 0, paidSteps: 1, coached: true }
  assert.equal(mission(p).rig.vault, undefined)
})

test('training keeps old evolution, costs parts once and upgrades active grip or staff income', async () => {
  const { crewGrade, crewUpgrade, loadLimit, rate } = await import('./claw-journey.ts')
  const p = { ...fresh(), road: 51, parts: 100, partner: 1, fleet: 1 }
  p.pets[1] = p.crew[1] = 1
  assert.ok(!act(p, 'evolve', 1))
  p.crew[1] = 5
  assert.equal(crewUpgrade(p, 1).unlock, 52)
  p.road = 52
  assert.equal(loadLimit(p), 300)
  assert.ok(act(p, 'evolve', 1))
  assert.equal(loadLimit(p), 310)
  assert.equal(p.parts, 92)
  assert.ok(!act(p, 'evolve', 1))
  assert.equal(crewUpgrade(p, 1).unlock, 0)
  delete p.crewLevels
  const q = restore(JSON.stringify(p))
  assert.equal(q.crewLevels[1], 2)
  assert.equal(loadLimit(q), 310)
  q.pets[1] = 5
  for (const fee of [14, 24, 40]) {
    const old = loadLimit(q),
      bank = q.parts,
      before = rate({ ...q, staff: 1 })
    assert.ok(act(q, 'evolve', 1))
    assert.equal(q.parts, bank - fee)
    assert.ok(loadLimit(q) > old)
    assert.equal(rate({ ...q, staff: 1 }), before + 1)
  }
  assert.equal(q.crew[1], 5)
  assert.equal(crewGrade(q, 1), 0)
  assert.ok(!act(q, 'evolve', 1))
  assert.equal(q.parts, 14)
  q.crewLevels[4] = 5
  assert.ok(mission({ ...q, partner: 4, fleet: 17, contract: 12, done: 2 }).rig.sway > 0)
  const old = restore(JSON.stringify(q))
  assert.equal(old.crewLevels[1], 5)
  assert.equal(loadLimit(q), loadLimit(old))
})

test('Korea midnight resets only daily play and receipts, including an open session', async (t) => {
  const { trackPlay, refreshRewards } = await import('./claw-journey.ts')
  const { prizes } = await import('./claw-arcade.ts')
  assert.deepEqual(
    prizes.map((r) => r.minute),
    [5, 10, 15],
  )
  const midnight = Date.parse('2026-12-18T00:00:00+09:00')
  t.mock.method(Date, 'now', () => midnight - 50)
  const p = fresh(),
    before = p.parts
  trackPlay(p, 1000000, 'a', Date.now())
  assert.equal(p.dailyMs, 900000)
  for (let i = 0; i < 3; i++) {
    assert.ok(act(p, 'milestone', i))
    assert.equal(act(p, 'milestone', i), false)
  }
  assert.equal(p.parts, before + 18)
  assert.equal(p.redraws, 1)
  assert.equal(p.paintMask, 6)
  assert.ok(act(p, 'paint', 1))
  Date.now.mock.mockImplementation(() => midnight + 50)
  trackPlay(p, 100, 'a', Date.now())
  assert.equal(p.dailyMs, 50)
  assert.equal(p.claimed, 0)
  assert.equal(p.stats.ms, 1000100)
  assert.equal(act(p, 'milestone', 0), false)
  const q = restore(JSON.stringify(p))
  assert.equal(q.paint, 1)
  assert.ok(act(q, 'paint', 2))
  assert.equal(refreshRewards(q), false)
  trackPlay(q, 299950, 'b', midnight + 300000)
  assert.ok(act(q, 'milestone', 0))
  assert.equal(q.parts, before + 24)
  const legacy = { ...q, claimed: 140, lastActivity: Date.now(), paint: 0 }
  delete legacy.rewardDay
  delete legacy.paintMask
  delete legacy.dailyMs
  const migrated = restore(JSON.stringify(legacy))
  assert.equal(migrated.paintMask, 6)
  assert.equal(migrated.claimed, 7)
  assert.equal(migrated.dailyMs, 0)
})

test('catalogue grades persist at every level and legendary crew earn more at equal level', async () => {
  const { crewGrade, gearGrade, staffBonus } = await import('./claw-journey.ts')
  const p = fresh()
  p.crew.fill(5)
  for (let level = 1; level <= 5; level++) {
    p.crowns = level === 1 ? 0 : 255
    p.crewLevels.fill(level)
    p.levels.fill(level)
    p.motor = level
    assert.deepEqual(
      p.crew.slice(0, 8).map((_, i) => crewGrade(p, i)),
      [0, 0, 1, 1, 2, 2, 1, 2],
    )
    assert.deepEqual(
      [0, 1, 2, 3].map((i) => gearGrade(p, i)),
      [0, 1, 3, 2],
    )
    assert.equal(staffBonus(p, 19) - staffBonus(p, 0), 4)
  }
})

test('wide rails move farther on both axes and jumbo targets fit through the physical claw', async () => {
  const { sizeOf } = await import('./claw-pile.ts')
  const { weight, stageExtra, ranks } = await import('./claw-journey.ts')
  const normal = press(mission(fresh()))
  const wide = press(mission({ ...fresh(), contract: 2, road: 8 }))
  for (const s of [normal, wide]) moveClaw(s, 1000, -1000)
  assert.ok(wide.cx > normal.cx && wide.cz < normal.cz)
  assert.ok(wide.rig.slots.some((p) => p.z < normal.cz || p.x > normal.cx || p.x < 119))
  for (let done = 0; done < 4; done++) {
    const p = { ...fresh(), contract: 9, road: 36 + done, done, coached: true, motor: 6 }
    const m = mission(p),
      r = m.rig,
      i = r.giant
    assert.equal(i, r.bonus)
    assert.ok(r.boxed.every((b) => !b))
    assert.ok(r.toys.every((id, j) => sizeOf(j, id, i) === 1.32))
    assert.ok(sizeOf(i, r.toys[i], i) > sizeOf(i, r.toys[i]) * 1.25)
    if (!done) assert.equal(r.weights[i], weight(7, r.toys[i]) + stageExtra(p) + 35)
    const won = finish(solve(m, i))
    assert.equal(won.outcome, 'escape')
    assert.ok(won.releasedAtExit && won.contacts >= 2)
  }
})

test('a spare heart restores every final pose, including boxes and stacks, across a save', async () => {
  const { remainingLives } = await import('./claw-journey.ts')
  for (const [stage, done] of [
    [1, 1],
    [3, 3],
    [4, 3],
    [9, 2],
    [21, 1],
    [39, 2],
    [57, 2],
  ]) {
    const p = {
      ...fresh(),
      contract: stage - 1,
      done,
      road: 4 * (stage - 1) + done,
      coached: true,
      motor: motorMax,
      stageCards: [8, 6, 1].slice(0, done),
    }
    const m = mission(p)
    let released = release(solve(m, m.rig.cover ?? m.rig.bonus), () => 0)
    const fall = []
    for (let tick = 0; tick < 480 && released.phase !== 'result'; tick++) {
      released = step(released)
      if (released.phase === 'fall') fall.push(released.p)
    }
    assert.equal(released.phase, 'result')
    if (released.outcome === 'drop') {
      assert.ok(released.p.y > fall[0].y + 120)
      assert.ok(fall.some((q) => Math.abs(q.a - released.p.a) > 0.15))
      for (const q of fall.slice(-4))
        assert.ok(Math.hypot(q.x - released.p.x, q.y - released.p.y, q.z - released.p.z) < 2)
      assert.deepEqual(released.landing, released.live[released.pick])
    }
    assert.notEqual(released.outcome, 'escape')
    assert.equal(released.live.length, 14)
    const before = remainingLives(p)
    report(p, released)
    assert.equal(remainingLives(p), before - 1)
    const q = restore(JSON.stringify(p))
    const next = press(mission(q))
    assert.deepEqual(next.rig.toys, m.rig.toys)
    assert.equal(next.rig.bonus, m.rig.bonus)
    // JSON serializes negative zero as zero.
    const landed = JSON.parse(JSON.stringify(released.live))
    assert.deepEqual(next.rig.slots, landed)
    for (let j = 0; j < 14; j++) {
      assert.deepEqual(prize(next.rig, 0, j), landed[j])
      assert.ok(Math.abs(prize(next.rig, 1, j).x - released.live[j].x) < 0.25)
      if (m.rig.boxed[j])
        assert.deepEqual(
          next.cartonRotations[j],
          JSON.parse(JSON.stringify(released.cartonRotations[j])),
        )
    }
    q.heartsSpent = before
    assert.ok(act(q, 'restart'))
    assert.equal(q.landings.road, undefined)
    assert.equal(q.done, 0)
  }
})
test('higher grades are rarer across late machines, the same stage stays stable and royals are guaranteed', async () => {
  const { crewGrade, royalToy } = await import('./claw-journey.ts')
  const totals = [0, 0, 0, 0]
  const groups = new Set()
  for (let contract = 38; contract < 99; contract++) {
    const p = { ...fresh(), contract, road: 4 * contract, coached: true }
    const { toys } = mission(p).rig
    assert.deepEqual(mission(p).rig.toys, toys)
    const legends = toys.filter((id) => crewGrade(p, id) === 3)
    assert.ok(legends.length <= 1)
    if (legends.length) {
      const group = Math.floor(contract / 4)
      assert.ok(!groups.has(group))
      groups.add(group)
    }
    for (const id of toys) totals[crewGrade(p, id)]++
    p.done = 3
    const boss = mission(p).rig
    assert.equal(boss.toys[boss.bossIndex], royalToy(contract + 1))
  }
  assert.ok(
    totals[0] > totals[1] && totals[1] > totals[2] && totals[2] > totals[3] && totals[3] > 0,
    totals,
  )
})

test('campaign cabinet schedule covers all 396 steps without equipment or random unlocks', () => {
  for (let stage = 1; stage <= 99; stage++) {
    for (let done = 0; done < 4; done++) {
      const contract = stage - 1
      const r = mission({ ...fresh(), contract, road: 4 * contract + done, done }).rig
      const jumbo = stage >= 10 && (stage - 6) % 4 === 0
      assert.equal(r.wide, (stage - 3) % 4 === 0)
      assert.equal(r.giant !== undefined, jumbo)
      const count =
        done !== 3
          ? 0
          : [57, 99].includes(stage)
            ? 3
            : [13, 27, 73].includes(stage)
              ? 2
              : [3, 8, 21, 37, 47, 65, 85].includes(stage)
                ? 1
                : 0
      assert.equal(r.covers.length, count)
      assert.equal(r.cover !== undefined, count > 0)
      if (!count) {
        const aimed = solve(mission({ ...fresh(), contract, road: 4 * contract + done, done }), r.bonus)
        assert.equal(aimed.pick, r.bonus, stage + '-' + (done + 1))
      }
      assert.equal(r.belt, stage >= 16 && stage <= 20)
      if (jumbo && done === 3) assert.equal(r.giant, r.bossIndex)
    }
  }
})

test('bonus tickets use the original boss deck and live equipment on both machines', async () => {
  const { bonusKit } = await import('./claw-journey.ts')
  const { shoot, settleShot, ticketsLeft, basic } = await import('./claw-bonus.ts')
  const p = {
    ...fresh(),
    contract: 5,
    road: 21,
    done: 1,
    stageCards: [7],
    bonusDecks: { 0: [1, 6, 8], 1: [4, 7, 3] },
    equipment: 0,
    motor: 3,
    partner: 3,
    pets: [0, 0, 0, 1],
    levels: [3, 2, 2],
  }
  const kit = bonusKit(p)
  assert.equal(ticketsLeft(p), 2)
  assert.equal(kit.reach, 42)
  assert.equal(kit.tries, 4)
  assert.equal(kit.sway, 1)
  const at = Array.from({ length: 240 }, (_, i) => i / 60).find(
    (t) => shoot(p.bonusGames, t, kit).hit && !shoot(p.bonusGames, t, basic).hit,
  )
  assert.ok(Number.isFinite(at))
  const first = shoot(p.bonusGames, at, kit)
  assert.equal(settleShot(p, first).hits, 1)
  assert.equal(settleShot(p, first), undefined)
  const q = restore(JSON.stringify(p))
  assert.deepEqual(bonusKit(q), kit)
  assert.equal(settleShot(q, shoot(q.bonusGames, at, kit)).won, true)
  assert.equal(ticketsLeft(q), 1)
  assert.deepEqual(q.stageCards, [7])
  q.equipment = 1
  assert.equal(bonusKit(q).speed, 0.84)
  q.equipment = 2
  const second = bonusKit(q)
  assert.equal(second.sway, 0.5)
  assert.equal(second.clear, true)
  assert.equal(second.parts, 10)
  for (let i = 0; i < 200; i++) {
    const shot = shoot(q.bonusGames, i / 60, second)
    assert.ok(shot.path.at(-1).y >= 548)
    if (shot.hit) {
      assert.equal(settleShot(q, shot).parts, 10)
      break
    }
  }
  assert.equal(ticketsLeft(q), 0)
  assert.equal(q.road, 21)
  assert.equal(q.parts, 15)
})
test('a successful cover costs one attempt and cannot skip a boss on the last heart', async () => {
  const { remainingLives } = await import('./claw-journey.ts')
  const p = {
    ...fresh(),
    contract: 2,
    done: 3,
    road: 11,
    motor: 4,
    heartsSpent: 4,
    stageCards: [1, 6, 4],
  }
  const m = mission(p)
  assert.ok(act(p, 'drop'))
  assert.equal(remainingLives(p), 0)
  const s = finish(solve(m, m.rig.cover))
  assert.equal(s.outcome, 'escape')
  report(p, s)
  assert.equal(remainingLives(p), 0)
  assert.equal(p.uncovered, true)
  assert.equal(p.contract, 2)
  assert.ok(act(p, 'restart'))
  assert.equal(remainingLives(p), 3)
  assert.equal(p.done, 0)
})
test('each extra layer funds one attempt, persists independently of rewards and reveals the same crown', async () => {
  const { maxLives, remainingLives } = await import('./claw-journey.ts')
  for (const [n, layers] of [
    [1, 0],
    [3, 1],
    [9, 0],
    [10, 0],
    [13, 2],
    [21, 1],
    [39, 0],
    [57, 3],
    [73, 2],
    [99, 3],
  ]) {
    let p = {
      ...fresh(),
      contract: n - 1,
      road: n * 4 - 1,
      done: 3,
      coached: true,
      motor: motorMax,
      stageCards: [6, 8, 4],
    }
    const boss = mission(p).rig.bossIndex
    for (let left = layers; left >= 0; left--) {
      const m = mission(p),
        r = m.rig
      assert.equal(maxLives(p), 5 + layers)
      assert.equal(remainingLives(p), 5 + left)
      assert.equal(r.covers.length, left)
      assert.equal(r.bossIndex, boss)
      const v = finish(solve(m, boss))
      assert.equal(v.pick, r.cover ?? boss)
      assert.equal(v.outcome, 'escape', [n, left, v.failure].join(' '))
      assert.ok(act(p, 'drop'))
      report(p, v)
      p = restore(JSON.stringify(p))
    }
    assert.equal(p.contract, n)
    assert.equal(remainingLives(p), 3)
    assert.equal(p.removedLayers, 0)
  }
})
test('native toys and crowns survive reload, work in both roles, and preserve the original collection', async () => {
  const { crowned, companionEffect, loadLimit, staffBonus } = await import('./claw-journey.ts')
  const legacy = JSON.stringify({
    ...fresh(),
    crew: [0, 4, 0, 0, 0, 0, 0, 0],
    crowns: 2,
    formBook: [1, 3],
    outfit: [0, 1],
  })
  const p = restore(legacy)
  assert.equal(p.crew.length, 99)
  assert.equal(p.crew[1], 4)
  assert.equal(p.outfit[1], 1)
  assert.ok(crowned(p, 1))
  assert.ok(act(p, 'outfit', 1))
  assert.equal(p.outfit[1], 0)
  Object.assign(p, { contract: 98, done: 3, road: 395, motor: motorMax, coached: true, uncovered: true })
  const m = mission(p)
  const capture = finish(solve(m, m.rig.bossIndex))
  assert.equal(capture.outcome, 'escape')
  report(p, capture)
  const q = restore(JSON.stringify(p))
  assert.equal(q.crew[73], 1)
  assert.ok(crowned(q, 73))
  assert.ok(crowned(q, 1))
  assert.equal(crowned(q, 9), false)
  const before = loadLimit(q)
  assert.ok(act(q, 'partner', 73))
  assert.equal(loadLimit(q), before + 50)
  assert.deepEqual(companionEffect(q, 73), ['집게 하중', '50g'])
  assert.ok(staffBonus(q, 73) > staffBonus(q, 1))
})
test('free reroll belongs to one draft, then parts cost 1, 2, 3, 3 and tickets stay optional', () => {
  let p = { ...fresh(), coached: true, done: 1, road: 1, offers: [4, 6, 7], redraws: 1, parts: 9 }
  assert.equal(act(p, 'ticket'), false)
  for (const fee of [0, 1, 2, 3, 3]) {
    const old = p.offers.slice(),
      stock = p.parts
    assert.equal(p.redrawCost, fee)
    assert.ok(act(p, 'redraw'))
    assert.equal(p.parts, stock - fee)
    assert.equal(p.redraws, 1)
    assert.ok(p.offers.every((id) => !old.includes(id)))
    p = restore(JSON.stringify(p))
  }
  const old = p.offers.slice()
  assert.equal(act(p, 'redraw'), false)
  assert.deepEqual(p.offers, old)
  assert.ok(act(p, 'ticket'))
  assert.equal(p.redraws, 0)
  assert.equal(p.parts, 0)
  assert.equal(p.redrawCost, 3)
  assert.ok(act(p, 'pass', p.offers[0]))
  assert.equal(p.redrawCost, 0)
})
test('later crowns outgrow earlier motors and the load ceiling responds to actual boosts', async () => {
  const { chargeGrip } = await import('./claw-engine.ts')
  for (const [stage, weak, strong] of [
    [20, 3, 8],
    [39, 8, 12],
    [56, 12, 16],
    [74, 16, 19],
    [99, 22, 26],
  ]) {
    const state = (motor) => {
      const m = mission({
        ...fresh(),
        contract: stage - 1,
        done: 3,
        road: 4 * stage - 1,
        motor,
        uncovered: true,
        coached: true,
      })
      return solve(m, m.rig.bossIndex)
    }
    const a = state(weak),
      b = state(strong)
    assert.equal(a.rig.weights[a.pick], b.rig.weights[b.pick])
    assert.ok(slipRisk(a) > slipRisk(b))
    assert.equal(finish(a).failure, 'strain')
    assert.equal(finish(b).outcome, 'escape')
    assert.ok(slipRisk(chargeGrip(b, 800)) < slipRisk(b))
  }
  const m = mission({
    ...fresh(),
    contract: 38,
    done: 3,
    road: 155,
    motor: 10,
    stageCards: [0],
    uncovered: true,
  })
  const q = solve(m, m.rig.bossIndex)
  q.rig.weights[q.pick] = q.rig.capacity + 100
  assert.equal(finish(q).failure, 'strain')
  assert.equal(finish(chargeGrip(q, 800)).outcome, 'escape')
})

test('every crown is a different species, regional toys have no dress-up layers and the final dragon is exclusive', async () => {
  const { royalToy, habitat, names } = await import('./claw-journey.ts')
  const crowns = new Set()
  for (let stage = 1; stage <= 99; stage++) {
    const king = royalToy(stage)
    crowns.add(king)
    for (let done = 0; done < 4; done++) {
      const r = mission({ ...fresh(), contract: stage - 1, done, road: (stage - 1) * 4 + done }).rig
      assert.equal(r.forms, undefined)
      assert.ok(
        r.toys.every((id) => habitat(stage).includes(id)),
        String(stage),
      )
      assert.equal(r.toys.filter((id) => id === 73).length, stage === 99 && done === 3 ? 1 : 0)
      if (done === 3) assert.equal(r.toys[r.bossIndex], king)
    }
  }
  assert.equal(crowns.size, 99)
  assert.equal(new Set(names).size, 99)
  assert.equal(names[royalToy(99)], '암흑 드래곤')
})

test('failed grabs settle the entire bed, including a jumbo caught at the back glass and a heavy box stack', async () => {
  const { bedSurface, sizeOf } = await import('./claw-pile.ts')
  for (const stage of [3, 4, 50, 73]) {
    const done = 3
    let player = { ...fresh(), contract: stage - 1, done, road: stage * 4 - 1, coached: true, motor: 4 }
    for (let attempt = 0; attempt < 2; attempt++) {
      const m = mission(player),
        r = m.rig
      let s = press(m)
      for (let t = 0; t < 160; t++) {
        s = step(s)
        const q = prize(r, s.ticks, r.cover ?? r.bonus)
        moveClaw(s, q.x - s.cx, q.z - s.cz)
        if (t >= 34 && s.hit.kind === 'deep') break
      }
      if (!attempt) moveClaw(s, 67 * Math.cos(stage * done), 58 * Math.sin(stage))
      s = release(s, () => 0.96)
      let prev
      for (let t = 0; t < 460 && s.phase !== 'result'; t++) {
        prev = s
        s = step(s)
      }
      assert.equal(s.phase, 'result', String(stage))
      if (s.outcome === 'escape') {
        assert.ok(attempt)
        break
      }
      const radius = (i) =>
        (r.giant === undefined ? 55 : 50) * sizeOf(i, r.toys[i], r.giant) * (r.boxed[i] ? 1.455 : 1)
      for (const [i, p] of s.live.entries()) {
        const last = prev.live[i]
        assert.ok(Math.hypot(last.x - p.x, last.y - p.y, last.z - p.z) < 0.5)
        assert.ok(p.z >= (r.wide ? -410 : -364) && p.z <= 109)
        // Even a conservative bounding sphere must touch a surface or a neighbour.
        assert.ok(
          p.y + radius(i) + 2 >= bedSurface(p.x, p.z) ||
            s.live.some(
              (q, j) =>
                i !== j && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < radius(i) + radius(j) + 3,
            ),
          stage + ' floating slot ' + i,
        )
      }
      report(player, s)
      player = restore(JSON.stringify(player))
    }
  }
})

test('an eight-species save at the original final crown retains the landing positions and replaces the old boss', () => {
  const p = { ...fresh(), contract: 73, done: 3, road: 295, coached: true }
  const r = mission(p).rig
  const slots = r.slots.map(({ x, y, z, a }) => ({ x, y, z, a }))
  const bonus = (r.bonus + 1) % 14
  p.crew.length = 8
  p.bin = slots.map((pos) => ({ ...pos, id: 2 }))
  p.binDistrict = r.district
  p.landings.road = { key: '73:3', slots, toys: Array(14).fill(2), bonus }
  const moved = restore(JSON.stringify(p))
  const after = mission(moved).rig
  assert.deepEqual(after.slots, slots)
  assert.equal(after.bossIndex, bonus)
  assert.equal(after.toys[bonus], 74)
  assert.deepEqual(
    moved.bin.map((v) => v.id),
    after.toys,
  )
  assert.deepEqual(mission(restore(JSON.stringify(moved))).rig.toys, after.toys)
})

test('the 74-stage collection expands without losing the original dragon, letters or upgrades', async () => {
  const { names, royalToy, stageNo, crowned } = await import('./claw-journey.ts')
  const { kingStage } = await import('./claw-creatures.ts')
  const p = {
    ...fresh(),
    contract: 74,
    road: 296,
    loops: 1,
    partner: 73,
    motor: 16,
    letters: [3, 4, 7, 19, 44, 73],
  }
  p.progression = 3
  p.crew.length = 74
  p.crew[73] = 1
  p.crewLevels[73] = 4
  p.royalBook[73] = true
  const q = restore(JSON.stringify(p))
  assert.equal(stageNo(q), 75)
  assert.equal(q.crew[73], 1)
  assert.equal(q.partner, 73)
  assert.equal(q.crewLevels[73], 4)
  assert.equal(q.motor, 16)
  assert.ok(crowned(q, 73))
  assert.deepEqual(q.letters, [3, 4, 7, 19, -1, 44, 73, -1, -1, -1, -1])
  for (let stage = 1; stage <= 99; stage++) assert.equal(kingStage(royalToy(stage)), stage)
  assert.deepEqual(
    [4, 8, 14, 17, 20, 74, 99].map((n) => names[royalToy(n)]),
    [
      '서리꼬리 여우',
      '그림자 늑대',
      '뇌전 와이번',
      '용암 골렘',
      '강철 티라노',
      '공허 크라켄',
      '암흑 드래곤',
    ],
  )
})

test('every multi-layer machine spreads extra stacks across the cabinet without adding hearts', async () => {
  const { coverCount, maxLives } = await import('./claw-journey.ts')
  for (let stage = 9; stage <= 99; stage++) {
    const p = { ...fresh(), contract: stage - 1, road: 4 * stage - 1, done: 3 }
    const layers = coverCount(p)
    if (layers < 2) continue
    const r = mission(p).rig
    assert.ok(
      r.slots.every((q) => [q.x, q.y, q.z, q.a].every(Number.isFinite)),
      String(stage),
    )
    assert.equal(r.buried.length, layers === 2 ? 4 : 5, String(stage))
    const xs = r.buried.map((i) => r.slots[i].x).concat(r.slots[r.bossIndex].x)
    assert.ok(Math.max(...xs) - Math.min(...xs) > 300, String(stage))
    assert.equal(maxLives(p), 3 + layers)
    assert.deepEqual(r.slots, mission(restore(JSON.stringify(p))).rig.slots)
  }
})

test('six pet pages share the full train collection, keeping previous upgraded companions', async () => {
  const { canAccompany } = await import('./claw-journey.ts')
  const { buddyIds, stageKing } = await import('./claw-creatures.ts')
  const p = { ...fresh(), road: 396, contract: 99, fleet: 1 }
  p.crew.fill(1)
  p.pets.fill(1)
  assert.equal(new Set(buddyIds).size, 48)
  assert.equal(p.crew.filter((_, i) => canAccompany(p, i)).length, 48)
  for (const stage of [11, 14, 17, 20, 26, 29, 32, 38, 41, 47, 56, 65, 71, 74, 95, 99])
    assert.ok(buddyIds.includes(stageKing(stage)))
  for (const id of buddyIds) assert.ok(act(p, 'partner', id))
  p.legacyBuddies = [stageKing(92)]
  const loaded = restore(JSON.stringify(p))
  assert.ok(!loaded.legacyBuddies.includes(stageKing(92)))
  assert.equal(loaded.partner, 73)
  assert.equal(act(p, 'partner', 8), false)
  assert.equal(act(p, 'staff', 8), true)
  delete p.legacyBuddies
  p.crewLevels[8] = 3
  const q = restore(JSON.stringify(p))
  assert.ok(act(q, 'partner', 8))
  assert.ok(canAccompany(restore(JSON.stringify(q)), 8))
})

test('no new legend until 20-4, including replacements, and old fox and wolf remain legendary crew', async () => {
  const { crewGrade, companionEffect } = await import('./claw-journey.ts')
  for (let n = 0; n < 20; n++) {
    const p = { ...fresh(), contract: n, road: 4 * n }
    for (let d = 0; d < 4; d++) {
      const s = mission(p),
        r = s.rig
      const legends = r.toys.filter((id) => crewGrade(p, id) === 3)
      assert.deepEqual(legends, n === 19 && d === 3 ? [19] : [], String(n + 1) + '-' + (d + 1))
      s.pick = r.bossIndex ?? r.bonus
      s.outcome = 'escape'
      report(p, s)
      if (p.offers.length) act(p, 'pass', p.offers[0])
    }
  }
  const old = fresh()
  assert.deepEqual(companionEffect(old, 6), ['상자 허용 거리', '8mm'])
  assert.deepEqual(companionEffect(old, 7), ['허용 거리', '5mm'])
  delete old.forge
  old.crew[6] = old.crew[7] = 1
  const q = restore(JSON.stringify(old))
  for (const id of [6, 7]) assert.equal(crewGrade(q, id), 3)
  assert.equal(companionEffect(q, 6)[1], '8mm')
})
test('express checkpoint restores both offers, never double pays and preserves the third card', async () => {
  let p = { ...fresh(), contract: 8, road: 32 }
  p.forge.tickets = 2
  assert.equal(act(p, 'express'), false)
  p.contract = 26
  p.road = 104
  assert.ok(act(p, 'express'))
  assert.equal(act(p, 'express'), false)
  for (let i = 0; i < 2; i++) {
    p = restore(JSON.stringify(p))
    assert.equal(p.offers.length, 3)
    assert.ok(act(p, 'pass', p.offers[0]))
  }
  assert.deepEqual(
    [p.done, p.paidSteps, p.road, p.parts, p.coins, p.wins, p.boarded, p.forge.tickets],
    [2, 2, 106, 2, 12, 0, 0, 1],
  )
  const cards = p.stageCards.slice()
  const s = mission(p)
  s.outcome = 'escape'
  s.pick = s.rig.bonus
  report(p, s)
  assert.ok(act(p, 'pass', p.offers[0]))
  assert.equal(p.stageCards.length, 3)
  p.heartsSpent = 7
  const cash = [p.parts, p.coins, p.road, p.forge.tickets]
  assert.ok(act(p, 'express'))
  assert.deepEqual([p.parts, p.coins, p.road, p.forge.tickets], cash)
  assert.deepEqual(p.stageCards, cards)
  assert.equal(p.done, 2)
  assert.equal(p.heartsSpent, 0)
})
test('forge migration, independent pity per part, S cap and mod switching', async () => {
  const { forgeAction, promotion } = await import('./claw-forge.ts')
  let p = {
    ...fresh(),
    priorForge: true,
    contract: 26,
    road: 104,
    levels: [5, 5, 5],
    motor: 20,
    parts: 500,
  }
  delete p.forge
  p = restore(JSON.stringify(p))
  assert.equal(p.forge.cores, 23)
  assert.equal(p.forge.plans, 2)
  assert.equal(p.forge.tickets, 3)
  assert.equal(act(p, 'refit', 0), false)
  p.forge.plans = 15
  p.forge.cores = 40
  for (let i = 0; i < 14; i++) {
    assert.ok(forgeAction(p, 3, true, () => 0.9999))
    p = restore(JSON.stringify(p))
    assert.equal(p.motor, 20)
    assert.equal(promotion(p, 1).rate, 60)
  }
  assert.equal(p.forge.tiers[3], 3)
  assert.equal(p.forge.cores, 9)
  assert.equal(p.parts, 275)
  assert.equal(act(p, 'promote', 3), false)
  assert.ok(act(p, 'refit', 3))
  assert.equal(mission(p).rig.mod, 3)
  assert.ok(act(p, 'refit', 0))
  assert.equal(mission(p).rig.mod, 0)
  assert.equal(p.equipment, 0)
  assert.ok(act(p, 'equip', 1))
  assert.equal(mission(p).rig.mod, -1)
})
test('forge jobs on campaign bosses unlock all four plans, preserving the first ticket', async () => {
  const p = { ...fresh(), contract: 14, road: 59, done: 3, paidSteps: 3 }
  const win = (i) => {
    const s = mission(p)
    s.outcome = 'escape'
    s.powered = true
    s.pick = i ?? s.rig.bossIndex
    report(p, s)
  }
  win()
  assert.equal(p.forge.tickets, 1)
  assert.equal(p.forge.cores, 0)
  for (let n = 16; n <= 57; n++) {
    p.done = p.paidSteps = 3
    p.road = (n - 1) * 4 + 3
    if (n < 28) assert.equal(mission(p).rig.job, -1)
    while (mission(p).rig.cover !== undefined) win(mission(p).rig.cover)
    win()
    if (n === 27) assert.deepEqual([p.forge.cores, p.forge.plans], [3, 2])
  }
  assert.equal(p.forge.plans, 15)
  assert.equal(p.forge.tickets, 3)
  assert.equal(p.forge.cores, 37)
})

test('low gear extends lift only and the crowned dragon assists once on the next lap', () => {
  const p = { ...fresh(), contract: 9, road: 36, motor: 20, coached: true, priorForge: true }
  p.forge.plans = 8
  const measure = () => {
    const m = mission(p)
    const grip = solve(m, m.rig.bonus)
    const base = grip.rig.capacity
    let s = release(grip, () => 0.999)
    let lift = 0,
      carry = 0
    for (let n = 0; n < 480 && s.phase !== 'result'; n++) {
      const phase = s.phase
      s = step(s)
      if (phase === 'lift') lift++
      if (phase === 'carry' && s.boostNow) carry++
    }
    assert.equal(s.outcome, 'escape')
    return [base, lift, carry, s.liftBonus]
  }
  const [base] = measure()
  assert.ok(act(p, 'refit', 3))
  assert.deepEqual(measure(), [base, 73, 0, 25])
  p.forge.tiers[3] = 3
  assert.deepEqual(measure(), [base, 61, 42, 35])
  const q = { ...fresh(), contract: 99, road: 399, done: 3, loops: 1, partner: 73 }
  q.royalBook[73] = true
  const m = mission(q)
  const grip = solve(m, m.rig.bossIndex)
  grip.rig.weights[grip.pick] = grip.rig.capacity + 40
  const assisted = release(grip, () => 0.999)
  assert.equal(assisted.liftBonus, 40)
  report(q, { ...assisted, outcome: 'drop' })
  assert.equal(mission(q).rig.dragon, false)
})

test('spring and tyrannosaur impulses move nearby prizes only on the first layer', () => {
  const p = {
    ...fresh(),
    priorForge: true,
    contract: 26,
    road: 107,
    done: 3,
    motor: 20,
    partner: 19,
    stageCards: [4, 6, 0],
  }
  p.royalBook[19] = true
  p.levels[2] = 5
  p.forge.plans = 4
  assert.ok(act(p, 'refit', 2))
  const m = mission(p)
  const grip = solve(m, m.rig.cover)
  const control = finish({ ...grip, rig: { ...grip.rig, rex: false, mod: -1 } })
  const actual = finish(grip)
  assert.ok(actual.roar && actual.burst)
  assert.ok(actual.live.some((t, i) => i !== grip.pick && Math.abs(t.x - control.live[i].x) > 0.01))
  assert.equal(actual.outcome, 'escape')
  report(p, actual)
  assert.equal(mission(p).rig.freshCover, false)
})

test('paid legacy piles keep their exact budget only until the next restart', async () => {
  const { maxLives } = await import('./claw-journey.ts')
  const old = { ...fresh(), contract: 38, road: 155, done: 3, heartsSpent: 4, removedLayers: 1 }
  delete old.legacyStack
  let p = restore(JSON.stringify(old))
  assert.equal(maxLives(p), 6)
  assert.equal(mission(p).rig.covers.length, 2)
  p = restore(JSON.stringify(p))
  assert.equal(maxLives(p), 6)
  p.heartsSpent = 6
  assert.ok(act(p, 'restart'))
  p.done = 3
  assert.equal(maxLives(p), 3)
  assert.equal(mission(p).rig.cover, undefined)
})

test('onboarding gates and early rerolls stay consistent through the first 23 stages', async () => {
  const { deal, draftPool } = await import('./claw-nightline.ts')
  for (let road = 0; road < 92; road++) {
    const p = { ...fresh(), road, contract: Math.floor(road / 4), done: road % 4, parts: 100, fleet: 1 }
    const m = mission(p)
    assert.equal(!!m.balls.length, road >= 36)
    assert.equal(m.rig.patrol, road >= 36 && (p.done >= 2 || m.rig.trait === 5))
    assert.equal(act(p, 'motor'), road >= 12)
    p.crew[1] = 1
    assert.equal(act(p, 'staff', 1), road >= 88)
    if (road >= 36) {
      p.stageCards = [4]
      assert.equal(mission(p).balls.length, 0)
      assert.ok(mission(p).rig.kit.clean)
    }
  }
  for (const a of draftPool.filter((i) => i !== 4))
    for (const b of draftPool.filter((i) => i !== 4 && i !== a)) {
      const held = [a, b]
      let first = deal(false, Math.random, held, [], false)
      for (let j = 0; j < 10; j++) {
        const next = deal(false, Math.random, held, first, false)
        assert.equal(new Set([...next, ...held, 4]).size, 6)
        assert.equal(next.filter((i) => first.includes(i)).length, 0)
        first = next
      }
    }
})

test('major systems have separate thresholds, older saves retain open menus', async () => {
  const { available, crewReady, tabOpen } = await import('./claw-journey.ts')
  const { forgeReady } = await import('./claw-forge.ts')
  for (let road = 0; road < 110; road++) {
    const p = { ...fresh(), road, contract: Math.floor(road / 4), done: road % 4 }
    assert.equal(tabOpen(p, 5), road >= 20)
    assert.equal(tabOpen(p, 0), road >= 12)
    assert.equal(available(p, 'train'), road >= 68)
    assert.equal(available(p, 'order'), road >= 76)
    assert.equal(crewReady(p), road >= 88)
    assert.equal(forgeReady(p), road >= 108)
  }
  let p = { ...fresh(), contract: 8, road: 32 }
  delete p.progression
  p = restore(JSON.stringify(restore(JSON.stringify(p))))
  assert.ok(available(p, 'train') && available(p, 'order') && crewReady(p) && forgeReady(p))
})

test('normal catches never recruit, boss drops and draws persist independently from the crew', async () => {
  const { drawPet, petPool, petOdds, recruitAt, crewUpgrade } = await import('./claw-journey.ts')
  const p = fresh()
  function catchAt(stage, done) {
    Object.assign(p, { road: (stage - 1) * 4 + done, contract: stage - 1, done, paidSteps: done })
    const s = mission(p)
    s.pick = s.rig.bossIndex ?? s.rig.bonus
    s.outcome = 'escape'
    report(p, s)
    return s.rig.toys[s.pick]
  }
  for (let i = 1; i <= 5; i++) {
    catchAt(i, 0)
    assert.ok(!p.pets.some(Boolean))
    catchAt(i, 3)
  }
  assert.equal(p.pets[0], 1)
  assert.ok(act(p, 'partner', 0))
  const normal = catchAt(6, 0)
  const saved = restore(JSON.stringify(p))
  assert.equal(saved.pets[normal], Number(normal === 0))
  assert.equal(act(saved, 'partner', 1), false)
  p.parts = 1000
  assert.ok(!act(p, 'evolve', 0))
  p.petTickets = 1
  assert.equal(drawPet(p), undefined)
  p.petTickets = 0
  for (let i = 6; i <= 11; i++) catchAt(i, 3)
  assert.equal(p.petTickets, 1)
  assert.equal(p.pets.filter(Boolean).length, 2)
  assert.equal(petPool(p).length, 9)
  assert.equal(petOdds(p).find((row) => row.id === 19).percent, '0.30')
  assert.ok(Math.abs(petOdds(p).reduce((sum, o) => sum + Number(o.percent), 0) - 100) < 0.1)
  const before = p.crew.slice()
  assert.equal(
    drawPet(p, () => 0),
    1,
  )
  assert.equal(drawPet(p), undefined)
  assert.deepEqual(p.crew, before)
  const restored = restore(JSON.stringify(p))
  assert.equal(restored.petTickets, 0)
  assert.equal(restored.pets[0], 1)
  assert.equal(restored.pets[1], 1)
  assert.ok(!crewUpgrade(restored, 0).ready)
  restored.road = 52
  assert.ok(act(restored, 'evolve', 0))
  assert.ok(act(restored, 'evolve', 0))
  assert.ok(act(restored, 'evolve', 0))
  assert.ok(act(restored, 'evolve', 0))
  assert.equal(restored.crewLevels[0], 5)
  assert.ok(!act(restored, 'evolve', 0))
  assert.equal(recruitAt(20), false)
  assert.equal(recruitAt(99), true)
})

test('all pre-workshop prizes fit and the power grip removes slick stage pressure in all four rounds', async () => {
  const { chargeGrip } = await import('./claw-engine.ts')
  for (let road = 0; road < 12; road++) {
    const r = mission({ ...fresh(), road, done: road % 4, contract: Math.floor(road / 4) }).rig
    assert.ok(r.weights.every((g) => g <= r.capacity))
  }
  for (let done = 0; done < 4; done++) {
    const m = mission({ ...fresh(), contract: 7, done, road: 28 + done, coached: true, motor: 4 })
    const v = solve(m, m.rig.bonus)
    const power = chargeGrip(v, 800)
    assert.equal(slipRisk(v), 0.8)
    assert.ok(slipRisk(power) < 0.4)
    assert.equal(release(v, () => 0.5).slipCause, 'slip')
    assert.equal(release(power, () => 0.5).slip, undefined)
  }
})

test('campaign cards roll grade first and retain common > rare > epic > legendary after redraws', async () => {
  const { deal, passGrade, cardOdds } = await import('./claw-nightline.ts')
  let seed = 931
  const random = () => ((seed = Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  for (const obstacles of [false, true]) {
    const exact = [0, 0, 0, 0]
    for (let i = 0; i < 100; i++)
      exact[passGrade[deal(false, () => (i + 0.5) / 100, [], [], obstacles)[0]]]++
    assert.deepEqual(exact, cardOdds)
    for (const reroll of [false, true]) {
      const tally = [0, 0, 0, 0]
      for (let i = 0; i < 10000; i++) {
        const held = []
        for (let stop = 1; stop <= 3; stop++) {
          let hand = deal(false, random, held, [], obstacles)
          if (reroll) hand = deal(false, random, held, hand, obstacles)
          for (const id of hand) tally[passGrade[id]]++
          held.push(hand[Math.floor(random() * 3)])
        }
      }
      for (let i = 1; i < 4; i++) assert.ok(tally[i - 1] > tally[i], JSON.stringify(tally))
      assert.ok(tally[3] < 0.05 * 90000)
    }
  }
})
test('lower grade motor, grip pad, speed reducer and booster affect the actual rig and clear after a boss', () => {
  const p = { ...fresh(), contract: 56, done: 2, road: 226, motor: 15, coached: true }
  const m = (cards) => mission({ ...p, stageCards: cards }).rig
  const before = m([])
  assert.equal(m([10]).capacity, before.capacity + 40)
  assert.equal(m([13]).capacity, before.capacity + 70)
  assert.equal(m([11]).magnet, before.magnet + 6)
  assert.equal(m([12]).speed, before.speed * 0.75)
  assert.equal(m([10, 13]).capacity, before.capacity + 110)
  const boss = { ...p, contract: 14, road: 59, done: 3, stageCards: [10, 11, 12] }
  const s = mission(boss)
  report(boss, finish(solve(s, s.rig.bossIndex)))
  assert.deepEqual(boss.stageCards, [])
})

test('stage recruits never appear on a pet ticket, including old saves with every crown', async () => {
  const {
    stagePets,
    ticketPets,
    petPool,
    drawPet,
    petOdds,
    petGrade,
    royalToy,
    recruitAt,
    crewUpgrade,
  } = await import('./claw-journey.ts')
  assert.equal(stagePets.length, 13)
  assert.equal(ticketPets.length, 35)
  const counts = (ids) => [0, 1, 2, 3].map((tier) => ids.filter((i) => petGrade(i) === tier).length)
  assert.deepEqual(counts(stagePets), [6, 6, 1, 0])
  assert.deepEqual(counts(ticketPets), [0, 11, 12, 12])
  assert.equal(new Set([...stagePets, ...ticketPets]).size, 48)
  const p = { ...fresh(), road: 396, contract: 99, crowns: 255, petTickets: 2000 }
  p.royalBook.fill(true)
  for (let n = 1; n <= 99; n++) assert.equal(stagePets.includes(royalToy(n)), recruitAt(n))
  assert.deepEqual(petPool(p), ticketPets)
  assert.ok(petOdds(p).every((row) => ticketPets.includes(row.id)))
  const prizes = new Set(Array.from({ length: 2000 }, (_, i) => drawPet(p, () => i / 2000)))
  assert.deepEqual(prizes, new Set(ticketPets))
  assert.ok(stagePets.every((id) => !p.pets[id]))
  const old = restore(JSON.stringify(p))
  for (const id of stagePets) {
    old.pets[id] = 1
    old.crewLevels[id] = 4
    assert.equal(crewUpgrade(old, id).required, 1)
  }
  assert.deepEqual(petPool(old), ticketPets)
})

test('tier progression increases real reach and legendary powers survive a reload without bypassing overload', async () => {
  const { maxLives } = await import('./claw-journey.ts')
  const p = { ...fresh(), coached: true, contract: 13, done: 3, road: 55 }
  const get = (...stageCards) => restore(JSON.stringify({ ...p, stageCards }))
  const pressure = (...ids) => mission(get(...ids)).rig.capacity
  assert.deepEqual(
    [10, 13, 6].map((id) => pressure(id) - pressure()),
    [40, 70, 100],
  )
  assert.equal(maxLives(get(6)), maxLives(get()) + 1)
  assert.equal(maxLives(get(8, 6)), maxLives(get()) + 2)
  const reach = (...ids) => solve(mission(get(...ids)), 0).aimRadius
  for (const [id, mm] of [
    [11, 6],
    [1, 12],
    [9, 16],
    [0, 18],
  ])
    assert.equal(Math.round(reach(id) - reach()), mm)
  const v = solve(mission(get(0)), 0)
  v.rig.weights[v.pick] = v.rig.capacity
  assert.equal(slipRisk(v), 0)
  v.rig.weights[v.pick] += 160
  assert.ok(slipRisk(v) > 0.5)
})

test('pet tier changes actual gameplay units at each level and all legendary traits require equipping', async () => {
  const { ticketPets, stagePets, petGrade, companionEffect, petExtra, bonusKit } =
    await import('./claw-journey.ts')
  const p = { ...fresh(), contract: 20, road: 80, coached: true }
  const pets = [...stagePets, ...ticketPets]
  assert.equal(pets.length, 48)
  for (const i of pets) {
    assert.equal(!!petExtra(p, i), petGrade(i) === 3)
  }
  const base = mission(p).rig
  for (let level = 1; level <= 5; level++) {
    p.crewLevels.fill(level)
    const byRole = new Map()
    for (const i of pets) {
      const [label, unit] = companionEffect(p, i)
      const grade = petGrade(i),
        value = parseInt(unit)
      for (const [other, score] of byRole.get(label) ?? []) {
        if (grade !== other) assert.ok((grade - other) * (value - score) > 0)
      }
      byRole.set(label, [...(byRole.get(label) ?? []), [grade, value]])
      const q = { ...p, partner: i }
      const actual = mission(q).rig
      if (label === '집게 하중') assert.equal(actual.capacity - base.capacity, value)
      if (label === '허용 거리') assert.equal(actual.reach - base.reach, value)
      if (label === '상자 허용 거리') assert.equal(actual.boxReach, value)
      if (label === '인형 감속')
        assert.ok(Math.abs(actual.speed / base.speed - (1 - value / 100)) < 1e-8)
      if (label === '구출 부품') assert.equal(bonusKit(q).parts - bonusKit(p).parts, value)
    }
  }
  assert.equal(mission({ ...p, partner: 19 }).rig.reach - base.reach, 6)
  assert.equal(mission({ ...p, partner: 73 }).rig.reach - base.reach, 0)
  assert.equal(bonusKit({ ...p, partner: 28 }).parts - bonusKit(p).parts, 1)
  assert.equal(mission({ ...p, partner: 46 }).rig.capacity - base.capacity, 25)
  assert.equal(mission(p).rig.capacity, base.capacity)
})

test('the three visual hinge pins stay rigid in transit and reopen on release', async () => {
  const { fingers } = await import('./claw-physics.ts')
  const { blend } = await import('./claw-engine.ts')
  for (const [n, done] of [
    [4, 2],
    [10, 1],
    [57, 3],
    [99, 3],
  ]) {
    const m = mission({
      ...fresh(),
      coached: true,
      contract: n - 1,
      done,
      road: (n - 1) * 4 + done,
      motor: 26,
      stageCards: [4, 6],
    })
    let s = release(solve(m, m.rig.cover ?? m.rig.bossIndex ?? m.rig.bonus), () => 0.999)
    let frames = 0,
      opened = false
    for (let tick = 0; tick < 400 && s.phase !== 'result'; tick++) {
      const prev = s
      s = step(s)
      if (!prev.claws) continue
      const half = blend(prev, s, 0.5)
      for (const [i, j] of half.claws.entries()) {
        const a = fingers[i]
        assert.ok(
          Math.hypot(
            j.x - half.cx - 43 * Math.cos(a),
            j.y - half.cy + 86,
            j.z - half.cz - 43 * Math.sin(a),
          ) < 1e-8,
        )
        assert.ok(Math.abs(Math.hypot(...j.q) - 1) < 1e-8)
        if (s.latched && ['lift', 'carry'].includes(s.phase) && s.grip === 1) {
          frames++
          assert.deepEqual(s.claws[i].q, prev.claws[i].q)
        }
        if (
          s.phase === 'carry' &&
          s.grip < 0.8 &&
          j.q.some((v, k) => Math.abs(v - prev.claws[i].q[k]) > 0.001)
        )
          opened = true
      }
    }
    assert.ok(frames > 180 && opened)
    assert.equal(s.outcome, 'escape')
  }
})

test('motor cutoff is inclusive, deterministic and calculated after the actual lift bonuses', async () => {
  const { liftReading, chargeGrip } = await import('./claw-engine.ts')
  for (const [stage, cap] of [
    [3, undefined],
    [4, 120],
    [8, 120],
    [9, 100],
    [21, 90],
    [39, 80],
    [57, 75],
    [75, 70],
    [99, 70],
  ]) {
    assert.equal(mission({ ...fresh(), contract: stage - 1, road: (stage - 1) * 4 }).rig.overload, cap)
  }
  const m = mission({
    ...fresh(),
    contract: 38,
    road: 152,
    motor: 10,
    coached: true,
    stageCards: [0, 4],
  })
  const s = solve(m, m.rig.bonus),
    r = s.rig
  r.weights[s.pick] = r.capacity + r.overload
  assert.equal(liftReading(r, s.pick).needed, 1)
  assert.equal(slipRisk(s), 1)
  for (const luck of [0, 0.999999, 1]) {
    const end = finish(s, luck)
    assert.equal(end.failure, 'strain')
    assert.equal(end.outcome, 'drop')
    assert.ok(!end.releasedAtExit)
  }
  assert.equal(finish(chargeGrip(s, 800)).outcome, 'escape')
  assert.equal(finish({ ...s, rig: { ...r, mod: 3, tier: 1 } }).outcome, 'escape')
  r.weights[s.pick]--
  assert.equal(liftReading(r, s.pick).needed, 0)
  assert.ok(slipRisk(s) < 1)
  assert.equal(finish(s).outcome, 'escape')
})
test('ultra grip is locked until stage 12, halves slip, never bypasses a hard cutoff', async () => {
  const { chargeMeter, chargeGrip } = await import('./claw-engine.ts')
  const play = (contract) => {
    const m = mission({
      ...fresh(),
      road: contract * 4,
      contract,
      motor: 8,
      gripTrained: true,
      coached: true,
    })
    return solve(m, m.rig.bonus)
  }
  const before = play(10),
    s = play(11)
  assert.equal(chargeGrip(before, 1100), before)
  assert.equal(
    Array.from({ length: 1200 }, (_, i) => chargeMeter(i, true)).filter((x) => x.gold).length,
    400,
  )
  assert.equal(
    Array.from({ length: 1200 }, (_, i) => chargeMeter(i, true)).filter((x) => x.ultra).length,
    200,
  )
  assert.equal(chargeGrip(s, 999).rig.capacity, s.rig.capacity + 40)
  assert.equal(chargeGrip(s, 1000).rig.capacity, s.rig.capacity + 70)
  assert.equal(chargeGrip(s, 1200).ultra, true)
  for (let i = 0; i <= 1200; i++) assert.deepEqual(chargeMeter(i, true), chargeMeter(2400 - i, true))
  assert.equal(chargeGrip(s, 1400).ultra, true)
  assert.equal(chargeGrip(s, 1401).rig.capacity, s.rig.capacity + 40)
  assert.equal(chargeGrip(s, 1801), s)
  assert.equal(chargeGrip(s, 2400), s)
  const red = chargeGrip(s, 1100)
  assert.equal(slipRisk(red), slipRisk({ ...red, ultra: false }) / 2)
  red.rig.weights[s.pick] = red.rig.capacity + red.rig.overload
  assert.equal(slipRisk(red), 1)
})
test('first pet ticket lists exactly 0.30 percent legendary and uses the displayed table', async () => {
  const { drawPet, petOdds, stagePets, petGrade } = await import('./claw-journey.ts')
  const p = { ...fresh(), road: 44, contract: 11, petTickets: 10000 }
  const rows = petOdds(p)
  assert.equal(
    rows.filter((o) => petGrade(o.id) === 3).reduce((s, r) => s + r.units, 0),
    30,
  )
  for (let i = 0; i < 10000; i++) drawPet(p, () => (i + 0.5) / 10000)
  for (const { id, units } of rows) assert.equal(p.pets[id], units)
  assert.ok(stagePets.every((id) => !p.pets[id]))
})
