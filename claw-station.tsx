import { version } from './claw-v3.ts'
import { specialName } from './claw-special.ts'
import { v2, encounterName } from './claw-v2.ts'
import { guidedVisit } from './claw-lessons.tsx'
import { canRide, unclaimed } from './claw-journey.ts'
// import { ticketsLeft, bonusName } from './claw-bonus.ts'
import { useBackLayer } from './claw-back.ts'
import { BackKey, Badge, Item } from './claw-icons.tsx'
import { Face, Money, Glyph, TradeLine } from './claw-ui.tsx'
import { NightPlatform } from './claw-emblem.tsx'
import { machine, prizes } from './claw-arcade.ts'
import { RouteMap, Landmark } from './claw-map.tsx'
import { Stage, DestinationWindow } from './claw-stage.tsx'
import type { Preferences } from './claw-settings.tsx'
import { storyEnabled } from './claw-storybook.tsx'
import React, { useEffect, useRef, useState } from 'react'
import {
  available,
  carKeys,
  cars,
  cost,
  has,
  loadLimit,
  nextReward,
  motorReady,
  motorMax,
  motorCost,
  price,
  ranks,
  district,
  cabinetLabel,
  names,
  goal,
  latest,
  progress,
  regions,
  stageLabel,
  stageNo,
  sideQuest,
  bossGain,
  remainingLives,
  nextPlayLabel,
  secretBoss,
  habitat,
  royalToy,
  tabOpen,
  type Journey,
} from './claw-journey.ts'
import { tabs } from './claw-hub.tsx'
import { freight } from './claw-art.ts'
import { ready, step, press, release } from './claw-engine.ts'

export type StationPage = 'title' | 'lobby' | 'guide' | 'route' | 'letter'
function Demo({ still }: { still: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current!.getContext('2d')!
    const reduced = still || matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0,
      prev = -100,
      n = 0
    const reset = () =>
      press(
        ready(0, {
          toys: [0, 1, 2, 3, 0, 2, 3, 0, 1, 2, 3, 1, 0, 2],
          assisted: true,
          bonus: 8,
          speed: 1,
          reach: 0,
          sway: 0,
          barrier: 215,
          district: 0,
          gear: -1,
        }),
      )
    let s = reset()
    function paint(t: number) {
      if (t - prev > 32 || reduced) {
        n = reduced ? 55 : n + 1
        if (n <= 55) {
          {
            s.cz = -48 - 78 * Math.min(1, n / 24)
            s.cx = 340 + 188 * Math.max(0, (n - 24) / 31)
          }
          s = step(s)
        } else if (n === 72) s = release(s)
        else if (n > 72) {
          s = step(step(s))
        }
        if (reduced) {
          for (let i = 1; i < 55; i++) s = step(s)
        }
        if (n > 176) {
          s = reset()
          n = 0
        }
        freight(ctx, s, n / 60, 0, reduced, [], false, false, undefined, n <= 24)
        prev = t
      }
      if (!reduced) raf = requestAnimationFrame(paint)
    }
    paint(performance.now())
    return () => cancelAnimationFrame(raf)
  }, [still])
  return (
    <div className="demo">
      <canvas
        width="405"
        height="720"
        ref={canvas}
        aria-label="오른쪽 인형에 집게를 맞춰 구출하는 시범"
      />
    </div>
  )
}

