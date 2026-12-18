import { createPortal } from 'react-dom'
import { useBackLayer } from './claw-back.ts'
import { forgeReady } from './claw-forge.ts'
import React, { useLayoutEffect, useRef, useState } from 'react'
import {
  crewReady,
  has,
  carKeys,
  cars,
  carSkills,
  ranks,
  stageLabel,
  stacked,
  crewUpgrade,
  canAccompany,
  motorReady,
  available,
  stageNo,
  type Journey,
} from './claw-journey.ts'

// Both guides share the same coordinate space. Read fractional CSS pixels,
// including the final position after animated panels settle and fonts load.
export function anchorTip(host: HTMLElement, target: HTMLElement, tip: HTMLElement) {
  const halo = tip.querySelector<HTMLElement>(':scope > i')
  // Only scroll the nested game panels. Scrolling the clipped cabinet
  // itself also displaces its absolutely positioned tooltip.
  for (let panel = target.parentElement; panel && panel !== host; panel = panel.parentElement) {
    if (!panel.matches('.roomScroll,.forgeRoom,.trainLine,.railPass,.buddyTray,.benchPanel,.eventPage'))
      continue
    const a = target.getBoundingClientRect(),
      b = panel.getBoundingClientRect()
    if (a.top < b.top || a.bottom > b.bottom) panel.scrollTop += (a.top + a.bottom - b.top - b.bottom) / 2
    if (a.left < b.left || a.right > b.right)
      panel.scrollLeft += (a.left + a.right - b.left - b.right) / 2
  }
  // A menu note and its cutout share the target's scrolling coordinate
  // system. The browser moves the whole group even before a scroll event.
  // Only change sides when the note would reach the edge of the viewport.
  const space = tip.parentElement!
  const viewport = space.closest<HTMLElement>('.roomScroll,.forgeRoom,.eventPage') ?? host
  tip.style.left = tip.style.top = '0px'
  let last = ''
  let below: boolean | undefined
  const place = () => {
    const a = target.getBoundingClientRect(),
      b = viewport.getBoundingClientRect(),
      origin = space === viewport ? b : space.getBoundingClientRect(),
      t = tip.getBoundingClientRect()
    if (!b.width || !a.width) return
    const margin = b.width * 0.04
    const x = a.left + a.width / 2
    const left = Math.max(b.left + margin, Math.min(b.right - margin - t.width, x - t.width / 2))
    const above = a.top - margin - t.height
    const under = a.bottom + margin
    const fitsAbove = above >= b.top + margin
    const fitsBelow = under + t.height <= b.bottom - margin
    if (below === undefined || (below && !fitsBelow) || (!below && !fitsAbove))
      below = !fitsAbove || (fitsBelow && a.top - b.top < b.height * 0.46)
    const top = Math.max(b.top + margin, Math.min(b.bottom - margin - t.height, below ? under : above))
    const dx = left - origin.left - space.clientLeft + space.scrollLeft
    const dy = top - origin.top - space.clientTop + space.scrollTop
    const key = [dx, dy, x - left, a.width, a.height, a.left - left, a.top - top, below].join(',')
    if (last === key) return
    last = key
    tip.dataset.below = String(below)
    tip.style.setProperty('--pin', x - left + 'px')
    tip.style.transform = 'translate3d(' + dx + 'px,' + dy + 'px,0)'
    if (halo)
      Object.assign(halo.style, {
        width: a.width + 'px',
        height: a.height + 'px',
        transform: 'translate3d(' + (a.left - left) + 'px,' + (a.top - top) + 'px,0)',
      })
  }
  const observer = new ResizeObserver(place)
  for (const node of [host, viewport, target, tip]) observer.observe(node)
  const stop = performance.now() + 700
  let frame = 0
  function settle() {
    place()
    if (performance.now() < stop) frame = requestAnimationFrame(settle)
  }
  settle()
  host.addEventListener('scroll', place, { capture: true, passive: true })
  host.addEventListener('animationend', place, true)
  window.addEventListener('resize', place)
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
    host.removeEventListener('scroll', place, true)
    host.removeEventListener('animationend', place, true)
    window.removeEventListener('resize', place)
  }
}

