import test from 'node:test'
import assert from 'node:assert/strict'
import {
  Clock,
  EXIT,
  STEP,
  R,
  EAR,
  layouts,
  measure,
  onEar,
  ready,
  press,
  release,
  next,
  step,
  roll,
} from './claw-engine.ts'

function tick(s, n) {
  for (let i = 0; i < n; i++) s = step(s)
  return s
}
function attempt(i, ticks) {
  return release(tick(press(ready(i)), ticks))
}

test('ear intersection clips the aperture to both ends and classifies exact thresholds', () => {
  const p = { x: 0, y: 0, a: 0 }
  for (const [length, kind] of [
    [0, 'miss'],
    [7.99, 'miss'],
    [8, 'shallow'],
    [95.99, 'shallow'],
    [96, 'deep'],
    [120, 'deep'],
  ]) {
    for (const y of [-R - EAR - 60 + length, -R + 60 - length]) {
      const hit = measure(p, 0, y)
      assert.ok(Math.abs(hit.depth - length) < 1e-6)
      assert.equal(hit.kind, kind)
    }
  }
  assert.equal(measure(p, 61, -140).depth, 0)
})

const windows = [
  [40, 45, 60, 66],
  [52, 57, 74, 80],
  [32, 37, 53, 58],
  [61, 67, 85, 92],
]
for (const [i, [start, good, last, end]] of windows.entries()) {
  test('layout ' + (i + 1) + ' has the intended grab window and outcomes for every tick', () => {
    let rolling = press(ready(i))
    for (let j = 1; j <= 130; j++) {
      rolling = step(rolling)
      let s = release(rolling)
      const kind = j < start || j > end ? 'miss' : j < good || j > last ? 'shallow' : 'deep'
      assert.equal(s.hit.kind, kind, 'tick ' + j)
      assert.deepEqual(s.p, roll(i, j))
      const original = s.p
      const phases = new Set()
      for (let n = 0; n < 240 && s.phase !== 'result'; n++) {
        phases.add(s.phase)
        const prev = s
        s = step(s)
        if (['close', 'down'].includes(s.phase)) assert.deepEqual(s.p, original)
        if (s.phase === 'fall' && kind === 'shallow') assert.ok(Math.abs(s.p.x - prev.p.x) < 15)
        if (s.phase === 'carry') {
          const mid = onEar(s.p, s.hit.mid)
          assert.ok(Math.abs(Math.hypot(mid.x - s.cx, mid.y - s.cy) - Math.abs(s.hit.dist)) < 1e-6)
        }
      }
      assert.equal(s.phase, 'result')
      assert.equal(s.outcome, { miss: 'miss', shallow: 'drop', deep: 'escape' }[kind])
      assert.equal(phases.has('carry'), kind === 'deep')
      if (kind === 'deep') {
        assert.equal(s.p.x, EXIT)
        assert.equal(press(s), s)
        assert.deepEqual(next(s), ready((i + 1) % layouts.length))
      } else {
        assert.equal(s.p.y, layouts[i].floor)
        assert.equal(next(s), s)
        assert.deepEqual(press(s), press(ready(i)))
      }
    }
  })
}
test('shortest tap advances once and cannot restart during the claw animation', () => {
  let s = attempt(0, 0)
  assert.equal(s.ticks, 1)
  for (let i = 0; i < 100; i++) {
    assert.equal(press(s), s)
    assert.equal(release(s), s)
    s = step(s)
  }
})
test('holding past the rim returns through a playable window on all layouts', () => {
  for (let i = 0; i < layouts.length; i++) {
    let s = tick(press(ready(i)), 130),
      again = false
    for (let j = 0; j < 165; j++) {
      s = step(s)
      if (s.hit.kind === 'deep') again = true
      assert.ok(s.p.x >= layouts[i].start && s.p.x <= 450)
    }
    assert.ok(again)
  }
})
test('30, 60, 90, 120 and 144 Hz render schedules agree at boundary timestamps', () => {
  for (const elapsed of [2, 665, 750, 849, 1000, 1017, 1222]) {
    const expected = attempt(0, Math.floor(elapsed / STEP + 1e-7))
    for (const hz of [30, 60, 90, 120, 144]) {
      const c = new Clock()
      c.set(press(ready()), 13)
      for (let t = 0; t < elapsed; t += 1000 / hz) c.advance(t + 13)
      const frame = c.advance(elapsed + 13)
      assert.deepEqual(frame.p, c.current.p)
      assert.deepEqual(release(c.current), expected)
    }
  }
})
test('stale frames do not rewind and suspension has limited catch-up', () => {
  const c = new Clock()
  c.set(press(ready()), 100)
  c.advance(200)
  c.advance(190)
  assert.equal(c.current.ticks, 6)
  c.advance(60200)
  assert.equal(c.current.ticks, 21)
})
