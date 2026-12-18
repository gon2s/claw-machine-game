// Replay the DOM produced by real taps against the shipped stylesheet in macOS WebKit.
// Usage: node claw-layout.mjs [optional JSONL previously captured with CLAW_SCENES]
import { execFileSync } from 'node:child_process'
import { stripTypeScriptTypes } from 'node:module'
import { randomUUID } from 'node:crypto'
import { readFileSync, rmSync, readdirSync } from 'node:fs'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('.', import.meta.url))
const base = root + '.claw-check-' + randomUUID()
const capture = process.argv[2] || base + '.jsonl'
const read = (file) => readFileSync(root + file, 'utf8')
const source = read(
  process.env.CLAW_V3 === '1'
    ? 'claw-v3.html'
    : process.env.CLAW_V2 === '1'
      ? 'claw-v2.html'
      : '뽑혀야-산다.html',
).split('<script>')[0]
const characters = new Set(
  readdirSync(root)
    .filter((f) => /^claw-.*\.(tsx?|css)$/.test(f))
    .flatMap((f) => read(f).match(/[^\x00-\x7f]/gu) || []),
)
try {
  if (!process.argv[2])
    execFileSync(process.execPath, ['--test', 'claw-game.test.mjs'], {
      cwd: root,
      env: { ...process.env, CLAW_SCENES: capture },
      stdio: 'inherit',
    })
  const scenes = [
    ...new Set(
      readFileSync(capture, 'utf8')
        .trim()
        .split('\n')
        .map((x) => JSON.parse(x).replace(/data-position="[^"]*"/g, '')),
    ),
  ]
  assert.ok(
    source.includes(readFileSync(root + 'claw-jua-game.ttf').toString('base64')),
    'Rebuild the HTML after updating the font',
  )
  const guides = read('claw-lessons.tsx')
  const anchor = stripTypeScriptTypes(
    guides
      .slice(guides.indexOf('export function anchorTip'), guides.indexOf('// The paid clear'))
      .replace('export function', 'function'),
  )
  const input =
    source +
    '<style>*,*:before,*:after{animation:none!important;transition:none!important}</style><script>(' +
    '()=>{' +
    anchor +
    '\nwindow.anchorTip=anchorTip;' +
    stripTypeScriptTypes(read('claw-scroll.ts')).replaceAll('export function ', 'function ') +
    '\nwireMenuScroll();window.wireMapWheel=wireMapWheel})()</script><script>(' +
    check.toString() +
    ')(' +
    JSON.stringify(scenes).replaceAll('<', '\\u003c') +
    ').then(v=>window.out=v).catch(e=>window.out=e.message+" "+e.stack)</script>'
  execFileSync(
    '/usr/bin/clang',
    [
      '-fobjc-arc',
      '-fno-modules',
      '-framework',
      'Cocoa',
      '-framework',
      'WebKit',
      'claw-layout.m',
      '-o',
      base,
    ],
    { cwd: root },
  )
  for (const [w, h] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [428, 926],
  ]) {
    const result = JSON.parse(
      execFileSync(base, [String(w), String(h)], { input, encoding: 'utf8', timeout: 100000 }),
    )
    const { size, count, total, routes, chars, labels, max, fontCount } = result
    console.log({
      size,
      scenes: scenes.length,
      buttons: count,
      texts: total,
      routes: routes.length,
      actions: labels.length,
      scrolled: result.scrolled,
      wrongFonts: fontCount,
      issues: max,
    })
    assert.ok(
      !labels.includes('부품 뽑기') && !labels.includes('계속 뽑기 · 2회') && routes.includes('settings'),
    )
    const text = [...new Set(chars + [...characters].join(''))].join('')
    const extra = Array.from(
      source.match(/unicode-range:\s*([^;]+)/i)[1].matchAll(/U\+([0-9a-f]+)/gi),
      (m) => String.fromCodePoint(parseInt(m[1], 16)),
    ).join('')
    assert.ok(extra.includes('랩') && extra.includes('률'))
    for (const [font, part] of [
      ['claw-jua-game.ttf', [...text].filter((c) => !extra.includes(c)).join('')],
      ['claw-jua-extra.ttf', extra],
    ]) {
      assert.ok(source.includes(readFileSync(root + font).toString('base64')))
      const glyphs = execFileSync('hb-shape', [font, part, '--no-positions', '--no-glyph-names'], {
        cwd: root,
        encoding: 'utf8',
      })
      const missing = [...glyphs.matchAll(/(?:\[|\|)0=(\d+)/g)].map((m) => part[Number(m[1])])
      assert.deepEqual(missing, [], 'Missing game glyphs: ' + missing.join(''))
    }
    if (Object.keys(max).length || fontCount) process.exitCode = 1
  }
} finally {
  rmSync(base, { force: true })
  if (!process.argv[2]) rmSync(capture, { force: true })
}
async function check(scenes) {
  if (!(await document.fonts.load('900 18px JuaGame', '부품 뽑기')).length) throw Error('font missing')
  const $ = (s) => document.querySelector(s),
    all = (s) => Array.from(document.querySelectorAll(s))
  const scrolled = new Set()
  const rewardExamples = new Set()
  const max = {},
    fonts = new Set(),
    chars = new Set(),
    labels = new Set(),
    routes = new Set()
  let scene,
    count = 0,
    total = 0
  function rect(e) {
    if (e.nodeType === 3) {
      const n = document.createRange()
      n.selectNodeContents(e)
      e = n
    }
    let r = e.getBoundingClientRect()
    return {
      x: r.x + r.width / 2,
      y: r.y + r.height / 2,
      w: r.width,
      h: r.height,
      l: r.left,
      r: r.right,
      t: r.top,
      b: r.bottom,
    }
  }
  function flag(k, d, e, tol = 1) {
    if (Math.abs(d) > tol && (!max[k] || Math.abs(d) > Math.abs(max[k][0])))
      max[k] = [+d.toFixed(2), scene, e.textContent.trim().slice(0, 23)]
  }
  function id(e) {
    return (e.getAttribute('class') || e.tagName).split(' ')[0]
  }
  const visible = (e) => rect(e).w > 0
  function parts(e) {
    return Array.from(e.childNodes)
      .filter((c) =>
        c.nodeType === 3
          ? c.textContent.trim()
          : c.nodeType === 1 && getComputedStyle(c).position !== 'absolute' && visible(c),
      )
      .map(rect)
  }
  const pen = document.createElement('canvas').getContext('2d')
  function ink(e) {
    const css = getComputedStyle(e)
    pen.font = css.fontWeight + ' ' + css.fontSize + ' JuaGame'
    const box = pen.measureText(e.textContent)
    const marker = document.createElement('span')
    marker.style.cssText =
      'display:inline-block!important;width:0!important;height:0!important;vertical-align:baseline!important;margin:0!important;padding:0!important'
    e.appendChild(marker)
    const baseline = marker.getBoundingClientRect().top
    marker.remove()
    return {
      top: baseline - box.actualBoundingBoxAscent,
      bottom: baseline + box.actualBoundingBoxDescent,
    }
  }
  for (const [i, s] of scenes.entries()) {
    scene = i
    $('#root').innerHTML = s
    const page = $('.storyBook .bookPage')
    if (page) {
      const paper = getComputedStyle(page)
      if (!paper.backgroundImage.includes('gradient')) throw Error('journal paper missing')
      const blocks = Array.from(page.children, rect)
      for (let j = 1; j < blocks.length; j++) {
        flag('journal overlap', Math.max(0, blocks[j - 1].b - blocks[j].t), page)
        flag('journal width', blocks[j].w - blocks[0].w, page)
      }
      for (const el of all(
        '.storyBook, .bookPages, .bookPages button, .bookPage, .bookSender, .bookTail',
      ))
        flag('journal overflow', el.scrollWidth - el.clientWidth, el)
    }
    if ($('.scenicStop') && !$('.letterSheet')) {
      const stops = all('.mapStop').map(rect)
      const tracks = all('.track g path:first-child')
      if (tracks.length !== stops.length) throw Error('incomplete rail')
      for (const [index, path] of tracks.entries()) {
        const gate = index === stops.length - 1
        const from = stops[gate ? 0 : index]
        const end = rect($('.zoneGate'))
        const to = gate ? { x: end.x, y: end.b } : stops[index + 1]
        for (const [edge, point] of [from, to].entries()) {
          const p = path
            .getPointAtLength(edge * path.getTotalLength())
            .matrixTransform(path.getScreenCTM())
          flag('rail stop', Math.hypot(p.x - point.x, p.y - point.y), path, 0.6)
        }
      }
      for (const label of all(
        '.scenicStop .seriesMarker b,.scenicName,.scenicStop .hiddenKing,.mapStop:has(>.mapInk),.mapStop small:has(>.mapInk),.mapLetter,.mapPlay',
      )) {
        const bounds = rect(label)
        const text = label.querySelector(':scope > .mapInk text')
        if (!text) throw Error('Missing route text: ' + id(label))
        const container = label.closest('.scenicStop')
        if (container) flag('route island column', bounds.x - rect(container).x, label, 0.6)
        pen.font = '400 1000px JuaGame'
        const glyphs = pen.measureText(text.textContent)
        const origin = text.getStartPositionOfChar(0)
        origin.x += (glyphs.actualBoundingBoxRight - glyphs.actualBoundingBoxLeft) / 2
        origin.y += (glyphs.actualBoundingBoxDescent - glyphs.actualBoundingBoxAscent) / 2
        const point = origin.matrixTransform(text.getScreenCTM())
        flag('route label x', point.x - bounds.x, label, 0.85)
        flag('route label y', point.y - bounds.y, label, 0.85)
      }
    }
    const strip = $('.mapIndex')
    // The train journal is a full-screen overlay that intentionally covers the map.
    if (strip && !$('.letterSheet') && visible(strip) && strip.scrollWidth > strip.clientWidth + 2) {
      window.wireMapWheel(strip)
      const chip = strip.querySelector('button')
      const port = $('.railPort')
      const initial = port.scrollTop
      if (
        !['auto', 'scroll'].includes(getComputedStyle(strip).overflowX) ||
        [strip, chip].some((el) => getComputedStyle(el).touchAction !== 'pan-x')
      )
        throw Error('map strip blocks native panning')
      const distance = strip.scrollWidth - strip.clientWidth
      strip.scrollLeft = 0
      chip.dispatchEvent(
        new WheelEvent('wheel', { deltaX: distance + 10, bubbles: true, cancelable: true }),
      )
      flag('map wheel', strip.scrollLeft - distance, strip, 1.1)
      const last = rect(strip.lastElementChild)
      flag('map end clipped', Math.max(0, last.r - rect(strip).r), strip)
      const hit = document.elementFromPoint(last.x, last.y)
      if (!hit || !strip.lastElementChild.contains(hit))
        throw Error('map last chip covered on scene ' + scene)
      for (const [type, clientX] of [
        ['pointerdown', 20],
        ['pointermove', 45],
        ['pointerup', 45],
      ]) {
        hit.dispatchEvent(
          new PointerEvent(type, {
            clientX,
            clientY: last.y,
            pointerId: 42,
            pointerType: 'mouse',
            isPrimary: true,
            bubbles: true,
          }),
        )
      }
      flag('map drag', strip.scrollLeft - Math.max(0, distance - 25), strip, 1.1)
      flag('map vertical drift', port.scrollTop - initial, strip)
      strip.scrollLeft = 0
      scrolled.add('mapIndex')
    }
    for (const panel of all(
      '.roomScroll,.forgeRoom,.eventPage,.logRows,.railPort,.letterSheet,.shade .panel',
    ).filter(visible)) {
      const distance = panel.scrollHeight - panel.clientHeight
      if (distance <= 2) continue
      const k = panel.matches('.roomScroll') ? panel.classList[1] : id(panel)
      if (!['auto', 'scroll'].includes(getComputedStyle(panel).overflowY)) throw Error('clipped ' + k)
      for (const b of panel.querySelectorAll('button:not(.recordPad button)')) {
        if (visible(b) && getComputedStyle(b).touchAction === 'none')
          throw Error('blocked touch ' + k + ' ' + id(b))
      }
      if (!scrolled.has(k)) {
        const surface =
          [...panel.querySelectorAll('button')].find(
            (b) => visible(b) && !b.closest('.recordPad,.viewport,.exchange'),
          ) ?? panel
        panel.scrollTop = 0
        const wheel = new WheelEvent('wheel', { deltaY: 60, bubbles: true, cancelable: true })
        surface.dispatchEvent(wheel)
        // Synthetic wheel events have no browser default action. A native
        // scroller must receive them without cancellation or a second JS delta.
        if (wheel.defaultPrevented || panel.scrollTop !== 0) throw Error('wheel intercepted ' + k)
        panel.scrollTop = 0
        for (const [type, y] of [
          ['pointerdown', 130],
          ['pointermove', 60],
          ['pointerup', 60],
        ])
          surface.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerType: 'mouse',
              isPrimary: true,
              clientY: y,
              pointerId: 9,
            }),
          )
        if (panel.scrollTop <= 0) throw Error('mouse drag blocked ' + k)
        panel.scrollTop = 0
      }
      panel.scrollTop = distance
      flag('scroll bottom ' + k, panel.scrollTop - distance, panel, 1.1)
      const nav = panel.querySelector(':scope > .railStops,:scope > .gameTabs')
      if (nav) {
        const start = rect(nav).t
        panel.scrollTop = 0
        const expected = Math.max(rect(panel).t, rect(nav).t - distance)
        flag('sticky ' + k, start - expected, nav, 1)
        panel.scrollTop = distance
      }
      const last = Array.from(panel.children)
        .filter((el) => visible(el) && !el.matches('.unlockNote'))
        .at(-1)
      if (last) flag('unreachable ' + k, Math.max(0, rect(last).b - rect(panel).b), last, 2)
      panel.scrollTop = 0
      scrolled.add(k)
    }
    let main = $('main'),
      m = rect(main)
    routes.add(main.dataset.screen)
    const bubble = $('.unlockNote,#coachTip,#cardTip')
    const anchor = $(
      '[aria-describedby="unlockTip"],[aria-describedby="coachTip"],[aria-describedby="cardTip"]',
    )
    if (bubble && anchor && visible(anchor)) {
      if (bubble.id !== 'cardTip') window.anchorTip(main, anchor, bubble)()
      const a = rect(anchor),
        b = rect(bubble)
      const pin = parseFloat(bubble.style.getPropertyValue('--pin')) || b.w / 2
      flag('tip pointer', b.l + pin - a.x, bubble, 0.6)
      flag('tip bounds', Math.max(0, m.l - b.l, b.r - m.r, m.t - b.t, b.b - m.b), bubble, 0.6)
      flag('tip overlap', Math.max(0, Math.min(b.b - a.t, a.b - b.t)), bubble, 0.6)
      if ($('.unlockNote i')) {
        const halo = rect($('.unlockNote i'))
        flag('spotlight', Math.hypot(a.x - halo.x, a.y - halo.y), bubble, 0.6)
      }
    }
    if ($('.unlockNote > i') && anchor && visible(anchor)) {
      const edge = getComputedStyle(anchor)
      if (edge.outlineStyle !== 'solid' || parseFloat(edge.outlineWidth) < 1)
        throw Error('Missing native guide outline')
      const panel = anchor.closest('.roomScroll,.forgeRoom,.eventPage')
      if (panel && bubble.dataset.docked && panel.scrollHeight > panel.clientHeight + 1) {
        const from = panel.scrollTop
        const offset = rect(bubble).y - rect(anchor).y
        // Sample synchronously, before the event loop can reposition overlays.
        for (const delta of [10, -10, 65, -65, 0]) {
          panel.scrollTop = from + delta
          const target = rect(anchor),
            halo = rect(bubble.querySelector('i'))
          flag('tutorial scroll', rect(bubble).y - target.y - offset, anchor, 0.6)
          flag('spotlight scroll', Math.hypot(halo.x - target.x, halo.y - target.y), anchor, 0.6)
          if (getComputedStyle(bubble.querySelector('i')).backgroundColor !== 'rgba(0, 0, 0, 0)')
            throw Error('tutorial target obscured')
        }
      }
    }
    const vault = $('.railPass .vaultMeter')
    if (vault) {
      const center = rect(vault.parentElement).x
      for (const part of all(
        '.railPass h3,.vaultSum .money,.vaultMeter,.vaultMeter b,.railPass article button,.railPass p,.railPass small',
      ))
        flag('train income ' + id(part), rect(part).x - center, part, 0.6)
      flag('train income progress', rect(vault.querySelector('b')).y - rect(vault).y, vault, 0.6)
    }
    if ($('.visitBackdrop')) {
      const stay = $('.stayHere')
      if (document.elementFromPoint(m.x, m.t + m.h * 0.15) !== $('.visitBackdrop'))
        throw Error('visit backdrop blocked')
      for (const choice of [stay, $('.unlockNote button')]) {
        const pos = rect(choice)
        if (!choice.contains(document.elementFromPoint(pos.x, pos.y))) throw Error('visit action blocked')
        flag('visit choice row', pos.y - rect(stay).y, choice, 0.6)
        flag('visit choice width', pos.w - rect(stay).w, choice, 0.6)
        flag(
          'visit choice symmetry',
          (rect(stay).x + rect($('.unlockNote button')).x) / 2 - rect(bubble).x,
          choice,
          0.6,
        )
      }
    }
    if ($('#partTip')) {
      const key = rect($('.helpPart')),
        t = rect($('#partTip'))
      flag('help horizontal bounds', Math.max(0, m.l - t.l, t.r - m.r), $('#partTip'), 0.6)
      flag('help anchor', key.x - (t.r - m.w * 0.054), $('#partTip'), 1)
    }
    if ($('#unlockTip')) {
      const btn = $('.unlockNote button'),
        copy = $('#unlockTip')
      if (!$('.stayHere')) flag('guide rows', rect(btn).y - rect(copy).y, copy, 0.6)
      else flag('guide center', rect(copy).x - rect(bubble).x, copy, 0.6)
      for (const label of all('.unlockNote button > span')) {
        const box = rect(label.parentElement),
          g = ink(label)
        flag('guide ink ' + label.textContent, (g.top + g.bottom) / 2 - box.y, label, 0.85)
        flag('guide horizontal', rect(label).x - box.x, label, 0.6)
      }
      flag('guide title', rect(copy.firstElementChild).x - rect(copy).x, copy, 0.6)
      flag('guide detail', rect(copy.lastElementChild).x - rect(copy).x, copy, 0.6)
    }
    for (const label of all('.forgeLabel').filter(visible)) {
      const btn = label.closest('button'),
        g = ink(label)
      flag('forge label', (g.top + g.bottom) / 2 - rect(btn).y, btn, 0.95)
      flag('forge parts', rect(btn.querySelector('.money')).y - rect(btn).y, btn, 0.6)
    }
    for (const label of all('.crewStatus,.gradeName').filter(visible)) {
      if (label.matches('.gradeName') && getComputedStyle(label).color !== 'rgb(18, 20, 44)')
        throw Error('Unreadable grade text in ' + id(label.parentElement))
      const g = ink(label),
        center = (g.top + g.bottom) / 2
      flag(
        'ink ' + id(label.parentElement) + ' ' + id(label),
        center - rect(label.parentElement).y,
        label.parentElement,
        0.95,
      )
      if (label.matches('.crewStatus')) {
        const text = label.parentElement.querySelector('.gradeName'),
          a = ink(text)
        flag('staff grade pair', center - (a.top + a.bottom) / 2, label.parentElement, 0.75)
      }
    }
    // Repeat on the user's exact reward labels even when random drops pay
    // different amounts. Restore each node before the whole-screen pass.
    function verifyAmount(amount) {
      const line = amount.closest('.money,.tradeIn,.tradeOut,.redraw,.redrawPrize,.vaultKey')
      const icon = line.querySelector('.miniature,.gameGlyph')
      const c = rect(icon),
        vertical = getComputedStyle(line).flexDirection === 'column'
      if (vertical) flag('stacked amount', rect(amount).x - c.x, line, 0.65)
      const y = vertical ? rect(amount).y : c.y + (icon.matches('.miniature') ? c.h / 64 : 0),
        text = amount.querySelector('text'),
        matrix = text.getScreenCTM()
      const sign = amount.querySelector('path')
      if (sign) flag('amount sign ' + id(line), rect(sign).y - y, amount, 0.5)
      pen.font = '400 1000px JuaGame'
      for (let i = 0; i < text.getNumberOfChars(); i++) {
        const char = text.textContent[i]
        if (char === ',' || char === '.') continue
        const point = text.getStartPositionOfChar(i)
        const metrics = pen.measureText(char)
        point.y += (metrics.actualBoundingBoxDescent - metrics.actualBoundingBoxAscent) / 2
        flag('ink ' + id(line) + ' digits', point.matrixTransform(matrix).y - y, line, 0.7)
      }
    }
    for (const amount of all('svg.amount').filter(visible)) {
      verifyAmount(amount)
      const line = amount.closest('.haulTotals .money')
      if (!line || !amount.querySelector('path')) continue
      const target = line.dataset.currency === 'coins' ? '22' : '1'
      rewardExamples.add(target)
      const clone = amount.cloneNode(true)
      const width = 595 + 625 * target.length
      clone.style.width = width / 1000 + 'em'
      clone.setAttribute('viewBox', '0 0 ' + width + ' 1000')
      const digits = clone.querySelector('text')
      digits.setAttribute('x', (width + 595) / 2)
      digits.textContent = target
      amount.replaceWith(clone)
      verifyAmount(clone)
      clone.replaceWith(amount)
    }
    for (const trade of all('.tradeLine').filter(visible)) {
      const parent = trade.parentElement,
        box = rect(trade)
      const row = rect(parent)
      for (const el of trade.children) flag('trade alignment', rect(el).y - box.y, trade, 0.8)
      if (parent.matches('button.exchange')) {
        flag('trade button label', box.y - row.y, parent, 0.7)
        flag('workshop actions', row.y - rect(parent.nextElementSibling).y, parent, 0.7)
      }
      flag('trade width', Math.max(0, row.l - box.l, box.r - row.r), trade, 0.5)
    }
    for (const ticket of all('.expressKey,.repairKey').filter(visible)) {
      const start = ticket.closest('.cabinetDeck')?.querySelector('.next') ?? ticket.nextElementSibling
      const a = rect(ticket),
        b = rect(start)
      if (ticket.closest('.resultDeck')) {
        const row = ticket.parentElement
        const options = [...row.querySelectorAll('.expressKey,.repairKey')]
        const first = rect(options[0])
        const last = rect(options.at(-1))
        flag('result options centred', (first.l + last.r) / 2 - m.x, ticket, 0.55)
        flag('result options level', a.y - first.y, ticket, 0.55)
        flag('result option overlap', Math.max(0, a.b - b.t), ticket, 0)
        const unlock = $('.openUnlock')
        if (unlock) flag('result shortcut overlap', Math.max(0, rect(unlock).b - a.t), ticket, 0)
        continue
      }
      for (const side of ['t', 'y', 'b']) flag('express ' + side, a[side] - b[side], ticket, 0.55)
      const first = ticket.querySelector('span'),
        second = start.querySelector('.actionLabel')
      if (first && second) {
        const center = (el) => {
          const g = ink(el)
          return (g.top + g.bottom) / 2
        }
        flag('express ink', center(first) - center(second), ticket, 1.1)
        flag('express icon', rect(ticket.querySelector('svg,canvas')).y - b.y, ticket, 0.8)
      }
    }
    const tree = document.createTreeWalker(main, NodeFilter.SHOW_TEXT)
    while (tree.nextNode()) {
      let n = tree.currentNode,
        e = n.parentElement
      if (!n.textContent.trim() || !visible(e)) continue
      total++
      if (!getComputedStyle(e).fontFamily.startsWith('JuaGame'))
        fonts.add(id(e) + ':' + n.textContent.trim().slice(0, 9))
      for (const c of n.textContent.trim()) chars.add(c)
    }
    for (const b of all(
      'button, .trialPane, .demoRoyal, .redrawStock, .partsPath,.buddyIndex, .buddyIndex .royalBounty, .buddyIndex .royalBounty span, .equipPop, .money,.haulTotals strong, .caughtName,.dial span,.roundName, .enginePreview,.gradeTag,.stationPage header b,.prizeRibbon,.benchHeading,.resource, .setting span,.hubFunds,.gameTabs,.railStops,.benchFoot,.consolePanel,.stationPage header,.rewardTime, .bubble>*,.cardFace, .starResult,input',
    ).filter(visible)) {
      const r = rect(b),
        k = id(b.parentElement) + '/' + id(b),
        css = getComputedStyle(b),
        p = parts(b)
      if (b.matches('button')) count++
      if (b.matches('input') && !css.fontFamily.startsWith('JuaGame')) fonts.add(k)
      if (b.matches('.openUnlock,.next')) labels.add(b.textContent.trim())
      // Map locks and NEW flags deliberately sit outside their portrait.
      if (b.clientWidth && !b.matches('.mapStop,.crest,.crownPortrait'))
        flag('overflow ' + k, b.scrollWidth - b.clientWidth, b)
      if (b.clientHeight && b.matches('button:not(.mapStop)'))
        flag('tall ' + k, b.scrollHeight - b.clientHeight, b)
      if (!b.closest('.roomScroll,.scroll,.mapScroll,.railwayMap,.route,.track,.buddyGrid,.trainLine'))
        flag('edge ' + k, Math.max(0, m.l - r.l, r.r - m.r, m.t - r.t, r.b - m.b), b)
      if (
        b.matches(
          '.openUnlock,.next,.haulTotals,.caughtName,.prizeRibbon,.stageLoot,.starResult,.gameTabs,.railStops,.consolePanel',
        )
      ) {
        const row = b.closest('.cabinetDeck:has(.expressKey,.repairKey)')
        if (b.matches('.resultDeck > .next')) {
          const span = b.querySelector('.actionLabel:only-child')
          if (!span) throw Error('result button must have a single centred label')
          const g = ink(span)
          flag('result button centre', r.x - m.x, b, 0.5)
          flag('result text centre', (g.top + g.bottom) / 2 - r.y, b, 1.2)
        } else if (row && b.matches('.next')) {
          const pass = rect(row.querySelector('.expressKey,.repairKey'))
          flag('axis paired departures', (pass.l + r.r) / 2 - m.x, b)
          flag('alignment paired departures', pass.y - r.y, b)
        } else flag('axis ' + k, r.x - m.x, b)
      }
      if (b.matches('.openUnlock,.next,button[data-grab]')) {
        if (!b.querySelector('.actionLabel')) throw Error(k + ' missing action label')
        const label = rect(b.querySelector('.actionLabel'))
        flag('label ' + k, label.x - r.x, b)
        flag('baseline ' + k, label.y - r.y, b)
      }
      if (b.matches('.buddyIndex .royalBounty span'))
        for (const a of p) flag('center line ' + k, a.x - r.x, b, 1)
      if (!p.length || b.matches('.bootSplash')) continue
      const single = Math.max(...p.map((a) => a.y)) - Math.min(...p.map((a) => a.y)) < r.h * 0.22
      if (single && !b.matches('.prizeRibbon')) for (const a of p) flag('dy ' + k, a.y - r.y, b, 1.35)
      let dx = (Math.max(...p.map((a) => a.r)) + Math.min(...p.map((a) => a.l))) / 2 - r.x
      let dy = (Math.max(...p.map((a) => a.b)) + Math.min(...p.map((a) => a.t))) / 2 - r.y
      if (!single || p.length === 1) flag('groupY ' + k, dy, b, 1.5)
      // Text rows with a leading portrait are left-aligned. For asymmetric actions check the label itself.
      if (
        !b.matches('.dispatch,.choosePractice,:has(>.actionLabel)') &&
        b.matches(
          '.trialPane, .demoRoyal, .redrawStock, .partsPath,.buddyIndex, .buddyIndex .royalBounty, .equipPop, button,.haulTotals strong,.caughtName,.money,.gameTabs,.railStops,.roundName,.gradeTag',
        )
      )
        flag('dx ' + k, dx, b, 1.5)
    }
    for (const group of all('.ticket .stops').filter(visible)) {
      const cells = [...group.children]
      if (cells.length !== 4) throw Error('lobby needs four stage cells')
      const row = rect(group),
        first = rect(cells[0])
      cells.forEach((cell, j) => {
        const r = rect(cell),
          text = cell.querySelector('span'),
          mark = cell.querySelector('svg')
        flag('step width', r.w - first.w, cell, 0.25)
        flag('step column', r.x - first.x - (j * (row.w - first.w)) / 3, cell, 0.25)
        flag('step row', r.y - row.y, cell, 0.25)
        flag('step number', rect(text).x - r.x, cell, 0.4)
        const glyph = ink(text)
        flag('step vertical ink', (glyph.top + glyph.bottom) / 2 - r.y, cell, 1)
        if (mark) {
          flag('step tick', rect(mark).y - r.y, cell, 0.3)
          flag('step overlap', Math.max(0, rect(mark).r - rect(text).l), cell, 0.1)
        }
      })
    }
    for (const item of all('.buddyIndex:has(.royalBounty)').filter(visible)) {
      const a = item.querySelector('b'),
        b = item.querySelector('small'),
        box = rect(item)
      const label = rect(item.querySelector('.royalBounty span'))
      flag('crown text centre', rect(a).x - rect(b).x, item, 0.35)
      flag('crown padding', ink(a).top - box.t - (box.b - ink(b).bottom), item, 1.5)
      flag('crown text padding', label.y - box.y, item, 0.5)
      flag('crown icon', rect(item.querySelector('svg')).y - box.y, item, 0.5)
    }
    for (const help of all('.weightGauge .loadQuestion').filter(visible)) {
      const icon = rect(help),
        gauge = rect(help.parentElement)
      flag('load help center', icon.y - gauge.y, help, 0.25)
      flag('load help inset', Math.max(0, 0.02 * m.w - (gauge.r - icon.r)), help, 0.1)
    }
    for (const alert of all('.loadWarning').filter(visible)) {
      const mark = rect(alert),
        circle = rect(alert.parentElement)
      flag('load warning x', mark.x - circle.x, alert, 0.25)
      flag('load warning y', mark.y - circle.y, alert, 0.25)
      const text = rect(alert.parentElement.nextSibling)
      flag('load warning gap', Math.max(0, 0.012 * m.w - (text.l - mark.r)), alert, 0.1)
    }
    const manual = $('.manual')
    if (manual) {
      if (!manual.closest('.settings') || manual.querySelectorAll('.lessonIndex button').length !== 13)
        throw Error('Help must be in settings with all 13 lessons')
      for (const part of manual.children)
        flag('help bottom ' + id(part), Math.max(0, rect(part).b - m.b), part)
    }
    const open = $('.openUnlock'),
      next = $('.next')
    if (open && next) flag('overlap result', Math.max(0, rect(open).b - rect(next).t), open, 0)
    if (open)
      for (let el of all('.bubble>*'))
        flag('overlap ' + id(el), Math.max(0, rect(el).b - rect(open).t), open, 0)
    for (const h of all(
      '.forgeRoom,.forgeRow,.forgeShelf,.forgeHead,.departures,.manual,.lessonArt,.siteList,.comparison,.socketRail,.buddyDemo,.hub>header,.siteList header,.dial,.setting,.consolePanel,.openUnlock,.next,.gameTabs,.railStops,.mapDock,.benchFoot,.benchHeading,.benchStat,.crewTrain,.testKeys,.lootSwitch,.lootUse,.wallet,.hubFunds,.logKeys,.haulTotals,.coinStack,.loadout,.roundName,.gameTop,.tripProgress,.siteList>button,.benchPanel,.specChoices,.lessonIndex,.settings .scroll,.concourse, .stationName, .joystick,.bubble,.buddyTray,.prizeStars,.liftDelta,.passRack,.weightGauge, .railPass, .rewardTime,.labTray,.trainLine,.gradeTag,.staffName,.buddyName,.logRow,.gearSockets,.eventPage,.labSockets',
    ).filter(visible)) {
      // A docked note overlays the menu deliberately. Its position, pointer and
      // clearance from the actual teaching target are checked above.
      const els = Array.from(h.children).filter(
        (el) => visible(el) && !el.matches('.unlockNote[data-docked]'),
      )
      const k = id(h.parentElement) + '/' + id(h)
      if (h.matches('.hub>header,.siteList header'))
        flag('header ' + k, rect(h.querySelector('h3,.zoneHeading,b')).x - m.x, h)
      for (let j = 0; j < els.length; j++)
        for (let n = j + 1; n < els.length; n++) {
          // The ribbon intentionally crosses the lower edge of the medal.
          if (els[j].matches('.crest,.crownPortrait') && els[n].matches('.prizeRibbon')) continue
          let a = rect(els[j]),
            b = rect(els[n])
          flag(
            'overlap ' + k + ' ' + id(els[j]) + ' ' + id(els[n]),
            Math.max(0, Math.min(a.r - b.l, b.r - a.l, a.b - b.t, b.b - a.t)),
            h,
          )
        }
    }
    for (const nav of all('nav,.benchFoot,.gearSockets,.logKeys,.lessonIndex')) {
      let buttons = Array.from(nav.querySelectorAll('button:not(.unlockNote button)')).filter(visible)
      for (let j = 1; j < buttons.length; j++) {
        let a = rect(buttons[j - 1]),
          b = rect(buttons[j])
        if (Math.abs(a.y - b.y) < Math.min(a.h, b.h) / 2) flag('row ' + id(nav), a.y - b.y, nav)
        flag(
          'collision ' + id(nav),
          Math.max(0, Math.min(a.r - b.l, b.r - a.l, a.b - b.t, b.b - a.t)),
          nav,
        )
      }
    }
  }
  if (rewardExamples.size !== 2) throw Error('missing reward samples ' + [...rewardExamples])
  return JSON.stringify({
    size: innerWidth,
    scrolled: [...scrolled],
    scenes: scenes.length,
    count,
    total,
    routes: [...routes],
    fontCount: fonts.size,
    fonts: [...fonts].slice(0, 12),
    chars: [...chars].sort().join(''),
    labels: [...labels],
    max,
  })
}
