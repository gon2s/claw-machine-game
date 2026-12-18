import { StoryLink } from './claw-storybook.tsx'
import { kingStage } from './claw-journey.ts'
import { buddyRole, buddyIds } from './claw-creatures.ts'
import { useBackLayer } from './claw-back.ts'
import { grades, towerGrade } from './claw-nightline.ts'
import { PowerCard } from './claw-tickets.tsx'
import { Crest, GradeTag, Glyph, Money, Burst } from './claw-ui.tsx'
import { BackKey, Badge } from './claw-icons.tsx'
import {
  toyName,
  drawReady,
  drawPet,
  petOdds,
  stagePets,
  ticketPets,
  petBookOrder,
  petExtra,
  petAssist,
  formTitles,
  petGrade,
  staffBonus,
  companionEffect,
  crowned,
  royalLoad,
  royalSkills,
} from './claw-journey.ts'
import { Rewards } from './claw-rewards.tsx'
import { MachineLab, Trials } from './claw-activities.tsx'
import { paints } from './claw-arcade.ts'
import { Stage } from './claw-stage.tsx'
import type { Preferences } from './claw-settings.tsx'
import React, { useEffect, useRef, useState } from 'react'
import {
  act,
  available,
  loadLimit,
  rescuePrize,
  tabOpen,
  ranks,
  cars,
  modules,
  names,
  perks,
  perkSkills,
  rate,
  settle,
  type Board,
  type Journey,
  type Trip,
} from './claw-journey.ts'
import { ShelfNav, CrewTraining, Workshop, Railway } from './claw-rooms.tsx'
import { Face } from './claw-ui.tsx'
export { Face }