// The paid clear is the checkpoint. Leaving a room before an action never spends resources.
type Visit = { id: string; tab: number; label: string; slot?: number }
export function guidedVisit(p: Journey): Visit | undefined {
  if (p.trip !== 'road' || p.lessonAt !== p.road || p.tips.includes('visit:' + p.road)) return
  switch (p.road) {
    case 12:
      if (!p.levels[0]) return { id: 'magnet', tab: 0, slot: 0, label: '정비소로' }
      return
    case 20:
      if (p.partner < 0) return { id: 'pets', tab: 5, slot: p.lastToy, label: '펫 선택하기' }
      return
    case 44:
      return { id: 'draw', tab: 5, label: '펫 뽑기 보기' }
    case 52: {
      const owned = p.pets.findIndex((v, i) => v && canAccompany(p, i) && crewUpgrade(p, i).ready)
      return { id: 'upgrade', tab: 5, slot: owned < 0 ? undefined : owned, label: '펫 강화하기' }
    }
    case 16:
      if (!p.motor) return { id: 'motor', tab: 0, slot: 3, label: '모터 강화하기' }
      return
    case 88:
      if (p.staff < 0) return { id: 'staff', tab: 1, label: '승무원 배치하기' }
      return
    case 108:
      return { id: 'forge', tab: 0, label: '개조실로' }
  }
  const car = carKeys.findIndex((key) => ranks.some((r) => r.key === key && r.wins === p.road))
  if (car >= 0 && !has(p, car))
    return { id: carKeys[car], tab: 1, slot: car, label: car === 0 ? '열차로' : '객차 연결하기' }
}
type Step = [string, string, string]
function walkthrough(p: Journey, visit: Visit): Step[] {
  const { id, slot } = visit
  if (visit.tab === 1 && id !== 'train' && !has(p, 0)) {
    return [
      ['.trainLine button:first-child', '열차 시작', '첫 객차를 선택해요'],
      ['.carPass article button', '오락실 무료 연결', '연결하면 열차 수익이 쌓여요'],
      ...walkthrough({ ...p, fleet: p.fleet | 1 }, visit),
    ]
  }
  switch (id) {
    case 'magnet':
      return [
        ['[data-socket="0"]', '정비소 · 자석', '집게에 달 부품을 골라요'],
        ['.forgeBtn', '조준 여유 +4mm', '부품 4개로 자석을 장착해요'],
      ]
    case 'motor':
      return [
        ['[data-socket="3"]', '모터 선택', '무거운 인형을 들 힘을 키워요'],
        ['.forgeBtn', '집게 하중 +30g', '강화한 모터는 다음 스테이지에도 유지돼요'],
      ]
    case 'pets':
      return [
        ['.crewGrid button[aria-pressed="true"]', '첫 펫 선택', '구출한 왕관 인형을 눌러 보세요'],
        ['.ability button', '펫 장착', '선택한 한 마리의 효과가 계속 적용돼요'],
      ]
    case 'draw':
      return [
        ['.petDrawKey', '펫 뽑기권', '뽑기 전용 펫만 나와요'],
        ['.petDrawClose', '두 스테이지마다 한 장', '뽑기 후보를 확인하고 닫아요'],
      ]
    case 'upgrade':
      return [
        ['.crewGrid button[aria-pressed="true"]', '펫 강화', '부품으로 펫의 효과를 키워요'],
        ['.buddyTray .crewTrain', '최대 Lv.5', '부품과 필요한 펫 수를 확인해요'],
      ]
    case 'staff':
      return [
        ['[data-rail="1"]', '승무원', '열차에서 일할 인형을 골라요'],
        ['.conductor button[data-free="true"]', '승무원 선택', '분당 코인이 얼마나 늘어나는지 확인해요'],
        ['.railPass article button', '승무원 배치', '배치하면 게임을 꺼도 더 많이 벌어요'],
      ]
    case 'forge':
      return [
        ['.forgeEnter', '개조실 열기', '도면으로 장비에 새 효과를 달아요'],
        ['[data-plan="1"]', '완충 롤러 도면', '도면을 눌러 장착 조건을 확인해요'],
        ['.forgePlate .forgeGold', '개조 장착', '장비를 강화한 뒤 개조 하나를 장착해요'],
      ]
    case 'train':
      return [
        ['.carPass article button', '첫 객차 연결', '오락실은 무료예요. 연결하면 코인을 벌어요'],
        ['[data-rail="2"]', '열차 수익', '게임을 꺼도 쌓이는 코인을 여기서 받아요'],
      ]
    default:
      return [
        [
          '.trainLine button:nth-child(' + (slot! + 1) + ')',
          cars[slot!] + ' 객차',
          id === 'order' ? '목표 인형을 구하면 추가 보상을 받아요' : carSkills[slot!],
        ],
        ['.carPass article button', '객차 연결', carSkills[slot!]],
      ]
  }
}
type Lesson = [string, string, string, string]
function lesson(p: Journey, page: number): Lesson | undefined {
  const unseen = (id: string) => !p.tips.includes(id)
  if (page === -1) {
    if (p.contract === 0 && p.done === 3 && unseen('crown'))
      return [
        'crown',
        '.targetTag[data-royal="true"]',
        '1-4 · 왕관 구출',
        '왕관을 쓴 졸린 곰을 뽑으면 스테이지 완료!',
      ]
    if (p.contract === 2 && stacked(p) && unseen('stack'))
      return [
        'stack',
        '.targetTag[data-royal="true"]',
        '겹친 인형',
        '위 인형을 치운 뒤 아래의 왕관 인형을 뽑아요',
      ]
    if (p.contract === 1 && !p.done && unseen('cards'))
      return ['cards', '.viewKey', '2-1 · 강화 카드', '인형을 구출하면 카드 한 장을 골라요']
    if (p.contract === 9 && !p.done && unseen('ball'))
      return ['ball', '.viewKey', '10-1 · 방해 공 등장', '위에서 보고 빨간 공을 피해요']
    if (p.contract === 15 && !p.done && unseen('belt'))
      return ['belt', '.viewKey', '컨베이어', '벨트에 올리면 출구까지 이동해요']
  }
  if (page === 4 && unseen('time'))
    return ['time', '.timePrizes button', '시간 보상', '매일 5분 · 10분 · 15분에 선물을 받아요']
  if (page === 0) {
    if (forgeReady(p) && unseen('forge'))
      return ['forge', '.forgeEnter', '개조 · 승급', '도면으로 장비에 새 효과를 달아요']
    if (motorReady(p) && !p.motor && unseen('motor') && (p.levels[0] || !unseen('magnet')))
      return ['motor', '[data-socket="3"]', '모터 강화', '부품으로 집게 하중을 30g 올려요']
    if (!p.levels[0] && unseen('magnet'))
      return ['magnet', '[data-socket="0"]', '자석 장착', '부품 4개로 조준 여유 +4mm']
  }
  if (page === 5) {
    if (available(p, 'evolve') && unseen('upgrade'))
      return [
        'upgrade',
        '.buddyTray .crewTrain',
        '펫 강화 · 최대 Lv.5',
        '같은 펫과 부품으로 효과를 키워요',
      ]
    if (available(p, 'buddy') && unseen('pets'))
      return [
        'pets',
        '.crewGrid button[data-owned="true"]',
        '펫 교체',
        '펫을 골라 효과를 보고 한 마리만 장착해요',
      ]
  }
  if (page === 1) {
    if (!has(p, 0) && unseen('train'))
      return [
        'train',
        '.carPass article button:not(:disabled)',
        '오락실 무료 연결',
        '게임을 꺼도 코인이 쌓여요',
      ]
    if (crewReady(p) && p.staff < 0 && unseen('staff'))
      return ['staff', '[data-rail="1"]', '승무원 배치', '승무원을 고르면 열차 수익이 늘어요']
    if (has(p, 0) && available(p, 'order') && unseen('order'))
      return [
        'order',
        '.trainLine button:nth-child(2)',
        '승객 요청',
        '목표 인형을 구하면 코인과 부품을 받아요',
      ]
  }
  if (page === -2 && p.contract >= 15 && unseen('express'))
    return [
      'express',
      '.expressKey',
      '급행권 사용',
      '카드 두 장을 고르고 ' + stageNo(p) + '-3에서 시작해요',
    ]
}
export function UnlockTip({
  p,
  page,
  save,
  resume,
}: {
  p: Journey
  page: number
  save: () => void
  resume?: () => void
}) {
  const [visit] = useState(() => {
    const v = guidedVisit(p)
    return v?.tab === page ? v : undefined
  })
  const [path] = useState(() => (visit ? walkthrough(p, visit) : []))
  const [step, advance] = useState(0)
  const [initial, setTip] = useState(() => lesson(p, page))

  const [dismissed, dismiss] = useState(false)
  const [disabled, lock] = useState(false)
  const last = step === path.length
  const result: Record<string, string> = {
    magnet: '자석 장착 · 조준 여유 +4mm',
    motor: '모터 강화 · 하중 +30g',
    pets: '펫 장착 완료',
    draw: '펫 뽑기 해금',
    upgrade: '펫 강화 완료',
    train: '열차 수익 시작',
    staff: '승무원 배치 완료',
    forge: '개조 장착 완료',
  }
  const tip: Lesson | undefined = dismissed
    ? undefined
    : !visit
      ? initial
      : last
        ? [
            visit.id,
            '',
            result[visit.id] ?? '객차 연결 완료',
            p.offers.length ? '이제 강화 카드를 골라요' : stageLabel(p) + '에서 바로 사용해요',
          ]
        : [visit.id, ...path[step]]

  function close(resumeGame = false) {
    if (tip && !p.tips.includes(tip[0])) p.tips.push(tip[0])
    if (visit && !p.tips.includes('visit:' + p.road)) p.tips.push('visit:' + p.road)
    save()
    dismiss(true)
    if (visit && resumeGame) resume?.()
  }
  const canStay = !!visit && !!tip && (last || disabled)
  useBackLayer(canStay, () => close())
  const marker = useRef<HTMLSpanElement>(null)
  const [dock, setDock] = useState<HTMLElement | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const overlay = box.current
    const host = marker.current?.parentElement
    if (!tip || !host || !overlay) return
    const [id, selector] = tip
    if (visit && last) return
    const target = host.querySelector<HTMLElement>(selector)
    if (!target) {
      if (visit && !last) close()
      else setTip(undefined)
      return
    }
    const blocked = target.matches(':disabled')
    lock(blocked)
    // A sticky toolbar needs its own anchor. Completion and blocked states
    // stay above the full-screen backdrop so their actions are always usable.
    const parent =
      visit && blocked
        ? null
        : target.closest<HTMLElement>('.railStops,.roomScroll,.forgeRoom,.eventPage')
    if (parent !== dock) {
      setDock(parent)
      return
    }
    target.setAttribute('aria-describedby', 'unlockTip')
    const detach = anchorTip(host, target, overlay)
    function done(e: Event) {
      if (!visit) {
        if (!p.tips.includes(id)) {
          p.tips.push(id)
          save()
        }
        setTip(undefined)
        return
      }
      if (overlay!.contains(e.target as Node) || (e.target as Element).closest('.visitBackdrop')) return
      if (!target!.contains(e.target as Node)) {
        if ((e.target as Element).closest('.toLobby') && !last) return
        e.preventDefault()
        e.stopPropagation()

        return
      }
      if (e.type === 'click' && !target!.matches(':disabled')) {
        if (step + 1 === path.length) {
          p.tips.push('visit:' + p.road)
          if (!p.tips.includes(id)) p.tips.push(id)
          save()
        }
        advance(step + 1)
      }
    }
    host.addEventListener('click', done, true)
    if (visit) host.addEventListener('pointerdown', done, true)
    return () => {
      target.removeAttribute('aria-describedby')
      detach()
      host.removeEventListener('pointerdown', done, true)
      host.removeEventListener('click', done, true)
    }
  }, [step, initial, disabled, dismissed, dock])
  if (!tip) return null
  const parent = visit && last ? null : dock
  const note = (
    <div
      ref={box}
      className="unlockNote"
      data-docked={parent ? true : undefined}
      key={step}
      data-note={tip[0]}
      data-finished={!!visit && last}
    >
      {(!visit || !last) && <i />}
      <div id="unlockTip" role="tooltip">
        <b>{tip[2]}</b>
        <span>{tip[3]}</span>
      </div>
      <button
        onClick={visit ? () => close(true) : undefined}
        aria-label={visit ? undefined : '안내 닫기'}
      >
        <span>
          {visit
            ? last || disabled
              ? p.offers.length
                ? '카드 선택'
                : stageLabel(p) + ' 시작'
              : '건너뛰기'
            : '확인'}
        </span>
      </button>
      {canStay && (
        <button className="stayHere" onClick={() => close()}>
          <span>구경하기</span>
        </button>
      )}
    </div>
  )
  return (
    <>
      <span ref={marker} hidden />
      {canStay && <div className="visitBackdrop" aria-hidden="true" onClick={() => close()} />}
      {parent ? createPortal(note, parent) : note}
    </>
  )
}
