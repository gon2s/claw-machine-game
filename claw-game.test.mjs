// Execute the shipped HTML and its React event handlers without opening a browser.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { appendFileSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const require = createRequire(import.meta.url)
const home = process.env.HOME || ''
function dependency(name, fallback) {
  try {
    return require(name)
  } catch (err) {
    if (err.code !== 'MODULE_NOT_FOUND') throw err
    return require(resolve(fallback, name))
  }
}
const { JSDOM, VirtualConsole } = dependency(
  'jsdom',
  process.env.CLAW_DEPS || join(home, 'github/WDP/react-vite-boilerplate/node_modules'),
)
const { createCanvas, Path2D } = dependency(
  '@napi-rs/canvas',
  process.env.CLAW_CANVAS_DEPS ||
    join(home, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'),
)
const html = readFileSync(new URL('./뽑혀야-산다.html', import.meta.url), 'utf8')

async function load(
  t,
  debug = true,
  storage = {},
  pilot = false,
  query = '',
  keepSplash = false,
  route = '',
) {
  let now = 0,
    frame = 0,
    resize
  const frames = new Map()
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', (e) => errors.push(e.cause ?? e))
  const page = route
    ? readFileSync(
        new URL(route.startsWith('v3/') ? './claw-v3.html' : './claw-v2.html', import.meta.url),
        'utf8',
      )
    : html
  const dom = new JSDOM(page, {
    runScripts: 'dangerously',
    url:
      'http://localhost/' +
      route +
      '?' +
      (debug ? 't&' : '') +
      (pilot === 'claw' ? 'claw' : pilot === 'fps' ? 'claw&fps' : pilot ? '' : 'classic') +
      query,
    pretendToBeVisual: true,
    virtualConsole,
    beforeParse(w) {
      for (const [k, v] of Object.entries(storage)) w.localStorage.setItem(k, v)
      w.performance.now = () => now
      w.requestAnimationFrame = (f) => {
        frames.set(++frame, f)
        return frame
      }
      w.cancelAnimationFrame = (id) => frames.delete(id)
      w.ResizeObserver = class {
        constructor(f) {
          resize = f
        }
        observe() {}
        disconnect() {}
      }
      w.matchMedia = () => ({ matches: false })
      w.Path2D = Path2D
      const proto = w.HTMLCanvasElement.prototype
      Object.defineProperty(proto, 'clientWidth', {
        get() {
          return w.innerWidth
        },
      })
      w.innerWidth = 405
      // Sync backing store dimensions even when React resizes a mounted canvas.
      for (const k of ['width', 'height']) {
        const desc = Object.getOwnPropertyDescriptor(proto, k)
        Object.defineProperty(proto, k, {
          ...desc,
          set(n) {
            desc.set.call(this, n)
            if (this.native) this.native[k] = n
          },
        })
      }
      proto.getContext = function () {
        if (!this.native) {
          this.native = createCanvas(this.width, this.height)
          const ctx = this.native.getContext('2d'),
            draw = ctx.drawImage.bind(ctx)
          ctx.drawImage = (source, ...args) => draw(source.native ?? source, ...args)
        }
        return this.native.getContext('2d')
      }
    },
  })
  const w = dom.window,
    find = (sel) => w.document.querySelector(sel)
  const flush = async () => {
    await delay(5)
    if (errors.length) throw errors[0]
    const main = find('main')
    if (main && process.env.CLAW_SCENES) {
      appendFileSync(process.env.CLAW_SCENES, JSON.stringify(main.outerHTML) + '\n')
    }
  }
  t.after(() => {
    w.close()
    if (errors.length) throw errors[0]
  })
  for (let n = 0; n < 30 && !frame; n++) await flush()
  assert.ok(frame, 'app mounted')
  const state = find('main').dataset
  const records = () => JSON.parse(w.sessionStorage.getItem('claw-rabbit:log'))
  async function run(ms) {
    const target = now + ms
    while (now < target) {
      now = Math.min(now + 100, target)
      const batch = [...frames.values()]
      frames.clear()
      for (const paint of batch) paint(now)
    }
    await flush()
  }
  async function pointer(type, id = 1, sel = '.game') {
    find(sel).dispatchEvent(
      new w.PointerEvent(type, {
        pointerId: id,
        pointerType: 'touch',
        isPrimary: id === 1,
        button: 0,
        bubbles: true,
        cancelable: true,
      }),
    )
    await flush()
  }
  async function key(code, type = 'keydown', sel) {
    const el = sel ? find(sel) : w
    el.dispatchEvent(new w.KeyboardEvent(type, { bubbles: true, code, cancelable: true }))
    await flush()
  }
  async function click(sel) {
    assert.ok(find(sel), sel)
    find(sel).click()
    await flush()
  }
  if (!keepSplash && find('.bootSplash')) await click('.bootSplash')
  return { w, find, state, run, records, pointer, key, click, flush, resize }
}

test('retired classic link opens the crane and exposes no second control scheme', async (t) => {
  const g = await load(t)
  assert.equal(g.state.screen, 'title')
  await g.click('[data-start]')
  assert.ok(!g.find('[data-story]'))
  assert.doesNotMatch(g.find('main').textContent, /토끼 탈출/)
  await g.click('[data-grab]')
  assert.equal(g.state.rescue, 'true')
  assert.ok(g.find('.grab'))
})
test('interrupting a descending claw preserves the committed drop and does not double pay', async (t) => {
  const g = await load(t, true, coachedSave(), 'claw')
  await g.run(100)
  await g.click('.grab')
  await g.run(100)
  g.w.dispatchEvent(new g.w.Event('blur'))
  await g.flush()
  await g.run(6000)
  assert.equal(g.state.phase, 'down')
  await g.click('.panel .primary')
  await g.run(2900)
  assert.equal(g.state.outcome, 'miss')
  assert.equal(g.records().filter((r) => r.event === 'result').length, 1)
  assert.equal(journey(g).spent, 1)
})
test('coin exchange takes exactly 30 and supplies 2 parts, with insufficient funds disabled', async (t) => {
  const p = fresh()
  p.road = 12
  p.coins = 31
  p.parts = 0
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-resource=coins]')
  await g.click('.resourceInfo button')
  await g.click('.exchange')
  assert.equal(journey(g).coins, 1)
  assert.equal(journey(g).parts, 2)
  assert.ok(g.find('.exchange').disabled)
})
test('escape keyup leaves pause open and the parked claw resumes at the same position', async (t) => {
  const g = await load(t, false, coachedSave(), 'claw')
  await g.click('.right')
  await g.run(120)
  const pos = g.find('.aimHint').dataset.position
  await g.key('Escape')
  await g.key('Escape', 'keyup')
  assert.ok(g.find('[role=dialog]'))
  await g.click('.panel .primary')
  await g.run(100)
  assert.equal(g.find('.aimHint').dataset.position, pos)
})
import { fresh, mission } from './claw-journey.ts'
import { press, step } from './claw-engine.ts'
function journey(g) {
  return JSON.parse(g.w.localStorage.getItem('claw-rabbit:journey'))
}
function coachedSave() {
  return { 'claw-rabbit:journey': JSON.stringify({ ...fresh(), coached: true }) }
}
async function aimMarked(g, player = journey(g)) {
  if (g.state.lesson === 'view') {
    await g.click('.viewKey')
    for (let step = 0; step < 3 && g.state.lesson !== 'grab'; step++) {
      const key = '.' + g.state.lesson
      await g.pointer('pointerdown', 1, key)
      await g.run(1450)
      await g.pointer('pointerup', 1, key)
    }
    assert.equal(g.state.lesson, 'grab')
    return
  }
  await g.run(110)
  const rig = mission(player).rig
  const q = rig.slots[rig.bonus]
  for (const [d, m, n] of [
    [q.z + 48, '.up', '.down'],
    [q.x - 340, '.left', '.right'],
  ]) {
    for (let i = 0; i < Math.round(Math.abs(d) / 18); i++) await g.click(d < 0 ? m : n)
  }
  await g.run(90)
}
async function pickMarked(g, player = journey(g)) {
  await aimMarked(g, player)
  await g.click('.grab')
  await g.run(2800)
}
test('title, guide, route, lobby and crane are separate. Tutorial progress persists', async (t) => {
  const g = await load(t, false, {}, true)
  assert.equal(g.state.screen, 'title')
  g.w.Math.random = () => 0.999
  assert.equal(g.find('.cabinetDeck'), null)
  await g.click('.titleActions>div button')
  await g.run(200)
  assert.doesNotMatch(g.find('.how').textContent, /토끼/)
  await g.run(200)
  await g.click('.how header button')
  assert.equal(g.state.screen, 'title')
  await g.click('[data-start]')
  assert.equal(g.state.screen, 'lobby')
  assert.equal(g.find('[data-tab="0"]'), null)
  await g.click('.concourse nav button')
  assert.equal(g.w.document.querySelectorAll('.route li').length, 11)
  await g.click('.route header button')
  await g.click('[data-grab]')
  assert.equal(g.state.rescue, 'true')
  await pickMarked(g)
  await g.click('.next')
  await pickMarked(g)
  await g.click('.next')
  assert.equal(g.state.step, '1-3')
  assert.equal(g.state.phase, 'roll')
  for (const left of [2, 1, 0]) {
    await g.click('.grab')
    await g.run(3200)
    assert.notEqual(g.state.outcome, 'escape')
    assert.equal(journey(g).heartsSpent, 3 - left)
    await g.click('.next')
    if (left) assert.equal(g.state.step, '1-3')
  }
  assert.equal(g.state.step, '1-1')
  await pickMarked(g)
  await g.click('.next')
  assert.equal(g.state.step, '1-2')
  g.find('.game').getBoundingClientRect = () => ({ width: 405, left: 0 })
  await g.pointer('pointerdown')
  g.w.dispatchEvent(new g.w.PointerEvent('pointermove', { pointerId: 1, clientX: 220 }))
  await g.pointer('pointerup')
  await g.run(1000)
  assert.equal(g.find('.aimHint').dataset.position, '340,-48')
  const before = journey(g)
  const round = mission(before).rig
  const target = round.toys[round.bonus]
  await aimMarked(g)
  assert.equal(g.state.phase, 'roll')
  assert.equal(g.find('.aimHint').dataset.kind, 'deep')
  await g.click('.grab')
  await g.run(2550)
  assert.equal(g.state.outcome, 'escape')
  assert.equal(journey(g).lastToy, target)
  // Replaying a previously paid step cannot award a second crew member.
  assert.equal(before.crew[target], 1)
  assert.equal(journey(g).crew[target], before.crew[target])
  assert.equal(journey(g).coins, before.coins)
  assert.equal(g.state.level, '1')
  assert.ok(!g.find('.openUnlock'))
  await g.click('.homeKey')
  assert.equal(g.state.screen, 'lobby')
  const resumed = await load(t, false, { ...g.w.localStorage }, true)
  assert.equal(journey(resumed).road, 2)
  assert.equal(journey(resumed).equipment, -1)
})
test('arrows steer both axes and dragging never moves or releases the claw', async (t) => {
  const g = await load(t, false, coachedSave(), true)
  await g.click('[data-start]')
  await g.click('[data-grab]')
  const pos = async () => {
    await g.run(50)
    return g.find('.aimHint').dataset.position
  }
  assert.equal(await pos(), '340,-48')
  g.find('.game').getBoundingClientRect = () => ({ width: 405, left: 0 })
  await g.pointer('pointerdown')
  g.w.dispatchEvent(new g.w.PointerEvent('pointermove', { pointerId: 1, clientX: 88, clientY: 425 }))
  await g.pointer('pointerup')
  assert.equal(await pos(), '340,-48')
  for (const [dir, after] of [
    ['up', '340,-66'],
    ['right', '358,-66'],
    ['down', '358,-48'],
    ['left', '340,-48'],
  ]) {
    await g.click('.' + dir)
    assert.equal(await pos(), after)
  }
  await g.pointer('pointerdown', 1, '.up')
  await g.run(1500)
  await g.pointer('pointerup', 1, '.up')
  assert.equal(await pos(), '340,-312')
  await g.click('.down')
  await g.click('.down')
  for (let i = 0; i < 3; i++) await g.click('.right')
  await g.run(2550)
  assert.equal(g.state.phase, 'roll')
  assert.equal(journey(g).attempts, 0)
  assert.equal(g.find('.aimHint').dataset.kind, 'deep')
  const wanted = mission(journey(g)).rig.toys[2]
  const grab = g.find('.grab')
  grab.click()
  grab.click()
  await g.flush()
  assert.equal(g.find('.cabinetDeck'), null)
  await g.key('Space')
  // At 1.4x the 39-tick descent ends at 464 ms, followed by 21 ticks of closing.
  await g.run(430)
  assert.equal(g.state.phase, 'down')
  await g.run(80)
  assert.equal(g.state.phase, 'close')
  await g.run(330)
  assert.equal(g.state.phase, 'lift')
  await g.run(660)
  assert.equal(g.state.phase, 'carry')
  assert.equal(g.find('.cabinetDeck'), null)
  await g.run(1400)
  assert.ok(g.find('.cabinetDeck .next'))
  assert.equal(g.state.outcome, 'escape')
  assert.equal(journey(g).attempts, 1)
  assert.equal(journey(g).crew[wanted], 1)
  assert.equal(journey(g).direct, true)
  assert.equal(journey(g).escapes, 0)
})
test('collection and train remain accessible without challenges', async (t) => {
  const p = fresh()
  p.road = 70
  p.coins = 300
  p.pets[0] = p.crew[0] = 2
  p.parts = 10
  const g = await load(t, true, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  const hub = async (i) => g.click('[data-tab="' + i + '"]')
  await hub(5)
  await g.click('[data-evolve]')
  assert.ok(journey(g).evolved[0])
  await g.click('.toLobby')
  await hub(1)
  await g.click('.hub article button')
  assert.equal(journey(g).fleet, 1)
  await g.click('.toLobby')
  assert.ok(!g.find('[data-tab="3"]'))
})
test('direct link and keyboard, pause excludes idle time and progress survives reload', async (t) => {
  const g = await load(t, false, coachedSave(), 'claw')
  assert.equal(g.state.rescue, 'true')
  await g.run(250)
  for (const code of [
    'ArrowLeft',
    'ArrowRight',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
  ]) {
    await g.key(code)
    await g.key(code, 'keyup')
  }
  await g.run(100)
  assert.equal(g.find('.aimHint').dataset.position, '358,24')
  await g.key('Space')
  await g.key('Space', 'keyup')
  await g.run(2600)
  assert.equal(g.state.outcome, 'escape')
  const before = journey(g)
  await g.click('[aria-label="일시정지"]')
  await g.run(65000)
  await g.click('.panel .primary')
  g.w.dispatchEvent(new g.w.Event('pagehide'))
  const p = journey(g)
  assert.equal(p.stats.milestones.length, 0)
  assert.ok(p.stats.ms - before.stats.ms < 4000)
  const next = await load(t, false, { ...g.w.localStorage }, true)
  assert.equal(next.state.rescue, 'true')
  assert.equal(journey(next).attempts, 1)
})
test('settings save volume, route back to pause, swap controls and preserve the parked claw', async (t) => {
  const g = await load(t, false, coachedSave(), true)
  const { w, find } = g
  let melody, volume
  const param = {
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
    setTargetAtTime(v) {
      volume = v
    },
  }
  const soundNode = () => ({
    connect(o) {
      return o
    },
    gain: param,
    frequency: param,
    start() {},
    stop() {},
  })
  w.AudioContext = class {
    state = 'running'
    currentTime = 0
    sampleRate = 8000
    createGain() {
      return soundNode()
    }
    createOscillator() {
      return soundNode()
    }
    createBuffer(n, count) {
      melody = new Float32Array(count)
      return { getChannelData: () => melody }
    }
    createBufferSource() {
      return soundNode()
    }
    async resume() {
      this.state = 'running'
    }
    async suspend() {
      this.state = 'suspended'
    }
  }
  async function adjust(name, v) {
    const el = find('input[aria-label="' + name + '"]')
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set.call(el, String(v))
    el.dispatchEvent(new w.Event('input', { bubbles: true }))
    await g.flush()
  }
  await g.click('.settingsKey')
  assert.equal(g.state.screen, 'settings')
  for (const v of [0, 100]) {
    await adjust('효과음 음량', v)
    await adjust('배경음악', v)
  }
  const effectsSwitch = '[role="switch"][aria-label="효과음"]'
  assert.equal(find(effectsSwitch).getAttribute('aria-checked'), 'true')
  await g.click(effectsSwitch)
  assert.equal(find(effectsSwitch).getAttribute('aria-checked'), 'false')
  assert.ok(find('[aria-label="효과음 음량"]').disabled)
  await adjust('배경음악', 35)
  assert.ok(melody.some((v) => v !== 0))
  assert.ok(volume > 0)
  await g.click(effectsSwitch)
  assert.equal(find('[aria-label="효과음 음량"]').value, '100')
  await adjust('효과음 음량', 45)
  await g.click('[aria-label="전체 음소거"]')
  assert.ok(find('[aria-label="효과음 음량"]').disabled)
  assert.equal(volume, 0)
  await g.click('[aria-label="전체 음소거"]')
  await g.click('.settingsBack')
  assert.equal(g.state.screen, 'title')
  await g.click('[data-start]')
  await g.click('.wallet .settingsKey')
  await g.click('[data-setting="1"]')
  await g.click('.previewKey')
  assert.equal(g.state.swap, 'true')
  await g.click('.previewKey')
  await g.click('[aria-label="방향키 오른쪽에 놓기"]')
  await g.click('[data-setting="2"]')
  await g.click('.previewKey')
  assert.equal(g.state.still, 'true')
  await g.click('.previewKey')
  for (const [key, checked] of [
    ['2D 모드', true],
    ['2D 모드', false],
    ['화면 움직임 줄이기', true],
    ['2D 모드', true],
  ]) {
    const selector = '[aria-label="' + key + '"]'
    await g.click(selector)
    assert.equal(find(selector).getAttribute('aria-checked'), String(checked))
  }
  await g.key('Escape')
  assert.equal(g.state.screen, 'lobby')
  await g.click('[data-grab]')
  await g.click('.left')
  await g.run(100)
  assert.equal(find('.aimHint').dataset.position, '322,-48')
  await g.click('.pauseKey')
  await g.click('.pauseRow .settingsKey')
  await g.click('[data-setting="1"]')
  await adjust('이동 속도', 60)
  await adjust('이동 속도', 140)
  await g.run(5000)
  await g.click('.settingsBack')
  assert.equal(g.state.screen, 'pause')
  await g.click('.panel .primary')
  await g.run(100)
  assert.equal(find('.aimHint').dataset.position, '322,-48')
  await g.click('.right')
  await g.run(100)
  assert.equal(find('.aimHint').dataset.position, '347,-48')
  const next = await load(t, false, { ...w.localStorage }, true)
  await next.click('.settingsKey')
  assert.equal(next.find('[aria-label="배경음악"]').value, '35')
  assert.equal(next.find('[aria-label="효과음 음량"]').value, '45')
  assert.equal(next.find('[aria-label="이동 속도"]').value, '140')
  assert.equal(next.state.swap, 'true')
  assert.equal(next.state.still, 'true')
  assert.equal(next.find('[aria-label="2D 모드"]').getAttribute('aria-checked'), 'true')
  const before = journey(next)
  await next.click(effectsSwitch)
  const savedOff = await load(t, false, { ...next.w.localStorage }, true)
  await savedOff.click('.settingsKey')
  assert.equal(savedOff.find(effectsSwitch).getAttribute('aria-checked'), 'false')
  assert.ok(savedOff.find('[aria-label="효과음 음량"]').disabled)
  assert.equal(savedOff.find('[aria-label="배경음악"]').value, '35')
  await savedOff.click(effectsSwitch)
  assert.equal(savedOff.find('[aria-label="효과음 음량"]').value, '45')
  await next.click('.resetPrefs')
  assert.deepEqual(journey(next), before)
  assert.equal(next.state.swap, 'false')
  assert.equal(next.find('[aria-label="배경음악"]').value, '0')
})

test('the first rescue teaches both axes with touch, stops on target, defers stars and can be replayed', async (t) => {
  const g = await load(t, false, {}, true)
  await g.click('[data-start]')
  await g.click('.lobby .launch[data-grab]')
  await g.run(70)
  assert.equal(g.state.coach, 'true')
  const cue = () => g.find('.aimHint').dataset.direction
  assert.ok(!g.find('.skipCoach,.visitBackdrop'))
  await g.click('.game')
  assert.ok(g.find('#coachTip'))
  assert.equal(cue(), 'view')
  assert.ok(g.find('.viewKey[aria-describedby="coachTip"]'))
  assert.ok(g.find('.grab').disabled)
  await g.key('Space')
  await g.key('ArrowRight')
  await g.run(180)
  assert.equal(g.find('.aimHint').dataset.position, '340,-48')
  assert.equal(journey(g).spent, 0)
  await g.click('.viewKey')
  for (const dir of ['up', 'right']) {
    assert.equal(cue(), dir)
    assert.ok(g.find('.' + dir + '[aria-describedby=coachTip]'))
    assert.equal(g.state.overhead, String(dir === 'up'))
    await g.pointer('pointerdown', 1, '.' + dir)
    await g.run(1300)
    await g.pointer('pointerup', 1, '.' + dir)
  }
  assert.equal(cue(), 'grab')
  assert.match(g.find('.weightGauge').textContent, /인형 무게240g.*30g 여유집게 한도270g/)
  assert.match(g.find('#coachTip').textContent, /집게 하중 안/)
  assert.equal(g.find('.aimHint').dataset.kind, 'deep')
  await g.click('.grab')
  await g.run(2650)
  assert.equal(g.state.outcome, 'escape')
  assert.equal(journey(g).stars, 0)
  assert.equal(journey(g).crew[2], 1)
  assert.equal(journey(g).coached, false)
  assert.match(g.find('.bubble').textContent, /첫 구출 성공/)
  assert.ok(!g.find('#coachTip'))
  const receipt = g.find('.bubble').textContent
  assert.doesNotMatch(receipt, /탑승|별밤호/)
  assert.match(receipt, /줄무늬 고양이/)
  assert.equal(g.find('.haulTotals [data-currency=coins]').textContent, '+32')
  assert.equal(g.find('.haulTotals [data-currency=parts]').textContent, '+2')
  assert.doesNotMatch(receipt, /정비소|열림/)
  assert.ok(!g.find('.prizeStars'))
  await g.click('.next')
  await g.run(80)
  assert.equal(g.state.coach, 'true')
  assert.equal(cue(), 'view')
  const replay = await load(t, false, { ...g.w.localStorage }, true)
  await replay.click('.wallet .settingsKey')
  await replay.click('[data-setting="1"]')
  await replay.click('.replayGuide')
  await replay.click('.how .launch')
  await replay.run(70)
  assert.equal(replay.state.coach, 'true')
  assert.equal(journey(replay).road, 1)
})

test('a new player gets two guided grabs, a free round, then a crown hint before stage two cards', async (t) => {
  const g = await load(t, false, {}, true)
  g.w.Math.random = () => 0.999
  await g.click('[data-start]')
  await g.click('[data-grab]')
  for (let n = 1; n <= 4; n++) {
    await g.run(150)
    assert.equal(g.state.step, '1-' + n)
    assert.ok(!g.find('.starProgress'))
    if (n <= 2) {
      assert.equal(g.state.lesson, 'view')
      await g.click('.viewKey')
      for (let i = 0; i < 3 && g.state.lesson !== 'grab'; i++) {
        const key = '.' + g.state.lesson
        await g.pointer('pointerdown', 1, key)
        await g.run(1450)
        await g.pointer('pointerup', 1, key)
      }
      assert.equal(g.state.lesson, 'grab')
      await g.click('.grab')
      await g.run(3100)
    } else {
      assert.equal(g.state.coach, 'false')
      assert.ok(!g.find('#coachTip,.skipCoach,.unlockNote'))
      assert.ok(!g.find('.grab').disabled)
      if (n === 4) {
        assert.match(g.find('.targetTag').textContent, /졸린 곰.*270g/)
        await g.run(1650)
        assert.match(g.find('#unlockTip').textContent, /왕관.*졸린 곰.*완료/)
        assert.ok(g.find('.targetTag[aria-describedby=unlockTip]'))
        await g.click('.unlockNote button')
        assert.ok(journey(g).tips.includes('crown'))
      }
      await pickMarked(g)
    }
    assert.equal(g.state.outcome, 'escape', '1-' + n + ' ' + g.find('.bubble')?.textContent)
    assert.equal(journey(g).road, n)
    assert.deepEqual(journey(g).offers, [])
    assert.ok(!g.find('.openUnlock,.petPrize,.tryBuddy'))
    await g.click('.next')
  }
  assert.match(g.find('.onDeck').textContent, /2-1.*강화 카드/)
  assert.equal(journey(g).partner, -1)
  await g.click('.next')
  for (let n = 1; n <= 3; n++) {
    assert.equal(g.state.step, '2-' + n)
    assert.equal(g.state.coach, 'false')
    await pickMarked(g)
    if (n === 3) assert.ok(g.find('.bubble[data-jackpot=true]'))
    await g.click('.next')
    if (n === 1) assert.ok(g.find('[data-recommended]'))
    await g.click('[data-pass]')
  }
})
test('first pet, advanced pet training and permanent motor have dedicated interactive visits', async (t) => {
  for (const [stage, id, controls] of [
    [3, 'magnet', ['[data-socket="0"]', '.forgeBtn']],
    [5, 'pets', ['.crewGrid button', '.ability button']],
    [13, 'upgrade', ['.crewGrid button', '.crewTrain']],
    [11, 'draw', ['.petDrawKey', '.petDrawClose']],
    [4, 'motor', ['[data-socket="3"]', '.forgeBtn']],
  ]) {
    const p = {
      ...fresh(),
      road: 4 * stage - 1,
      contract: stage - 1,
      done: 3,
      paidSteps: 3,
      parts: 20,
      coached: true,
      stageCards: stage > 9 ? [7, 1, 4] : [6, 1, 9],
      equipment: 0,
      levels: [stage === 3 ? 0 : 5, 0, 0],
    }
    p.crew[1] = 4
    if (stage > 5) {
      p.pets[1] = 4
      p.motor = 8
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
    g.w.Math.random = () => 0.999
    await pickMarked(g)
    assert.equal(g.state.outcome, 'escape', stage + g.find('.bubble')?.textContent)
    await g.click('.next')
    while (journey(g).done === 3) {
      await pickMarked(g)
      assert.equal(g.state.outcome, 'escape')
      await g.click('.next')
    }
    if (stage === 5) assert.match(g.find('.petPrize').textContent, /첫 펫 획득/)
    if (g.find('.petPrize')) await g.click('.next')
    const before = journey(g).parts
    await g.click('.next')
    assert.equal(g.find('.unlockNote')?.dataset.note, id)
    assert.equal(journey(g).parts, before)
    for (const control of controls) {
      assert.ok(g.find('[aria-describedby=unlockTip]')?.matches(control), id + ' ' + control)
      await g.click('[aria-describedby=unlockTip]')
    }
    if (stage === 3) {
      assert.equal(journey(g).parts, before - 4)
      assert.equal(journey(g).equipment, 0)
    }
    if (stage === 5) assert.equal(journey(g).partner, 0)
    if (stage === 13) assert.equal(journey(g).crewLevels[1], 2)
    if (stage === 4) assert.equal(journey(g).motor, 1)
    await g.click('.unlockNote button')
    assert.equal(g.state.screen, 'game')
    assert.equal(g.state.step, stage + 1 + '-1')
  }
})
test('choose a motor card and check its load and details after a reload', async (t) => {
  const p = { ...fresh(), contract: 1, road: 4, coached: true }
  p.letters[0] = 2
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await pickMarked(g)
  await g.click('.next')
  assert.equal(g.w.document.querySelectorAll('[data-pass]').length, 3)
  assert.match(g.find('[data-pass="10"]').textContent, /280 → 320g/)
  assert.match(g.find('[data-pass="7"]').textContent, /이동 폭 −50%/)
  assert.deepEqual(journey(g).offers, [10, 1, 7])
  assert.ok(!g.find('.redraw'))
  assert.match(g.find('[data-recommended]').textContent, /자석 집게/)
  assert.match(g.find('#cardTip').textContent, /추천.*빗나가도/)
  const resumed = await load(t, false, { ...g.w.localStorage }, 'claw')
  assert.deepEqual(journey(resumed).offers, [10, 1, 7])
  assert.ok(resumed.find('[data-pass="1"][data-recommended]') && !resumed.find('.redraw'))
  await resumed.click('[data-recommended]')
  assert.equal(mission(journey(resumed)).rig.magnet, 12)
  assert.equal(g.w.document.querySelectorAll('.passRack .demoLoop').length, 3)
  await g.click('[data-pass="10"]')
  assert.match(g.find('.equipPop[data-equipped="10"]').textContent, /하중 280 → 320g/)
  assert.equal(g.find('.passRack'), null)
  assert.deepEqual(journey(g).stageCards, [10])
  await g.run(120)
  assert.match(g.find('.tripProgress').textContent, /320g/)
  const nav = await load(t, false, { ...g.w.localStorage }, true)
  await nav.click('[data-start]')
  await nav.click('.dispatch')
  assert.match(nav.find('.postcard').textContent, /고양이의 편지/)
  await nav.click('.route header button')
  await nav.click('[data-grab]')
  await nav.run(120)
  assert.ok(nav.find('.loadout [data-active-card="10"]'))
  await nav.click('.loadout')
  assert.match(nav.find('.cardDetails').textContent, /보조 모터.*40g/)
})

test('train staff and motor upgrades persist between station tabs', async (t) => {
  const p = fresh()
  p.road = 88
  p.direct = true
  p.parts = 4
  p.crew[2] = 1
  p.lastToy = 2
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="1"]')
  await g.click('.hub article button')
  await g.click('[aria-label="다음 객차"]')
  await g.click('[aria-label="다음 객차"]')
  assert.ok(g.find('.trainLine [data-locked=true][aria-pressed=true]'))
  assert.ok(g.find('.unlockTrack progress'))
  assert.ok(g.find('.carPass article button').disabled)
  assert.equal(journey(g).fleet, 1)
  await g.click('[data-rail="1"]')
  assert.match(g.find('.enginePreview').textContent, /미리보기/)
  assert.equal(journey(g).staff, -1)
  assert.match(g.find('.delta').textContent, /3 → 6코인/)
  await g.click('.hub article button')
  assert.equal(journey(g).staff, 2)
  await g.click('[data-rail="2"]')
  assert.match(g.find('.scroll').textContent, /분당 6코인/)
  await g.click('.toLobby')
  await g.click('[data-tab="0"]')
  await g.click('[data-gear="1"]')
  await g.click('[data-motor]')
  assert.equal(journey(g).motor, 1)
  assert.equal(journey(g).parts, 0)
  await g.click('.hub .wide')
  await g.run(80)
  assert.match(g.find('.tripProgress').textContent, /300g/)
})
test('a parked challenge save returns to the campaign without losing the record', async (t) => {
  const p = {
    ...fresh(),
    road: 70,
    contract: 17,
    done: 2,
    trip: 'tower',
    floor: 11,
    record: 10,
    cards: [0, 1, 2],
    coached: true,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.doesNotMatch(g.find('.lobby').textContent, /도전 메뉴|타워/)
  await g.click('[data-grab]')
  assert.equal(g.state.trip, 'road')
  assert.equal(g.state.step, '18-3')
  assert.equal(journey(g).record, 10)
  assert.equal(journey(g).floor, 11)
})

test('clearing 2-4 changes machine without a premature region transition', async (t) => {
  const p = fresh()
  Object.assign(p, { road: 7, contract: 1, done: 3, direct: true, coached: true, stageCards: [6, 0, 1] })
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  g.w.Math.random = () => 0.999
  await g.click('[data-start]')
  await g.click('[data-grab]')
  await g.run(90)
  assert.match(g.find('.roundName').textContent, /고철 야드2-4/)
  await pickMarked(g)
  assert.equal(g.state.outcome, 'escape')
  await g.click('.next')
  assert.ok(!g.find('.petPrize'))
  assert.equal(g.find('.onDeck.nextZone'), null)
  assert.match(g.find('.onDeck').textContent, /야간 승강장.*3-1.*와이드/)
  await g.click('.next')
  assert.ok(!g.find('.unlockNote'))
  assert.equal(g.state.step, '3-1')
  await g.click('.homeKey')
  await g.click('.ticket')
  assert.match(g.find('.zoneHeading').textContent, /야간 승강장/)
  assert.ok(g.find('[data-stop="3"][aria-current=step]'))
})

test('the railway map opens at the current stop and cannot skip a locked boss', async (t) => {
  const p = fresh()
  p.road = 7
  p.done = 3
  p.contract = 1
  p.direct = true
  p.coached = true
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.ok(g.find('button.ticket'))
  await g.click('button.ticket')
  assert.equal(g.w.document.querySelectorAll('[data-stop]').length, 99)
  assert.ok(g.find('[data-stop="3"]').disabled)
  assert.ok(g.find('[data-stop="2"][aria-current=step]'))
  await g.click('[data-stop="2"]')
  await g.click('.mapPlay')
  await g.run(80)
  assert.equal(g.state.step, '2-4')
  assert.doesNotMatch(g.find('.gameTop').textContent, /보스/)
  assert.ok(g.find('.targetTag[data-royal=true] .targetPortrait svg'))
  assert.match(g.find('.targetTag').getAttribute('aria-label'), /목표 왕관 .*g/)
  for (let i = 0; i < 8 && g.find('.aimHint').dataset.kind === 'block'; i++) {
    assert.match(g.find('.aimHint').textContent, /빨간 공/)
    await g.click('.left')
    await g.run(40)
  }
  assert.doesNotMatch(g.find('.aimHint').textContent, /먼저|위쪽|보스|왕관/)
})

test('lobby features the machine, a player claims a timed reward and can try a cosmetic without spending', async (t) => {
  const p = fresh()
  p.road = 12
  p.dailyMs = 300000
  p.direct = true
  p.parts = 4
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.ok(g.find('.lobby .diorama.arcade'))
  await g.click('.hourKey')
  await g.click('[data-claim="0"]')
  assert.ok(journey(g).parts > 4)
  await g.click('.toLobby')
  await g.click('[data-tab="0"]')
  await g.click('[data-gear="2"]')
  await g.click('[data-finish="3"]')
  await g.click('.depot details summary')
  await g.click('[data-interest="0"]')
  assert.ok(journey(g).stats.interest.includes(0))
  assert.equal(journey(g).paint, 3)
  assert.equal(journey(g).coins, 0)
  await g.click('.hub .wide')
  await g.run(100)
  assert.equal(g.state.screen, 'game')
})
test('a final failed grab restarts the entire first stage', async (t) => {
  const p = fresh()
  p.direct = true
  p.coached = true
  p.spent = 3
  p.heartsSpent = 2
  p.done = 1
  p.road = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(90)
  assert.match(g.find('.gameTop').textContent, /하트 1개/)
  await g.click('.grab')
  await g.run(3200)
  assert.match(g.find('.next').textContent, /1-1 재도전/)
  assert.ok(g.find('.missReport[data-reason]'))
  assert.ok(g.find('.defeat .heartBreak .heartLeft'))
  assert.match(g.find('.defeat').textContent, /도전 실패.*1-2.*하트 소진/)
  assert.ok(g.find('.next[data-again=true] svg'))
  assert.ok(!g.find('.tries svg[data-full=true]'))
  await g.click('.next')
  await g.run(100)
  assert.match(g.find('.gameTop').textContent, /1-1.*하트 3개/)
  assert.equal(journey(g).spent, 0)
})
test('a drop is committed before the physics ends and cannot be erased by reloading', async (t) => {
  const p = fresh()
  p.direct = true
  p.coached = true
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(110)
  await g.click('.grab')
  assert.equal(journey(g).spent, 1)
  const back = await load(t, false, { ...g.w.localStorage }, 'claw')
  await back.run(110)
  assert.match(back.find('.gameTop').textContent, /하트 2개/)
  await back.click('.grab')
  await back.run(3200)
  assert.equal(journey(back).spent, 2)
  assert.equal(journey(back).restarts, 0)
})
test('earning an active play reward flags home, card redraw replaces the whole hand', async (t) => {
  const p = fresh()
  p.direct = true
  p.redraws = 1
  p.stageFailures = 1
  p.paidSteps = 1
  p.parts = 2
  p.road = 5
  p.contract = 1
  p.coached = true
  p.dailyMs = 299950
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await pickMarked(g)
  assert.ok(g.find('.homeKey[data-reward="true"]'))
  await g.click('.next')
  const old = journey(g).offers
  assert.ok(g.find('.redraw svg.gameGlyph'))
  assert.match(g.find('.redraw').getAttribute('aria-label'), /세 장.*무료/)
  const parts = journey(g).parts
  await g.click('.redraw')
  assert.equal(journey(g).redraws, 1)
  assert.equal(journey(g).parts, parts)
  assert.match(g.find('.redrawStock').textContent, /새로 뽑기 1개/)
  assert.equal(g.w.document.querySelectorAll('[data-pass]').length, 3)
  assert.ok(journey(g).offers.every((i) => !old.includes(i)))
  await g.run(450)
  await g.click('.ticketRedraw')
  assert.equal(journey(g).redraws, 0)
  assert.equal(journey(g).parts, parts)
  await g.run(450)
  await g.click('.redraw')
  assert.equal(journey(g).parts, parts - 1)
  assert.match(g.find('.redrawStock').textContent, /새로 뽑기 2개/)
  await g.click('[data-pass]')
  await g.click('.homeKey')
  assert.ok(g.find('.hourKey[data-ready="true"]'))
})

test('all regions are visible with undisclosed future prizes and browsing never changes progress', async (t) => {
  const p = fresh()
  p.contract = 9
  p.road = 36
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.match(g.find('.stationName').textContent, /02구역 · 시간 계곡/)
  await g.click('.stationName')
  const gates = [...g.w.document.querySelectorAll('.zoneGate')]
  assert.deepEqual(
    gates.map((el) => el.dataset.state),
    ['done', 'current', ...Array(9).fill('locked')],
  )
  const ends = Array.from({ length: 11 }, (_, i) => (i + 1) * 9)
  let first = 1
  for (const [i, last] of ends.entries()) {
    const sign = gates[i]
    assert.ok(sign.textContent.includes('스테이지 ' + first + '–' + last))
    const top = parseFloat(sign.style.top)
    const prev = gates[i + 1]
    const limit = prev ? parseFloat(prev.style.top) + parseFloat(prev.style.height) : 0
    for (let n = first; n <= last; n++) {
      const stop = g.find('[data-stop="' + n + '"]')
      assert.equal(+stop.dataset.zone, i)
      const y = parseFloat(stop.style.top)
      assert.ok(y + 12 < top && y - 14 > limit, 'stage ' + n + ' must clear both gates')
    }
    first = last + 1
  }
  const port = g.find('.railPort')
  Object.defineProperties(port, { clientWidth: { value: 400 }, clientHeight: { value: 360 } })
  await g.click('.mapIndex [aria-label="빙하기"]')
  assert.match(g.find('.zoneHeading').textContent, /빙하기.*19–27/)
  assert.match(g.find('.mapDock p').textContent, /18-4 완료/)
  assert.equal(g.find('.mapIndex [aria-current="location"]').getAttribute('aria-label'), '시간 계곡')
  await g.click('.mapPlay')
  assert.equal(g.find('.mapStop[aria-pressed=true]').dataset.stop, '10')
  assert.ok(g.find('[data-stop="99"]').disabled)
  await g.click('.mapIndex [aria-label="용의 왕국"]')
  assert.match(g.find('.mapDock h3').textContent, /\?\?\?/)
  assert.equal(g.find('.seriesMarker[data-hidden=true] canvas,.advanceFace canvas'), null)
  assert.ok(g.find('.advanceFace .hiddenKing'))
  await g.click('.mapPlay')
  const y = parseFloat(g.find('[data-stop="19"]').style.top) * 4 - 180
  port.scrollTop = y
  port.dispatchEvent(new g.w.Event('scroll'))
  await g.flush()
  assert.match(g.find('.zoneHeading').textContent, /빙하기/)
  assert.equal(port.scrollTop, y)
  assert.equal(g.find('.mapStop[aria-current=step]').dataset.stop, '10')
  assert.equal(journey(g).contract, 9)
})

test('selecting a stage leaves the map exactly where the player scrolled it', async (t) => {
  const p = fresh()
  p.contract = 15
  p.road = 60
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('button.ticket')
  const port = g.find('.railPort')
  port.scrollTop = 3728
  await g.click('[data-stop="14"]')
  assert.equal(port.scrollTop, 3728)
  assert.equal(g.find('[data-stop="14"]').getAttribute('aria-pressed'), 'true')
  await g.click('.mapPlay')
  assert.equal(g.find('[data-stop="16"]').getAttribute('aria-pressed'), 'true')
})

test('pressing a stage keeps the same centering transform', async (t) => {
  const g = await load(t, false, {}, true)
  await g.click('[data-start]')
  await g.click('button.ticket')
  const node = g.find('[data-stop="1"]')
  const styles = Array.from(g.w.document.querySelectorAll('style'), (el) => el.textContent).join(' ')
  assert.match(styles, /powerCard/)
  assert.doesNotMatch(styles, /:hover|:active\b|\.held\b/)
  const before = g.w.getComputedStyle(node).transform
  await g.pointer('pointerdown', 2, '[data-stop="1"]')
  assert.equal(g.w.getComputedStyle(node).transform, before)
  await g.pointer('pointerup', 2, '[data-stop="1"]')
  assert.equal(g.w.getComputedStyle(node).transform, before)
})

test('the ordinary machine labels the target without live aim grades', async (t) => {
  const p = fresh()
  p.coached = true
  p.direct = true
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(90)
  const canvas = g.find('.game').getContext('2d'),
    labels = [],
    draw = canvas.fillText.bind(canvas)
  canvas.fillText = (s, ...args) => {
    labels.push(s)
    draw(s, ...args)
  }
  for (let i = 0; i < 13; i++) await g.click('.up')
  for (let i = 0; i < 3; i++) await g.click('.right')
  await g.run(100)
  assert.equal(g.find('.aimHint').dataset.kind, 'deep')
  assert.doesNotMatch(g.find('main').textContent, /중심에 맞|정중앙|끝에 걸|미끄럼 \d+%/)
  assert.ok(labels.includes('목표'))
  assert.ok(!labels.includes('보너스'))
  assert.match(g.find('.aimHint').textContent, /줄무늬 고양이/)
  assert.ok(!g.find('.starProgress'))
  assert.doesNotMatch(g.find('.cabinetInfo').textContent, /코인 2배/)
  await g.click('.pauseKey')
  assert.doesNotMatch(g.find('.panel').textContent, /초록색/)
  assert.match(g.find('.panel').textContent, /목표 인형/)
})

test('the wallet explains locked resources and leads directly to a usable upgrade', async (t) => {
  const p = fresh()
  const a = await load(t, false, {}, true)
  await a.click('[data-start]')
  assert.ok(a.find('button[data-resource=parts]'))
  await a.click('[data-resource=parts]')
  assert.match(a.find('.resourceInfo').textContent, /정비소.*집게|집게.*정비소/)
  await a.click('.lootSwitch [data-kind=coins]')
  assert.match(a.find('.resourceInfo').textContent, /열차.*객차/)
  assert.equal(a.find('.resourceInfo .tradeLine').getAttribute('aria-label'), '코인 30개로 부품 2개 교환')
  assert.equal(a.find('.resourceInfo .tradeOut b').textContent, '+2')
  assert.equal(a.find('.resourceInfo button'), null)
  p.road = 12
  p.parts = 4
  const b = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await b.click('[data-start]')
  await b.click('[data-resource=parts]')
  await b.click('.resourceInfo button')
  await b.click('.hub article button')
  assert.equal(journey(b).equipment, 0)
  assert.equal(journey(b).parts, 0)
})

test('companion swipe expands a single model and evolution shows its exact ability delta', async (t) => {
  const p = fresh()
  p.road = 52
  p.parts = 15
  p.pets[0] = p.crew[0] = 2
  p.pets[2] = p.crew[2] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.equal(g.w.document.querySelectorAll('.wallet [data-currency]').length, 2)
  await g.click('[data-tab="5"]')
  const model = g.find('.diorama.toy')
  const swipe = async (y1, y2) => {
    for (const [type, y] of [
      ['pointerdown', y1],
      ['pointerup', y2],
    ])
      model.dispatchEvent(new g.w.PointerEvent(type, { bubbles: true, clientY: y, pointerId: 9 }))
    await g.flush()
  }
  await swipe(300, 160)
  assert.equal(g.find('.hub').dataset.detail, 'true')
  await g.click('[data-evolve]')
  assert.equal(journey(g).parts, 7)
  assert.match(g.find('[role=status]').textContent, /6.*12/)
  await swipe(150, 290)
  assert.equal(g.find('.hub').dataset.detail, 'false')
})
test('inspection key and back return to the selected companion before exiting the room', async (t) => {
  const p = fresh()
  p.road = 26
  p.pets[0] = p.pets[2] = p.crew[0] = p.crew[2] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.ok(!g.find('.wallet .returnKey'))
  await g.click('[data-tab="5"]')
  const selected = '.crewGrid button[data-owned=true]'
  await g.click(selected)
  const name = g.find(selected).getAttribute('aria-label')
  const zoom = '.inspectKey[aria-label="크게 보기"][aria-expanded="false"]'
  const grid = '.inspectKey[aria-label="목록 보기"][aria-expanded="true"]'
  await g.click(zoom)
  assert.equal(g.find('.toy .viewport').getAttribute('aria-label'), name)
  assert.equal(g.find('.crewGrid'), null)
  await g.click(grid)
  assert.equal(g.find(selected).getAttribute('aria-pressed'), 'true')
  await g.click(zoom)
  await g.click('.returnKey[aria-label="목록으로 돌아가기"]')
  assert.equal(g.find(selected).getAttribute('aria-pressed'), 'true')
  await g.click(zoom)
  await g.key('Escape')
  assert.equal(g.find(selected).getAttribute('aria-pressed'), 'true')
  await g.click('.returnKey[aria-label="로비로 돌아가기"]')
  assert.equal(g.state.screen, 'lobby')
  await g.key('Escape')
  assert.equal(g.state.screen, 'lobby')
  const again = await load(t, false, { ...g.w.localStorage }, true, '', true)
  assert.equal(again.state.screen, 'splash')
  await again.run(1600)
  assert.equal(again.state.screen, 'lobby')
  assert.equal(journey(again).road, 26)
})

test('catch and draft are independent scenes, counted and paid once', async (t) => {
  const p = { ...fresh(), contract: 1, road: 4, coached: true }
  p.letters[0] = 2
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await pickMarked(g)
  assert.ok(!g.find('.passRack'))
  assert.ok(g.find('[data-beat="catch"]'))
  assert.equal(g.find('.gameTop [data-currency=parts]').textContent.trim(), '2')
  await g.click('.next')
  assert.ok(g.find('.passRack'))
  assert.ok(!g.find('.bubble'))
  await g.click('[data-pass="10"]')
  assert.equal(journey(g).coins, 32)
  assert.equal(journey(g).parts, 2)
})

test('a pending choice survives leaving the game and opens before another attempt', async (t) => {
  const p = fresh()
  p.done = 2
  p.road = 2
  p.coached = true
  p.stageCards = [6]
  p.offers = [0, 1, 7]
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(100)
  assert.ok(g.find('.passRack'))
  assert.equal(g.w.document.querySelectorAll('.cardSpread button.powerCard').length, 3)
  assert.ok(!g.find('.grab'))
  for (const [i, tier] of [
    [0, 3],
    [1, 1],
    [7, 0],
  ]) {
    const flag = g.find(`[data-pass="${i}"][data-grade="${tier}"] .cardFlag`)
    assert.equal(flag.textContent.trim(), ['일반', '레어', '에픽', '전설'][tier])
    assert.ok(flag.querySelector('[data-seal="' + tier + '"] path'))
  }
  await g.click('.draftBack')
  assert.equal(g.state.screen, 'lobby')
  await g.click('[data-grab]')
  assert.deepEqual(journey(g).offers, [0, 1, 7])
  await g.key('Space')
  assert.equal(journey(g).spent, 0)
  await g.click('[data-pass="1"]')
  await g.run(100)
  assert.equal(g.state.phase, 'roll')
  assert.deepEqual(journey(g).stageCards, [6, 1])
  assert.ok(g.find('.gameTop [data-active-card="6"][data-grade="3"]'))
  assert.ok(g.find('.gameTop [data-active-card="1"][data-grade="1"]'))
  assert.equal(g.w.document.querySelectorAll('.gameTop [data-active-card]').length, 2)
  assert.ok(!g.find('.bubble'))
})

test('the overhead view only lines up depth and a front-view drop is required', async (t) => {
  const g = await load(t, false, coachedSave(), 'claw')
  await g.key('KeyV')
  await g.key('KeyV', 'keyup')
  await g.click('.up')
  await g.run(100)
  assert.equal(g.find('.game').dataset.sight, 'depth')
  assert.ok(g.find('.depthKeys'))
  assert.ok(!g.find('.grab'))
  assert.equal(g.find('.aimHint').textContent, '')
  await g.key('Space')
  await g.key('Space', 'keyup')
  assert.equal(g.state.overhead, 'false')
  assert.equal(journey(g).spent, 0)
  await g.click('.viewKey')
  await g.pointer('pointerdown', 1, '.up')
  await g.pointer('pointerdown', 2, '.left')
  await g.pointer('pointerup', 2, '.left')
  await g.run(260)
  await g.pointer('pointerup', 1, '.up')
  assert.equal(g.find('.game').dataset.sight, 'lateral')
  assert.equal(g.find('.aimHint').dataset.position, '322,-84')
  assert.equal(journey(g).spent, 0)
  await g.click('.grab')
  assert.equal(g.state.phase, 'down')
  assert.equal(journey(g).spent, 1)
})

test('third stage free play keeps order labels but only teaches an actual stack', async (t) => {
  for (const done of [0, 1, 2, 3]) {
    const p = {
      ...fresh(),
      started: true,
      coached: true,
      contract: 2,
      road: 8 + done,
      done,
      paidSteps: done,
      uncovered: done === 3,
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
    await g.run(1850)
    assert.ok(!g.find('#coachTip,.unlockNote,.skipCoach'))
    if (done === 1 || done === 2)
      assert.match(g.find('.targetTag').textContent, done === 1 ? /같은 종류/ : /지정/)
  }
})

test('the royal portrait stays on the lower prize and the entrance title fades away', async (t) => {
  const { bosses } = await import('./claw-nightline.ts')
  const p = {
    ...fresh(),
    coached: true,
    contract: 2,
    done: 3,
    road: 11,
    stageCards: [0, 4, 6],
    motor: 4,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  const rig = mission(journey(g)).rig
  assert.notEqual(rig.cover, undefined)
  assert.match(g.find('.targetTag').textContent, /위에 1개/)
  assert.equal(g.find('.tries').dataset.total, '5')
  const ctx = g.find('.game').getContext('2d'),
    labels = [],
    draw = ctx.fillText.bind(ctx)
  ctx.fillText = (s, ...args) => {
    labels.push(s)
    draw(s, ...args)
  }
  await g.run(340)
  assert.ok(labels.includes(bosses[rig.district]))
  const slot = () => Number(g.find('.targetTag').dataset.slot)
  assert.equal(slot(), rig.bossIndex)
  assert.notEqual(slot(), rig.cover)
  assert.doesNotMatch(labels.join(' '), /먼저|보스/)
  await g.run(1000)
  labels.length = 0
  await g.run(60)
  assert.ok(labels.includes(bosses[rig.district]), 'title still fading at 1.4 seconds')
  await g.click('.viewKey')
  await g.run(240)
  assert.equal(slot(), rig.bossIndex)
  labels.length = 0
  await g.click('.viewKey')
  await g.run(160)
  assert.ok(!labels.includes(bosses[rig.district]))
  assert.match(g.find('#unlockTip').textContent, /겹친 인형.*위 인형.*왕관/)
  await g.click('.unlockNote button')
  assert.ok(journey(g).tips.includes('stack'))
  assert.equal(journey(g).spent, 0)
})

test('a new loadout explains tap distance, updates real stats, and clears temporary cards on restart', async (t) => {
  const p = { ...fresh(), done: 2, road: 2, stageCards: [1], offers: [9, 7, 8], coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  assert.match(g.find('.tapDistance').textContent, /18mm/)
  assert.match(g.find('[data-pass="9"]').textContent, /16mm/)
  await g.click('[data-pass="9"]')
  await g.run(90)
  await g.click('.loadout')
  assert.match(g.find('.cardDetails').textContent, /12mm.*16mm/)
  await g.click('.panel .primary')
  for (const left of [2, 1, 0]) {
    g.w.Math.random = () => 0
    await g.click('.grab')
    await g.run(3200)
    assert.notEqual(g.state.outcome, 'escape')
    await g.click('.next')
    if (left) assert.deepEqual(journey(g).stageCards, [1, 9])
  }
  assert.deepEqual(journey(g).stageCards, [])
  assert.equal(g.state.step, '1-1')
})

test('the gauge pauses aiming and a failed grab consumes a spare heart at launch', async (t) => {
  const p = { ...fresh(), coached: true, road: 6, done: 2, contract: 1, spent: 2, stageCards: [8, 4] }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(110)
  const hearts = () => g.w.document.querySelectorAll('.tries svg[data-full=true]').length
  assert.equal(g.find('.tries').dataset.total, '4')
  assert.equal(hearts(), 4)
  assert.ok(g.find('.grabStack .viewKey'))
  await g.click('.weightGauge')
  assert.match(g.find('.weightHelp').textContent, /3-4 완료/)
  await g.click('.panel .primary')
  await g.click('.grab')
  await g.run(150)
  assert.equal(hearts(), 4)
  assert.equal(journey(g).heartsSpent, 1)
  for (let i = 0; i < 100 && g.state.phase !== 'result'; i++) await g.run(50)
  assert.equal(g.state.phase, 'result')
  assert.equal(hearts(), 4)
  await g.run(680)
  assert.equal(hearts(), 3)
  assert.match(g.find('.next').textContent, /2-3 계속/)
})

test('workbench sockets and railway controls actually equip gear, connect cars, assign staff and collect', async (t) => {
  const p = {
    ...fresh(),
    road: 91,
    contract: 22,
    done: 3,
    parts: 100,
    coins: 1000,
    crew: [2, 1, 0, 0, 0, 0, 0, 0],
    fleet: 1,
    bank: 50,
    last: Date.now(),
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="0"]')
  await g.click('[data-socket="1"]')
  await g.click('.forgeBtn')
  assert.equal(journey(g).equipment, 1)
  await g.click('.toLobby')
  await g.click('[data-tab="1"]')
  await g.click('[aria-label="다음 객차"]')
  await g.click('.carPass article button')
  assert.equal(journey(g).fleet, 3)
  await g.click('[data-rail="1"]')
  await g.click('.conductor button')
  await g.click('.railPass article button')
  assert.equal(journey(g).staff, 0)
  await g.click('[data-rail="2"]')
  const before = journey(g).coins
  await g.click('.railPass article button')
  assert.ok(journey(g).coins >= before + 50)
})

test('opt-in meter measures active frames only and returns after a retry', async (t) => {
  const p = { ...fresh(), coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'fps')
  await g.run(1500)
  assert.match(g.find('.frameMeter').value, /2D · 10 FPS/)
  await g.click('.grab')
  await g.run(4400)
  assert.equal(g.find('.frameMeter'), null)
  assert.equal(g.state.phase, 'result')
  await g.click('.next')
  await g.run(1400)
  assert.match(g.find('.frameMeter').value, /10 FPS/)
})

test('shallow pickup shows the dropped toy and grip advice even above the weight limit', async (t) => {
  const p = { ...fresh(), coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.2
  for (let i = 0; i < 13; i++) await g.click('.up')
  await g.click('.right')
  await g.run(80)
  await g.click('.grab')
  await g.run(2800)
  assert.equal(g.state.outcome, 'drop')
  assert.ok(g.find('.crest .prizeFace canvas'))
  assert.match(g.find('.missReport[data-reason=edge]').textContent, /끝에 살짝/)
  assert.match(g.find('.weighIn').textContent, /하중 이내/)
  assert.equal(journey(g).road, 0)
  assert.equal(journey(g).spent, 1)
  await g.click('.next')
  assert.equal(g.state.phase, 'roll')
  assert.ok(!g.find('.bubble'))
})

test('reward board previews locks, collects exactly once and compares local combinations by machine', async (t) => {
  const p = {
    ...fresh(),
    road: 24,
    contract: 6,
    logbook: [
      { buddy: 1, cards: [1, 6], boxed: false, boss: false, win: true },
      { buddy: 1, cards: [6, 1], boxed: true, boss: true, win: false },
    ],
  }
  p.dailyMs = 605000
  p.stats.ms = 9999999
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('.hourKey')
  assert.equal(g.w.document.querySelectorAll('[data-claim]').length, 3)
  await g.click('[data-claim="2"]')
  assert.match(g.find('.chestScene').textContent, /뽑기 4분 55초 더/)
  assert.equal(journey(g).claimed, 0)
  await g.click('[data-all=true]')
  assert.equal(journey(g).claimed, 3)
  assert.equal(journey(g).paintMask, 2)
  assert.equal(g.find('.rewardTime progress').max, 15)
  assert.equal(journey(g).parts, p.parts + 6)
  assert.equal(journey(g).redraws, p.redraws + 1)
  await g.click('[data-claim="0"]')
  assert.equal(journey(g).parts, p.parts + 6)
  await g.click('[data-pane="1"]')
  await g.click('.scoreRoom>.logKeys button:last-child')
  assert.equal(g.w.document.querySelectorAll('.logRow').length, 1)
  assert.match(g.find('.logRow').textContent, /졸린 곰.*강력 모터.*50%/)
  await g.click('.resultsLog button:nth-child(3)')
  assert.match(g.find('.logRow').textContent, /0%0 \/ 1/)
  assert.equal(g.find('[data-pane="2"]'), null)
  assert.equal(g.find('.manual'), null)
  await g.click('.toLobby')
  await g.click('.wallet .settingsKey')
  await g.click('[data-setting="3"]')
  await g.click('.lessonIndex button:nth-child(6)')
  assert.match(g.find('.lessonArt').textContent, /금빛 테두리/)
})

test('shared pilot links play the splash and wait on the title until the player starts', async (t) => {
  for (const [mode, query] of [
    [true, ''],
    [true, 'run=3'],
    ['claw', '&run=2'],
  ]) {
    const g = await load(t, false, {}, mode, query, true)
    assert.equal(g.state.screen, 'splash')
    assert.ok(g.find('.bootSplash'))
    assert.ok(!g.find('.coachTip, .grab, [data-start]'))
    await g.run(1600)
    assert.equal(g.state.screen, 'title')
    assert.equal(g.find('h1').textContent, '인형뽑기 대탈출')
    await g.run(5000)
    assert.equal(g.state.screen, 'title')
    await g.click('[data-start]')
    assert.equal(g.state.screen, 'lobby')
    assert.equal(g.state.coach, 'false')
    await g.click('[data-grab]')
    assert.equal(g.state.step, '1-1')
    assert.equal(g.state.coach, 'true')
  }
})
test('older saves with progress skip the intro and help returns to the lobby', async (t) => {
  const old = { ...fresh(), road: 4, contract: 1, parts: 11, coached: true }
  delete old.started
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(old) }, true)
  assert.equal(g.state.screen, 'lobby')
  await g.click('.wallet .settingsKey')
  await g.click('[data-setting="1"]')
  await g.click('.replayGuide')
  await g.key('Escape')
  await g.key('Escape')
  assert.equal(g.state.screen, 'lobby')
  assert.equal(journey(g).parts, 11)
  assert.equal(journey(g).started, true)
})
test('a new preview opens 1-1 without touching the old run, survives reload and switches back', async (t) => {
  const original = JSON.stringify({
    ...fresh(),
    road: 19,
    done: 3,
    contract: 4,
    coached: true,
    stageCards: [0, 4, 6],
    coins: 400,
  })
  const g = await load(t, false, { 'claw-rabbit:journey': original }, 'claw', '&run=1')
  await g.click('[data-start]')
  await g.click('[data-grab]')
  assert.equal(g.state.step, '1-1')
  assert.equal(g.state.coach, 'true')
  assert.equal(g.w.localStorage.getItem('claw-rabbit:journey'), original)
  await aimMarked(g, fresh())
  await g.click('.grab')
  const slot = 'claw-rabbit:journey:1'
  assert.equal(JSON.parse(g.w.localStorage.getItem(slot)).spent, 1)
  const reloaded = await load(t, false, { ...g.w.localStorage }, 'claw', '&run=1')
  assert.equal(reloaded.state.screen, 'lobby')
  await reloaded.click('[data-grab]')
  assert.equal(JSON.parse(reloaded.w.localStorage.getItem(slot)).spent, 1)
  assert.equal(reloaded.state.coach, 'true')
  const regular = await load(t, false, { ...reloaded.w.localStorage }, true)
  assert.equal(regular.state.step, '1-1')
  const old = await load(t, false, { ...regular.w.localStorage }, true, '&run=original')
  assert.equal(old.state.step, '5-4')
  assert.equal(journey(old).coins, 400)
  assert.equal(JSON.parse(old.w.localStorage.getItem(slot)).spent, 1)
})

test('a second pilot starts at 1-1 with both older saves intact and resumes on refresh', async (t) => {
  const first = JSON.stringify({ ...fresh(), road: 12, contract: 3, coached: true })
  const original = JSON.stringify({ ...fresh(), road: 8, contract: 2, coached: true })
  const g = await load(
    t,
    false,
    {
      'claw-rabbit:journey': original,
      'claw-rabbit:journey:1': first,
      'claw-rabbit:activeRun': '1',
    },
    'claw',
    '&run=2',
  )
  await g.click('[data-start]')
  await g.click('[data-grab]')
  assert.equal(g.state.step, '1-1')
  assert.equal(g.state.coach, 'true')
  await aimMarked(g, fresh())
  await g.click('.grab')
  const again = await load(t, false, { ...g.w.localStorage }, 'claw', '&run=2')
  const regular = await load(t, false, { ...again.w.localStorage }, 'claw')
  assert.equal(regular.state.coach, 'true')
  assert.equal(JSON.parse(regular.w.localStorage.getItem('claw-rabbit:journey:2')).spent, 1)
  assert.equal(regular.w.localStorage.getItem('claw-rabbit:journey:1'), first)
  assert.equal(regular.w.localStorage.getItem('claw-rabbit:journey'), original)
})

test('power grip holds across aiming, cancels on interruption and applies only to one drop', async (t) => {
  const p = { ...fresh(), contract: 7, road: 28, coached: true, gripTrained: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  assert.equal(g.find('.grab').dataset.charge, 'true')
  await g.pointer('pointerdown', 1, '.grab')
  await g.run(730)
  assert.equal(g.find('.powerMeter').hidden, false)
  assert.equal(g.find('.powerMeter').dataset.gold, 'true')
  assert.match(g.find('.powerMeter .releaseNow').textContent, /지금 떼.*파워 그립/)
  await g.pointer('pointercancel', 1, '.grab')
  assert.equal(g.find('.powerMeter').hidden, true)
  assert.equal(journey(g).spent, 0)
  await g.pointer('pointerdown', 1, '.grab')
  await g.run(710)
  await g.pointer('pointerup', 1, '.grab')
  assert.equal(journey(g).spent, 1)
  assert.equal(g.state.phase, 'down')
  assert.match(g.find('.weightGauge').textContent, /356g/)
  assert.ok(g.find('.powerHit'))
  await g.run(3300)
  assert.ok(g.find('.missReport'))
  assert.ok(!g.find('.gripGuide'))
  await g.click('.next')
  assert.match(g.find('.weightGauge').textContent, /316g/)
  await g.key('Space')
  await g.run(150)
  await g.key('Space', 'keyup')
  assert.equal(g.state.phase, 'down')
  assert.ok(!g.find('.powerHit'))
  assert.equal(journey(g).spent, 2)
})

test('all rendered menu models have transparent gutters and distinct readable artwork', async () => {
  const { loadImage } = dependency(
    '@napi-rs/canvas',
    process.env.CLAW_CANVAS_DEPS ||
      join(home, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'),
  )
  for (const [sheet, columns, rows, size] of [
    ['itemSheet', 8, 7, 96],
    ['plushSheet', 11, 9, 160],
    ['costumeSheet', 16, 12, 96],
  ]) {
    const image = await loadImage(
      html
        .split('id="' + sheet + '"')[1]
        .split('src="')[1]
        .split('"')[0],
    )
    assert.deepEqual([image.width, image.height], [columns * size, rows * size])
    const ctx = createCanvas(image.width, image.height).getContext('2d')
    ctx.drawImage(image, 0, 0)
    const tiles = new Set()
    for (let id = 0; id < rows * columns; id++) {
      const bytes = ctx.getImageData(
        (id % columns) * size,
        Math.floor(id / columns) * size,
        size,
        size,
      ).data
      tiles.add(Buffer.from(bytes).toString('base64'))
      let opaque = 0
      for (let p = 0; p < size * size; p++)
        if (bytes[p * 4 + 3] > 64) {
          const x = p % size,
            y = Math.floor(p / size)
          assert.ok(x > 0 && y > 0 && x < size - 1 && y < size - 1, 'edge ' + sheet + ' ' + id)
          opaque++
        }
      assert.ok(opaque > size * size * 0.1 && opaque < size * size * 0.9, sheet + ' ' + id + ' ' + opaque)
    }
    assert.equal(tiles.size, columns * rows, sheet)
  }
})

test('pixel scenes reproduce across builds and the intro keeps separate accessible controls', async (t) => {
  const { pixelArt } = await import('./claw-pixels.mjs')
  const art = pixelArt()
  assert.deepEqual(pixelArt(), art)
  for (const [key, name] of Object.entries({ rig: 'rescue', commuter: 'express', items: 'badges' }))
    art[key] = readFileSync(new URL('./claw-' + name + '.png', import.meta.url))
  assert.doesNotMatch(html, /data:image\/webp|__PIXEL_/)
  for (const [name, [w, h]] of Object.entries({
    skyline: [180, 320],
    village: [180, 320],
    platform: [180, 320],
    lands: [700, 116],
    rig: [2128, 350],
    commuter: [608, 72],
    wordmark: [144, 65],
    items: [768, 672],
  })) {
    assert.ok(html.includes('data:image/png;base64,' + art[name].toString('base64')), name)
    assert.equal(art[name].readUInt32BE(16), w)
    assert.equal(art[name].readUInt32BE(20), h)
  }
  assert.notDeepEqual(art.skyline, art.village)
  const g = await load(t, false, {}, true)
  assert.equal(g.find('h1.platformSign').textContent, '인형뽑기 대탈출')
  assert.ok(g.find('.rescueRig[aria-hidden="true"]'))
  assert.ok(g.find('.lastTrain[aria-hidden="true"]'))
  assert.equal(g.find('[data-start]').textContent, '게임 시작')
  await g.click('[data-start]')
  assert.ok(g.find('button.dispatch canvas'))
  assert.match(g.find('.dispatch').textContent, /줄무늬 고양이/)
})

test('the chick letter opens on a platform with a continuous floor above the button', async (t) => {
  const { pixelArt } = await import('./claw-pixels.mjs')
  const { loadImage } = dependency(
    '@napi-rs/canvas',
    process.env.CLAW_CANVAS_DEPS ||
      join(home, '.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules'),
  )
  const image = await loadImage(pixelArt().platform)
  const ctx = createCanvas(180, 320).getContext('2d')
  ctx.drawImage(image, 0, 0)
  const floor = ctx.getImageData(0, 142, 180, 16).data
  assert.equal(floor[3], 255)
  for (let i = 4; i < floor.length; i++) assert.equal(floor[i], floor[i % 4])
  const p = fresh()
  p.road = 9
  p.crew[0] = 1
  p.letters[0] = 0
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.match(g.find('.dispatch').textContent, /햇살 병아리의 편지/)
  await g.click('.dispatch')
  assert.equal(g.state.screen, 'letter')
})

test('shared stage HUD shows target and restarts from the first step', async (t) => {
  const p = {
    ...fresh(),
    contract: 2,
    road: 10,
    done: 2,
    coached: true,
    spent: 5,
    heartsSpent: 3,
    stageCards: [1, 6],
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(110)
  assert.ok(!g.find('.guardLane'))
  assert.equal(journey(g).spent, 5)
  assert.match(g.find('.targetTag').textContent, /지정/)
  await g.click('.grab')
  await g.run(3200)
  assert.match(g.find('.next').textContent, /3-1/)
  await g.click('.next')
  await g.run(100)
  assert.match(g.find('.roundName').textContent, /3-1.*하트 3개/)
  assert.deepEqual(journey(g).stageCards, [])
})

test('8-3 loss returns to 8-1, clears the hand and retains permanent progress', async (t) => {
  const p = {
    ...fresh(),
    contract: 7,
    road: 30,
    heartsSpent: 3,
    done: 2,
    coached: true,
    spent: 2,
    stageCards: [1, 6],
    motor: 5,
    paidSteps: 2,
    defense: { stage: 8, hp: 8, distance: 3 },
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(110)
  assert.equal(g.state.step, '8-3')
  await g.click('.grab')
  for (let ms = 0; !g.state.outcome && ms < 3100; ms += 100) await g.run(100)
  assert.ok(g.find('.bubble[data-beat=retry]'))
  assert.equal(g.find('.defeat'), null)
  assert.equal(g.find('.next'), null)
  await g.run(900)
  assert.match(g.find('.defeat .gripGuide').textContent, /파워 그립.*뽑기 길게.*금색에서 떼기/)
  assert.match(g.find('.defeat').textContent, /도전 실패.*8-3.*하트 소진.*8-1.*영구 강화 유지/)
  assert.match(g.find('.next').textContent, /8-1 재도전/)
  await g.click('.next')
  await g.run(110)
  assert.equal(g.state.step, '8-1')
  assert.deepEqual(journey(g).stageCards, [])
  assert.equal(journey(g).motor, 5)
  assert.equal(journey(g).road, 30)
  assert.equal(journey(g).defense, undefined)
})
test('stage three flows straight to the card selection after rescue', async (t) => {
  const p = { ...fresh(), contract: 2, road: 8, coached: true, motor: 4 }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await g.run(110)
  assert.ok(!g.find('.guardLane'))
  await pickMarked(g)
  assert.equal(g.state.outcome, 'escape')
  assert.ok(!g.find('.guardReceipt'))
  assert.match(g.find('.next').textContent, /카드 선택/)
})

test('lobby navigation keeps four destinations after all unlocks', async (t) => {
  const p = { ...fresh(), road: 70 }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  assert.match(g.find('.titleActions').textContent, /조작법/)
  await g.click('[data-start]')
  const nav = g.find('.concourse nav')
  assert.deepEqual(
    [...nav.querySelectorAll('button')].map((b) => b.textContent.trim()),
    ['맵', '펫', '정비소', '열차'],
  )
  assert.ok(!g.find('[data-tab="3"]'))
})
test('wallet loot panel previews live upgrade prices and deep links without spending', async (t) => {
  const p = { ...fresh(), road: 88, parts: 5, coins: 90, fleet: 1, motor: 1 }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-resource=parts]')
  assert.match(g.find('[data-use=motor]').textContent, /300g.*330g/)
  assert.match(g.find('[data-use=motor]').textContent, /3개 부족/)
  await g.click('[data-use=motor]')
  assert.ok(g.find('[data-socket="3"][aria-pressed=true]'))
  assert.equal(journey(g).parts, 5)
  await g.click('.toLobby')
  await g.click('[data-resource=coins]')
  assert.match(g.find('[data-use=car]').textContent, /정비소.*80/)
  await g.click('[data-use=car]')
  assert.ok(g.find('.trainLine button:nth-child(2)[aria-pressed=true]'))
  assert.equal(journey(g).coins, 90)
})
test('large balances fit the lobby and retain the exact total in the item view', async (t) => {
  const p = { ...fresh(), coins: 198765, parts: 12345 }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.equal(g.find('.wallet [data-currency=coins]').textContent, '19.8만')
  assert.equal(g.find('.wallet [data-currency=parts]').textContent, p.parts.toLocaleString())
  await g.click('[data-resource=coins]')
  assert.equal(g.find('.lootHero strong').textContent, p.coins.toLocaleString())
})
test('wallet switches item cards and escape closes only the open card', async (t) => {
  const g = await load(t, false, {}, true)
  await g.click('[data-start]')
  await g.click('[data-resource=parts]')
  assert.ok(g.find('.lootDialog [data-tile="9"]'))
  await g.click('.lootDialog [data-kind=coins]')
  assert.match(g.find('.resourceInfo').textContent, /3-4 완료.*17-4 완료/)
  await g.key('Escape')
  assert.ok(g.find('.lobby'))
  assert.ok(!g.find('.lootDialog'))
})

test('stage eight starts directly without equipment upgrades', async (t) => {
  const p = { ...fresh(), road: 28, contract: 7, parts: 70, coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-grab]')
  await g.run(110)
  assert.equal(g.state.step, '8-1')
  assert.ok(g.find('.grab'))
  assert.equal(journey(g).spent, 0)
})

test('the first box cabinet previews a card and contains only toys', async (t) => {
  const p = { ...fresh(), contract: 1, road: 4, coached: true }
  p.letters[0] = 2
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await pickMarked(g)
  assert.ok(!g.find('main').textContent.includes('금고'))
  assert.deepEqual(journey(g).offers, [10, 1, 7])
})
test('system back dismisses one layer at a time and leaves the lobby without an intro entry', async (t) => {
  const p = { ...fresh(), road: 26, contract: 6, coached: true, crew: Array(8).fill(2) }
  p.pets[0] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  const h = g.w.history
  const back = async () => {
    assert.ok(h.state?.clawRabbitBack)
    const pop = new Promise((resolve) => g.w.addEventListener('popstate', resolve, { once: true }))
    h.back()
    await pop
    await g.flush()
  }
  await g.click('[data-start]')
  await g.click('[data-resource=parts]')
  await back()
  assert.ok(!g.find('.lootDialog'))
  assert.equal(g.state.screen, 'lobby')
  assert.ok(!h.state?.clawRabbitBack)
  await g.click('.ticket')
  await g.click('.mapLetter')
  await back()
  assert.ok(!g.find('.letterSheet'))
  assert.equal(g.state.screen, 'route')
  await back()
  await g.click('[data-tab="5"]')
  await g.click('.inspectKey')
  await back()
  assert.equal(g.find('.hub').dataset.detail, 'false')
  await back()
  await g.click('[data-tab="0"]')
  assert.ok(!g.find('.salvageKey'))
  assert.ok(!g.find('.siteList'))
  assert.ok(g.find('.workshop'))
  await g.click('.helpPart')
  assert.ok(g.find('#partTip'))
  await back()
  assert.ok(g.find('.workshop'))
  assert.ok(!g.find('#partTip'))
  await back()
  await g.click('[data-grab]')
  await back()
  assert.equal(g.state.screen, 'pause')
  await g.click('.pauseRow .settingsKey')
  await g.click('[data-setting="2"]')
  await g.click('[data-setting="3"]')
  assert.ok(g.find('.lessonIndex'))
  await back()
  assert.equal(g.find('.manual'), null)
  assert.equal(g.find('[data-setting="2"]').getAttribute('aria-pressed'), 'true')
  await back()
  assert.equal(g.state.screen, 'pause')
  await back()
  assert.equal(g.state.screen, 'game')
  await g.click('.homeKey')
  await delay(35)
  assert.ok(!h.state?.clawRabbitBack)
  assert.equal(g.state.screen, 'lobby')
  assert.equal(journey(g).spent, 0)
})
test('crew upgrades carry over across roles, preview pay and preserve intrinsic grades', async (t) => {
  const p = {
    ...fresh(),
    road: 88,
    contract: 22,
    parts: 200,
    pets: [5],
    crew: [5, 0, 0, 0, 0, 0, 0, 0],
    fleet: 1,
    levels: [1, 2, 5],
    motor: 8,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="5"]')
  assert.equal(g.find('.crewGrid button').dataset.grade, '0')
  await g.click('[data-evolve]')
  assert.match(g.find('.buddyName').textContent, /일반.*Lv.2/)
  await g.click('.toLobby')
  await g.click('[data-tab="1"]')
  await g.click('[data-rail="1"]')
  assert.equal(g.find('.conductor button').dataset.grade, '0')
  assert.match(g.find('.crewTrain').textContent, /5코인.*6코인/)
  await g.click('.railPass article button')
  for (let lv = 3; lv <= 5; lv++) {
    await g.click('.crewTrain')
    assert.equal(journey(g).crewLevels[0], lv)
  }
  assert.equal(g.find('.conductor button').dataset.grade, '0')
  assert.match(g.find('.enginePreview').textContent, /일반/)
  assert.match(g.find('.delta').textContent, /11코인/)
  assert.ok(!g.find('.crewTrain'))
  await g.click('.toLobby')
  await g.click('[data-tab="5"]')
  assert.match(g.find('.buddyName').textContent, /일반.*Lv.5/)
  assert.equal(g.find('.crewCap').textContent, '최고 레벨')
  assert.match(g.find('.ability').textContent, /30개/)
  await g.click('.toLobby')
  await g.click('[data-tab="0"]')
  for (const [i, tier] of [0, 1, 3, 2].entries())
    assert.equal(g.find('[data-socket="' + i + '"]').dataset.grade, String(tier))
  await g.click('.forgeBtn')
  assert.equal(g.find('[data-socket="0"]').dataset.grade, '0')
  assert.match(g.find('.benchHeading').textContent, /일반/)
})

test('failure offers retry without a recovery machine', async (t) => {
  const p = {
    ...fresh(),
    contract: 7,
    road: 30,
    heartsSpent: 3,
    done: 2,
    stageCards: [1, 6],
    spent: 2,
    paidSteps: 2,
    coached: true,
    motor: 5,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(110)
  await g.click('.grab')
  await g.run(3200)
  assert.match(g.find('.next').textContent, /8-1 재도전/)
  assert.doesNotMatch(g.find('main').textContent, /부품 뽑기/)
})

test('visit every workshop, train, record and guide tab', async (t) => {
  const p = { ...fresh(), road: 70, coins: 300, parts: 120, fleet: 1, coached: true }
  p.crew.fill(2)
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  async function visit(selector, each) {
    const controls = () => [...g.w.document.querySelectorAll(selector)]
    assert.ok(controls().length, selector)
    for (let i = 0; i < controls().length; i++) {
      if (controls()[i].disabled) continue
      controls()[i].click()
      await g.flush()
      if (each) await each(i)
    }
  }
  await g.click('[data-start]')
  await g.click('.ticket')
  await visit('.mapIndex button')
  await g.click('.route .returnKey')
  await g.click('[data-tab="0"]')
  await visit('[data-socket]', async (i) => {
    if (i < 4) {
      await g.click('.helpPart')
      assert.match(g.find('#partTip[role=tooltip]').textContent, [/조준/, /천천히/, /부품/, /30g/][i])
      assert.ok(!g.find('.blueprintText'))
      await g.click('.helpPart')
      assert.ok(!g.find('#partTip'))
    }
  })
  await g.click('.benchPanel summary')
  await visit('[data-interest]')
  await g.click('.toLobby')
  await g.click('[data-tab="5"]')
  await visit('.crewGrid button', async () => {
    if (g.find('.crewGrid [aria-pressed=true][data-sealed]')) {
      assert.ok(!g.find('.inspectKey'))
      return
    }
    await g.click('.inspectKey')
    await g.click('.inspectKey')
  })
  await g.click('.toLobby')
  await g.click('[data-tab="1"]')
  await visit('.trainLine button')
  await visit('[data-rail]', async (i) => {
    if (i === 1) await visit('.conductor button')
  })
  await g.click('.toLobby')
  assert.ok(!g.find('[data-tab="3"]'))
  await g.click('.hourKey')
  await visit('[data-claim]')
  await g.click('[data-pane="1"]')
  await visit('.scoreRoom>.logKeys button', async (i) => {
    if (i > 0) await visit('.resultsLog button[aria-pressed]')
  })
  assert.equal(g.find('[data-pane="2"]'), null)
  assert.equal(g.find('.manual'), null)
  await g.click('.toLobby')
  await g.click('.wallet .settingsKey')
  await g.click('[data-setting="3"]')
  await visit('.lessonIndex button')
  await g.click('.helpBack')
  assert.equal(g.state.screen, 'settings')
  await g.click('.settingsBack')
  assert.equal(g.state.screen, 'lobby')
})

test('the new phone link opens 1-1 through splash and title, retaining the previous run', async (t) => {
  const previous = JSON.stringify({ ...fresh(), contract: 7, road: 28, coached: true })
  const g = await load(
    t,
    false,
    { 'claw-rabbit:journey:8': previous, 'claw-rabbit:activeRun': '8' },
    true,
    'run=9',
    true,
  )
  assert.equal(g.state.screen, 'splash')
  await g.click('.bootSplash')
  assert.equal(g.state.screen, 'title')
  await g.click('[data-start]')
  await g.click('[data-grab]')
  assert.equal(g.state.step, '1-1')
  assert.equal(g.state.coach, 'true')
  assert.equal(g.w.localStorage.getItem('claw-rabbit:journey:8'), previous)
  assert.equal(g.w.localStorage.getItem('claw-rabbit:activeRun'), '9')
})
test('second boss leaves the workshop locked and saved tickets have no lobby entry', async (t) => {
  const p = {
    ...fresh(),
    contract: 1,
    road: 7,
    done: 3,
    coached: true,
    stageCards: [6, 1, 8],
    heartsSpent: 2,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await g.run(110)
  await pickMarked(g)
  assert.equal(g.state.outcome, 'escape')
  await g.click('.next')
  assert.doesNotMatch(g.find('.next').textContent, /인형 밀어내기/)
  await g.click('.next')
  assert.equal(g.state.step, '3-1')
  assert.equal(g.state.screen, 'game')
  assert.ok(!g.find('.unlockNote'))
  assert.equal(g.state.screen, 'game')
  assert.equal(journey(g).levels[0], 0)
  await g.click('.homeKey')
  assert.equal(g.find('.bonusEntry'), null)
  assert.equal(journey(g).bonusGames.played, 0)
})
test('cleaner shows the actual number removed even during the royal entrance', async (t) => {
  const p = {
    ...fresh(),
    coached: true,
    contract: 9,
    done: 3,
    road: 39,
    stageCards: [1, 6],
    offers: [4, 8, 7],
  }
  const count = mission(p).balls.length
  assert.ok(count > 0)
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  assert.equal(g.find('[data-pass="4"] .gradeName').textContent, '에픽')
  await g.click('[data-pass="4"]')
  await g.run(1600)
  assert.equal(g.find('[data-equipped="4"]').dataset.grade, '2')
  assert.ok(g.find('.equipPop').textContent.includes('방해 공 ' + count + '개 제거!'))
  assert.equal(mission(journey(g)).balls.length, 0)
  await g.run(800)
  assert.equal(g.find('.equipPop'), null)
})
/* Parked bonus room flow
  assert.match(g.find('.next').textContent, /인형 밀어내기/)
  await g.click('.next')
  assert.equal(g.state.screen, 'bonus')
  assert.deepEqual(journey(g).bonusDecks[0], [6, 1, 8])
  await g.click('.bonusKit')
  assert.match(g.find('.bonusShade').textContent, /강력 모터.*자석 집게.*추가 기회/)
  await g.key('Escape')
  assert.equal(g.state.screen, 'bonus')
  assert.ok(!g.find('.bonusShade'))
  assert.equal(g.find('.bonusRoom header span').children.length, 4)
  await g.click('.bonusSkip')
  assert.equal(g.state.step, '3-1')
  assert.equal(journey(g).heartsSpent, 0)
  await g.click('.homeKey')
  assert.ok(g.find('.bonusEntry'))
})
test('belt pickup and release pushes the line twice with one persistent payout', async (t) => {
  const p = { ...fresh(), contract: 2, road: 8, coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  for (let i = 0; i < 2; i++) {
    await g.click('.bonusEntry')
    await g.click('.bonusDrop')
    await g.run(1100)
    assert.match(g.find('.bonusDrop').textContent, /놓기/)
    await g.click('.bonusDrop')
    await g.run(2200)
    if (!i) {
      assert.equal(journey(g).bonusGames.hits, 1)
      await g.key('Escape')
    }
  }
  assert.match(g.find('.bonusEnd').textContent, /골인 성공/)
  assert.equal(journey(g).parts, 5)
  assert.equal(journey(g).coins, 20)
  await g.click('.bonusResume')
  assert.equal(g.state.step, '3-1')
  await g.click('.homeKey')
  assert.ok(!g.find('.bonusEntry'))
})
test('peg machine uses a separate ticket, keyboard and its own hearts', async (t) => {
  const p = {
    ...fresh(),
    contract: 5,
    road: 20,
    coached: true,
    bonusGames: { played: 1, hits: 0, used: 0 },
    heartsSpent: 1,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('.bonusEntry')
  assert.match(g.find('.bonusRoom header').textContent, /구슬 골인/)
  await g.key('Space')
  await g.run(6000)
  assert.ok(g.find('.bonusResume'))
  assert.equal(journey(g).heartsSpent, 1)
  assert.equal(journey(g).bonusGames.played, 2)
})

*/
test('a crowned companion switches between earned outfits without losing its level', async (t) => {
  const p = { ...fresh(), contract: 57, road: 228, coached: true, crowns: 2, partner: 1 }
  p.pets[1] = p.crew[1] = 4
  p.crewLevels[1] = 3
  p.formBook[1] = 15
  p.outfit[1] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="5"]')
  for (const [i, label] of [
    [1, '겨울 곰'],
    [2, '심해 곰'],
    [3, '우주 곰'],
    [0, '졸린 곰'],
  ]) {
    assert.ok(g.find('.buddyName').textContent.includes(label))
    assert.equal(journey(g).outfit[1], i)
    assert.equal(journey(g).crewLevels[1], 3)
    assert.match(g.find('.royalBounty').textContent, /하중 \+20g보스전 한정/)
    await g.click('.outfitKey')
  }
})
test('a four-high royal machine stacks the legendary motor heart with the spare', async (t) => {
  const p = {
    ...fresh(),
    contract: 56,
    road: 227,
    done: 3,
    coached: true,
    stageCards: [8, 1],
    offers: [4, 6, 7],
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  assert.match(g.find('.passRack').textContent, /하트 7개.*위 인형 \+3/)
  await g.click('[data-pass="6"]')
  await g.run(180)
  assert.match(g.find('.targetTag').textContent, /위에 3개/)
  assert.equal(g.find('.tries').dataset.total, '8')
  assert.equal(g.find('.targetPortrait canvas').dataset.form, '0')
  assert.match(g.find('.targetTag').textContent, /달토끼/)
})
test('each companion shows its own paired trial and explains the switch', async (t) => {
  const p = {
    ...fresh(),
    contract: 56,
    road: 224,
    coached: true,
    partner: 7,
    crowns: 255,
    pets: Array(8).fill(2),
    crew: Array(8).fill(2),
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="5"]')
  const demos = new Set()
  const { names } = await import('./claw-journey.ts')
  for (let id = 0; id < 8; id++) {
    if (id === 1) await g.click('[data-source="draw"]')
    if (id === 7) await g.click('[data-source="stage"]')
    const key = '.crewGrid button[aria-label="왕관 ' + names[id] + '"]'
    for (let step = 0; step < 5 && !g.find(key); step++) await g.click('[aria-label="도감 다음"]')
    await g.click(key)
    const el = g.find('.buddyDemo')
    assert.equal(el.querySelectorAll('.trialPane').length, 2)
    demos.add(el.dataset.kind)
    if (id === 6) {
      assert.match(el.textContent, /상자.*미끄럼/)
      assert.equal(el.querySelector('.trialBelt'), null)
      assert.match(g.find('.ability').textContent, /장착 중/)
    }
    if (id === 7) {
      assert.ok(el.querySelector('.demoStop'))
      assert.match(el.textContent, /집게가 내려갈 때 벨트 정지/)
      assert.match(g.find('.ability').textContent, /해제할 때까지/)
    }
  }
  assert.equal(demos.size, 8)
})
test('zero stock allows the free redraw and disables paid redraw even after leaving the hand', async (t) => {
  const p = { ...fresh(), road: 1, done: 1, coached: true, parts: 0, offers: [6, 7, 4] }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.click('.redraw')
  assert.equal(g.find('.redraw').disabled, true)
  assert.equal(journey(g).parts, 0)
  await g.click('.draftBack')
  await g.click('[data-grab]')
  assert.equal(g.find('.redraw').disabled, true)
})
test('late workshop compares the real royal weight, reaches motor 26 and shows the new capacity', async (t) => {
  const p = {
    ...fresh(),
    contract: 98,
    road: 395,
    coached: true,
    done: 3,
    parts: 268,
    motor: 25,
    stageCards: [0, 1, 4],
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="0"]')
  await g.click('[data-socket="3"]')
  assert.match(g.find('.benchGoal').textContent, /1367g.*1288g/)
  await g.click('[data-motor]')
  assert.equal(journey(g).motor, 26)
  assert.equal(journey(g).parts, 0)
  assert.match(g.find('.benchGoal').textContent, /1367g.*1318g/)
  assert.match(g.find('.benchStat').textContent, /MAX/)
  await g.click('.hub .wide')
  await g.run(100)
  assert.match(g.find('.targetTag').textContent, /1367g/)
  await g.click('.weightGauge')
  assert.match(g.find('.weightHelp').textContent, /70g 이상/)
})

test('the last collection page equips the dark dragon and restores the selected page', async (t) => {
  const p = {
    ...fresh(),
    contract: 99,
    road: 396,
    coached: true,
    parts: 500,
    coins: 5000,
    fleet: 1,
    partner: 0,
  }
  p.crew.fill(1)
  p.pets.fill(1)
  p.royalBook[73] = true
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="5"]')
  await g.click('[aria-label="도감 이전"]')
  await g.click('.crewGrid button:last-child')
  assert.match(g.find('.buddyName').textContent, /암흑 드래곤/)
  assert.match(g.find('.ability').textContent, /50g/)
  assert.doesNotMatch(g.find('.ability').textContent, /허용 거리/)
  assert.equal(g.find('.crewGrid button:last-child').dataset.grade, '2')
  await g.click('.ability button')
  assert.equal(journey(g).partner, 73)
  await g.click('.toLobby')
  await g.click('[data-tab="5"]')
  assert.ok(g.find('.crewGrid [data-buddy=true]'))
  await g.click('.toLobby')
  await g.click('[data-tab="1"]')
  await g.click('[data-rail="1"]')
  await g.click('[aria-label="승무원 이전"]')
  await g.click('.conductor button:last-child')
  assert.match(g.find('.delta').textContent, /암흑 드래곤/)
  await g.click('.railPass article button')
  assert.equal(journey(g).staff, 73)
  assert.equal(g.find('.enginePreview').textContent, '전설근무 중')
  assert.equal(journey(g).partner, -1)
})

test('last district hides the final crown until entering 99-4 and opens the letter', async (t) => {
  const p = {
    ...fresh(),
    contract: 98,
    road: 395,
    done: 3,
    coached: true,
    motor: 20,
    stageCards: [1, 4, 6],
  }
  p.letters[10] = 97
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('.stationName')
  assert.match(g.find('.zoneHeading').textContent, /용의 왕국.*91–99/)
  assert.match(g.find('.mapDestination').textContent, /99-4.*\?\?\?/)
  assert.doesNotMatch(g.find('.mapDestination').textContent, /암흑 드래곤/)
  assert.equal(g.find('.mapDestination').textContent.match(/99-4/g).length, 1)
  await g.click('.mapDestination button')
  assert.match(g.find('.postcard').textContent, /마지막 객차/)
  await g.click('.letterSheet button')
  await g.click('.mapPlay')
  await g.run(250)
  assert.match(g.find('.targetTag').textContent, /암흑 드래곤/)
})

test('holding exchange repeats only after a delay, stops on release, cancel and blur, and respects the balance', async (t) => {
  const p = { ...fresh(), road: 12, contract: 3, coins: 181, parts: 0, coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="0"]')
  const touch = (type) => g.pointer(type, 1, '.exchange')
  await touch('pointerdown')
  await g.run(400)
  assert.equal(journey(g).parts, 0)
  await g.run(350)
  assert.equal(g.find('.tradeLoot .tradeIn b').textContent, '−60')
  assert.equal(g.find('.tradeLoot .tradeOut b').textContent, '+4')
  assert.equal(g.find('.tradeLoot > b').textContent, '×2')
  assert.equal(journey(g).parts, 4)
  await touch('pointerup')
  g.find('.exchange').dispatchEvent(new g.w.MouseEvent('click', { bubbles: true, detail: 1 }))
  await g.run(600)
  assert.equal(journey(g).coins, 121)
  await touch('pointerdown')
  await g.run(500)
  await touch('pointercancel')
  await g.run(700)
  assert.equal(journey(g).parts, 6)
  await touch('pointerdown')
  g.w.dispatchEvent(new g.w.Event('blur'))
  await g.run(900)
  assert.equal(journey(g).parts, 6)
  await touch('pointerdown')
  await g.run(1800)
  assert.equal(journey(g).parts, 12)
  assert.equal(journey(g).coins, 1)
  assert.ok(g.find('.exchange').disabled)
})
test('all four lobby states at 27 use four equal number cells, with a separate clear mark', async (t) => {
  for (let done = 0; done < 4; done++) {
    const p = { ...fresh(), road: 104 + done, contract: 26, done, coached: true }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
    await g.click('[data-start]')
    const steps = [...g.w.document.querySelectorAll('.ticket .stops i')]
    assert.deepEqual(
      steps.map((b) => b.querySelector('span').textContent),
      ['27-1', '27-2', '27-3', '27-4'],
    )
    assert.equal(steps.filter((b) => b.querySelector('svg')).length, done)
    assert.equal(steps[done].getAttribute('aria-current'), 'step')
  }
})

test('express departure selects two cards and starts at 27-3 without taking a heart', async (t) => {
  const p = { ...fresh(), road: 104, contract: 26, coached: true }
  p.forge.tickets = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.equal(g.find('.expressKey').textContent, '급행 사용')
  await g.click('.expressKey')
  assert.match(g.find('.boardAction').textContent, /급행권 1장 사용27-3 출발/)
  await g.click('.cancelRide')
  assert.equal(journey(g).forge.tickets, 1)
  await g.click('.expressKey')
  await g.click('[data-board]')
  assert.match(g.find('.passRack').textContent, /급행 카드 1/)
  await g.click('.powerCard')
  assert.match(g.find('.passRack').textContent, /급행 카드 2/)
  await g.click('.powerCard')
  await g.run(100)
  assert.equal(g.state.phase, 'roll')
  const q = journey(g)
  assert.equal(q.done, 2)
  assert.equal(q.heartsSpent, 0)
  assert.equal(q.forge.tickets, 0)
  assert.equal(q.stageCards.length, 2)
})
test('machine shop opens the record machine without spending campaign rewards', async (t) => {
  const p = {
    ...fresh(),
    road: 108,
    contract: 27,
    coached: true,
    levels: [5, 5, 5],
    parts: 100,
    motor: 20,
  }
  Object.assign(p.forge, { cores: 3, plans: 15 })
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="0"]')
  await g.click('.forgeEnter')
  await g.click('[data-plan="3"]')
  g.w.Math.random = () => 0
  await g.click('[data-promote]')
  assert.equal(journey(g).forge.tiers[3], 1)
  assert.equal(g.find('[data-test-rig]'), null)
  await g.click('.forgeRoom > .forgeRow button:last-child')
  await g.run(150)
  assert.ok(g.find('.recordWindow'))
  await g.click('.recordPad .forgeGold')
  await g.run(5200)
  assert.equal(journey(g).parts, 90)
  assert.equal(journey(g).heartsSpent, 0)
  assert.equal(journey(g).contract, 27)
})

test('a failed express round offers free return at zero hearts', async (t) => {
  const p = {
    ...fresh(),
    contract: 26,
    road: 106,
    coached: true,
    done: 2,
    paidSteps: 2,
    stageCards: [6, 4],
    heartsSpent: 3,
  }
  Object.assign(p.forge, { ride: 26, deck: [6, 4] })
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0
  await g.run(100)
  await g.click('.grab')
  await g.run(4000)
  assert.notEqual(g.state.outcome, 'escape')
  assert.ok(g.find('.expressKey'))
  assert.equal(g.find('.testDrop'), null)
  assert.equal('replay' in journey(g).forge, false)
  assert.equal(journey(g).heartsSpent, 4)
  await g.click('.expressKey')
  await g.click('[data-board]')
  await g.run(100)
  assert.deepEqual(journey(g).stageCards, [6, 4])
  assert.equal(journey(g).heartsSpent, 0)
  assert.equal(journey(g).road, 106)
})
test('factory crown settles core and plan together before offering the next express', async (t) => {
  const p = {
    ...fresh(),
    contract: 15,
    priorForge: true,
    road: 63,
    coached: true,
    done: 3,
    paidSteps: 3,
    stageCards: [4, 0, 1],
    motor: 20,
    levels: [5, 5, 5],
    equipment: 0,
    partner: 7,
    crowns: 255,
  }
  p.pets[7] = p.crew[7] = 1
  p.forge.tickets = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await pickMarked(g)
  assert.equal(g.state.outcome, 'escape', g.find('.bubble')?.textContent)
  assert.match(g.find('.forgeLoot').textContent, /완충 롤러.*코어/)
  await g.click('.next')
  if (g.find('.petPrize')) await g.click('.next')
  await g.click('.expressKey')
  await g.click('[data-board]')
  assert.ok(g.find('.passRack'))
})

test('menu swipes and wheel move pages, preserve taps and leave model gestures alone', async (t) => {
  const p = { ...fresh(), contract: 27, road: 108, coached: true, fleet: 1 }
  p.crew.fill(2)
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  const swipe = async (sel, x, y, kind = 'touch') => {
    const el = g.find(sel)
    for (const [type, amount] of [
      ['pointerdown', 0],
      ['pointermove', 0.8],
      ['pointerup', 1],
    ]) {
      el.dispatchEvent(
        new g.w.PointerEvent(type, {
          pointerType: kind,
          isPrimary: true,
          pointerId: 8,
          bubbles: true,
          clientX: 130 + amount * x,
          clientY: 180 + amount * y,
        }),
      )
    }
    await g.flush()
  }
  await g.click('[data-start]')
  await g.click('[data-tab="1"]')
  await swipe('.trainLine button', -70, 1)
  assert.ok(g.find('.trainLine button:nth-child(2)[aria-pressed=true]'))
  await swipe('.railStops', -70, 3)
  assert.ok(g.find('.conductor'))
  const page = g.find('.shelfNav b').textContent
  await swipe('.conductor button', 4, -100)
  assert.equal(g.find('.shelfNav b').textContent, page)
  await swipe('.conductor button', -80, 4, 'mouse')
  assert.notEqual(g.find('.shelfNav b').textContent, page)
  await g.click('.toLobby')
  await g.click('[data-tab="5"]')
  const first = g.find('.shelfNav b').textContent
  for (let j = 0; j < 3; j++)
    g.find('.crewGrid button').dispatchEvent(new g.w.WheelEvent('wheel', { bubbles: true, deltaX: 50 }))
  await g.flush()
  assert.notEqual(g.find('.shelfNav b').textContent, first)
  await swipe('.crewGrid', 70, 0)
  assert.equal(g.find('.shelfNav b').textContent, first)
  await swipe('.diorama.toy .viewport', -80, 3)
  assert.equal(g.find('.shelfNav b').textContent, first)
})
test('last heart target rescue never triggers the defeat curtain', async (t) => {
  const p = { ...fresh(), coached: true, heartsSpent: 2 }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  g.w.Math.random = () => 0.999
  await pickMarked(g)
  await g.run(2100)
  assert.equal(g.state.outcome, 'escape')
  assert.equal(g.find('.defeat'), null)
  assert.equal(journey(g).heartsSpent, 0)
  assert.equal(journey(g).done, 1)
})
test('all 99 interiors rasterize distinct scenery and change fittings between stages', async (t) => {
  const { city, platformWindow } = await import('./claw-art.ts')
  const { createHash } = await import('node:crypto')
  const oldDoc = globalThis.document,
    oldPath = globalThis.Path2D
  t.after(() => {
    globalThis.document = oldDoc
    globalThis.Path2D = oldPath
  })
  globalThis.document = { createElement: () => createCanvas(1, 1) }
  globalThis.Path2D = Path2D
  const hashes = new Set(),
    windows = new Set(),
    stops = new Set(),
    rooms = new Set(),
    frames = new Set()
  let prior
  for (let contract = 0; contract < 99; contract++) {
    const r = mission({ ...fresh(), contract, road: 4 * contract }).rig
    const { room, frame, bay } = r.theme
    assert.notEqual(prior, frame + '-' + bay)
    prior = frame + '-' + bay
    const tile = city(r.district, r.theme).getContext('2d').getImageData(90, 400, 630, 388).data
    hashes.add(createHash('sha256').update(tile).digest('hex'))
    const view = createCanvas(460, 295).getContext('2d')
    platformWindow(view, r.theme)
    windows.add(
      createHash('sha256')
        .update(view.getImageData(0, 0, 460, 295).data)
        .digest('hex'),
    )
    stops.add(r.theme.name)
    rooms.add(room)
    frames.add(frame)
  }
  assert.equal(hashes.size, 99)
  assert.equal(windows.size, 99)
  assert.equal(stops.size, 99)
  assert.equal(rooms.size, 35)
  assert.equal(frames.size, 10)
})

test('stage 8 grip practice teaches the gold zone without charging hearts, survives reload', async (t) => {
  const p = { ...fresh(), coached: true, road: 28, contract: 7 }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(100)
  assert.ok(!g.find('.skipCoach,.visitBackdrop'))
  await g.click('.game')
  assert.ok(g.find('#coachTip'))
  assert.match(g.find('#coachTip').textContent, /파워 그립.*길게/)
  assert.ok(g.find('.left').disabled)
  await g.pointer('pointerdown', 1, '.grab')
  await g.run(200)
  await g.pointer('pointerup', 1, '.grab')
  assert.match(g.find('#coachTip').textContent, /다시/)
  assert.equal(journey(g).spent, 0)
  await g.key('Space')
  await g.run(800)
  assert.match(g.find('#coachTip').textContent, /지금 떼/)
  await g.key('Space', 'keyup')
  assert.ok(!g.find('#coachTip') && !g.find('.left').disabled)
  assert.equal(journey(g).spent, 0)
  assert.equal(journey(g).gripTrained, true)
  const other = await load(t, false, { ...g.w.localStorage }, 'claw')
  assert.ok(!other.find('#coachTip'))
  await other.pointer('pointerdown', 1, '.grab')
  await other.run(800)
  await other.pointer('pointerup', 1, '.grab')
  assert.ok(other.find('.powerHit'))
  assert.equal(journey(other).heartsSpent, 1)
})
test('staggered hub access and one-time contextual tips', async (t) => {
  for (const [road, tab, lesson] of [
    [12, 0, 'magnet'],
    [20, 5, 'pets'],
    [68, 1, 'train'],
    [88, 1, 'staff'],
    [108, 0, 'forge'],
  ]) {
    const p = {
      ...fresh(),
      road,
      done: road % 4,
      contract: Math.floor(road / 4),
      coached: true,
      started: true,
      fleet: road >= 88 ? 1 : 0,
    }
    p.pets[1] = p.crew[1] = 1
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
    assert.equal(!!g.find('[data-tab="5"]'), road >= 20)
    assert.equal(!!g.find('[data-tab="1"]'), road >= 68)
    const key = '[data-tab="' + tab + '"]'
    await g.click(key)
    if (tab === 1) assert.equal(g.find('[data-rail="1"]').disabled, road === 68)
    if (tab === 0) assert.equal(g.find('[data-socket="3"]').disabled, road < 12)
    assert.equal(g.find('.unlockNote')?.dataset.note, lesson)
    await g.click('.unlockNote button')
    assert.ok(journey(g).tips.includes(lesson))
    await g.click('.toLobby')
    await g.click(key)
    assert.notEqual(g.find('.unlockNote')?.dataset.note, lesson)
  }
})
test('stage 10 introduces the first red ball and the tip follows the real camera button', async (t) => {
  const p = { ...fresh(), road: 36, contract: 9, coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  assert.match(g.find('#unlockTip').textContent, /방해 공 등장/)
  await g.click('.viewKey')
  assert.ok(!g.find('#unlockTip'))
  await g.click('.viewKey')
  assert.ok(!g.find('#unlockTip'))
})

test('17-4, 22-4 and 27-4 introduce their own control after the crown reward', async (t) => {
  for (const [stage, note, label] of [
    [17, 'train', '열차'],
    [22, 'staff', '승무원'],
    [27, 'forge', '개조'],
  ]) {
    const p = {
      ...fresh(),
      contract: stage - 1,
      road: stage * 4 - 1,
      done: 3,
      paidSteps: 3,
      coached: true,
      motor: 20,
      levels: [5, 5, 5],
      equipment: 0,
      stageCards: [4, 1, 9],
      fleet: stage > 17 ? 1 : 0,
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
    g.w.Math.random = () => 0.999
    await pickMarked(g)
    assert.equal(g.state.outcome, 'escape', stage + ' ' + g.find('.bubble')?.textContent)
    while (journey(g).done === 3) {
      await g.click('.next')
      await pickMarked(g)
      assert.equal(g.state.outcome, 'escape')
    }
    if (stage === 27) {
      assert.equal(journey(g).forge.cores, 3)
      assert.match(g.find('.forgeLoot').textContent, /완충 롤러.*코어/)
    }
    await g.click('.next')
    if (g.find('.petPrize')) await g.click('.next')
    assert.ok(g.find('.onDeck').textContent.includes(label))
    assert.ok(g.find('.next').textContent.includes(label))
    await g.click('.next')
    assert.equal(g.find('.unlockNote')?.dataset.note, note)
    assert.ok(g.find('[aria-describedby=unlockTip]'))
    for (let i = 0; i < (stage === 17 ? 2 : 3); i++) await g.click('[aria-describedby=unlockTip]')
    if (stage === 17) assert.equal(journey(g).fleet, 1)
    if (stage === 22) assert.ok(journey(g).staff >= 0)
    if (stage === 27) assert.equal(journey(g).forge.active, 1)
    await g.click('.unlockNote button')
    assert.equal(g.state.screen, 'game')
  }
})

test('aim card pilot shows the measured span from the first 8-1 reward through the 8-2 loadout', async (t) => {
  const g = await load(t, false, {}, true, 'run=10')
  const save = () => JSON.parse(g.w.localStorage.getItem('claw-rabbit:journey:10:revision:6'))
  g.w.Math.random = () => 0.999
  await g.click('[data-start]')
  await g.click('[data-grab]')
  await g.run(100)
  await g.key('Space')
  await g.run(800)
  await g.key('Space', 'keyup')
  await pickMarked(g, save())
  await g.run(1200)
  assert.equal(g.state.outcome, 'escape')
  await g.click('.next')
  assert.deepEqual(save().offers, [9, 1, 11])
  assert.match(g.find('[data-pass="9"]').textContent, /137→176mm/)
  await g.click('[data-pass="9"]')
  await g.run(125)
  assert.equal(g.state.step, '8-2')
  assert.match(g.find('.equipPop').textContent, /확장 집게.*137→176mm/)
  await g.click('.loadout')
  assert.match(g.find('.aimChart').textContent, /18mm.*인형.*24mm.*상자.*32mm/)
  assert.match(g.find('.cardDetails').textContent, /137→176mm/)
})

test('run=10 starts once at 8-1, preserves the earlier save and resumes on refresh', async (t) => {
  const previous = 'claw-rabbit:journey:10:revision:5'
  const current = 'claw-rabbit:journey:10:revision:6'
  const old = JSON.stringify({
    ...fresh(),
    started: true,
    coached: true,
    contract: 56,
    road: 224,
    motor: 15,
  })
  for (const storage of [{ [previous]: old }, {}]) {
    const g = await load(t, false, storage, true, 'run=10', true)
    assert.equal(g.state.screen, 'splash')
    await g.run(1600)
    assert.equal(g.state.screen, 'title')
    await g.click('[data-start]')
    assert.equal(g.state.screen, 'lobby')
    assert.equal(g.find('.destinationWindow').dataset.destination, '8')
    await g.click('[data-grab]')
    assert.equal(g.state.step, '8-1')
    assert.equal(g.state.coach, 'true')
    const saved = JSON.parse(g.w.localStorage.getItem(current))
    assert.deepEqual([saved.road, saved.motor, saved.heartsSpent], [28, 4, 0])
    if (storage[previous]) assert.equal(g.w.localStorage.getItem(previous), old)
    const after = {
      ...g.w.localStorage,
      [current]: JSON.stringify({ ...saved, road: 29, done: 1, coached: true }),
    }
    const resumed = await load(t, false, after, true, storage[previous] ? 'run=10' : '')
    await resumed.click('[data-grab]')
    assert.equal(resumed.state.step, '8-2')
  }
})

test('a guided visit survives reload, blocks unrelated purchases, and a disabled upgrade can be skipped', async (t) => {
  const p = {
    ...fresh(),
    started: true,
    coached: true,
    lessonAt: 16,
    road: 16,
    contract: 4,
    parts: 0,
    coins: 99,
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-grab]')
  await g.click('.exchange')
  assert.equal(journey(g).coins, 99)
  assert.equal(g.find('.unlockNote').dataset.note, 'motor')
  const next = await load(t, false, { ...g.w.localStorage }, true)
  await next.click('[data-grab]')
  await next.click('[data-socket="3"]')
  assert.ok(next.find('.forgeBtn[aria-describedby=unlockTip]').disabled)
  await next.click('.unlockNote button')
  assert.equal(next.state.screen, 'game')
  assert.equal(journey(next).motor, 0)
  await next.click('.homeKey')
  await next.click('[data-grab]')
  assert.equal(next.state.screen, 'game')
})
test('a skipped train gets a free car before staff practice, and late car lessons preserve pending drafts', async (t) => {
  for (const road of [88, 122, 147, 177, 212, 247, 287]) {
    const p = {
      ...fresh(),
      road,
      lessonAt: road,
      contract: Math.floor(road / 4),
      done: road % 4,
      paidSteps: road % 4,
      coached: true,
      started: true,
      fleet: road === 88 ? 0 : 1,
      coins: 600,
    }
    p.crew[2] = 2
    p.pets[1] = p.crew[1] = 1
    p.partner = 1
    if (p.done) {
      p.offers = [6, 1, 7]
      p.stageCards = [3, 9].slice(0, p.done - 1)
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
    await g.click('[data-grab]')
    assert.equal(g.state.screen, 'hub')
    for (let i = 0; i < (road === 88 ? 5 : 2); i++) await g.click('[aria-describedby=unlockTip]')
    if (road === 88) {
      assert.equal(journey(g).staff, 2)
      assert.equal(journey(g).partner, 1)
    } else assert.ok(journey(g).fleet > 1)
    await g.click('.unlockNote button')
    assert.equal(g.state.screen, p.done ? 'draft' : 'game')
    assert.deepEqual(journey(g).offers, p.offers)
  }
})

test('pet book keeps scroll, seals a locked king, hides training and spends only on confirmation', async (t) => {
  const p = {
    ...fresh(),
    road: 44,
    contract: 11,
    coached: true,
    crowns: 255,
    petTickets: 1,
    parts: 100,
    tips: ['pets'],
  }
  p.crew.fill(1)
  p.pets[0] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="5"]')
  assert.equal(g.find('.crewTrain'), null)
  const body = g.find('.petBody')
  body.scrollTop = 172
  body.dispatchEvent(new g.w.Event('scroll'))
  await g.click('.crewGrid button:nth-child(2)')
  assert.equal(g.find('.petBody').scrollTop, 172)
  assert.equal(g.find('.ability button'), null)
  assert.match(g.find('.buddyName').textContent, /\?\?\?.*8-4 보스 구출/)
  assert.ok(!g.find('.ability,.inspectKey,.buddyDemo,.crewTrain,.outfitKey'))
  assert.ok(!g.find('.crewGrid [data-sealed] canvas'))
  assert.match(g.find('.toy .viewport').getAttribute('aria-label'), /\?\?\?/)
  assert.doesNotMatch(g.find('.petBody').outerHTML, /그림자 늑대/)
  await g.click('.petDrawKey')
  assert.equal(g.w.document.querySelectorAll('.petPool>div').length, 3)
  assert.match(g.find('.petPool>div').textContent, /0\.30%/)
  await g.click('.petDrawClose')
  assert.equal(journey(g).petTickets, 1)
  g.w.Math.random = () => 0
  await g.click('.petDrawKey')
  await g.click('.petRoll')
  assert.match(g.find('.petWon').textContent, /새 펫.*레어.*졸린 곰/)
  assert.equal(journey(g).petTickets, 0)
  assert.equal(journey(g).pets[0], 1)
  assert.equal(journey(g).pets[1], 1)
  await g.click('.petDrawClose')
  assert.ok(g.find('[data-source="draw"][aria-pressed="true"]'))
  assert.match(g.find('.buddyName').textContent, /졸린 곰/)
  await g.click('.crewGrid [data-sealed]')
  assert.match(g.find('.buddyName').textContent, /\?\?\?/)
  assert.ok(!g.find('.ability') && !g.find('.buddyDemo'))
  assert.equal(g.find('.crewGrid [data-sealed] canvas'), null)
  assert.ok(!g.find('.inspectKey'))
  await g.click('[data-source="stage"]')
  assert.match(g.find('.buddyName').textContent, /햇살 병아리/)
  assert.equal(g.find('.crewTrain'), null)
  await g.click('.petDrawKey')
  assert.ok(g.find('.petRoll').disabled)
})

test('new lower-tier cards show real load, alignment and speed effects on mobile', async (t) => {
  for (const offers of [
    [10, 11, 12],
    [13, 3, 8],
  ]) {
    const p = { ...fresh(), contract: 56, road: 225, done: 1, motor: 15, coached: true, offers }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
    const capacity = mission(p).rig.capacity
    const delta = offers[0] === 10 ? 40 : 70
    assert.ok(g.find('[data-pass]').textContent.includes(capacity + ' → ' + (capacity + delta) + 'g'))
    await g.click('[data-pass]')
    assert.equal(mission(journey(g)).rig.capacity, capacity + delta)
  }
})

test('the map index pans with wheel or dragging independently of the railway', async (t) => {
  const p = { ...fresh(), contract: 90, road: 360, started: true, coached: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('.stationName')
  const el = g.find('.mapIndex'),
    port = g.find('.railPort'),
    button = g.find('.mapIndex button')
  Object.defineProperties(el, { clientWidth: { value: 320 }, scrollWidth: { value: 540 } })
  el.scrollLeft = 0
  const selected = () => g.find('.mapIndex button[aria-pressed=true]').textContent
  const prev = selected()
  for (const delta of [{ deltaX: 50 }, { deltaY: 20 }, { shiftKey: true, deltaY: 18 }])
    button.dispatchEvent(new g.w.WheelEvent('wheel', { bubbles: true, cancelable: true, ...delta }))
  assert.equal(el.scrollLeft, 88)
  for (const [type, x] of [
    ['pointerdown', 130],
    ['pointermove', 60],
    ['pointerup', 60],
  ])
    button.dispatchEvent(
      new g.w.PointerEvent(type, {
        bubbles: true,
        pointerType: 'mouse',
        pointerId: 9,
        isPrimary: true,
        clientX: x,
        clientY: 4,
      }),
    )
  await g.flush()
  assert.equal(el.scrollLeft, 158)
  assert.equal(selected(), prev)
  assert.equal(journey(g).contract, 90)
  await g.click('.mapIndex button')
  assert.match(g.find('.zoneHeading').textContent, /1–9/)
})

test('final crown draft distinguishes a shortfall from sufficient load and shows both legendary effects', async (t) => {
  const p = {
    ...fresh(),
    coached: true,
    contract: 98,
    road: 395,
    done: 3,
    motor: 26,
    stageCards: [7, 3],
    offers: [10, 6, 0],
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  assert.match(g.find('[data-pass="10"]').textContent, /9g 부족/)
  assert.match(g.find('[data-pass="6"]').textContent, /하중 충족.*하트 \+1/)
  assert.match(g.find('[data-pass="0"]').textContent, /18mm.*미끄럼 방지/)
})

test('ticket shelf and draw odds are grade descending even with an owned rare', async (t) => {
  const p = { ...fresh(), contract: 99, road: 396, coached: true, petTickets: 1 }
  p.pets[0] = p.pets[1] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  await g.click('[data-tab="5"]')
  await g.click('[data-source="draw"]')
  const grades = (sel) => Array.from(g.w.document.querySelectorAll(sel), (b) => Number(b.dataset.grade))
  assert.match(g.find('.crewGrid button').getAttribute('aria-label'), /전설 \?\?\?/)
  const shown = []
  for (let i = 0; i < 5; i++) {
    shown.push(...grades('.crewGrid button'))
    await g.click('[aria-label="도감 다음"]')
  }
  assert.equal(shown.length, 35)
  assert.deepEqual([...new Set(shown)], [3, 2, 1])
  assert.deepEqual(
    shown,
    [...shown].sort((a, b) => b - a),
  )
  await g.click('.petDrawKey')
  assert.deepEqual(grades('.petPool>div'), [3, 2, 1])
})

test('hard load warning opens motor after a failed lift and preserves hearts and landing until restart', async (t) => {
  for (const spent of [0, 2]) {
    const p = {
      ...fresh(),
      contract: 17,
      road: 68,
      coached: true,
      gripTrained: true,
      parts: 100,
      heartsSpent: spent,
      spent,
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
    for (let i = 0; i < 4; i++) await g.click('.down')
    await g.run(300)
    assert.equal(g.find('.weightGauge').dataset.load, 'blocked')
    assert.match(g.find('.weightGauge').textContent, /g 초과들기 불가/)
    await g.click('.grab')
    await g.run(5400)
    assert.equal(g.find('.missReport').dataset.reason, 'strain')
    assert.ok(g.find('.next'))
    const original = journey(g).landings.road
    assert.ok(original)
    await g.click('.repairKey')
    assert.ok(g.find('[data-socket="3"][aria-pressed=true]'))
    await g.click('[data-motor]')
    assert.equal(journey(g).motor, 1)
    assert.equal(journey(g).heartsSpent, spent + 1)
    await g.click('.benchFoot .wide')
    assert.equal(g.state.phase, 'roll')
    assert.equal(journey(g).heartsSpent, spent === 2 ? 0 : 1)
    if (!spent) assert.deepEqual(journey(g).landings.road, original)
  }
})

test('the stage reward stays anonymous in lobby and map until the boss encounter', async (t) => {
  const p = { ...fresh(), contract: 7, road: 28, coached: true }
  p.crew[7] = 1
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
  await g.click('[data-start]')
  assert.match(g.find('.ticket').textContent, /8-4.*\?\?\?/)
  await g.click('.ticket')
  assert.match(g.find('.mapDestination').textContent, /8-4.*\?\?\?/)
  assert.ok(!g.find('.mapDestination canvas'))
})

test('a failed lift after taking the express keeps the workshop, reboarding and restart actions', async (t) => {
  const p = {
    ...fresh(),
    contract: 17,
    road: 68,
    coached: true,
    gripTrained: true,
    parts: 100,
    heartsSpent: 2,
    spent: 2,
  }
  p.forge.ride = 17
  p.forge.deck = [1, 7]
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  for (let i = 0; i < 4; i++) await g.click('.down')
  await g.run(300)
  await g.click('.grab')
  await g.run(5400)
  assert.ok(g.find('.repairKey'))
  assert.match(g.find('.expressKey').textContent, /재탑승/)
  assert.match(g.find('.next').textContent, /18-1 재도전/)
})

test('slick stage failures teach the release gesture from 8-1 through 8-4 only', async (t) => {
  for (const done of [0, 1, 2, 3]) {
    const p = {
      ...fresh(),
      contract: 7,
      road: 28 + done,
      done,
      coached: true,
      gripTrained: true,
      motor: 8,
      stageCards: [1, 4, 7].slice(0, done),
      paidSteps: done,
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
    g.w.Math.random = () => 0.25
    if (done === 0) await pickMarked(g)
    else {
      await g.run(120)
      await g.click('.grab')
    }
    await g.run(3800)
    assert.match(g.find('.missReport .gripGuide').textContent, /파워 그립.*뽑기 길게.*금색에서 떼기/)
    if (done === 0) assert.match(g.find('.missReport strong').textContent, /미끄럼 80%/)
    assert.equal(journey(g).heartsSpent, 1)
    await g.click('.next')
    assert.ok(!g.find('.gripGuide'))
    assert.equal(g.state.phase, 'roll')
  }
  const p = { ...fresh(), contract: 8, road: 32, coached: true, gripTrained: true }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, 'claw')
  await g.run(120)
  await g.click('.grab')
  await g.run(3900)
  assert.ok(g.find('.missReport'))
  assert.ok(!g.find('.gripGuide'))
})

test('V2 pages have separate saves, keep the title and open playable encounters', async (t) => {
  const original = 'claw-rabbit:journey:10:revision:6'
  const storage = {
    [original]: JSON.stringify({ ...fresh(), road: 28, contract: 7, coached: true }),
    'claw-rabbit:activeRun': '10',
  }
  for (const [route, step] of [
    ['', '1-1'],
    ['wheel', '5-1'],
    ['cat', '3-4'],
    ['wolf', '6-4'],
  ]) {
    const g = await load(t, false, storage, true, '', false, 'v2/' + route)
    assert.equal(g.state.screen, 'title')
    assert.match(g.find('.v2Title').textContent, /V2/)
    await g.click('[data-start]')
    await g.click('[data-grab]')
    await g.run(1750)
    assert.equal(g.state.step, step)
    assert.equal(g.w.localStorage.getItem(original), storage[original])
    assert.equal(g.w.localStorage.getItem('claw-rabbit:activeRun'), '10')
    const key = 'claw-rabbit:v2:' + (route || 'main') + ':journey'
    assert.ok(g.w.localStorage.getItem(key))
    if (route === 'wolf') {
      g.w.Math.random = () => 0.999
      assert.match(g.find('.wolfGoal').textContent, /본체.*분신 ×2/)
      assert.match(g.find('.aimHint').textContent, /금빛 눈과 그림자/)
      assert.equal(g.find('.targetTag').dataset.royal, 'false')
      await g.click('.viewKey')
      await g.run(200)
      assert.match(g.find('.aimHint').textContent, /발 아래 그림자/)
      await g.click('.viewKey')
      await g.run(200)
      for (let i = 0; i < 6; i++) await g.click('.up')
      for (let i = 0; i < 3; i++) await g.click('.right')
      await g.run(240)
      await g.click('.grab')
      await g.run(4000)
      assert.equal(g.state.outcome, 'escape')
      assert.match(g.find('.moonPrize').textContent, /본체 발견!.*움직이는 왕관 늑대/)
      await g.click('.next')
      await g.run(200)
      assert.match(g.find('.moonSteps').textContent, /추격/)
      assert.equal(JSON.parse(g.w.localStorage.getItem(key)).road, 23)
    }
    Object.assign(storage, { ...g.w.localStorage })
  }
})
test('8-4 power grip holds the carton and then the wolf through the gold window', async (t) => {
  const player = {
    ...fresh(),
    coached: true,
    gripTrained: true,
    contract: 7,
    road: 31,
    done: 3,
    paidSteps: 3,
    motor: 4,
    levels: [1, 1, 0],
    equipment: 0,
    stageCards: [1, 11, 3],
  }
  const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(player) }, 'claw')
  g.w.Math.random = () => 0.999
  for (const top of [true, false]) {
    await g.run(1900)
    const r = mission(journey(g)).rig
    assert.equal(g.find('.targetTag').dataset.slot, String(r.cover ?? r.bossIndex))
    assert.match(g.find('.targetTag').textContent, top ? /위 상자/ : /그림자 늑대/)
    const q = r.slots[r.cover ?? r.bossIndex]
    for (const [d, m, n] of [
      [q.z + 48, '.up', '.down'],
      [q.x - 340, '.left', '.right'],
    ])
      for (let i = 0; i < Math.round(Math.abs(d) / 18); i++) await g.click(d < 0 ? m : n)
    await g.run(400)
    await g.pointer('pointerdown', 1, '.grab')
    await g.run(800)
    assert.equal(g.find('.powerMeter').dataset.gold, 'true')
    await g.pointer('pointerup', 1, '.grab')
    await g.run(4500)
    assert.equal(g.state.outcome, 'escape')
    assert.equal(journey(g).road, top ? 31 : 32)
    if (top) await g.click('.next')
  }
})
test('ultra grip trial requires red, leaves practice free, then powers a real drop', async (t) => {
  const g = await load(t, false, {}, true, '', false, 'v2/ultra')
  const saved = () => JSON.parse(g.w.localStorage.getItem('claw-rabbit:v2:ultra:journey'))
  await g.click('[data-start]')
  await g.click('.stationName')
  assert.equal(g.w.document.querySelectorAll('.mapStop').length, 66)
  await g.click('.mapIndex [aria-label="용의 왕국"]')
  assert.ok(g.find('.advanceFace .hiddenKing'))
  assert.match(g.find('.mapDock h3').textContent, /\?\?\?/)
  await g.click('.route header button')
  await g.click('[data-grab]')
  await g.run(150)
  assert.equal(g.state.step, '12-1')
  assert.ok(!g.find('.skipCoach,.visitBackdrop'))
  await g.click('.game')
  assert.ok(g.find('#coachTip'))
  assert.match(g.find('#coachTip').textContent, /울트라 그랩.*빨간색/)
  await g.key('Space')
  await g.run(800)
  assert.equal(g.find('.powerMeter').dataset.gold, 'true')
  await g.key('Space', 'keyup')
  assert.match(g.find('#coachTip').textContent, /다시/)
  await g.key('Space')
  await g.run(1100)
  assert.equal(g.find('.powerMeter').dataset.ultra, 'true')
  assert.match(g.find('#coachTip').textContent, /지금 떼세요/)
  await g.key('Space', 'keyup')
  assert.equal(saved().ultraTrained, true)
  assert.equal(saved().heartsSpent, 0)
  await g.pointer('pointerdown', 1, '.grab')
  await g.run(1100)
  await g.pointer('pointerup', 1, '.grab')
  assert.match(g.find('.powerHit').textContent, /70g.*50%/)
  assert.equal(saved().heartsSpent, 1)
})

test('finished visits dismiss in place without resuming play or spending twice', async (t) => {
  for (const [road, exit] of [
    [12, '.visitBackdrop'],
    [68, '.visitBackdrop'],
    [16, '.stayHere'],
    [20, 'back'],
  ]) {
    const p = {
      ...fresh(),
      road,
      lessonAt: road,
      contract: road / 4,
      coached: true,
      started: true,
      parts: 40,
      coins: 120,
      lastToy: 0,
    }
    p.crew[0] = p.pets[0] = 1
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
    await g.click('[data-grab]')
    assert.ok(!g.find('.visitBackdrop'))
    await g.click('[aria-describedby=unlockTip]')
    await g.click('[aria-describedby=unlockTip]')
    assert.ok(g.find('.unlockNote[data-finished=true]'))
    const before = journey(g)
    const scroll = g.find('.roomScroll')
    scroll.scrollTop = 72
    if (exit === 'back') await g.key('Escape')
    else await g.click(exit)
    assert.ok(!g.find('.unlockNote,.visitBackdrop,[aria-describedby=unlockTip]'))
    assert.equal(g.state.screen, 'hub')
    assert.equal(scroll.scrollTop, 72)
    assert.equal(g.find('.roomScroll'), scroll)
    assert.equal(journey(g).parts, before.parts)
    assert.equal(journey(g).coins, before.coins)
    assert.ok(journey(g).tips.includes('visit:' + road))
    if (road === 68) {
      assert.ok(g.find('.vaultMeter'))
      await g.click('[data-rail="0"]')
      assert.ok(g.find('.carPass'))
    }
    if (road === 12) {
      await g.click('[data-socket="3"]')
      assert.ok(g.find('[data-socket="3"][aria-pressed=true]'))
    }
    await g.click('.toLobby')
    await g.click('[data-grab]')
    assert.equal(g.state.screen, 'game')
  }
})

test('V2 legendary ice shows the whole-stage duration and remains active past four seconds', async (t) => {
  const p = {
    ...fresh(),
    contract: 4,
    done: 1,
    road: 17,
    paidSteps: 1,
    coached: true,
    started: true,
    offers: [14, 1, 7],
    motor: 3,
  }
  const saved = 'claw-rabbit:v2:wheel:journey'
  const g = await load(t, false, { [saved]: JSON.stringify(p) }, true, '', false, 'v2/wheel')
  await g.click('[data-grab]')
  const card = g.find('[data-pass="14"]')
  assert.equal(card.dataset.grade, '3')
  assert.match(card.textContent, /전설.*얼음 시계/)
  assert.match(card.textContent, /보스전/)
  await g.click('[data-pass="14"]')
  await g.run(9000)
  assert.match(g.find('.aimHint').textContent, /보스전까지 인형 정지/)
  assert.deepEqual(JSON.parse(g.w.localStorage.getItem(saved)).stageCards, [14])
})

test('reopening controls cannot skip the mandatory charge lessons', async (t) => {
  for (const stage of [8, 12]) {
    const p = {
      ...fresh(),
      contract: stage - 1,
      road: 4 * (stage - 1),
      gripTrained: stage > 8,
      coached: true,
      started: true,
    }
    const g = await load(t, false, { 'claw-rabbit:journey': JSON.stringify(p) }, true)
    await g.click('.settingsKey')
    await g.click('[data-setting="1"]')
    await g.click('.replayGuide')
    await g.click('.how .launch')
    await g.run(100)
    assert.equal(g.state.lesson, 'grab')
    assert.ok(!g.find('.skipCoach,.visitBackdrop'))
    await g.click('.game')
    await g.click('.grab')
    assert.ok(g.find('#coachTip'))
    assert.equal(journey(g).spent, 0)
  }
})

test('V2 practice opens every preset directly and never mutates any campaign', async (t) => {
  const key = 'claw-rabbit:v2:main:journey'
  const save = JSON.stringify({
    ...fresh(),
    contract: 7,
    road: 28,
    parts: 234,
    started: true,
    coached: true,
  })
  const g = await load(t, false, { [key]: save }, true, 'play', false, 'v2/')
  const main = () => g.find('main').dataset
  assert.equal(main().screen, 'practice')
  const order = []
  const presets = new Set()
  for (let tab = 0; tab < 6; tab++) {
    await g.click('.practiceTabs button:nth-child(' + (tab + 1) + ')')
    const ids = Array.from(g.w.document.querySelectorAll('[data-try]'), (b) => b.dataset.try)
    assert.equal(ids.length, [10, 8, 14, 12, 17, 4][tab])
    for (const b of g.w.document.querySelectorAll('[data-try]')) {
      presets.add(b.dataset.try)
      const label = b.querySelector('.tryNumber').textContent
      if (tab === 5) assert.equal(label, '체험')
      else {
        const [stage, step] = label.split('-').map(Number)
        assert.ok(stage >= 1 && stage <= 66 && step >= 1 && step <= 4)
        order.push(10 * stage + step)
      }
    }
    for (const id of ids) {
      await g.click('[data-try="' + id + '"]')
      await g.run(200)
      if (id === 'ice') {
        assert.equal(main().screen, 'draft', id)
        await g.click('[data-pass="14"]')
        await g.run(80)
      }
      if (['pets', 'book', 'garage', 'train'].includes(id)) {
        assert.equal(main().screen, 'hub', id)
        if (id === 'pets') {
          assert.match(g.find('.petRoll').textContent, /10/)
          await g.click('.petRoll')
          assert.ok(g.find('.petWon'))
          await g.click('.petDrawClose')
        }
        if (id === 'book') assert.ok(g.find('.crewGrid button[data-owned=true]'))
        if (id === 'garage') assert.ok(g.find('.forgeEnter'))
        if (id === 'train') assert.ok(!g.find('[data-rail="1"]').disabled)
        await g.click('.toLobby')
      } else {
        assert.equal(main().screen, 'game', id)
        assert.notEqual(main().practice, 'true')
        await g.click('.homeKey')
      }
      assert.equal(main().screen, 'practice', id)
      assert.ok(g.find('[data-try="' + id + '"]'), id)
      assert.equal(g.w.localStorage.getItem(key), save)
    }
  }
  assert.equal(presets.size, 65)
  for (const id of ['cat', 'power', 'ultra', 'clean']) assert.ok(!presets.has(id))
  for (const id of ['sun', 'kraken', 'fastRail', 'bigbelt', 'boxrail', 'parts', 'penguin'])
    assert.ok(presets.has(id))
  for (const id of ['pulse', 'collect', 'choice', 'merge', 'fusion', 'moon']) assert.ok(!presets.has(id))
  assert.equal(order.length, 61)
  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  )
  for (const [index, value] of [
    [0, 57],
    [1, 4],
  ]) {
    const el = g.w.document.querySelectorAll('.tryJump select')[index]
    el.value = String(value)
    el.dispatchEvent(new g.w.Event('change', { bubbles: true }))
    await g.flush()
  }
  await g.click('.tryJump button')
  assert.equal(main().step, '57-4')
  await g.click('.homeKey')
  assert.equal(g.find('.tryJump select').value, '57')
  assert.ok(g.find('[data-try="dragon"]'))
  assert.equal(g.w.localStorage.getItem(key), save)
})

test('V2 practice deep link can replay a boss without resuming or replacing its old save', async (t) => {
  const key = 'claw-rabbit:v2:wolf:journey'
  const save = JSON.stringify({ ...fresh(), contract: 6, road: 24, started: true, coached: true })
  const g = await load(t, false, { [key]: save }, true, 'play=wolf', false, 'v2/')
  assert.equal(g.state.step, '6-4')
  assert.ok(g.find('.moonSteps'))
  await g.click('.homeKey')
  await g.click('[data-try="wolf"]')
  assert.equal(g.find('main').dataset.step, '6-4')
  assert.equal(g.w.localStorage.getItem(key), save)
})

test('V2 wolf teaches the difference after each decoy and switches to the crown', async (t) => {
  const g = await load(t, false, {}, true, 'play=wolf', false, 'v2/')
  g.w.Math.random = () => 0.999
  await g.run(1800)
  for (const [dir, n] of [
    ['.left', 7],
    ['.right', 12],
  ]) {
    for (let i = 0; i < 6; i++) await g.click('.up')
    for (let i = 0; i < n; i++) await g.click(dir)
    await g.run(350)
    await g.click('.grab')
    await g.run(3900)
    assert.match(g.find('.missReport').textContent, /분신은 발 아래 그림자가 없어/)
    assert.match(g.find('.missReport small').textContent, dir === '.left' ? /금빛 눈/ : /왕관/)
    await g.click('.next')
    await g.run(300)
    assert.match(g.find('.wolfGoal').textContent, dir === '.left' ? /분신 ×1/ : /왕관 늑대 찾기/)
  }
  assert.equal(g.find('.targetTag').dataset.royal, 'true')
  assert.match(g.find('.aimHint').textContent, /왕관 늑대/)
})
test('V2 dragon seals, crystal and manual rail respond to real controls', async (t) => {
  const g = await load(t, false, {}, true, 'play=dragon', false, 'v2/')
  const main = () => g.find('main').dataset
  const enter = async (id) => {
    await g.click('.homeKey')
    if (!g.find('[data-try="' + id + '"]'))
      await g.click('.practiceTabs button:nth-child(' + (id === 'rail' ? 3 : 4) + ')')
    await g.click('[data-try="' + id + '"]')
    await g.run(100)
  }
  await g.run(1800)
  assert.ok(!g.find('.runePanel'))
  assert.match(g.find('.bossGate').textContent, /보석 0 \/ 2/)
  assert.equal(g.find('.bossGate').dataset.layers, '2')
  assert.equal(g.w.document.querySelectorAll('.gemSockets [data-lit=false]').length, 2)
  assert.ok(!g.find('.grab').disabled)
  const pos = g.find('.aimHint').dataset.position
  await g.click('.left')
  await g.run(200)
  assert.notEqual(g.find('.aimHint').dataset.position, pos)
  await g.click('.viewKey')
  assert.equal(main().overhead, 'true')
  await g.click('.viewKey')
  g.w.Math.random = () => 0.999
  for (let i = 0; i < 9; i++) await g.click('.left')
  for (let i = 0; i < 5; i++) await g.click('.up')
  await g.run(300)
  await g.click('.grab')
  await g.run(4300)
  assert.match(g.find('.moonPrize').textContent, /보석 획득/)
  await g.click('.next')
  await g.run(200)
  assert.match(g.find('.bossGate').textContent, /보석 1 \/ 2/)
  assert.equal(g.find('.bossGate').dataset.layers, '1')
  assert.equal(g.w.document.querySelectorAll('.gemSockets [data-lit=true]').length, 1)
  for (let i = 0; i < 10; i++) await g.click('.right')
  for (let i = 0; i < 7; i++) await g.click('.up')
  await g.run(400)
  await g.click('.grab')
  await g.run(4300)
  assert.match(g.find('.moonPrize')?.textContent ?? g.find('main').textContent, /보석 2개 획득!/)
  await g.click('.next')
  await g.run(300)
  assert.equal(g.find('.bossGate').dataset.layers, '0')
  assert.equal(g.w.document.querySelectorAll('.gemSockets [data-lit=true]').length, 2)
  assert.match(g.find('.bossGate').textContent, /80g/)
  await enter('echo')
  assert.match(g.find('.bossGate').textContent, /보석 0 \/ 1/)
  await enter('rail')
  assert.match(g.find('.grab').textContent, /가로/)
  await g.click('.grab')
  await g.run(450)
  assert.equal(main().overhead, 'true')
  await g.key('Space')
  assert.equal(main().overhead, 'false')
  assert.match(g.find('.grab').textContent, /뽑기/)
  await g.click('.railReset')
  assert.match(g.find('.grab').textContent, /가로/)
})

test('V2 direct delivery waits for a real second tap after the prize leaves the pile', async (t) => {
  const g = await load(t, false, {}, true, 'play=delivery', false, 'v2/')
  g.w.Math.random = () => 0.999
  for (const d of ['left', 'left', 'left', 'left', 'up', 'up']) await g.click('.' + d)
  await g.run(2000)
  await g.click('.grab')
  for (let i = 0; i < 40 && !g.find('.cargoPanel'); i++) await g.run(100)
  assert.ok(g.find('.cargoPanel'), g.find('main').dataset.phase)
  for (let i = 0; i < 40 && g.find('.cargoPanel').dataset.ready !== 'true'; i++) await g.run(75)
  assert.equal(g.find('.cargoPanel').dataset.ready, 'true')
  await g.click('.cargoPanel button')
  await g.run(3000)
  assert.equal(g.state.outcome, 'escape')
})

test('V2 numbered boxes keep the match secret and 4-2 can be played immediately', async (t) => {
  const g = await load(t, false, {}, true, 'play=pair', false, 'v2/')
  await g.run(200)
  assert.match(g.find('.specialGoal').textContent, /기억해/)
  assert.match(g.find('.aimHint').textContent, /번호가 사라져/)
  g.w.Math.random = () => 0.999
  for (let i = 0; i < 8; i++) await g.click('.left')
  for (let i = 0; i < 13; i++) await g.click('.up')
  await g.run(400)
  await g.click('.grab')
  await g.run(4000)
  assert.match(g.find('.moonPrize').textContent, /기억한 위치/)
  assert.doesNotMatch(g.find('.moonPrize').textContent + g.find('.next').textContent, /\d번/)
  await g.click('.next')
  await g.run(250)
  assert.equal(g.state.step, '7-2')
  assert.match(g.find('.specialGoal').textContent, /위치/)
  assert.ok(!g.find('.targetTag'))
  assert.doesNotMatch(g.find('.aimHint').textContent + g.find('.specialGoal').textContent, /\d번|민트색/)
  await g.click('.homeKey')
  await g.click('.practiceTabs button:first-child')
  const jump = g.w.document.querySelectorAll('.tryJump select')
  for (const [i, v] of [
    [0, 4],
    [1, 2],
  ]) {
    jump[i].value = String(v)
    jump[i].dispatchEvent(new g.w.Event('change', { bubbles: true }))
    await g.flush()
  }
  await g.click('.tryJump button')
  await g.run(250)
  assert.equal(g.find('main').dataset.step, '4-2')
  assert.ok(!g.find('.specialGoal'))
  assert.equal(g.find('.grab').disabled, false)
  await g.click('.grab')
  await g.run(100)
  assert.equal(g.find('main').dataset.phase, 'down')
})
test('V2 retired mini-game links return to the full practice room', async (t) => {
  for (const id of ['merge', 'collect', 'choice', 'pulse', 'fusion', 'moon']) {
    const g = await load(t, false, {}, true, 'play=' + id, false, 'v2/')
    assert.equal(g.state.screen, 'practice')
    assert.ok(!g.find('.mergeRoom,.runePanel,.gateBar'))
  }
})
test('V2 dragon attacks continue through hits and dodges without a break after the sixth shot', async (t) => {
  const g = await load(t, false, {}, true, 'play=duel', false, 'v2/')
  const mode = () => g.find('.aimHint').dataset
  const hearts = () => g.w.document.querySelectorAll('.tries svg[data-full=true]').length
  g.w.Math.random = () => 0.2
  const before = hearts()
  await g.run(2000)
  assert.equal(mode().axis, 'x')
  assert.equal(mode().strike, 'warn')
  assert.equal(g.find('.aimHint').textContent, '좌우로 피하기')
  g.w.Math.random = () => 0.8
  await g.run(1000)
  assert.equal(mode().strike, 'hit')
  assert.notEqual(mode().position, '340,-48')
  await g.run(500)
  assert.equal(mode().axis, 'z')
  assert.equal(g.find('.aimHint').textContent, '앞뒤로 피하기')
  for (let n = 0; n < 7; n++) await g.click('.up')
  await g.run(1100)
  assert.equal(mode().strike, 'miss')
  assert.equal(hearts(), before)
  await g.run(8100)
  assert.equal(mode().strike, 'warn')
  assert.equal(mode().strikeIndex, '7')
  assert.equal(hearts(), before)
  assert.doesNotMatch(g.find('main').textContent, /반격/)
})

test('V2 turning glass keeps the controls active and warns before the squid leans', async (t) => {
  const g = await load(t, false, {}, true, 'play=quarter', false, 'v2/')
  await g.run(3450)
  assert.equal(g.find('main').dataset.step, '8-2')
  assert.match(g.find('.aimHint').textContent, /90도/)
  const coords = () => g.find('.aimHint').dataset.position.split(',').map(Number)
  const [x, z] = coords()
  await g.click('.right')
  await g.run(200)
  const [x2, z2] = coords()
  assert.ok(Math.abs(x - x2) < 2 && z2 > z)
  await g.click('.homeKey')
  await g.click('.practiceTabs button:nth-child(4)')
  await g.click('[data-try="squid"]')
  await g.run(200)
  await g.run(2100)
  assert.equal(g.find('main').dataset.step, '34-4')
  assert.match(g.find('.aimHint').textContent, /기울기/)
})

test('V2 repeat list opens later machines in order and returns to the same list', async (t) => {
  const g = await load(t, false, {}, true, 'play', false, 'v2/')
  await g.click('.tryModes button:nth-child(2)')
  let last = 0
  for (let i = 1; i <= 5; i++) {
    await g.click('.practiceTabs button:nth-child(' + i + ')')
    for (const b of g.w.document.querySelectorAll('[data-try]')) {
      const [a, n] = b.querySelector('.tryNumber').textContent.split('-').map(Number)
      assert.ok(a * 10 + n >= last)
      last = a * 10 + n
      assert.doesNotMatch(b.textContent, /빨간 공|위 인형|그립 연습|그랩 연습/)
    }
  }
  await g.click('[data-try="round-61-2"]')
  await g.run(150)
  assert.equal(g.find('main').dataset.step, '61-2')
  assert.match(g.find('.specialGoal').textContent, /기억/)
  await g.click('.homeKey')
  assert.ok(g.find('[data-try="round-61-2"]'))
  assert.equal(g.find('.tryModes button:nth-child(2)').getAttribute('aria-pressed'), 'true')
  await g.click('.tryModes button:first-child')
  await g.click('[data-try="sun"]')
  await g.run(180)
  assert.equal(g.find('main').dataset.step, '48-4')
  assert.match(g.find('.specialGoal').textContent, /배송/)
  await g.click('.homeKey')
  await g.click('[data-try="kraken"]')
  await g.run(200)
  await g.run(2000)
  assert.equal(g.find('main').dataset.step, '50-4')
  assert.match(g.find('.aimHint').textContent, /기울기/)
})

test('V2 alien separates the moving crown from the next dodge warning', async (t) => {
  const g = await load(t, false, {}, true, 'play=alien', false, 'v2/')
  await g.run(200)
  assert.equal(g.find('main').dataset.step, '39-4')
  await g.run(2100)
  assert.match(g.find('.aimHint').textContent, /외계인 염력 · 왕관 이동/)
  assert.equal(g.find('.aimHint').dataset.strike, 'shift')
  await g.run(1300)
  assert.match(g.find('.aimHint').textContent, /왕관을 따라가|착지/)
  await g.run(1100)
  assert.match(g.find('.aimHint').textContent, /염력 구체 · (좌우|앞뒤)로 피하기/)
})

test('V2 all nine exhibit signs open their own strategy and return to the same attempt', async (t) => {
  const g = await load(t, false, {}, true, 'play', false, 'v2/')
  for (const [tab, ids] of [
    [2, ['sand']],
    [3, ['bridge', 'hedgehog']],
    [4, ['cliff', 'water', 'puffer']],
    [5, ['slime', 'chameleon', 'ghost']],
  ]) {
    await g.click('.practiceTabs button:nth-child(' + tab + ')')
    for (const id of ids) {
      await g.click('[data-try="' + id + '"]')
      await g.run(300)
      const state = g.find('main').dataset.step
      const title = g.find('.exhibitGuide b').textContent
      assert.ok(g.find('.aimHint').textContent, id)
      await g.click('.exhibitGuide')
      assert.match(g.find('.panel h2').textContent, /공략/)
      assert.ok(g.find('.panel h2').textContent.includes(title))
      assert.equal(g.w.document.querySelectorAll('.howToGrab p').length, 2)
      await g.click('.panel .primary')
      await g.run(180)
      assert.equal(g.find('main').dataset.step, state)
      await g.click('.homeKey')
    }
  }
})

async function webBack(g) {
  assert.ok(g.w.history.state?.clawRabbitBack, 'an in-game destination is available')
  const pop = new Promise((resolve) => g.w.addEventListener('popstate', resolve, { once: true }))
  g.w.history.back()
  await pop
  await g.flush()
}
test('V3 puffer opening blocks tap and keyboard until the first deflation', async (t) => {
  const g = await load(t, false, {}, true, 'play=puffer', false, 'v3/')
  await g.run(150)
  assert.ok(g.find('.grab').disabled)
  assert.match(g.find('.grab').textContent, /방어 중/)
  await g.key('Space')
  await g.key('Space', 'keyup')
  assert.equal(g.state.phase, 'roll')
  await g.run(800)
  assert.ok(!g.find('.grab').disabled)
  await g.key('Space')
  await g.key('Space', 'keyup')
  await g.run(100)
  assert.equal(g.state.phase, 'down')
})
test('V3 web Back unwinds help, settings, pause and a practice stage to its own shelf', async (t) => {
  const g = await load(t, false, {}, true, 'play', false, 'v3/')
  const screen = () => g.find('main').dataset.screen
  await g.click('.practiceTabs button:nth-child(5)')
  await g.click('[data-try="duel"]')
  await g.run(100)
  await g.click('.pauseKey')
  await g.click('.pauseRow .settingsKey')
  await g.click('[data-setting="3"]')
  assert.ok(g.find('.lessonIndex'))
  const depth = g.w.history.length
  await webBack(g)
  assert.equal(screen(), 'settings')
  assert.ok(!g.find('.lessonIndex'))
  await webBack(g)
  assert.equal(screen(), 'pause')
  await webBack(g)
  assert.equal(screen(), 'game')
  await webBack(g)
  assert.equal(screen(), 'practice')
  assert.ok(g.find('[data-try="duel"]'))
  assert.ok(!g.w.history.state?.clawRabbitBack)
  assert.equal(g.w.history.length, depth)
  await g.click('[data-try="duel"]')
  await g.click('.homeKey')
  await delay(35)
  assert.ok(!g.w.history.state?.clawRabbitBack)
  await g.click('[data-try="duel"]')
  await webBack(g)
  assert.equal(screen(), 'practice')
})
test('V3 web Back returns to lobby without skipping the first lesson or returning to title', async (t) => {
  const g = await load(t, false, {}, true, '', false, 'v3/')
  await g.click('[data-start]')
  await g.click('.stationName')
  await g.click('.mapLetter')
  await webBack(g)
  assert.equal(g.state.screen, 'route')
  assert.ok(!g.find('.letterSheet'))
  await webBack(g)
  assert.equal(g.state.screen, 'lobby')
  await g.click('[data-grab]')
  await g.run(110)
  assert.ok(g.find('#coachTip'))
  await webBack(g)
  assert.equal(g.state.screen, 'lobby')
  assert.ok(!g.w.history.state?.clawRabbitBack)
  await g.click('[data-grab]')
  await g.run(110)
  assert.ok(g.find('#coachTip'))
  await g.key('BrowserBack')
  await delay(35)
  assert.equal(g.state.screen, 'lobby')
  assert.ok(!g.w.history.state?.clawRabbitBack)
})
test('V3 web Back pauses a committed drop and resumes the same attempt', async (t) => {
  const key = 'claw-rabbit:v3:main:journey'
  const g = await load(
    t,
    false,
    { [key]: coachedSave()['claw-rabbit:journey'] },
    'claw',
    '',
    false,
    'v3/',
  )
  await g.run(100)
  await g.click('.grab')
  await g.run(100)
  assert.equal(g.state.phase, 'down')
  await webBack(g)
  assert.equal(g.state.screen, 'pause')
  await g.run(6000)
  assert.equal(g.state.phase, 'down')
  await webBack(g)
  assert.equal(g.state.screen, 'game')
  await g.run(3000)
  assert.equal(g.state.phase, 'result')
  assert.equal(JSON.parse(g.w.localStorage.getItem(key)).spent, 1)
  await webBack(g)
  assert.equal(g.state.screen, 'lobby')
  assert.ok(!g.w.history.state?.clawRabbitBack)
})
test('V3 title uses isolated campaign, all fourteen regions and hidden crowns', async (t) => {
  const key = 'claw-rabbit:v2:main:journey'
  const g = await load(t, false, { [key]: 'preserve' }, true, '', false, 'v3/')
  assert.equal(g.state.screen, 'title')
  assert.equal(g.find('.v2Title').getAttribute('href'), '/v3/?play')
  await g.click('[data-start]')
  assert.equal(g.state.step, '1-1')
  assert.ok(g.w.localStorage.getItem('claw-rabbit:v3:main:journey'))
  assert.equal(g.w.localStorage.getItem(key), 'preserve')
  const h = await load(t, false, {}, true, '', false, 'v3/ultra')
  await h.click('[data-start]')
  await h.click('.stationName')
  assert.equal(h.w.document.querySelectorAll('.mapStop').length, 84)
  assert.equal(h.find('.track').getAttribute('preserveAspectRatio'), 'none')
  assert.equal(h.w.document.querySelectorAll('.track g').length, 84)
  assert.equal(h.w.document.querySelectorAll('.islandModel').length, 84)
  assert.equal(h.w.document.querySelectorAll('.seriesMarker b>span').length, 42)
  assert.equal(h.w.document.querySelectorAll('.mapIndex button').length, 14)
  for (const name of ['구름 유적', '거울 유원지', '별의 대장간', '용의 왕국']) {
    await h.click('.mapIndex [aria-label="' + name + '"]')
    assert.ok(h.find('.advanceFace .hiddenKing'))
    assert.match(h.find('.mapDock h3').textContent, /\?\?\?/)
  }
})
test('V3 play menu links to all new encounters in order, back to the same page', async (t) => {
  const g = await load(t, false, {}, true, 'play', false, 'v3/')
  assert.equal(g.find('.practiceHead a').getAttribute('href'), '/v3/')
  assert.equal(g.w.document.querySelectorAll('.tryJump select:first-of-type option').length, 84)
  let count = 0,
    last = 0
  for (let n = 1; n <= 5; n++) {
    await g.click('.practiceTabs button:nth-child(' + n + ')')
    for (const b of [...g.w.document.querySelectorAll('[data-try]')]) {
      const id = b.dataset.try,
        step = b.querySelector('.tryNumber').textContent
      const [stage, round] = step.split('-').map(Number)
      assert.ok(stage * 10 + round >= last)
      last = stage * 10 + round
      await g.click('[data-try="' + id + '"]')
      await g.run(230)
      if (id === 'assist' || id === 'assist-boss') {
        assert.ok(g.find('[data-pass="12"]'))
        await g.click(id === 'assist' ? '[data-pass="4"]' : '[data-pass="12"]')
        await g.run(80)
      }
      if (id === 'ice') {
        await g.click('[data-pass="14"]')
        await g.run(80)
      }
      assert.equal(g.find('main').dataset.step, step, id)
      assert.equal(g.find('main').dataset.screen, 'game')
      if (id === 'armor') {
        assert.match(g.find('.armorBar').textContent, /유성 꼬리핀.*100\/100/)
        await g.click('.armorBar')
        assert.match(g.find('.howToGrab').textContent, /저항 100/)
        await g.click('.panel .primary')
        assert.equal(g.find('main').dataset.screen, 'game')
      }
      if (id === 'wolf' || id.startsWith('clone-')) {
        assert.match(g.find('.wolfGoal').textContent, /본체 ×1 · 분신 ×2/)
        if (id !== 'wolf') assert.doesNotMatch(g.find('.wolfGoal').textContent, /그림자 늑대/)
      }
      if (id.startsWith('support-')) {
        assert.ok(g.find('.grab').disabled)
        assert.match(g.find('.aimHint').textContent, /보스의 지원군/)
        assert.match(g.find('.callBanner').textContent, /경고.*보스의 지원군/)
        await g.run(1300)
        assert.match(g.find('.targetTag[data-hostile="true"]').textContent, /보스의 지원군/)
        assert.match(g.find('.aimHint').textContent, /제거/)
        assert.ok(!g.find('.grab').disabled)
      }
      if (id === 'slime') {
        assert.match(g.find('.zoneUltra').textContent, /너무 강해/)
        assert.doesNotMatch(g.find('.zoneUltra').textContent, /지금 떼/)
      }
      if (id === 'chameleon') {
        const reading = () => g.find('.weightGauge').getAttribute('aria-label')
        const before = reading()
        assert.match(g.find('.scaleReading').textContent, /목표 무게/)
        await g.key('ArrowLeft')
        await g.run(720)
        await g.key('ArrowLeft', 'keyup')
        assert.equal(reading(), before)
      }
      if (['mask', 'golem', 'peacock'].includes(id)) {
        const hint = () => g.find('.aimHint')
        await g.run(150)
        assert.equal(hint().dataset.strike, 'shift')
        assert.ok(g.find('.grab').disabled)
        await g.key('Space')
        await g.run(250)
        await g.key('Space', 'keyup')
        assert.equal(g.find('main').dataset.phase, 'roll')
        for (let j = 0; j < 32 && hint().dataset.strike === 'shift'; j++) await g.run(100)
        assert.equal(hint().dataset.strike, 'warn')
        assert.ok(!g.find('.grab').disabled)
        assert.match(hint().textContent, /바람 깃털|불꽃 망치|거울 조각/)
      }
      await g.click('.homeKey')
      assert.ok(g.find('[data-try="' + id + '"]'))
      count++
    }
  }
  assert.equal(count, 109)
  assert.equal(last, 844)
})

test('V3 hostile removal has its own result and resumes the same objective', async (t) => {
  const g = await load(t, false, {}, true, 'play=support-19', false, 'v3/')
  g.w.Math.random = () => 0.999
  await g.run(1200)
  for (let i = 0; i < 4; i++) await g.click('.right')
  await g.run(210)
  await g.key('Space')
  await g.run(780)
  await g.key('Space', 'keyup')
  await g.run(4400)
  assert.ok(g.find('.enemyRemoved'), g.find('main').textContent)
  assert.match(g.find('.enemyRemoved .prizeRibbon').textContent, /보스의 지원군 제거/)
  assert.doesNotMatch(g.find('.enemyRemoved').textContent, /지원군 구출/)
  await g.click('.next')
  await g.run(130)
  assert.equal(g.find('main').dataset.step, '19-3')
  assert.equal(g.find('.targetTag').dataset.hostile, 'false')
})

test('V3 rescue record preview unlocks both engine decorations and stops at the next target', async (t) => {
  const g = await load(t, false, {}, true, 'play=collection', false, 'v3/')
  await g.run(300)
  assert.equal(g.find('[data-rail="3"]').getAttribute('aria-pressed'), 'true')
  assert.match(g.find('.rescueRecord').textContent, /100마리 보상/)
  for (let i = 2; i <= 6; i++) {
    await g.click('[data-claim="' + i + '"]')
    await g.run(80)
    assert.equal(g.find('.railway').dataset.medals, String(i))
  }
  assert.equal(g.w.document.querySelectorAll('[data-earned=true]').length, 2)
  assert.ok(g.find('[data-claim="7"]').disabled)
  await g.click('[data-rail="0"]')
  await g.click('[data-rail="3"]')
  assert.match(g.find('.enginePreview').textContent, /별빛 왕관/)
})

test('V3 result buttons keep a single centred label through clear, defeat and express retry', async (t) => {
  for (const mode of ['clear', 'defeat', 'express']) {
    const p = fresh()
    Object.assign(p, { direct: true, coached: true, started: true })
    if (mode === 'clear') Object.assign(p, { road: 7, contract: 1, done: 3, stageCards: [6, 0, 1] })
    else if (mode === 'express') {
      Object.assign(p, {
        road: 106,
        contract: 26,
        done: 2,
        paidSteps: 2,
        stageCards: [6, 1],
        heartsSpent: 3,
        gripTrained: true,
        ultraTrained: true,
      })
      Object.assign(p.forge, { ride: 26, deck: [6, 1] })
    } else Object.assign(p, { spent: 3, heartsSpent: 2, done: 1, road: 1 })
    const key = 'claw-rabbit:v3:main:journey'
    const g = await load(t, false, { [key]: JSON.stringify(p) }, 'claw', '', false, 'v3/')
    g.w.Math.random = () => (mode === 'clear' ? 0.999 : 0)
    await g.run(160)
    if (mode === 'clear') await aimMarked(g, p)
    await g.click('.grab')
    await g.run(5000)
    if (mode === 'clear') {
      assert.equal(g.state.outcome, 'escape')
      await g.click('.next')
      await g.run(380)
    }
    const next = g.find('.resultDeck .next')
    assert.ok(next, mode + ' ' + g.state.screen + ' ' + g.state.phase)
    assert.ok(next.matches(':has(> .actionLabel:only-child)'))
    assert.match(
      next.textContent,
      mode === 'clear' ? /3-1 시작/ : mode === 'defeat' ? /1-1 재도전/ : /27-1 재도전/,
    )
    if (mode === 'express') assert.ok(g.find('.resultDeck .expressKey'))
    await g.click('.next')
    await g.run(200)
    assert.equal(g.state.step, mode === 'clear' ? '3-1' : mode === 'defeat' ? '1-1' : '27-1')
  }
})

test('V3 stage letters hide later events and reopen from every story entry', async (t) => {
  const key = 'claw-rabbit:v3:main:journey'
  const p = fresh()
  Object.assign(p, {
    coached: true,
    started: true,
    contract: 23,
    road: 92,
    fleet: 1,
    partner: 0,
    gripTrained: true,
    ultraTrained: true,
    tips: [
      'cards',
      'stack',
      'magnet',
      'motor',
      'pets',
      'upgrade',
      'staff',
      'train',
      'order',
      'forge',
      'crown',
      'ball',
      'belt',
    ],
  })
  p.crew[0] = p.pets[0] = 1
  p.letters = Array(14).fill(-1)
  p.letters[0] = p.letters[3] = 0
  const g = await load(t, false, { [key]: JSON.stringify(p) }, true, '', false, 'v3/')
  if (g.find('[data-start]')) await g.click('[data-start]')
  await g.click('.dispatch')
  assert.ok(g.find('.bookPage .sealedNote'))
  assert.ok(g.find('[data-episode="24"]').disabled)
  assert.ok(g.find('.bookZone button:last-child').disabled)
  assert.doesNotMatch(g.find('.bookPage').textContent, /오로라 새|내려갔어/)
  await g.click('[data-episode="23"]')
  assert.match(g.find('.bookPage').textContent, /극광 나비/)
  await webBack(g)
  await webBack(g)
  for (const [tab, entry, rail] of [
    [1, 'train'],
    [1, 'crew', 1],
    [1, 'income', 2],
    [5, 'pet'],
    [0, 'workshop'],
  ]) {
    await g.click('[data-tab="' + tab + '"]')
    if (rail) await g.click('[data-rail="' + rail + '"]')
    await g.click('[data-story="' + entry + '"]')
    const page = g.find('.bookPage').textContent
    if (entry === 'train') assert.match(page, /극광 나비/)
    if (entry === 'crew' || entry === 'pet') assert.match(page, /햇살 병아리.*셔터/)
    if (entry === 'income' || entry === 'workshop') assert.match(page, /24-4/)
    await webBack(g)
    assert.ok(!g.find('.storyBook'))
    assert.ok(g.find('[data-story="' + entry + '"]'))
    await g.click('.toLobby')
    await delay(40)
  }
})
test('V3 0 ticket scene stays available after the route rolls over', async (t) => {
  const p = fresh()
  Object.assign(p, {
    contract: 84,
    loops: 1,
    road: 336,
    started: true,
    coached: true,
    letters: Array(14).fill(0),
  })
  const g = await load(
    t,
    false,
    { 'claw-rabbit:v3:main:journey': JSON.stringify(p) },
    true,
    '',
    false,
    'v3/',
  )
  if (g.find('[data-start]')) await g.click('[data-start]')
  await g.click('.dispatch')
  assert.match(g.find('.glassScene').textContent, /기차 안에 누가/)
  await g.click('.bookPages button')
  assert.match(g.find('.bookPage').textContent, /추신.*반창고/)
  assert.ok(g.find('.bookZone button:last-child').disabled)
  await g.click('.bookZone button:first-child')
  assert.match(g.find('.bookPage').textContent, /0번 승강장행/)
})
test('V3 first passenger brings the extra ticket and a letter without revealing the crown', async (t) => {
  const g = await load(t, false, {}, true, '', false, 'v3/')
  await g.click('[data-start]')
  await g.click('[data-grab]')
  await g.run(210)
  await aimMarked(g, fresh())
  await g.click('.grab')
  await g.run(5000)
  assert.match(g.find('.letterDrop').textContent, /차표/)
  await g.click('.homeKey')
  await g.click('.dispatch')
  assert.match(g.find('.bookPage').textContent, /숫자 0/)
  assert.doesNotMatch(g.find('.bookPage').textContent, /졸린 곰|초대장/)
  assert.ok(g.find('[data-episode="1"]').disabled)
})

test('V3 lists use native wheel once, fixed controls forward it and a short mouse drag scrolls immediately', async (t) => {
  const g = await load(t, false, {}, true, 'play', false, 'v3/')
  const body = g.find('.practiceCards')
  const card = body.querySelector('button')
  const wheel = (target, deltaY) => {
    const event = new g.w.WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY })
    target.dispatchEvent(event)
    assert.equal(event.defaultPrevented, false)
  }
  body.scrollTop = 27
  wheel(card, 12)
  // DOM simulations do not execute a browser's native wheel action.
  assert.equal(body.scrollTop, 27)
  wheel(g.find('.practiceHead'), 9)
  assert.equal(body.scrollTop, 36)
  for (const [type, clientY] of [
    ['pointerdown', 100],
    ['pointermove', 96],
    ['pointerup', 96],
  ]) {
    card.dispatchEvent(
      new g.w.PointerEvent(type, {
        bubbles: true,
        isPrimary: true,
        pointerId: 3,
        pointerType: 'mouse',
        clientY,
      }),
    )
  }
  assert.equal(body.scrollTop, 40)
  card.dispatchEvent(new g.w.MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
  await g.flush()
  assert.equal(g.find('.practiceCards'), body)
})

test('V3 lesson callouts share the scrolling panel and release it on completion', async (t) => {
  for (const road of [12, 16, 20, 44, 68, 88, 108]) {
    const p = {
      ...fresh(),
      road,
      lessonAt: road,
      contract: road / 4,
      coached: true,
      started: true,
      parts: 300,
      coins: 1400,
      lastToy: 0,
      fleet: road >= 88 ? 1 : 0,
      petTickets: 1,
    }
    p.crew[0] = p.pets[0] = 1
    const g = await load(
      t,
      false,
      { 'claw-rabbit:v3:main:journey': JSON.stringify(p) },
      true,
      '',
      false,
      'v3/',
    )
    if (g.find('[data-start]')) await g.click('[data-start]')
    await g.click('[data-grab]')
    let count = 0
    while (count < 5 && g.find('[aria-describedby=unlockTip]')) {
      const button = g.find('[aria-describedby=unlockTip]')
      const note = g.find('.unlockNote')
      if (button.disabled) break
      const dock = button.closest('.railStops,.roomScroll,.forgeRoom,.eventPage')
      if (dock) assert.equal(note.parentElement === dock, true, road + '-' + count)
      await g.click('[aria-describedby=unlockTip]')
      count++
    }
    assert.ok(count > 0, String(road))
    assert.ok(g.find('.visitBackdrop'), road + ' ' + g.find('main').dataset.screen)
    assert.ok(!g.find('.unlockNote[data-docked]'))
    await g.click('.visitBackdrop')
    assert.ok(!g.find('.unlockNote,[aria-describedby=unlockTip]'))
    if (road === 12) {
      await g.click('.helpPart')
      const panel = g.find('.benchBody')
      panel.scrollTop += 42
      panel.dispatchEvent(new g.w.Event('scroll'))
      await g.flush()
      assert.ok(g.find('.benchHeading #partTip'))
      await g.click('.helpPart')
      assert.ok(!g.find('#partTip'))
    }
  }
})
