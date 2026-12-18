import { StoryLink } from './claw-storybook.tsx'
import { v3 } from './claw-v3.ts'
import { liftReading } from './claw-engine.ts'
import { forgeReady } from './claw-forge.ts'
import { ForgeRoom } from './claw-forge-room.tsx'
import { catalogue } from './claw-creatures.ts'
import { useBackLayer } from './claw-back.ts'
import { grades } from './claw-nightline.ts'
import { Badge, DialArrow, Item } from './claw-icons.tsx'
import React, { useEffect, useRef, useState } from 'react'
import { Stage, DestinationWindow } from './claw-stage.tsx'
import { Amount, Crest, GradeTag, Money, Face, Burst, Glyph, TradeLine } from './claw-ui.tsx'
import { paints, prizes, shop } from './claw-arcade.ts'
import {
  modules,
  rescuePrize,
  unclaimed,
  crewGrade,
  gearGrade,
  crewUpgrade,
  companionEffect,
  staffBonus,
  crewMax,
  modKeys,
  cost,
  mission,
  stageNo,
  nextPlayLabel,
  motorReady,
  crewReady,
  motorMax,
  motorCost,
  loadLimit,
  available,
  ranks,
  carKeys,
  carSkills,
  cars,
  names,
  has,
  price,
  rate,
  type Journey,
} from './claw-journey.ts'
import type { Preferences } from './claw-settings.tsx'