type Currency = 'coins' | 'parts'
type Destination = (tab: number, slot?: number) => void
function WalletItems({
  kind,
  p,
  hub,
  select,
  close,
}: {
  kind: Currency
  p: Journey
  hub: Destination
  select: (kind: Currency) => void
  close: () => void
}) {
  useBackLayer(true, close)
  const panel = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = panel.current!
    if (el.showModal) el.showModal()
    else el.open = true
    return () => {
      el.close?.()
    }
  }, [])
  const coins = kind === 'coins'
  const next = cars.findIndex((_, i) => !has(p, i))
  const base = loadLimit(p, false)
  const magnet = p.levels[0] * 4
  const actions = coins
    ? [
        {
          key: 'exchange',
          tile: 9,
          title: '부품 교환',
          effect: '',
          fee: 30,
          tab: 0,
          slot: undefined,
          gate: 'gear' as const,
        },
        {
          key: 'car',
          tile: 14,
          title: '열차 · 객차 연결',
          effect: next < 0 ? '모든 객차 연결 완료' : cars[next],
          fee: next < 0 ? Infinity : price(next),
          tab: 1,
          slot: Math.max(next, 0),
          gate: carKeys[Math.max(next, 0)],
        },
      ]
    : [
        {
          key: 'magnet',
          tile: 29,
          title: '정비소 · 자석',
          effect: '조준 여유 ' + magnet + 'mm' + (p.levels[0] < 5 ? ' → ' + (magnet + 4) + 'mm' : ''),
          fee: cost(p, 0),
          tab: 0,
          slot: 0,
          gate: 'gear' as const,
        },
        {
          key: 'motor',
          tile: 32,
          title: '정비소 · 모터',
          effect: '집게 하중 ' + base + 'g' + (p.motor < motorMax ? ' → ' + (base + 30) + 'g' : ''),
          fee: motorCost(p),
          tab: 0,
          slot: 3,
          gate: 'gear' as const,
        },
      ]
  return (
    <dialog
      className="lootDialog"
      ref={panel}
      aria-label="재화 사용처"
      data-item={kind}
      onCancel={(e) => {
        e.preventDefault()
        close()
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className="lootBook">
        <div className="lootSwitch" role="group" aria-label="재화 선택">
          {(['coins', 'parts'] as const).map((k) => (
            <button key={k} data-kind={k} aria-pressed={k === kind} onClick={() => select(k)}>
              <Item tile={k === 'coins' ? 8 : 9} />
              {k === 'coins' ? '코인' : '부품'}
            </button>
          ))}
          <button className="lootClose" aria-label="닫기" onClick={close}>
            <Glyph name="close" />
          </button>
        </div>
        <div className="lootItem" key={kind}>
          <div className="lootHero">
            <div className="lootMedal">
              <Item tile={coins ? 8 : 9} />
            </div>
            <div>
              <small>보유 {coins ? '코인' : '부품'}</small>
              <strong>{p[kind].toLocaleString()}</strong>
              <span>{coins ? '인형 구출 · 열차 수익' : '인형 구출 · 코인 교환'}</span>
            </div>
          </div>
          <div className="resourceInfo">
            {actions.map(({ key, title, effect, tile, gate, tab, slot, fee }) => {
              const locked = key === 'motor' ? !motorReady(p) : !available(p, gate)
              const need = key === 'motor' ? 12 : ranks.find((r) => r.key === gate)!.wins
              const short = fee - p[kind]
              const content = (
                <>
                  {key === 'exchange' ? (
                    <span className="tradeOffer">
                      <b>{title}</b>
                      <TradeLine />
                    </span>
                  ) : (
                    <>
                      <Item tile={tile} />
                      <span className="lootEffect">
                        <b>{title}</b>
                        <strong>{effect}</strong>
                      </span>
                    </>
                  )}
                  {locked ? (
                    <span className="lootLock">
                      <span>
                        <Item tile={51} />
                        {Math.ceil(need / 4)}-{((need - 1) % 4) + 1} 완료
                      </span>
                      <progress value={p.road} max={need} />
                    </span>
                  ) : (
                    <span className="lootCost">
                      {key === 'exchange' ? (
                        <b>{short > 0 ? short + '개 부족' : '정비소'}</b>
                      ) : !Number.isFinite(fee) ? (
                        'MAX'
                      ) : fee === 0 ? (
                        '무료'
                      ) : (
                        <>
                          <Money kind={kind} value={fee} />
                          {short > 0 && <small>{short}개 부족</small>}
                        </>
                      )}
                    </span>
                  )}
                  {!locked && <Badge name="오른쪽" />}
                </>
              )
              return locked ? (
                <div className="lootUse" key={key} data-locked>
                  {content}
                </div>
              ) : (
                <button
                  type="button"
                  className="lootUse"
                  data-use={key}
                  key={key}
                  onClick={() => hub(tab, slot)}
                >
                  {content}
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </dialog>
  )
}
export function Station({
  prefs,
  page,
  p,
  go,
  hub,
  playGame,
  ride,
  // bonus,
  settings,
  still,
  failed,
}: {
  prefs: Preferences
  page: StationPage
  p: Journey
  go: (page: StationPage) => void
  hub: Destination
  ride: () => void
  playGame: (teach?: boolean) => void
  // bonus: () => void
  settings: React.ReactNode
  still: boolean
  failed: boolean
}) {
  const [resource, explain] = useState<Currency | null>(null)
  const { level } = progress(p)
  const place = district(p)
  const hiddenBoss = secretBoss(p, stageNo(p))
  const theme = machine(stageNo(p), place),
    quest = sideQuest(p)
  const payouts = prizes.filter((r, i) => !(p.claimed & (1 << i)) && p.dailyMs >= r.minute * 60000).length
  const upcoming = prizes.find((r, i) => !(p.claimed & (1 << i)))
  const gain = bossGain(p.contract + 1) - bossGain(p.contract)
  const busy = p.trip === 'tower'
  const first = !busy && p.road === 0

  if (page === 'title')
    return (
      <section className="startScene titleScreen" aria-label="인형뽑기 대탈출 타이틀">
        <NightPlatform />
        <div className="titleActions">
          {v2 && (
            <a className="v2Title" href={'/' + version + '/?play'}>
              {version.toUpperCase()} 체험실 <Badge name="오른쪽" />
            </a>
          )}
          <button className="launch" data-start onClick={() => go('lobby')}>
            <span>게임 시작</span>
          </button>
          <div>
            <button onClick={() => go('guide')}>
              <Badge name="조작법" />
              조작법
            </button>
            {settings}
          </div>
        </div>
      </section>
    )
  if (page === 'guide')
    return (
      <section className="stationPage hub how" aria-label="조작법">
        <header>
          <BackKey aria-label="돌아가기" onClick={() => go('lobby')} />
          <b>조작법</b>
          {settings}
        </header>
        <Demo still={still} />
        <div className="steps">
          <h2>↑ 안쪽　↓ 앞쪽　← → 좌우</h2>
          <p>
            <Badge name="조작" />
            위에서 앞뒤 · 정면에서 좌우 맞추기
          </p>
          <p>
            <Badge name="선물" />
            단계마다 하트 3개 · 뽑기 1회 −1
          </p>
          <p>
            <Badge name="왕관" />
            4단계 · 왕관 구출로 스테이지 완료
          </p>
        </div>
        <button className="launch" onClick={() => playGame(true)}>
          {busy ? '타워 이어하기' : '안내 켜고 시작'}
        </button>
      </section>
    )
  if (page === 'route' || page === 'letter')
    return (
      <RouteMap
        p={p}
        prefs={prefs}
        letter={page === 'letter'}
        back={() => go('lobby')}
        start={() => playGame()}
      />
    )
  return (
    <section
      className="startScene lobby"
      aria-label="인형뽑기 로비"
      style={{ '--accent': theme.trim } as React.CSSProperties}
    >
      <DestinationWindow p={p} prefs={prefs} />
      <div className="wallet" data-long={p.coins >= 1000 || p.parts >= 1000}>
        <b>Lv.{level}</b>
        <button
          className="balance"
          data-resource="coins"
          aria-label={'코인 ' + p.coins + '개 사용처'}
          aria-expanded={resource === 'coins'}
          onClick={() => explain(resource === 'coins' ? null : 'coins')}
        >
          <Money kind="coins" value={p.coins} compact /> <Glyph name="info" />
        </button>
        <button
          className="balance"
          data-resource="parts"
          aria-label={'부품 ' + p.parts + '개 사용처'}
          aria-expanded={resource === 'parts'}
          onClick={() => explain(resource === 'parts' ? null : 'parts')}
        >
          <Money kind="parts" value={p.parts} compact /> <Glyph name="info" />
        </button>
        {settings}
      </div>
      {failed && <strong role="alert">현재 브라우저에서는 저장할 수 없어요</strong>}
      <button
        type="button"
        className="stationName"
        data-zone={place}
        onClick={() => go('route')}
        aria-label={regions[place].name + ' 스테이지 맵 열기'}
      >
        <Landmark area={place} />
        <span>
          <b>
            {regions[place].number}구역 · {regions[place].name} <Badge name="오른쪽" />
          </b>
          <small>
            {theme.name}
            {!busy && stageNo(p) > 1 ? ' · ' + cabinetLabel(p) : ''}
          </small>
        </span>
      </button>
      <button className="hourKey" data-ready={!!payouts} onClick={() => hub(4)}>
        <Badge name="선물" />
        <b>시간 보상</b>
        {payouts
          ? payouts + '개 받기'
          : upcoming
            ? Math.ceil(upcoming.minute - p.dailyMs / 60000) + '분 남음'
            : '오늘 완료'}
      </button>
      <Stage
        kind="arcade"
        p={p}
        prefs={prefs}
        id={
          hiddenBoss ? habitat(stageNo(p)).find((i) => i !== royalToy(stageNo(p))) : royalToy(stageNo(p))
        }
        label={theme.name}
      />
      {/* p.trip === 'road' && ticketsLeft(p) > 0 && (
        <button className="bonusEntry" onClick={bonus}>
          <Item tile={49} />
          <b>보너스 ×{ticketsLeft(p)}</b>
          <span>{bonusName(p.bonusGames.played)}</span>
        </button>
      ) */}
      {resource && (
        <WalletItems kind={resource} select={explain} p={p} hub={hub} close={() => explain(null)} />
      )}
      <button className="dispatch" onClick={() => go('letter')}>
        <Face
          id={first ? 2 : p.letters[place] >= 0 ? p.letters[place] : Math.max(0, p.lastToy)}
          star={false}
        />
        <b>
          {first
            ? '첫 목표 · 줄무늬 고양이'
            : storyEnabled
              ? p.letters[place] >= 0
                ? '구역 편지'
                : '운행 일지'
              : p.letters[place] >= 0
                ? names[p.letters[place]] + '의 편지'
                : '구조 일지'}{' '}
          <Badge name="오른쪽" />
        </b>
        {!first && !busy && (
          <span>
            {storyEnabled
              ? nextReward(p) ||
                (p.contract >= 84
                  ? '0번 승강장 · 톡, 톡'
                  : p.contract >= 48
                    ? '별밤호와 0번 승차권'
                    : p.contract >= 44
                      ? '사라진 곰을 찾아서'
                      : p.contract >= 42
                        ? '사라진 구조차'
                        : '별밤호와 0번 승차권')
              : nextReward(p) || (quest.met ? '목표 달성' : quest.text)}
          </span>
        )}
      </button>
      <div className="concourse">
        <button
          className="ticket"
          aria-label={'스테이지 맵 열기 · ' + stageLabel(p)}
          onClick={() => go('route')}
        >
          <div>
            <b>
              {busy ? '무한 타워 ' + p.floor + '층' : '스테이지 ' + stageNo(p)}
              <Badge name="오른쪽" />
            </b>
            <span>
              {busy ? (
                '보호 ' + p.shields + '회'
              ) : !remainingLives(p) ? (
                '재도전'
              ) : p.offers.length ? (
                '카드 선택'
              ) : v2 && specialName(stageNo(p), p.done) ? (
                specialName(stageNo(p), p.done)
              ) : v2 && encounterName(stageNo(p)) ? (
                encounterName(stageNo(p))
              ) : p.done === 3 && gain ? (
                '왕관 구출 보상 · 하중 +' + gain + 'g'
              ) : (
                <span className="royalBounty">
                  <Badge name="왕관" />
                  {stageNo(p)}-4 {hiddenBoss ? '???' : names[royalToy(stageNo(p))]}
                </span>
              )}
            </span>
          </div>
          {!busy && (
            <div className="stops" aria-label={'스테이지 ' + stageLabel(p)}>
              {Array.from({ length: goal(p) }, (_, i) => (
                <i key={i} aria-current={i === p.done ? 'step' : undefined} data-done={i < p.done}>
                  {i < p.done && (
                    <svg viewBox="0 0 16 16" aria-label="완료">
                      <path
                        d="m2 8 4 4 8-9"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  <span>
                    {stageNo(p)}-{i + 1}
                  </span>
                </i>
              ))}
            </div>
          )}
        </button>
        <div className="departures">
          {canRide(p) && !guidedVisit(p) && (
            <button className="expressKey" aria-haspopup="dialog" onClick={ride}>
              <Item tile={25} />
              <span>{p.forge.ride === p.contract ? '재탑승' : '급행 사용'}</span>
            </button>
          )}
          <button className="launch" data-grab onClick={() => playGame()}>
            <span className="actionLabel">
              {busy ? '타워 이어하기' : first ? '첫 뽑기' : (guidedVisit(p)?.label ?? nextPlayLabel(p))}
            </span>
            <Badge name="오른쪽" />
          </button>
        </div>
        {/* {busy && (
          <button className="freePlay" onClick={() => hub(3)}>
            타워 능력과 포기
          </button>
        )} */}
        <nav aria-label="로비 메뉴">
          <button onClick={() => go('route')}>
            <Badge name="노선도" />맵
          </button>
          {[5, 0, 1 /*, 3 도전 */].map(
            (i) =>
              tabOpen(p, i) && (
                <button
                  key={i}
                  data-tab={i}
                  className={latest(p, i) ? 'new' : ''}
                  data-rewards={i === 1 && unclaimed(p)}
                  onClick={() => hub(i)}
                >
                  <Badge name={tabs[i]} />
                  {tabs[i]}
                </button>
              ),
          )}
        </nav>
      </div>
    </section>
  )
}
