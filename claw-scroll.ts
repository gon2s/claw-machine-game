// Menu content stays inside the cabinet. Touch pans natively. Desktop also
// accepts a mouse drag on the board and wheel input over a fixed header.
const surfaces =
  '.roomScroll,.forgeRoom,.railPort,.letterSheet,.logRows,.eventPage:has(.rewardTime),.shade .panel'
function panel(el: Element) {
  const root = el.closest('.hub,.shade,.practiceMenu')
  if (!root) return null
  return (
    root.querySelector<HTMLElement>('.petPool,.letterSheet') ??
    el.closest<HTMLElement>(surfaces) ??
    root.querySelector<HTMLElement>(surfaces)
  )
}
function horizontal(el: Element) {
  const hub = el.closest('.hub')
  if (!hub || el.closest('.petDraw,.letterSheet,.recordWindow,.recordPad,input,select')) return null
  const shelf = hub.querySelector('.shelfNav')
  if (shelf && el.closest('.buddyTray,.railPass') && !el.closest('.railStops')) {
    const keys = shelf.querySelectorAll('button')
    return (d: number) => keys[d < 0 ? 0 : 1]?.click()
  }
  const group = el.closest('.carPass')
    ? '.trainLine'
    : hub.matches('.route')
      ? '.mapIndex'
      : '.railStops,.gameTabs,.forgeShelf,.gearSockets,.lessonIndex'
  const row = hub.querySelector(group)
  if (!row) return null
  const keys = Array.from(row.querySelectorAll<HTMLButtonElement>('button[aria-pressed]:not(:disabled)'))
  const current = keys.findIndex((b) => b.getAttribute('aria-pressed') === 'true')
  if (keys.length < 2 || current < 0) return null
  return (d: number) => keys[(current + d + keys.length) % keys.length].click()
}
function wheelScale(e: WheelEvent) {
  return e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1
}
// Only the horizontal strip converts a vertical wheel into horizontal motion.
// Keep this cancelable handler off the rail and the rest of the document.
export function wireMapWheel(strip: HTMLElement) {
  function scroll(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey || e.defaultPrevented || strip.scrollWidth <= strip.clientWidth) return
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
    e.preventDefault()
    strip.scrollLeft += delta * wheelScale(e)
  }
  strip.addEventListener('wheel', scroll, { passive: false })
  return () => strip.removeEventListener('wheel', scroll)
}
export function wireMenuScroll() {
  let last = -Infinity,
    drift = 0,
    turned = false
  function wheel(e: WheelEvent) {
    if (e.ctrlKey || e.metaKey || e.defaultPrevented || !(e.target instanceof Element)) return
    const el = e.target
    if (!el.closest('.hub,.shade,.practiceMenu')) return
    if (el.closest('.mapIndex')) return
    if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      const turn = horizontal(el)
      if (!turn) return
      const now = performance.now()
      if (now - last > 170) {
        drift = 0
        turned = false
      }
      last = now
      drift += (e.deltaX || e.deltaY) * wheelScale(e)
      if (!turned && Math.abs(drift) >= 24) {
        turned = true
        turn(Math.sign(drift))
      }
      return
    }
    // Inside the list the compositor handles scrolling and inertia. Forward
    // only wheel input on the surrounding fixed controls, once per event.
    if (!e.deltaY || el.closest(surfaces + ',.petPool')) return
    const node = panel(el)
    if (node) node.scrollTop += e.deltaY * wheelScale(e)
  }
  let drag: {
    id: number
    el: Element
    node: HTMLElement | null
    x: number
    y: number
    top: number
    strip: HTMLElement | null
    left: number
    axis?: 'x' | 'y'
  } | null = null
  let suppress = false
  function down(e: PointerEvent) {
    suppress = false
    if (e.button !== 0 || !e.isPrimary || !(e.target instanceof Element)) return
    const el = e.target
    if (
      !el.closest('.hub,.shade,.practiceMenu') ||
      el.closest('input,select,.exchange,.recordPad,.diorama.toy .viewport')
    )
      return
    const node = e.pointerType === 'mouse' ? panel(el) : null
    const strip = el.closest<HTMLElement>('.mapIndex')
    // Native touch scrolling retains momentum. Desktop dragging uses the same strip
    // without firing a stage select, changing the map, or moving the vertical rail.
    if (strip && e.pointerType === 'touch') return
    drag = {
      id: e.pointerId,
      el,
      node,
      strip,
      left: strip?.scrollLeft ?? 0,
      x: e.clientX,
      y: e.clientY,
      top: node?.scrollTop ?? 0,
    }
  }
  function move(e: PointerEvent) {
    const d = drag
    if (!d || e.pointerId !== d.id) return
    const x = d.x - e.clientX,
      y = d.y - e.clientY
    if (!d.axis && Math.max(Math.abs(x), Math.abs(y)) >= (e.pointerType === 'mouse' ? 3 : 8)) {
      d.axis = Math.abs(x) > Math.abs(y) * 1.2 ? 'x' : 'y'
      suppress = true
    }
    if (d.strip) {
      if (d.axis === 'x') {
        if (e.isTrusted && !d.strip.hasPointerCapture?.(e.pointerId))
          d.strip.setPointerCapture?.(e.pointerId)
        d.strip.scrollLeft = d.left + x
      }
      return
    }
    if (d.axis === 'y' && e.pointerType === 'mouse' && d.node) d.node.scrollTop = d.top + y
  }
  function end(e: PointerEvent) {
    const d = drag
    if (!d || e.pointerId !== d.id) return
    drag = null
    if (d.strip || e.type === 'pointercancel') return
    const x = d.x - e.clientX
    if (
      d.axis !== 'y' &&
      Math.abs(x) > Math.max(35, 1.2 * Math.abs(e.clientY - d.y)) &&
      !d.el.closest('.viewport')
    ) {
      suppress = true
      horizontal(d.el)?.(Math.sign(x))
    }
  }
  function click(e: MouseEvent) {
    if (suppress && e.detail > 0) {
      e.preventDefault()
      e.stopPropagation()
      suppress = false
    }
  }
  document.addEventListener('wheel', wheel, { passive: true })
  document.addEventListener('pointerdown', down, true)
  document.addEventListener('pointermove', move, true)
  document.addEventListener('pointerup', end, true)
  document.addEventListener('pointercancel', end, true)
  document.addEventListener('click', click, true)
  return () => {
    document.removeEventListener('wheel', wheel)
    document.removeEventListener('pointerdown', down, true)
    document.removeEventListener('pointermove', move, true)
    document.removeEventListener('pointerup', end, true)
    document.removeEventListener('pointercancel', end, true)
    document.removeEventListener('click', click, true)
  }
}
