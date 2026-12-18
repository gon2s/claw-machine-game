import { names } from './claw-journey.ts'
import React from 'react'
import { v3 } from './claw-v3.ts'
import { crystalCount, wardLayers } from './claw-boss.ts'
import type { State } from './claw-engine.ts'

function WolfClue({ real }: { real: boolean }) {
  return (
    <svg viewBox="0 0 56 54" aria-hidden="true">
      {real && <ellipse cx="28" cy="48" rx="22" ry="4" fill="#100b26" stroke="#b292ff" strokeWidth="2" />}
      <path
        d="M6 4 22 12Q28 10 34 12L50 4 47 23 53 31 39 41 28 45 17 41 3 31 9 23Z"
        fill="#484565"
        stroke="#d9ccff"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M11 10 18 15 12 19ZM45 10 38 15 44 19ZM12 32 24 30 28 34 32 30 44 32 28 43Z"
        fill="#d4cff3"
      />
      <path d="M11 21 24 24 22 29 14 28ZM45 21 32 24 34 29 42 28Z" fill={real ? '#ffd439' : '#948bb6'} />
      <path
        d="M18 24V27M38 24V27"
        stroke={real ? '#fffbd1' : '#161126'}
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path d="M22 33H34L28 38Z" fill="#140e23" />
    </svg>
  )
}

export function WolfGoal({ s }: { s: State }) {
  const e = s.rig!.event!
  const count = e.shadows?.length ?? 0
  if (v3)
    return (
      <div className="moonSteps wolfGoal" role="status">
        <b>{names[s.rig!.toys[s.rig!.bonus!]]}</b>
        <span>{count ? '본체 ×1 · 분신 ×' + count : '본체만 남았어!'}</span>
      </div>
    )
  return (
    <div className="moonSteps wolfGoal" role="status">
      <b>{e.phase + 1} / 3</b>
      {count > 0 ? (
        <>
          <span className="wolfReal">
            <WolfClue real />
            본체
          </span>
          <span>
            <WolfClue real={false} />
            분신 ×{count}
          </span>
        </>
      ) : e.phase === 0 ? (
        '왕관 늑대 찾기'
      ) : e.phase === 1 ? (
        e.chill || e.sealed || e.frozen ? (
          '늑대 정지'
        ) : (
          '늑대 추격'
        )
      ) : (
        '마지막 구출'
      )}
    </div>
  )
}
export function trialHint(s: State) {
  const e = s.rig!.event!,
    q = e.trial!
  if (q.carrier !== undefined)
    return wardLayers(s) === 2
      ? '보석 인형 2개를 뽑아 결계를 깨세요'
      : '보석 인형 1개를 뽑으면 결계 해제!'
  return '금빛 왕관 인형을 잡아!'
}
export function BossMission({ s }: { s: State }) {
  const e = s.rig!.event!,
    q = e.trial!
  if (e.special === 'delivery') return null
  const total = crystalCount(e.stage)
  return (
    <div className="bossGate" data-layers={total ? wardLayers(s) : undefined} role="status">
      <strong>{q.name}</strong>
      {total > 0 && <GemSockets count={q.checkpoint} total={total} />}
      <b>
        {q.carrier !== undefined
          ? '보석 ' + q.checkpoint + ' / ' + total
          : total === 2
            ? '결계 해제 · 하중 +80g'
            : e.stage === 24
              ? '하중 +40g'
              : e.stage === 36
                ? '자석 +18mm'
                : '왕관 구출!'}
      </b>
    </div>
  )
}

export function GemSockets({
  count,
  total,
  won = false,
}: {
  count: number
  total: number
  won?: boolean
}) {
  return (
    <span className="gemSockets" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <svg viewBox="0 0 36 34" key={i} data-lit={i < count} data-new={won && i === count - 1}>
          <path
            d="M3 12 10 3H26L33 12 18 31Z"
            fill={i < count ? '#1e9eff' : '#21163c'}
            stroke="currentColor"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path d="M5 12H31L25 5H11Z" fill="currentColor" />
          <path d="M12 12H24L18 29Z" fill={i < count ? '#caffff' : '#574577'} />
          <path d="M12 12 18 5 24 12Z" fill={i < count ? 'white' : '#65527d'} />
        </svg>
      ))}
    </span>
  )
}
