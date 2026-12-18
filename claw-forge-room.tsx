import React, { useEffect, useRef, useState } from 'react'
import { useBackLayer } from './claw-back.ts'
import {
  installable,
  jobs,
  level,
  modStats,
  plans,
  promotion,
  promotionLevel,
  ranks,
} from './claw-forge.ts'
import { act, mission, report, names, royalToy, type Journey } from './claw-journey.ts'
import { moveClaw, press, release, step, chargeGrip, STEP } from './claw-engine.ts'
import { freight } from './claw-art.ts'
import { GradeTag } from './claw-ui.tsx'
import { Item } from './claw-icons.tsx'

type Props = {
  p: Journey
  slot: number
  save: () => void
  close: () => void
  sound: () => void
}
const gears = ['자석', '롤러', '스프링', '모터']
function copy<T>(p: T): T {
  return JSON.parse(JSON.stringify(p))
}
// A separate campaign copy supplies the real rig and pile transitions. Only a best score is written back.
function RecordMachine({ p, close, save, sound }: Props) {
  const [no, choose] = useState(Math.min(99, p.contract))
  const [session, restart] = useState(0)
  const [count, showCount] = useState(0)
  const [won, finish] = useState(false)
  const [top, flip] = useState(false)
  const canvas = useRef<HTMLCanvasElement>(null)
  const held = useRef([0, 0])
  const button = useRef<() => void>(() => {})
  const lens = useRef(false)
  useEffect(() => {
    const q = copy(p)
    Object.assign(q, {
      trip: 'road',
      contract: no - 1,
      road: no * 4 - 1,
      done: 3,
      paidSteps: 3,
      spent: 0,
      heartsSpent: 0,
      stageCards: [],
      offers: [],
      inFlight: false,
      stageUses: 0,
      stageFailures: 0,
      uncovered: false,
      removedLayers: 0,
      support: 0,
      paidSupport: 0,
      landings: {},
      bin: [],
      bumpers: [],
    })
    let s = press(mission(q)),
      raf = 0,
      now = performance.now(),
      tries = 0
    held.current = [0, 0]
    lens.current = false
    flip(false)
    finish(false)
    showCount(0)
    const ctx = canvas.current!.getContext('2d')!
    button.current = () => {
      if (s.phase !== 'roll' || lens.current) return
      held.current = [0, 0]
      s = release(chargeGrip(s, 800))
      showCount(++tries)
    }
    function tick(time: number) {
      const n = Math.min(5, Math.floor((time - now) / STEP))
      if (n > 0) {
        now += n * STEP
        for (let i = 0; i < n; i++) {
          if (s.phase === 'roll') moveClaw(s, held.current[0] * 4, held.current[1] * 4)
          s = step(s)
        }
        freight(ctx, s, time / 1000, 0, false, p.evolved, false, false, undefined, lens.current)
        if (s.phase === 'result') {
          if (s.outcome === 'escape' && s.pick === s.rig!.bossIndex) {
            p.forge.records[no] = Math.min(p.forge.records[no] ?? Infinity, tries)
            save()
            sound()
            finish(true)
            return
          }
          report(q, s)
          q.heartsSpent = 0
          s = press(mission(q))
        }
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [no, session, p])
  function stop() {
    held.current = [0, 0]
  }
  return (
    <>
      <h2>기록 기계 · {no}-4</h2>
      <div className="forgeRow">
        <button disabled={no === 1} onClick={() => choose(no - 1)}>
          이전
        </button>
        <b>{names[royalToy(no)]}</b>
        <button disabled={no >= Math.min(99, p.contract)} onClick={() => choose(no + 1)}>
          다음
        </button>
      </div>
      <div className="recordWindow">
        <canvas ref={canvas} width={486} height={864} />
      </div>
      <strong>
        {won ? '구출 성공 · ' : ''}
        {count}회　최고 {p.forge.records[no] ?? '–'}회
      </strong>
      <p>보상 없음 · 하트 무제한 · 파워 그립 자동</p>
      {!won && (
        <div className="recordPad">
          {[
            [0, -1],
            [-1, 0],
            [0, 1],
            [1, 0],
          ].map(([dx, dz], i) => (
            <button
              key={i}
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId)
                held.current = [dx, dz]
              }}
              onPointerUp={stop}
              onPointerCancel={stop}
              onLostPointerCapture={stop}
            >
              {['↑', '←', '↓', '→'][i]}
            </button>
          ))}
          <button
            onClick={() => {
              lens.current = !lens.current
              flip(lens.current)
            }}
          >
            {top ? '정면' : '위에서'}
          </button>
          <button className="forgeGold" disabled={top} onClick={() => button.current()}>
            뽑기
          </button>
        </div>
      )}
      <div className="forgeRow">
        <button onClick={() => restart(session + 1)}>다시 시작</button>
        <button onClick={close}>선반으로</button>
      </div>
    </>
  )
}
export function ForgeRoom(props: Props) {
  const { p, close, save, sound } = props,
    f = p.forge
  const [slot, pick] = useState(props.slot)
  const [mode, open] = useState('shelf')
  const [message, say] = useState('')
  const last = useRef(-1000)
  useBackLayer(mode !== 'shelf', () => open('shelf'))
  const tier = f.tiers[slot],
    unlock = !!(f.plans & (1 << slot)),
    can = installable(p, slot),
    cap = promotionLevel(slot),
    lv = level(p, slot)
  const a = promotion(p, slot),
    equipped = f.active === slot && (slot === 3 || p.equipment === slot)
  const stat = modStats(slot, tier)
  function change(promote: boolean) {
    if (performance.now() - last.current < 500 || !act(p, promote ? 'promote' : 'refit', slot)) return
    last.current = performance.now()
    save()
    if (!promote || tier !== f.tiers[slot]) sound()
    say(
      promote
        ? tier === f.tiers[slot]
          ? '승급 실패 · 다음 ' + promotion(p, slot).rate + '%'
          : ranks[tier + 1] + ' 등급 승급!'
        : equipped
          ? '개조 해제'
          : plans[slot] + ' 장착!',
    )
  }
  return (
    <section className="forgeRoom scroll" aria-label="집게 개조실">
      {mode === 'record' ? (
        <RecordMachine {...props} close={() => open('shelf')} />
      ) : (
        <>
          <div className="forgeHead">
            <h2>개조 선반</h2>
            <span>
              <Item tile={32} />
              정밀 코어 {f.cores}
            </span>
          </div>
          <div className="forgeShelf">
            {gears.map((name, i) => (
              <button
                key={i}
                data-plan={i}
                data-grade={f.plans & (1 << i) ? f.tiers[i] : undefined}
                data-known={!!(f.plans & (1 << i))}
                aria-pressed={slot === i}
                onClick={() => {
                  pick(i)
                  say('')
                }}
              >
                <Item tile={29 + i} />
                <b>{name}</b>
                {f.plans & (1 << i) ? (
                  <GradeTag tier={f.tiers[i]} label={ranks[f.tiers[i]] + ' 등급'} />
                ) : (
                  <small>미획득</small>
                )}
              </button>
            ))}
          </div>
          <div className="forgePlate">
            <h3>
              <Item tile={29 + slot} />
              {plans[slot]} <em>{equipped ? '장착 중' : 'Lv.' + lv}</em>
            </h3>
            <strong>{stat[0]}</strong>
            <p>{stat[1]}</p>
            <small>
              {f.active >= 0 && (f.active === 3 || f.active === p.equipment)
                ? '현재 개조 · ' + plans[f.active]
                : '개조는 한 번에 하나만 장착해요'}
            </small>
            {!unlock ? (
              <p className="jobLine">도면 의뢰　{jobs[slot]}</p>
            ) : !can ? (
              <p>
                {gears[slot]} Lv.{slot === 3 ? 5 : 3}부터 장착
              </p>
            ) : null}
            <div className="forgeRow">
              <button disabled={!can} className="forgeGold" onClick={() => change(false)}>
                {equipped ? '해제' : '장착'}
              </button>
            </div>
          </div>
          <div className="forgeRank">
            <h3>{tier === 3 ? 'S 등급 달성' : ranks[tier] + ' → ' + ranks[tier + 1] + ' 승급'}</h3>
            {tier < 3 && (
              <>
                <p>{modStats(slot, tier + 1)[tier === 1 ? 1 : 0]}</p>
                {lv < cap ? (
                  <p>
                    {gears[slot]} Lv.{cap}부터 승급 가능
                  </p>
                ) : !unlock ? (
                  <p>도면이 필요해요</p>
                ) : (
                  <>
                    <strong>
                      성공 {a.rate}% · {a.left}회 안에 확정
                    </strong>
                    <button data-promote disabled={!a.ready} onClick={() => change(true)}>
                      승급　코어 {a.cores} · 부품 {a.parts}
                    </button>
                  </>
                )}
              </>
            )}
            <output role="status" key={message}>
              {message || '보스를 구출하면 코어를 받아요'}
            </output>
          </div>
          <div className="forgeRow">
            <button onClick={close}>정비소로</button>
            {f.plans === 15 ? (
              <button onClick={() => open('record')}>기록 기계</button>
            ) : (
              <small>기록 기계 · 도면 {plans.filter((_, i) => f.plans & (1 << i)).length}/4</small>
            )}
          </div>
        </>
      )}
    </section>
  )
}
