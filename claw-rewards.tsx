import { passes } from './claw-nightline.ts'
import { Stamp } from './claw-tickets.tsx'
import React, { useState } from 'react'
import { paints, prizes, rewardName, dailyLimit } from './claw-arcade.ts'
import {
  act,
  sideQuest,
  campaignProgress as progress,
  stageLabel,
  names,
  type Journey,
} from './claw-journey.ts'
import { Face, Money, Glyph, Burst } from './claw-ui.tsx'
import { Badge, GameTabs, Item } from './claw-icons.tsx'

function Loot({ i }: { i: number }) {
  const item = prizes[i]
  if ('parts' in item) return <Money kind="parts" value={item.parts} />
  return (
    <span className="loot">
      <Glyph name="refresh" />
      {item.redraw}
    </span>
  )
}
function Chest({ open }: { open: boolean }) {
  return <Item tile={open ? 49 : 48} className="treasure" data-open={open} />
}
const clockText = (ms: number) =>
  Math.floor(ms / 60000) + '분 ' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + '초'
function ResultsLog({ p, view }: { p: Journey; view: number }) {
  const [kind, filter] = useState(0)
  const rows = new Map<string, { buddy: number; cards: number[]; count: number; won: number }>()
  for (const entry of p.logbook) {
    if ((kind === 1 && entry.boxed) || (kind === 2 && !entry.boxed) || (kind === 3 && !entry.boss))
      continue
    const buddy = view === 1 ? -1 : entry.buddy
    const groups =
      view === 1
        ? entry.cards.map((id) => [id])
        : view === 2
          ? [[]]
          : [[...entry.cards].sort((a, b) => a - b)]
    for (const cards of groups) {
      const key = buddy + '-' + cards.join('-')
      const row = rows.get(key) ?? { buddy, cards, count: 0, won: 0 }
      row.count++
      if (entry.win) row.won++
      rows.set(key, row)
    }
  }
  const ordered = [...rows.entries()].sort((a, b) => b[1].count - a[1].count)
  return (
    <div className="resultsLog">
      <div className="logKeys">
        {['전체', '봉제', '상자', '왕관'].map((name, i) => (
          <button key={name} aria-pressed={kind === i} onClick={() => filter(i)}>
            {name}
          </button>
        ))}
      </div>
      <small>최근 뽑기 {p.logbook.length}회 · 구출 / 시도</small>
      <div className="logRows" key={view + '-' + kind}>
        {ordered.map(([key, row]) => {
          const rate = Math.round((100 * row.won) / row.count)
          return (
            <div key={key} className="logRow">
              {row.buddy >= 0 ? (
                <Face id={row.buddy} star={false} />
              ) : row.cards.length ? (
                <Stamp id={row.cards[0]} />
              ) : (
                <Badge name="뽑기" />
              )}
              <div>
                <b>
                  {view !== 1 && (names[row.buddy] ?? '펫 없음')}
                  {view === 3 && ' · '}
                  {view !== 2 && (row.cards.map((n) => passes[n][0]).join(' + ') || '카드 없음')}
                </b>
                <i>
                  <span style={{ width: rate + '%' }} />
                </i>
              </div>
              <strong>
                {rate}%
                <small>
                  {row.won} / {row.count}
                </small>
              </strong>
            </div>
          )
        })}
        {!ordered.length && (
          <div className="noLog">
            <Badge name="기록" />
            <b>아직 기록이 없어</b>
            <small>
              {view === 1 ? '카드를 고른 뒤 한 번 뽑아 봐.' : '스테이지에서 뽑으면 여기에 기록돼.'}
            </small>
          </div>
        )}
      </div>
      <small>
        {view === 1 ? '함께 쓴 카드는 각각 1회로 기록돼.' : '스테이지에서 뽑은 최근 200회만 남아.'}
      </small>
    </div>
  )
}
function Scoreboard({ p }: { p: Journey }) {
  const [view, setView] = useState(0)
  const { level, next, remaining, percent } = progress(p)
  const quest = sideQuest(p)
  const id = p.partner >= 0 ? p.partner : p.lastToy
  return (
    <div className="scoreRoom">
      <div className="logKeys">
        {['내 기록', '카드', '펫', '조합'].map((name, i) => (
          <button key={name} aria-pressed={view === i} onClick={() => setView(i)}>
            {name}
          </button>
        ))}
      </div>
      {view !== 0 ? (
        <ResultsLog p={p} view={view} />
      ) : (
        <>
          <div className="rankBanner">
            <div>{id >= 0 ? <Face id={id} star={p.evolved[id]} /> : <Badge name="왕관" />}</div>
            <div>
              <b>
                Lv.{level} <span>스테이지 {stageLabel(p)}</span>
              </b>
              <progress aria-label="다음 해금" value={percent} max={100} />
              <small>
                {next ? next.title + '까지 구출 ' + remaining + '회' : '모든 시설 해금 완료'}
              </small>
            </div>
          </div>
          {p.contract > 0 && (
            <div className="questStrip" data-met={quest.met}>
              <Badge name="도전" />
              <div>
                <small>{quest.met ? '목표 달성!' : '이번 스테이지 추가 목표'}</small>
                <strong>{quest.text}</strong>
                <small>목표 달성 후 보스 구출 시 교체권 +1</small>
              </div>
            </div>
          )}
          <dl className="scoreTiles">
            {[
              ['구출 / 시도', p.wins + ' / ' + p.attempts, '뽑기'],
              ['완료한 스테이지', p.contract, '왕관'],
              ['재도전', p.restarts, '조작'],
              ['승객 요청', p.deliveries, '열차'],
              ['수집한 인형', p.crew.filter(Boolean).length + ' / ' + names.length, '도감'],
              ['카드 교체권', p.redraws + '장', '교체'],
              ['첫 접속 플레이', Math.floor(p.firstSessionMs / 60000) + '분', '기록'],
              ['누적 플레이', Math.floor(p.stats.ms / 60000) + '분', '선물'],
            ].map(([label, n, art]) => (
              <div key={label}>
                <Badge name={String(art)} />
                <dt>{label}</dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </div>
  )
}
export function Rewards({
  p,
  save,
  sound,
  resume,
}: {
  p: Journey
  save: () => void
  sound: () => void
  resume: () => void
}) {
  const [tab, open] = useState(0)
  const [inspect, show] = useState(-1)
  const [receipt, collect] = useState<number[]>([])
  const claimed = (i: number) => !!(p.claimed & (1 << i))
  const ready = prizes
    .map((_, i) => i)
    .filter((i) => !claimed(i) && p.dailyMs >= prizes[i].minute * 60000)
  const upcoming = prizes.findIndex((_, i) => !claimed(i))
  const current = inspect >= 0 ? inspect : upcoming
  const selected = prizes[current]
  const bonus =
    selected && 'paint' in selected && !(p.paintMask & (1 << selected.paint))
      ? paints[selected.paint][0]
      : ''
  const [unlocked, setUnlocked] = useState('')
  function claim(ids: number[]) {
    const oldPaints = p.paintMask
    const received = ids.filter((i) => act(p, 'milestone', i))
    if (!received.length) return
    setUnlocked(p.paintMask !== oldPaints ? '새 도색은 정비소에서 장착해!' : '')
    collect(received)
    show(-1)
    sound()
    save()
  }
  return (
    <div className="rewards">
      <GameTabs
        label="보상 메뉴"
        current={tab}
        onPick={(i) => {
          open(i)
          collect([])
          show(-1)
        }}
        options={[
          ['선물', '시간 보상'],
          ['기록', '구출 기록'],
        ]}
        ping={ready.length ? 0 : -1}
      />
      <div className="eventPage" key={tab}>
        {tab === 1 ? (
          <Scoreboard p={p} />
        ) : (
          <>
            <div className="chestScene" key={receipt.join('-')}>
              <Chest open={!!receipt.length || upcoming < 0} />
              {receipt.length > 0 && <Burst />}
              <div aria-live="polite">
                <small>
                  {receipt.length
                    ? '획득 완료!'
                    : current < 0
                      ? '전부 받았어!'
                      : claimed(current)
                        ? '수령 완료'
                        : ready.includes(current)
                          ? '지금 받을 수 있어!'
                          : '뽑기 ' +
                            clockText(prizes[current].minute * 60000 - p.dailyMs + 999) +
                            ' 더'}
                </small>
                <h3>
                  {receipt.length > 1
                    ? '보상 ' + receipt.length + '개'
                    : receipt.length
                      ? rewardName(receipt[0])
                      : current >= 0
                        ? rewardName(current)
                        : '오늘 보상 완료!'}
                </h3>
                <p>
                  {receipt.length
                    ? unlocked || (upcoming < 0 ? '오늘 보상 완료!' : '보관함에 추가했어')
                    : current < 0
                      ? '내일 다시 만나요!'
                      : bonus
                        ? '첫 수령 시 ' + bonus + ' 도색'
                        : 'parts' in selected
                          ? '정비소에서 집게 강화'
                          : '카드 후보 세 장을 교체'}
                </p>
              </div>
            </div>
            <div className="rewardTime">
              <small>오늘 뽑기 시간</small>
              <progress value={p.dailyMs / 60000} max={dailyLimit / 60000} aria-label="오늘 15분 보상" />
              <b>{clockText(p.dailyMs)}</b>
            </div>
            <div className="timePrizes">
              {prizes.map(({ minute }, i) => {
                const have = claimed(i),
                  can = ready.includes(i)
                return (
                  <button
                    key={minute}
                    data-claim={i}
                    data-state={have ? 'paid' : can ? 'ready' : 'locked'}
                    aria-pressed={current === i && !receipt.length}
                    aria-label={
                      minute +
                      '분 ' +
                      rewardName(i) +
                      (have ? ' 수령 완료' : can ? ' 받기' : ' 미리보기')
                    }
                    onClick={() => {
                      if (can) claim([i])
                      else {
                        collect([])
                        show(i)
                      }
                    }}
                  >
                    <strong>{minute}분</strong>
                    <Loot i={i} />
                    <small>{i === 1 ? '카드 교체권' : '부품'}</small>
                    <span>
                      {have ? (
                        <>
                          <Glyph name="check" />
                          완료
                        </>
                      ) : can ? (
                        '받기'
                      ) : (
                        '잠김'
                      )}
                    </span>
                  </button>
                )
              })}
            </div>
            <p className="rewardReset">매일 자정 초기화 · 한국 시간</p>
            <button
              className="arcadeAction"
              data-all={ready.length > 0}
              onClick={() => (ready.length ? claim(ready) : resume())}
            >
              <Badge name={ready.length ? '선물' : '뽑기'} />
              {ready.length
                ? '모두 받기 ×' + ready.length
                : p.trip === 'tower'
                  ? '타워 이어하기'
                  : p.offers.length
                    ? '카드 선택'
                    : '뽑기 시작'}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