export const tabs = ['정비소', '열차', '제작', '도전', '기록', '펫']
export async function board(data?: object): Promise<Board[]> {
  const response = await fetch(
    '/machines',
    data
      ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) }
      : {},
  )
  if (!response.ok || !response.headers.get('Content-Type')?.includes('application/json')) throw Error()
  return response.json()
}
export function Hand({ p, choose }: { p: Journey; choose: (i: number) => void }) {
  const range = 4 * p.buffs[0] + 9 * p.buffs[2]
  return (
    <section className="passRack cards" role="dialog" aria-label="능력 선택">
      <header>
        <small>{p.floor - 1}층 돌파!</small>
        <h3>능력 한 장 선택</h3>
        <p>이번 타워 도전이 끝날 때까지 유지</p>
      </header>
      <div className="cardSpread">
        {p.cards.map((i) => (
          <PowerCard
            tier={towerGrade[i]}
            key={i}
            id={[1, 12, 1, 0, 2, 3, 7, 8][i]}
            title={perks[i]}
            choose={() => choose(i)}
            value={
              i === 0 || i === 2
                ? '허용 거리 ' +
                  Math.min(17, range) +
                  ' → ' +
                  Math.min(17, range + (i === 0 ? 4 : 9)) +
                  'mm'
                : perkSkills[i]
            }
          />
        ))}
      </div>
    </section>
  )
}
const lessons = [
  '인형을 구할 때마다 코인을 더 받아요',
  '무거운 인형도 덜 놓쳐요',
  '인형이 천천히 움직여요',
  '중심을 조금 벗어나도 깊게 잡아요',
  '인형이 좌우로 움직이는 폭이 줄어요',
  '인형을 구할 때마다 부품을 더 받아요',
  '상자는 모서리 쪽도 깊게 잡아요',
  '인형과 상자 모두 조준 범위가 커져요',
]
function BuddyDemo({ id, royal, pet }: { id: number; royal: boolean; pet: number }) {
  const belt = id === 7 && royal,
    box = id === 6,
    reward = id === 0 || id === 5,
    motion = id === 2 || id === 4
  const kind = belt ? 'belt' : ['coins', 'load', 'slow', 'aim', 'sway', 'parts', 'box', 'wide'][id]
  return (
    <div className="buddyDemo" key={id} data-kind={kind}>
      <div className="comparison">
        {[false, true].map((active) => {
          const color = active ? '#7dffdb' : '#bad0eb'
          const offset = box ? 8 : id === 3 || (id === 7 && !belt) ? 6 : 0
          const caught = active || reward || motion
          return (
            <div className="trialPane" key={String(active)} data-on={active}>
              <span>{active ? '펫 적용' : '혼자'}</span>
              <svg
                viewBox="0 0 112 62"
                aria-hidden="true"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 55H107" stroke="#537197" strokeWidth="3" />
                {active && royal && pet === 19 && (
                  <g className="trialRoar">
                    {[-1, 1].map((d) => (
                      <g key={d} transform={'translate(56 40) scale(' + d + ' 1)'}>
                        <path d="M18 -6Q24 0 18 6M25 -11Q34 0 25 11" stroke="#ffbc56" strokeWidth="3" />
                        <circle cx="41" cy="0" r="7" fill="#c97747" />
                      </g>
                    ))}
                  </g>
                )}
                {active && royal && pet === 73 && (
                  <g className="trialWings">
                    {[-1, 1].map((d) => (
                      <path
                        key={d}
                        transform={'translate(56 24) scale(' + d + ' 1)'}
                        d="M10 1L45 -18L39 4L30 -1L24 9Z"
                        fill="#bd90ff"
                        stroke="#ede1ff"
                        strokeWidth="2"
                      />
                    ))}
                  </g>
                )}
                {belt && (
                  <g className="trialBelt">
                    {Array.from({ length: 9 }, (_, i) => (
                      <path
                        key={i}
                        d={'M' + (i * 11 + 2) + ' 52l4 3-4 3'}
                        stroke={color}
                        strokeWidth="2.5"
                      />
                    ))}
                  </g>
                )}
                {motion && <path d="M20 40H92" stroke={color} strokeWidth="2" strokeDasharray="3 5" />}
                {offset > 0 && (
                  <rect
                    x={active ? 28 : 47}
                    y="27"
                    width={active ? 56 : 18}
                    height="26"
                    rx="8"
                    stroke={color}
                    fill={color}
                    fillOpacity=".14"
                    strokeDasharray="3 3"
                  />
                )}
                {!motion && (
                  <g className="demoClaw">
                    <path d="M56 -32V9" stroke="#90adcc" strokeWidth="3" />
                    <rect x="47" y="2" width="18" height="11" rx="4" fill={color} />
                    {[-1, 1].map((d) => (
                      <g key={d} transform={'translate(56 11) scale(' + d + ' 1)'}>
                        <path
                          className="demoJaw"
                          d="M5 0L17 8 17 18 11 22"
                          stroke="#fff0c5"
                          strokeWidth="3.5"
                        />
                      </g>
                    ))}
                  </g>
                )}
                <g transform={'translate(' + (56 + offset) + ' 41)'}>
                  <g
                    className={
                      motion
                        ? 'demoSwing'
                        : caught
                          ? 'demoHaul'
                          : belt
                            ? 'demoDrift'
                            : id === 1
                              ? 'demoSlip'
                              : 'demoStay'
                    }
                  >
                    {box ? (
                      <g>
                        <rect
                          x="-13"
                          y="-12"
                          width="26"
                          height="24"
                          rx="3"
                          fill="#ff993c"
                          stroke="#ffdda4"
                          strokeWidth="2"
                        />
                        <path d="M-12 -5H12M0 -11V10" stroke="#ffe790" strokeWidth="4" />
                      </g>
                    ) : (
                      <g fill={id === 1 ? '#e3afff' : '#ffbd60'}>
                        <circle cx="-8" cy="-9" r="5" />
                        <circle cx="8" cy="-9" r="5" />
                        <ellipse rx="13" ry="11" />
                        <path d="M-5 -1v2M5 -1v2" stroke="#37274a" strokeWidth="3" />
                        <ellipse cy="4" rx="5" ry="3" fill="#fff2cc" />
                      </g>
                    )}
                  </g>
                </g>
                {reward ? (
                  <g className="demoFinish">
                    {Array.from({ length: active ? 3 : 1 }, (_, j) => (
                      <g key={j} transform={'translate(' + (78 + j * 10) + ' ' + (34 - j * 6) + ')'}>
                        {id === 0 ? (
                          <circle r="6" fill="#ffad26" stroke="#fff3a3" strokeWidth="2" />
                        ) : (
                          <path d="M-5 -4L0 -7 6 -3 6 3 0 7-5 4Z" stroke="#7fdbff" strokeWidth="4" />
                        )}
                      </g>
                    ))}
                  </g>
                ) : (
                  !motion && (
                    <path
                      className="demoFinish"
                      d={active ? 'M81 17l6 6 13-15' : 'M82 9l13 13m-13 0L95 9'}
                      stroke={active ? color : '#ff826f'}
                      strokeWidth="4"
                    />
                  )
                )}
                {belt && active && (
                  <path className="demoStop" d="M16 32v12M24 32v12" stroke={color} strokeWidth="5" />
                )}
              </svg>
            </div>
          )
        })}
      </div>
      <div className="demoLesson">{lessons[id]}</div>
      {royal && (
        <div className="demoRoyal">
          <Badge name="왕관" />
          {box ? '스테이지당 한 번 상자 옆 미끄럼 방지' : royalSkills[pet]}
        </div>
      )}
    </div>
  )
}
export function Hub({
  prefs,
  p,
  initial,
  previewDraw = false,
  previewCollection = false,
  slot,
  openLab,
  save,
  start,
  resume,
  close,
  sound,
}: {
  p: Journey
  prefs: Preferences
  initial: number
  previewDraw?: boolean
  previewCollection?: boolean
  slot?: number
  openLab: () => void
  save: () => void
  resume: () => void
  start: (mode: Trip, code?: string) => void
  close: () => void
  sound: () => void
}) {
  const tab = initial
  const roster = [...buddyIds, ...p.legacyBuddies]
  const firstRoyal = roster.find((i) => p.pets[i] > 0 && crowned(p, i))
  const [focus, preview] = useState(() =>
    tab === 5 && slot !== undefined && roster.includes(slot) && p.pets[slot]
      ? slot
      : Math.max(0, p.partner >= 0 ? p.partner : (firstRoyal ?? roster.find((i) => p.pets[i] > 0) ?? 0)),
  )
  const lottery = ticketPets.includes(focus)
  const mystery = !p.pets[focus]
  const stageList = [...stagePets, ...p.legacyBuddies]
  const ticketList = [...ticketPets].sort(petBookOrder)
  const catalogue = lottery ? ticketList : stageList
  const [page, turnPage] = useState(() => Math.floor(catalogue.indexOf(focus) / 8))
  const changeShelf = (isDraw: boolean) => {
    if (isDraw === lottery && (!isDraw || page === 0)) return
    const list = isDraw ? ticketList : stageList
    const pick = isDraw
      ? list[0]
      : list.includes(p.partner)
        ? p.partner
        : (list.find((i) => p.pets[i]) ?? list[0])
    preview(pick)
    turnPage(Math.floor(list.indexOf(pick) / 8))
  }
  const [detail, expand] = useState(false)
  const petBody = useRef<HTMLDivElement>(null)
  const shelfScroll = useRef(0)
  React.useLayoutEffect(() => {
    if (petBody.current) petBody.current.scrollTop = detail ? 0 : shelfScroll.current
  }, [detail])
  const [drawing, showDraw] = useState(previewDraw)
  const [result, reveal] = useState<number>()
  const dismiss = () => {
    if (result !== undefined) {
      preview(result)
      turnPage(Math.floor(ticketList.indexOf(result) / 8))
    }
    showDraw(false)
    reveal(undefined)
  }
  React.useLayoutEffect(() => {
    if (petBody.current) petBody.current.inert = drawing
  }, [drawing])
  useBackLayer(drawing, dismiss)
  function draw() {
    if (result !== undefined) return
    const id = drawPet(p)
    if (id === undefined) return
    save()
    sound()
    reveal(id)
  }
  const startXY = useRef<{ x: number; y: number; id: number } | null>(null)
  useBackLayer(detail, () => expand(false))
  const [flash, shine] = useState(0)
  const [ability, power] = companionEffect(p, focus)
  const extra = petExtra(p, focus)

  const effect = (i: number, lv: number) =>
    ['허용 거리 +' + lv * 4 + 'mm', '인형 속도 −' + lv * 8 + '%', '클리어 부품 +' + lv + '개'][i]
  const [msg, say] = useState('')
  const [list, listing] = useState<Board[]>([])
  const [online, status] = useState(false)
  const [, refresh] = useState(0)
  useEffect(() => {
    const unseen = ranks.filter((r) => r.tab === tab && available(p, r.key) && !p.seen.includes(r.key))
    if (unseen.length) {
      p.seen.push(...unseen.map((r) => r.key))
      save()
    }
    if (tab === 1) {
      const id = setInterval(() => {
        settle(p)
        refresh((x) => x + 1)
      }, 1000)
      return () => clearInterval(id)
    }
    if (tab !== 2 && tab !== 3) return
    let mounted = true
    board()
      .then((data) => {
        if (mounted) {
          listing(data)
          status(true)
        }
      })
      .catch(() => status(false))
    return () => {
      mounted = false
    }
  }, [tab])
  useEffect(() => {
    if (!msg) return
    const expiry = window.setTimeout(() => say(''), 2700)
    return () => window.clearTimeout(expiry)
  }, [msg, flash])
  function run(action: string, i = 0) {
    const was =
      action === 'evolve' ? (tab === 1 ? staffBonus(p, i) + '코인/분' : companionEffect(p, i)[1]) : ''
    const previousRate = rate(p)
    settle(p)
    const bank = Math.floor(p.bank)
    if (act(p, action, i)) {
      if (
        [
          'motor',
          'evolve',
          'upgrade',
          'exchange',
          'staff',
          'car',
          'partner',
          'equip',
          'collect',
          'medal',
        ].includes(action)
      ) {
        sound()
        shine((n) => n + 1)
      }
      say(
        (
          {
            paint: paints[i]?.[0] + ' 장착 완료',
            motor: '집게 강화! ' + (loadLimit(p, false) - 30) + 'g → ' + loadLimit(p, false) + 'g',
            staff: names[i] + ' 근무 · 분당 ' + previousRate + ' → ' + rate(p) + '코인',
            equip: p.equipment === i ? modules[i] + ' 장착 · ' + effect(i, p.levels[i]) : '장비 해제',
            upgrade: modules[i] + ' 강화! ' + effect(i, p.levels[i] - 1) + ' → ' + effect(i, p.levels[i]),
            car: cars[i] + ' 연결 완료',
            partner:
              p.partner === i ? toyName(i, p.outfit[i]) + ' · ' + ability + ' +' + power : '펫 해제',
            evolve:
              action === 'evolve'
                ? 'Lv.' +
                  p.crewLevels[i] +
                  ' 강화! ' +
                  was +
                  ' → ' +
                  (tab === 1 ? staffBonus(p, i) + '코인/분' : companionEffect(p, i)[1])
                : '',
            install: '오락실에 설치했어요',
            medal:
              action === 'medal'
                ? rescuePrize(i).style
                  ? rescuePrize(i).style + ' 장착!'
                  : i * 50 + '마리 보상 획득!'
                : '',
            collect: '열차 수익 +' + bank + '코인',
          } as Record<string, string>
        )[action] || '',
      )
      save()
    } else say('조건과 보유 재화를 확인하세요.')
  }
  if (!tabOpen(p, tab)) return null
  const collected = catalogue.filter((i) => p.pets[i] > 0).length
  const odds = drawing && result === undefined ? petOdds(p) : []
  const rarity = petGrade(focus)
  const buddyNotice =
    p.partner === focus
      ? '펫 장착 중 · 해제할 때까지 적용'
      : p.staff === focus
        ? '펫으로 선택하면 열차 근무 종료'
        : p.partner >= 0
          ? '장착 중 · ' + companionEffect(p, p.partner).join(' +')
          : '펫은 한 번에 한 마리'
  return (
    <section
      className="hub stationPage depot"
      data-hub={tab}
      data-detail={detail}
      onPointerDownCapture={(e) => {
        const target = e.target as Element
        if (tab === 5 && !mystery && target.closest('.diorama.toy') && !target.closest('button'))
          startXY.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
      }}
      onPointerCancelCapture={(e) => {
        if (startXY.current?.id === e.pointerId) startXY.current = null
      }}
      onPointerUpCapture={(e) => {
        const start = startXY.current
        if (!start || e.pointerId !== start.id) return
        startXY.current = null
        const dy = e.clientY - start.y
        if (Math.abs(dy) > Math.max(36, Math.abs(e.clientX - start.x))) expand(dy < 0)
      }}
      aria-label={tabs[tab]}
    >
      <header>
        <BackKey
          className="toLobby"
          onClick={detail ? () => expand(false) : close}
          aria-label={detail ? '목록으로 돌아가기' : '로비로 돌아가기'}
        />
        <b>{tab === 4 ? '시간 보상' : tabs[tab]}</b>
        <span className="hubFunds">
          <Money kind="coins" value={p.coins} compact /> <Money kind="parts" value={p.parts} compact />
        </span>
      </header>
      {tab === 0 ? (
        <Workshop sound={sound} {...{ slot, p, prefs, run, resume, save, flash, msg }} />
      ) : tab === 1 ? (
        <Railway
          previewCollection={previewCollection}
          {...{ slot, p, prefs, run, resume, save, flash, msg }}
        />
      ) : tab === 4 ? (
        <Rewards key={p.rewardDay} {...{ p, save, sound, resume }} /> /* : tab === 2 ? (
        <>
          <MachineLab
            {...{ p, prefs, online, start, save }}
            clear={() => say('')}
            install={() => run('install')}
            publish={async (title) => {
              try {
                await board({
                  action: 'publish',
                  name: title,
                  code: p.design,
                  ticks: p.proof,
                  x: p.proofX,
                  z: p.proofZ,
                })
                say('등록 완료 · 도전 탭에서 확인하세요.')
              } catch {
                say('등록 실패 · 이름과 연결 상태를 확인하세요.')
              }
            }}
          />
          {msg && (
            <p className="roomFx" role="status">
              {msg}
            </p>
          )}
        </>
      ) : tab === 3 ? (
        <Trials {...{ openLab, p, prefs, online, start, resume, list }} />
      ) */
      ) : (
        <div className="buddyRoom">
          <div
            className="roomScroll petBody"
            ref={petBody}
            onScroll={(e) => {
              if (!detail) shelfScroll.current = e.currentTarget.scrollTop
            }}
          >
            <Stage
              prefs={prefs}
              p={p}
              kind="toy"
              id={mystery ? -1 : focus}
              action={mystery ? undefined : () => expand(!detail)}
              expanded={detail}
              label={mystery ? grades[rarity] + ' ???' : toyName(focus, p.outfit[focus])}
            />
            {!mystery && (
              <span className="buddyIndex">
                {crowned(p, focus) ? (
                  <span className="royalBounty">
                    <Badge name="왕관" />
                    <span>
                      <b>하중 +{royalLoad}g</b>
                      <small>보스전 한정</small>
                    </span>
                  </span>
                ) : (
                  <>No. {String(catalogue.indexOf(focus) + 1).padStart(2, '0')}</>
                )}
              </span>
            )}
            {!!p.pets[focus] && p.formBook[focus] !== 1 && (
              <button
                className="outfitKey"
                onClick={() => run('outfit', focus)}
                aria-label={'모습 바꾸기 · ' + formTitles[p.outfit[focus]]}
              >
                <span>{formTitles[p.outfit[focus]]}</span>
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 9a8.4 8.4 0 0 1 14-3l2 2V3m0 5h-5M20 15a8.4 8.4 0 0 1-14 3l-2-2v5m0-5h5" />
                </svg>
              </button>
            )}
            {!!flash && (
              <div className="upgradeFx" key={flash}>
                <Burst />
              </div>
            )}
            <div className="buddyTray scroll" key={detail ? 'detail' : 'shelf'}>
              <h3 key={focus} className="buddyName">
                <GradeTag tier={rarity} />
                {mystery ? '???' : toyName(focus, p.outfit[focus])}
                {mystery ? (
                  !lottery && <span>{kingStage(focus)}-4 보스 구출</span>
                ) : (
                  <span>
                    Lv.{p.crewLevels[focus]}
                    {lottery ? ' · ×' + p.pets[focus] : ''}
                  </span>
                )}
              </h3>
              {mystery ? null : (
                <>
                  <BuddyDemo pet={focus} id={buddyRole(focus)} royal={crowned(p, focus)} />
                  <article className="ability">
                    <div>
                      <b>
                        {ability} +{power}
                      </b>
                      {extra && (
                        <span className="petTrait">
                          <Crest tier={3} />
                          {extra}
                        </span>
                      )}
                      {petAssist(p, focus) && <span>{petAssist(p, focus)}</span>}
                      <small>{buddyNotice}</small>
                    </div>
                    {available(p, 'buddy') && p.pets[focus] > 0 && (
                      <button aria-pressed={p.partner === focus} onClick={() => run('partner', focus)}>
                        {p.partner === focus ? '펫 해제' : p.partner >= 0 ? '펫 교체' : '펫 선택'}
                      </button>
                    )}
                  </article>
                  <CrewTraining p={p} id={focus} run={run} />
                  {!!p.pets[focus] && <StoryLink p={p} source="pet" id={focus} />}
                </>
              )}
              {!detail && (
                <>
                  {drawReady(p) && (
                    <button className="petDrawKey" onClick={() => showDraw(true)}>
                      <Badge name="왕관" />펫 뽑기 <span>뽑기권 ×{p.petTickets}</span>
                    </button>
                  )}
                  {(drawReady(p) || ticketList.some((i) => !!p.pets[i])) && (
                    <nav className="petSources" aria-label="펫 획득 경로">
                      <button
                        data-source="stage"
                        aria-pressed={!lottery}
                        onClick={() => changeShelf(false)}
                      >
                        <Badge name="왕관" />
                        스테이지
                      </button>
                      <button data-source="draw" aria-pressed={lottery} onClick={() => changeShelf(true)}>
                        <Badge name="선물" />
                        뽑기
                      </button>
                    </nav>
                  )}
                  <div className="shelfHead">
                    <h3 className="shelfTitle">
                      펫 도감 {collected}/{catalogue.length}
                    </h3>
                    <ShelfNav page={page} turn={turnPage} total={catalogue.length} title="도감" />
                  </div>
                  <div className="crewGrid">
                    {catalogue.slice(page * 8, page * 8 + 8).map((i) => (
                      <button
                        key={i}
                        aria-description={
                          p.pets[i] ? grades[petGrade(i)] + ' Lv.' + p.crewLevels[i] : undefined
                        }
                        data-grade={petGrade(i)}
                        data-sealed={!p.pets[i] || undefined}
                        aria-label={
                          !p.pets[i]
                            ? grades[petGrade(i)] +
                              ' ???' +
                              (lottery ? '' : ' · ' + kingStage(i) + '-4 보스 구출')
                            : (crowned(p, i) ? '왕관 ' : '') + names[i]
                        }
                        data-owned={!!p.pets[i]}
                        data-buddy={p.partner === i}
                        aria-pressed={focus === i}
                        onClick={() => {
                          preview(i)
                          say('')
                        }}
                      >
                        {p.pets[i] ? (
                          <>
                            <Face id={i} form={p.outfit[i]} star={p.evolved[i]} />
                            <Crest tier={petGrade(i)} />
                            {crowned(p, i) && (
                              <span className="crewCrown">
                                <Badge name="왕관" />
                              </span>
                            )}
                            {p.partner === i && <Glyph name="check" />}
                          </>
                        ) : (
                          <span className="sealedPet">
                            <Badge name={lottery ? '선물' : '왕관'} />
                            <b>{lottery ? grades[petGrade(i)] : kingStage(i) + '-4'} ???</b>
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
          {drawing && (
            <div className="petDraw" role="dialog" aria-modal="true" aria-label="펫 뽑기">
              <section>
                {result === undefined ? (
                  <>
                    <h3>뽑기 전용 펫</h3>
                    <p>11-4부터 보스 두 번마다 뽑기권 한 장</p>
                    <p>레어 이상 · 스테이지 펫 제외</p>
                    <div className="petPool" aria-label="등급별 뽑기 확률">
                      {[3, 2, 1].map((tier) => {
                        const units = odds.reduce(
                          (sum, row) => sum + (petGrade(row.id) === tier ? row.units : 0),
                          0,
                        )
                        return (
                          <div key={tier} data-grade={tier}>
                            <GradeTag tier={tier} />
                            <span>{(units / 100).toFixed(2)}%</span>
                          </div>
                        )
                      })}
                    </div>
                    <button className="petRoll" disabled={!p.petTickets || !odds.length} onClick={draw}>
                      {p.petTickets
                        ? '한 번 뽑기　' + p.petTickets + ' → ' + (p.petTickets - 1) + '장'
                        : '뽑기권 부족'}
                    </button>
                  </>
                ) : (
                  <div className="petWon" role="status">
                    <Burst />
                    <h3>{p.pets[result] === 1 ? '새 펫 획득!' : '같은 펫 +1!'}</h3>
                    <Face id={result} star={false} />
                    <GradeTag tier={petGrade(result)} />
                    <b>{names[result]}</b>
                    <p>{companionEffect(p, result).join(' +')}</p>
                    {petExtra(p, result) && (
                      <span className="petTrait">
                        <Crest tier={3} />
                        {petExtra(p, result)}
                      </span>
                    )}
                    {crowned(p, result) && <p>{royalSkills[result]}</p>}
                  </div>
                )}
                <button className="petDrawClose" onClick={dismiss}>
                  {result === undefined ? '닫기' : '도감에서 보기'}
                </button>
              </section>
            </div>
          )}
          {msg && (
            <p className="roomFx" key={msg} role="status">
              {msg}
            </p>
          )}
        </div>
      )}
    </section>
  )
}