type RoomProps = {
  slot?: number
  p: Journey
  prefs: Preferences
  run: (action: string, i?: number) => void
  flash: number
  msg: string
  save: () => void
  resume: () => void
}
export function ShelfNav({
  page,
  turn,
  total,
  title,
}: {
  page: number
  turn: (n: number) => void
  total: number
  title: string
}) {
  const pages = Math.ceil(total / 8)
  if (pages < 2) return null
  return (
    <nav className="shelfNav" aria-label={title}>
      <button aria-label={title + ' 이전'} onClick={() => turn((page + pages - 1) % pages)}>
        <Badge name="왼쪽" />
      </button>
      <b aria-live="polite">
        {page + 1} / {pages}
      </b>
      <button aria-label={title + ' 다음'} onClick={() => turn((page + 1) % pages)}>
        <Badge name="오른쪽" />
      </button>
    </nav>
  )
}
export function CrewTraining({
  p,
  id,
  run,
  train = false,
}: Pick<RoomProps, 'p' | 'run'> & { id: number; train?: boolean }) {
  const { level, required, cost, ready, unlock, copies } = crewUpgrade(p, id)
  if (unlock || !copies) return null
  if (level === crewMax) return <small className="crewCap">최고 레벨</small>
  const value = (lv: number) =>
    train ? '+' + staffBonus(p, id, lv) + '코인/분' : companionEffect(p, id, lv)[1]
  return (
    <button className="crewTrain" data-evolve disabled={!ready} onClick={() => run('evolve', id)}>
      <b>
        {copies < required
          ? (p.pets[id] ? '강화 · 펫 ' : '강화 · 인형 ') + copies + '/' + required
          : 'Lv.' + (level + 1) + ' 강화'}
      </b>
      <span>
        {value(level)} → {value(level + 1)}
      </span>
      <Money kind="parts" value={cost} />
    </button>
  )
}
function Fitting({ id }: { id: number }) {
  return <Item tile={[29, 30, 31, 32, 46][id]} />
}
function RewardFx({ flash, msg }: Pick<RoomProps, 'flash' | 'msg'>) {
  return msg ? (
    <div className="roomFx" role="status" key={flash + msg}>
      <Burst />
      {msg}
    </div>
  ) : null
}
// One tap is one trade. A hold repeats at most once per frame and
// never charges for time spent in a suspended webview.
function useExchange(p: Journey, run: RoomProps['run']) {
  const hold = useRef<{
    id: number
    frame: number
    next: number
    count: number
    el: HTMLButtonElement
  } | null>(null)
  const consumed = useRef(false)
  function cancel() {
    if (!hold.current) return
    hold.current.el.style.removeProperty('--charge')
    cancelAnimationFrame(hold.current.frame)
    hold.current = null
  }
  useEffect(() => {
    window.addEventListener('blur', cancel)
    window.addEventListener('pagehide', cancel)
    document.addEventListener('visibilitychange', cancel)
    return () => {
      cancel()
      window.removeEventListener('blur', cancel)
      window.removeEventListener('pagehide', cancel)
      document.removeEventListener('visibilitychange', cancel)
    }
  }, [])
  function release(e: React.PointerEvent<HTMLButtonElement>) {
    if (hold.current?.id === e.pointerId) cancel()
  }
  function abort(e: React.PointerEvent<HTMLButtonElement>) {
    if (hold.current?.id === e.pointerId) {
      consumed.current = true
      cancel()
    }
  }
  return {
    onPointerDown(e: React.PointerEvent<HTMLButtonElement>) {
      if (!e.isPrimary || e.button !== 0 || hold.current || p.coins < 30) return
      consumed.current = false
      const el = e.currentTarget
      el.setPointerCapture?.(e.pointerId)
      const active = { id: e.pointerId, frame: 0, next: performance.now() + 450, count: 0, el }
      hold.current = active
      const tick = (time: number) => {
        if (hold.current !== active) return
        if (!el.isConnected || document.hidden || p.coins < 30) return cancel()
        el.style.setProperty(
          '--charge',
          String(Math.min(1, Math.max(0, 1 - (active.next - time) / (active.count ? 190 : 450)))),
        )
        if (time >= active.next) {
          consumed.current = true
          run('exchange', ++active.count)
          if (p.coins < 30) return cancel()
          active.next = time + 190
        }
        active.frame = requestAnimationFrame(tick)
      }
      active.frame = requestAnimationFrame(tick)
    },
    onPointerMove(e: React.PointerEvent<HTMLButtonElement>) {
      if (!hold.current) return
      const b = e.currentTarget.getBoundingClientRect()
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) abort(e)
    },
    onPointerUp: release,
    onPointerCancel: abort,
    onLostPointerCapture: abort,
    onPointerLeave: abort,
    onContextMenu(e: React.MouseEvent) {
      e.preventDefault()
    },
    onClick(e: React.MouseEvent) {
      if (!consumed.current || e.detail === 0) run('exchange')
      consumed.current = false
    },
  }
}
export function Workshop(props: RoomProps & { sound: () => void }) {
  const { p, prefs, run, resume, save } = props
  const [slot, pick] = useState(
    props.slot === 3 || props.slot === 5
      ? motorReady(p)
        ? 3
        : 0
      : (props.slot ?? Math.max(0, p.equipment)),
  )
  const [forge, enterForge] = useState(false)
  useBackLayer(forge, () => enterForge(false))
  const [manual, read] = useState(false)
  useBackLayer(manual, () => read(false))
  const help = useRef<HTMLButtonElement>(null)
  const [below, flip] = useState(false)
  useEffect(() => {
    if (!manual) return
    const dismiss = (e: Event) => {
      if (!help.current?.contains(e.target as Node)) read(false)
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('focusin', dismiss, true)
    }
  }, [manual])
  const [receipt, paid] = useState({ count: 0, at: 0 })
  useEffect(() => {
    if (!receipt.count) return
    const timer = window.setTimeout(() => paid({ count: 0, at: 0 }), 1500)
    return () => window.clearTimeout(timer)
  }, [receipt])
  const exchange = useExchange(p, (action, n = 1) => {
    if (p.coins < 30) return
    run(action, n)
    paid({ count: n, at: performance.now() })
  })
  const motor = slot === 3,
    finish = slot === 4
  const lv = motor ? p.motor : (p.levels[slot] ?? 0)
  const max = motor ? motorMax : 5
  const fee = motor ? motorCost(p) : cost(p, slot)
  const crown = motor && p.trip === 'road' && stageNo(p) >= 4 ? mission({ ...p, done: 3 }).rig : undefined
  const reading = crown && crown.bossIndex !== undefined ? liftReading(crown, crown.bossIndex) : undefined
  const gap = reading?.gap ?? 0
  const installed = slot === p.equipment
  const priceTag = Number.isFinite(fee) && fee > p.parts ? fee - p.parts : 0
  const value = (n: number) =>
    [n * 4 + 'mm', 100 - n * 8 + '%', '+' + n + '개', loadLimit(p, false) + (n - lv) * 30 + 'g'][slot]
  const name = [...modules, '모터', '도색'][slot]
  const caption = [
    '조준이 조금 빗나가도 잡을 수 있어요.',
    '인형이 더 천천히 움직여요.',
    '구출할 때마다 부품을 더 받아요.',
    '강화할 때마다 집게 하중이 30g 늘어요.',
  ][slot]
  if (forge)
    return (
      <ForgeRoom
        p={p}
        slot={finish ? 3 : slot}
        save={save}
        close={() => enterForge(false)}
        sound={props.sound}
      />
    )
  const preview = !motor && !finish && !installed
  return (
    <div className="workshop">
      <div className="roomScroll benchBody" onScroll={manual ? () => read(false) : undefined}>
        <div className="toolBay">
          <div className="benchRing" />
          <Stage
            prefs={prefs}
            kind="gear"
            p={preview ? { ...p, equipment: slot } : p}
            id={Math.max(0, p.lastToy)}
            label={name + ' 집게 모형'}
          />
          <div className="gearSockets" role="group" aria-label="집게 강화 부위">
            {[...modules, '모터', '도색'].map((n, i) => {
              const lock = i === 3 ? !motorReady(p) : i < 3 && !available(p, modKeys[i])
              return (
                <button
                  key={n}
                  data-gear={i === 3 ? 1 : i === 4 ? 2 : 0}
                  data-socket={i}
                  aria-description={
                    !lock && i < 4
                      ? grades[gearGrade(p, i)] + ' Lv.' + (i === 3 ? p.motor : p.levels[i])
                      : undefined
                  }
                  data-grade={!lock && i < 4 ? gearGrade(p, i) : undefined}
                  disabled={lock}
                  aria-pressed={slot === i}
                  onClick={() => {
                    pick(i)
                    read(false)
                  }}
                >
                  <Fitting id={i} />
                  {!lock && i < 4 && <Crest tier={gearGrade(p, i)} />}
                  <b>{lock ? (i === 3 ? '3-4 완료' : i === 1 ? '5-4 완료' : '13-4 완료') : n}</b>
                  {i === p.equipment && <Glyph name="check" />}
                </button>
              )
            })}
          </div>
          {forgeReady(p) && (
            <button
              className="forgeEnter"
              onClick={() => {
                enterForge(true)
              }}
            >
              <Item tile={32} />
              개조 · 승급
            </button>
          )}
          <span className="fitState">
            {preview ? '장착 미리보기' : motor ? '영구 강화' : finish ? paints[p.paint][0] : '장착 중'}
          </span>
        </div>
        <div className="benchPanel scroll" key={slot}>
          {finish ? (
            <>
              <h3>
                집게 도색 <small>외형만 변경</small>
              </h3>
              <div className="sprays">
                {paints.map(([label, color], i) => {
                  const unlock = prizes.findIndex((r) => 'paint' in r && r.paint === i)
                  const locked = unlock >= 0 && !(p.paintMask & (1 << i))
                  return (
                    <button
                      key={label}
                      data-finish={i}
                      aria-label={label}
                      disabled={locked}
                      aria-pressed={p.paint === i}
                      onClick={() => run('paint', i)}
                    >
                      <i style={{ background: color }} />
                      {locked ? prizes[unlock].minute + '분' : p.paint === i ? '사용 중' : '적용'}
                    </button>
                  )
                })}
              </div>
              <details>
                <summary>출시 후보 · 예상 가격</summary>
                <p>결제 없이 관심만 표시해요.</p>
                {shop.map(({ id, name, price }) => {
                  const liked = p.stats.interest.includes(id)
                  return (
                    <article key={id}>
                      <div>
                        {name}
                        <small>{price}</small>
                      </div>
                      <button
                        data-interest={id}
                        aria-pressed={liked}
                        onClick={() => {
                          p.stats.interest = liked
                            ? p.stats.interest.filter((k) => k !== id)
                            : [...p.stats.interest, id]
                          save()
                        }}
                      >
                        {liked ? '관심 취소' : '관심'}
                      </button>
                    </article>
                  )
                })}
              </details>
            </>
          ) : (
            <>
              <div className="benchHeading">
                <b>
                  <GradeTag tier={gearGrade(p, slot)} /> {name} <em>Lv.{lv}</em>
                </b>
                <span data-motor-track={motor || undefined} aria-label={max + '단계 중 ' + lv + '단계'}>
                  {Array.from({ length: max }, (_, i) => (
                    <i key={i} data-lit={i < lv} />
                  ))}
                </span>
                <button
                  className="helpPart"
                  ref={help}
                  aria-label={name + ' 설명'}
                  aria-expanded={manual}
                  aria-describedby={manual ? 'partTip' : undefined}
                  onClick={(e) => {
                    const key = e.currentTarget
                    const body = key.closest('.benchBody')!.getBoundingClientRect()
                    flip(key.getBoundingClientRect().top - body.top < body.width * 0.16)
                    read(!manual)
                  }}
                >
                  <Glyph name="info" />
                </button>
                {manual && (
                  <div id="partTip" role="tooltip" data-below={below}>
                    {caption}
                  </div>
                )}
              </div>
              <div className="benchStat">
                <span>{['허용 거리', '인형 속도', '추가 부품', '집게 하중'][slot]}</span>
                <b>{value(lv)}</b>
                <strong>{lv === max ? 'MAX' : '→ ' + value(lv + 1)}</strong>
              </div>
              {crown && crown.bossIndex !== undefined && (
                <p>
                  <span className="benchGoal">
                    {stageNo(p)}-4 왕관 {crown.weights![crown.bossIndex]}g · 현재 보스전 하중{' '}
                    {reading?.limit}g
                    {gap > 0 && (
                      <small>
                        {reading?.needed ? '들기 불가 · ' : ''}
                        {gap}g 초과 ·{' '}
                        {gap <= 40 && (stageNo(p) >= 8 || p.priorGrip)
                          ? '파워 그립 +40g'
                          : gap <= (max - lv) * 30
                            ? '모터 Lv.' + (lv + Math.ceil(gap / 30)) + ' 권장'
                            : '모터 Lv.' + max + ' + 하중 카드'}
                      </small>
                    )}
                  </span>
                </p>
              )}
              <article className="forge">
                {!motor && lv > 0 && (
                  <button aria-pressed={installed} onClick={() => run('equip', slot)}>
                    {installed ? '해제' : '장착'}
                  </button>
                )}
                <button
                  className="forgeBtn"
                  data-motor={motor || undefined}
                  disabled={lv === max || !!priceTag}
                  onClick={() => run(motor ? 'motor' : 'upgrade', slot)}
                >
                  {lv === max ? (
                    '최대 강화'
                  ) : (
                    <>
                      <span className="forgeLabel">{motor ? '모터 강화' : '강화 · 장착'}</span>
                      <Money kind="parts" value={fee} />
                    </>
                  )}
                </button>
              </article>
              {priceTag > 0 && <small>부품 {priceTag}개 부족</small>}
            </>
          )}
        </div>
        <StoryLink p={p} source="workshop" />
      </div>
      {receipt.count > 0 && !props.msg ? (
        <div className="tradeLoot" role="status">
          <Burst />
          <TradeLine count={receipt.count} />
          {receipt.count > 1 && <b key={receipt.count}>×{receipt.count}</b>}
        </div>
      ) : (
        <RewardFx {...props} />
      )}
      <div className="benchFoot">
        <button
          className="exchange"
          aria-label="코인 30개를 부품 2개로 교환"
          disabled={p.coins < 30}
          aria-description="길게 누르면 연속 교환"
          {...exchange}
        >
          <TradeLine />
        </button>
        <button className="wide" onClick={resume} disabled={p.trip === 'tower'}>
          {nextPlayLabel(p)} <Glyph name="play" />
        </button>
      </div>
    </div>
  )
}
function Valley({ p, prefs }: Pick<RoomProps, 'p' | 'prefs'>) {
  return (
    <>
      <DestinationWindow p={p} prefs={prefs} />
      <svg className="valley" viewBox="0 0 400 280" preserveAspectRatio="none" aria-hidden="true">
        <g className="nearHill" fill="#121a34">
          <path d="M0 210v-31l96-20v30l112-19v20l88-14v19l125-37v29l95-32v33l141-26v17l158-21v62H0Z" />
        </g>
        <path d="M0 210H400V280H0Z" fill="#281f38" />
        <path d="M0 222H400M0 231H400" stroke="#d38859" strokeWidth="4" />
        <path d="M0 245H400" stroke="#a46353" strokeWidth="14" strokeDasharray="24 5" />
      </svg>
    </>
  )
}
function RailIcon({ i }: { i: number }) {
  return <Item tile={[14, 50, 8, 25][i]} />
}
function CabinMark({ id, locked = false }: { id: number; locked?: boolean }) {
  return <Item tile={locked ? 51 : [25, 13, 52, 18, 53, 26, 54, 45][id]} />
}
function RescueRecord({ p, run }: Pick<RoomProps, 'p' | 'run'>) {
  const index = p.medals + 1
  const next = rescuePrize(index)
  const canClaim = unclaimed(p)
  const count = p.rescues
  return (
    <div className="rescueRecord">
      <h3>인형 구출 기록</h3>
      <strong>
        {canClaim ? '누적 ' : ''}
        {count.toLocaleString()}
        <small>{canClaim ? '' : ' / ' + next.goal.toLocaleString()}마리</small>
      </strong>
      <progress aria-label="다음 구출 보상" value={Math.min(50, count - p.medals * 50)} max={50} />
      <div className="recordPrize">
        <span>부품</span>
        <Money kind="parts" value={next.parts} plus />
        {!!next.tickets && <span>펫 뽑기권 ×{next.tickets}</span>}
      </div>
      <article>
        <button data-claim={index} disabled={!canClaim} onClick={() => run('medal', index)}>
          {canClaim ? next.goal + '마리 보상 받기' : next.goal - count + '마리 더 구출하기'}
        </button>
      </article>
      <p>같은 인형도 한 마리씩 쌓여요. 50마리마다 보상을 받아요.</p>
      <h3>열차 기념 장식</h3>
      <div className="recordMedals">
        {[2, 6].map((i) => {
          const { goal, style, parts, tickets } = rescuePrize(i)
          return (
            <div key={i} data-earned={p.medals >= i}>
              <Item tile={i === 2 ? 25 : 14} />
              <b>{style}</b>
              <small>
                부품 {parts}개 · 뽑기권 {tickets}장
              </small>
              <small>{p.medals >= i ? '장착 완료' : goal + '마리 달성 보상'}</small>
            </div>
          )
        })}
      </div>
      <small>보상을 받으면 열차에 영구 장착돼요. 장식은 성능에 영향을 주지 않아요.</small>
    </div>
  )
}
export function Railway(props: RoomProps & { previewCollection?: boolean }) {
  const { p, prefs, run } = props
  const crewOpen = crewReady(p)
  const [car, setCar] = useState(props.slot ?? 0),
    [page, open] = useState(props.previewCollection ? 3 : 0)
  const trainBody = useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    if (trainBody.current) trainBody.current.scrollTop = 0
  }, [page])
  const [worker, select] = useState(() => (p.staff >= 0 ? p.staff : p.crew.findIndex(Boolean)))
  const staff = worker < 0 ? p.staff : worker
  const ownedCrew = catalogue.filter((i) => p.crew[i] > 0)
  const [staffPage, turnStaff] = useState(() => Math.floor(Math.max(0, ownedCrew.indexOf(staff)) / 8))
  const count = p.crew.filter(Boolean).length,
    built = has(p, 0),
    earned = Math.floor(p.bank),
    hours = has(p, 3) ? 8 : 2
  const locked = !available(p, carKeys[car]) || (!built && car !== 0)
  const connected = has(p, car)
  const requirement = ranks.find((r) => r.key === carKeys[car])!.wins
  const change = (d: number) => setCar((car + d + cars.length) % cars.length)
  const income = rate(p)
  const driver = page === 1 ? staff : p.staff
  const preview = page === 1 && driver !== p.staff && driver >= 0
  const projected = rate({ ...p, staff })
  const nextRate = rate({ ...p, fleet: p.fleet | (1 << car) })
  const capacity = hours * 60 * income
  const totals = cars.filter((_, i) => has(p, i)).length
  const selected = page === 0 ? car : 0
  return (
    <div className="railway" data-medals={p.medals}>
      <div className="roomScroll trainBody" ref={trainBody}>
        <div className="vista">
          <Valley p={p} prefs={prefs} />
          <div className="railSign">
            <b>별밤호</b>
            <span>{p.boarded}명 탑승</span>
          </div>
          <button
            className="vaultKey"
            onClick={() => open(2)}
            aria-label={'열차 수익 ' + earned + '코인'}
          >
            <RailIcon i={2} />
            <Amount value={earned.toLocaleString()} />
          </button>
          <Stage
            prefs={prefs}
            p={preview ? { ...p, staff: driver, partner: p.partner === driver ? -1 : p.partner } : p}
            kind="train"
            id={driver >= 0 ? driver : p.lastToy}
            car={selected}
            label={cars[page === 0 ? car : 0] + ' 객차'}
          />
          <div className="enginePreview" key={page + '-' + selected + '-' + driver + '-' + totals}>
            {page === 3 ? (
              <>
                <RailIcon i={3} />
                {p.medals >= 6 ? '별빛 왕관' : p.medals >= 2 ? '황금 날개' : '누적 구출'} · {p.rescues}
                마리
              </>
            ) : page === 0 ? (
              <>
                <CabinMark id={car} locked={locked} />
                {locked ? '미리보기' : connected ? '운행 중' : '연결 대기'}
              </>
            ) : page === 1 && driver >= 0 && built ? (
              <>
                <Face id={driver} star={p.evolved[driver]} />
                <GradeTag tier={crewGrade(p, driver)} />
                <span className="crewStatus">{preview ? '배치 미리보기' : '근무 중'}</span>
              </>
            ) : (
              <>
                <RailIcon i={2} />
                분당 {income}코인
              </>
            )}
          </div>
        </div>
        <nav className="railStops" aria-label="열차 메뉴">
          {(v3 ? ['객차', '승무원', '수익', '구출 기록'] : ['객차', '승무원', '수익']).map((n, i) => (
            <button
              data-rail={i}
              key={i}
              disabled={i === 1 && !crewOpen}
              onClick={() => open(i)}
              aria-pressed={page === i}
            >
              <RailIcon i={i} />
              {i === 1 && !crewOpen ? '22-4 완료' : n}
              {((i === 2 && earned > 0) || (i === 3 && unclaimed(p))) && <i />}
            </button>
          ))}
        </nav>
        <div className="railPass scroll" key={page}>
          {page === 0 && <StoryLink p={p} source="train" />}
          {page === 3 ? (
            <RescueRecord p={p} run={run} />
          ) : !built && page !== 0 ? (
            <>
              <h3>오락실이 필요해요</h3>
              <button className="wide" onClick={() => open(0)}>
                첫 객차 연결하기
              </button>
            </>
          ) : page === 0 ? (
            <div className="carPass" key={car}>
              <div className="carDial">
                <button aria-label="이전 객차" onClick={() => change(-1)}>
                  <DialArrow />
                </button>
                <div>
                  <small>
                    객차 {totals} / {cars.length} 연결
                  </small>
                  <h3>
                    {car + 1}호차 · {cars[car]}
                  </h3>
                </div>
                <button aria-label="다음 객차" onClick={() => change(1)}>
                  <DialArrow next />
                </button>
              </div>
              <div className="trainLine" aria-label="보유 객차">
                {cars.map((n, i) => (
                  <button
                    key={n}
                    aria-label={n + (available(p, carKeys[i]) && (built || !i) ? '' : ' 잠김')}
                    aria-pressed={car === i}
                    data-built={has(p, i)}
                    data-locked={!available(p, carKeys[i]) || (!built && i !== 0)}
                    onClick={() => setCar(i)}
                  >
                    <CabinMark id={i} locked={!available(p, carKeys[i]) || (!built && i !== 0)} />
                  </button>
                ))}
              </div>
              <p className="carBenefit">
                {car === 0
                  ? '오프라인도 분당 ' + nextRate + '코인 · 최대 ' + hours + '시간'
                  : car === 5 && !connected
                    ? '전시관 수익 · 분당 ' + income + ' → ' + nextRate + '코인'
                    : carSkills[car]}
              </p>
              <article>
                {locked ? (
                  !built ? (
                    <button onClick={() => setCar(0)}>오락실 먼저 연결</button>
                  ) : (
                    <button disabled>구출 {requirement - p.road}회 남음</button>
                  )
                ) : connected ? (
                  <button onClick={() => open(car === 0 && crewOpen ? 1 : 2)}>
                    {car === 0 && crewOpen ? '승무원 배치' : '수익 보기'}
                  </button>
                ) : (
                  <button disabled={p.coins < price(car)} onClick={() => run('car', car)}>
                    {car ? (
                      <>
                        연결 <Money kind="coins" value={price(car)} />
                      </>
                    ) : (
                      '오락실 무료 연결'
                    )}
                  </button>
                )}
              </article>
              {locked && built ? (
                <div className="unlockTrack">
                  <progress aria-label="객차 해금 진행도" value={p.road} max={requirement} />
                  <b>
                    {p.road}/{requirement}
                  </b>
                </div>
              ) : !locked && !connected && price(car) > p.coins ? (
                <small>코인 {price(car) - p.coins}개 부족</small>
              ) : available(p, 'order') ? (
                <small className="trainOrder">
                  목표 인형 {p.deliveries % 3}/3 <Money kind="parts" value={5} plus />
                </small>
              ) : (
                <small>아이콘을 눌러 다음 객차를 미리 보세요.</small>
              )}
            </div>
          ) : page === 1 ? (
            <>
              <h3 className="staffName">
                승무원 선택{count > 0 && <span>Lv.{p.crewLevels[staff]}</span>}
              </h3>
              {count ? (
                <>
                  <ShelfNav page={staffPage} turn={turnStaff} total={ownedCrew.length} title="승무원" />
                  <div className="conductor">
                    {ownedCrew.slice(staffPage * 8, staffPage * 8 + 8).map((i) => (
                      <button
                        key={i}
                        aria-label={names[i]}
                        data-free={i !== p.partner}
                        data-grade={crewGrade(p, i)}
                        aria-description={grades[crewGrade(p, i)] + ' Lv.' + p.crewLevels[i]}
                        aria-pressed={staff === i}
                        onClick={() => select(i)}
                      >
                        <Face id={i} star={p.evolved[i]} form={p.outfit[i]} />
                        <Crest tier={crewGrade(p, i)} />
                        {p.staff === i && <Glyph name="check" />}
                      </button>
                    ))}
                  </div>
                  <div className="delta" key={staff} data-higher={projected > income}>
                    {names[staff]} · 분당 {income}
                    {staff !== p.staff ? ' → ' + projected : ''}코인
                  </div>
                  <article>
                    <button disabled={p.staff === staff} onClick={() => run('staff', staff)}>
                      {p.staff === staff
                        ? '근무 중'
                        : p.partner === staff
                          ? '펫 해제 후 배치'
                          : '승무원 배치'}
                    </button>
                  </article>
                  <CrewTraining p={p} id={staff} run={run} train />
                  <StoryLink p={p} source="crew" id={staff} />
                </>
              ) : (
                <p>인형을 먼저 구출해 주세요.</p>
              )}
            </>
          ) : (
            <>
              <h3>{earned >= capacity ? '수익 가득!' : '열차 수익'}</h3>
              <div className="vaultSum">
                <Money kind="coins" value={earned} />
              </div>
              <div
                className="vaultMeter"
                role="progressbar"
                aria-label="수익 적립량"
                aria-valuemax={capacity}
                aria-valuenow={Math.min(capacity, earned)}
              >
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i} data-on={p.bank > (capacity * i) / 12} />
                ))}
                <b>
                  {earned} / {capacity}
                </b>
              </div>
              <p>
                분당 {income}코인 · 최대 {hours}시간
              </p>
              <article>
                <button disabled={!earned} onClick={() => run('collect')}>
                  {earned ? '코인 받기' : '다음 코인 적립 중'}
                </button>
              </article>
              <small>객차를 연결하거나 정비소에서 부품으로 바꿔요.</small>
              <small>
                편지 보너스 +{p.letters.filter((i) => i >= 0).length} 포함 · 기계{' '}
                {p.installed || '기본형'}
              </small>
              <StoryLink p={p} source="income" />
            </>
          )}
        </div>
      </div>
      <RewardFx {...props} />
    </div>
  )
}
