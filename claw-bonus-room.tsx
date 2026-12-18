import React, { useEffect, useRef, useState } from 'react'
import { bonusBoard } from './claw-bonus-board.ts'
import { bonusName, goalHits, settleShot, shoot, stepHz, type Shot } from './claw-bonus.ts'
import { useBackLayer } from './claw-back.ts'
import { passes } from './claw-nightline.ts'
import { bonusKit, nextPlayLabel, modules, names, type Journey } from './claw-journey.ts'
import { BackKey, Item } from './claw-icons.tsx'
import { Money, Glyph } from './claw-ui.tsx'

type Phase = 'wait' | 'lift' | 'aim' | 'flight' | 'result'
type Receipt = NonNullable<ReturnType<typeof settleShot>>
type Props = {
  p: Journey
  still: boolean
  home: () => void
  resume: () => void
  save: () => void
  touch: () => void
  sound: (id: 'lift' | 'drop' | 'collision' | 'clamp' | 'miss' | 'clear' | 'escape') => void
}
export function BonusRoom({ p, still, home, resume, save, touch, sound }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const action = useRef<() => void>(() => {})
  const [details, showDetails] = useState(false)
  const paused = useRef(false)
  function inspect(visible: boolean) {
    paused.current = visible
    showDetails(visible)
  }
  useBackLayer(details, () => inspect(false))
  const [deck] = useState(() => p.bonusDecks[p.bonusGames.played] ?? [])
  const [kit] = useState(() => bonusKit(p))
  const [id] = useState(p.bonusGames.played)
  const ball = id % 2 === 1
  const [phase, show] = useState<Phase>(ball ? 'aim' : 'wait')
  const [hits, count] = useState(p.bonusGames.hits)
  const [left, spend] = useState(kit.tries - p.bonusGames.used)
  const [receipt, finish] = useState<Receipt>()
  const [message, say] = useState('')
  useEffect(() => {
    const paint = bonusBoard(canvas.current!, ball, still, kit)
    let mode = phase,
      time = 0,
      last = performance.now(),
      gripped = -1,
      raf = 0
    let flight: Shot | undefined,
      result: Receipt | undefined,
      contact = false,
      frame = 0,
      clamped = false
    const change = (v: Phase) => {
      mode = v
      show(v)
    }
    const grip = () => (gripped < 0 ? -1 : time - gripped)
    action.current = () => {
      if (document.hidden || paused.current || (mode !== 'wait' && mode !== 'aim')) return
      touch()
      say('')
      if (mode === 'wait') {
        gripped = time
        clamped = false
        change('lift')
        sound('lift')
        return
      }
      const shot = shoot(p.bonusGames, time, kit, Math.max(0, grip() - 1))
      // Commit the fixed path before displaying it so leaving during a drop cannot refund or pay twice.
      result = settleShot(p, shot)
      if (!result) return
      flight = shot
      frame = 0
      contact = false
      spend(kit.tries - result.used)
      change('flight')
      sound('drop')
      save()
    }
    const key = (e: KeyboardEvent) => {
      if (
        e.code !== 'Space' ||
        mode === 'result' ||
        (e.target instanceof HTMLButtonElement && !e.target.matches('.bonusDrop'))
      )
        return
      e.preventDefault()
      if (!e.repeat) action.current()
    }
    const tick = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
      last = now
      if (!document.hidden && !paused.current) {
        time += dt
        if (mode === 'lift') {
          if (grip() >= 0.46 && !clamped) {
            clamped = true
            sound('clamp')
          }
          if (grip() >= 1) change('aim')
        }
        paint(flight?.ticket ?? p.bonusGames, time, grip(), flight)
        if (flight && result) {
          const t = time - flight.time,
            after = t - flight.duration
          const end = Math.min(flight.path.length, Math.floor(t * stepHz) + 1)
          for (; frame < end; frame++) if (flight.path[frame].bounce) sound('collision')
          if (!contact && after >= 0) {
            contact = true
            count(result.hits)
            sound(flight.hit ? 'escape' : 'miss')
          }
          if (after >= (flight.hit ? (ball ? 0.78 : 1.38) : 0.57)) {
            if (result.done) {
              if (result.won) sound('clear')
              finish(result)
              change('result')
              return
            }
            say(flight.hit ? '한 칸 전진!' : ball ? '골대가 지나갔어' : '발판 밖으로 떨어졌어')
            flight = undefined
            gripped = -1
            change(ball ? 'aim' : 'wait')
          }
        }
      }
      raf = requestAnimationFrame(tick)
    }
    window.addEventListener('keydown', key)
    tick(last)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', key)
    }
  }, [])
  const effects = [
    kit.reach ? '범위 +' + kit.reach + 'mm' : '',
    kit.speed < 1 ? '속도 −' + Math.round((1 - kit.speed) * 100) + '%' : '',
    kit.sway < 1 ? '이동 폭 −' + Math.round((1 - kit.sway) * 100) + '%' : '',
    kit.tries > 3 ? '하트 +1' : '',
    kit.clear ? (ball ? '가운데 줄 제거' : '범위 +6mm') : '',
  ].filter(Boolean)
  return (
    <section className="bonusRoom" data-ball={ball} data-mode={phase} aria-label={bonusName(id)}>
      <header>
        <BackKey aria-label="대기실로" onClick={home} />
        <b>{bonusName(id)}</b>
        <span aria-label={'남은 하트 ' + left + '개'}>
          {Array.from({ length: kit.tries }, (_, i) => (
            <Item key={i} tile={39} data-used={i >= left} />
          ))}
        </span>
      </header>
      <div className="bonusMeter">
        <strong>
          {ball ? '골인' : '밀기'}　{hits} / {goalHits(id)}
        </strong>
        <span>
          성공 보상 <Money kind="parts" value={kit.parts} plus />
        </span>
      </div>
      <div className="bonusBox">
        <canvas
          ref={canvas}
          width="840"
          height="924"
          aria-label={ball ? '움직이는 골대와 구슬' : '왕관 인형과 움직이는 발판'}
        />
        {receipt && (
          <div className="bonusEnd" role="status">
            <Item tile={receipt.won ? 49 : 21} />
            <b>{receipt.won ? '골인 성공!' : '기회 소진'}</b>
            {receipt.coins ? (
              <span>
                <Money kind="coins" value={receipt.coins} plus />
                {!!receipt.parts && <Money kind="parts" value={receipt.parts} plus />}
              </span>
            ) : (
              <span>다음 기계에서 다시 만나!</span>
            )}
          </div>
        )}
      </div>
      <button className="bonusKit" onClick={() => inspect(true)} aria-haspopup="dialog">
        <Glyph name="info" />
        {effects.slice(0, 2).join(' · ') || '장비와 펫 효과'}
      </button>
      {details && (
        <div className="bonusShade" role="dialog" aria-modal="true" aria-label="적용 효과">
          <article>
            <b>적용 효과</b>
            <p>
              모터 Lv.{p.motor}
              {p.equipment >= 0 ? ' · ' + modules[p.equipment] + ' Lv.' + p.levels[p.equipment] : ''}
            </p>
            {p.partner >= 0 && (
              <p>
                {names[p.partner]} Lv.{p.crewLevels[p.partner]}
              </p>
            )}
            {deck.length > 0 && <p>{deck.map((n) => passes[n][0]).join(' · ')}</p>}
            <div>
              {effects.map((effect, i) => (
                <strong key={i}>{effect}</strong>
              ))}
            </div>
            <p>
              성공 1회 <Money kind="coins" value={kit.coins} plus />
              　골인 <Money kind="parts" value={kit.parts} plus />
            </p>
            <button autoFocus onClick={() => inspect(false)}>
              확인
            </button>
          </article>
        </div>
      )}
      <div className="bonusHelp" role="status">
        {receipt
          ? '본편 하트는 그대로야'
          : phase === 'flight'
            ? ball
              ? '구슬 이동 중'
              : '벨트 이동 중'
            : phase === 'lift'
              ? '인형을 올리는 중'
              : ball
                ? '움직이는 골대에 구슬을 한 번 골인시켜!'
                : phase === 'aim'
                  ? '노란 발판 위로 인형을 떨어뜨려!'
                  : hits
                    ? '한 번 더 밀면 왕관 인형이 골인해!'
                    : '발판에 두 번 올려 왕관 인형을 밀어 봐!'}
      </div>
      <div className="bonusKeys">
        {!receipt && (
          <button onClick={resume} className="bonusSkip">
            나중에
          </button>
        )}
        {receipt ? (
          <button className="bonusResume" onClick={resume}>
            {nextPlayLabel(p)}
          </button>
        ) : (
          <button
            className="bonusDrop"
            disabled={phase === 'lift' || phase === 'flight'}
            onClick={() => action.current()}
          >
            {phase === 'wait'
              ? '집기'
              : phase === 'lift'
                ? '올리는 중'
                : phase === 'flight'
                  ? '이동 중'
                  : ball
                    ? '구슬 놓기'
                    : '놓기'}
          </button>
        )}
      </div>
      <small>
        {message && phase !== 'result'
          ? message
          : receipt
            ? '보너스 종료'
            : '보너스 전용 하트 · 성공 1회당 코인 +' + kit.coins}
      </small>
    </section>
  )
}
