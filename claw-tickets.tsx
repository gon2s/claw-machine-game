import React from 'react'
import { attackPattern, warningTicks } from './claw-boss.ts'
import { guarded, partRadius } from './claw-armor.ts'
import { v3 } from './claw-v3.ts'
import { jawSpan } from './claw-physics.ts'
import { aimBonus, wideMargin, type Rig } from './claw-engine.ts'
import { passes, grades, passGrade, openingPick, loadCards } from './claw-nightline.ts'
import { Badge, Item, cardArt } from './claw-icons.tsx'
import { Glyph, Face, Crest, Amount } from './claw-ui.tsx'
import {
  mission,
  openingDraft,
  stageUnlock,
  recruitAt,
  remainingLives,
  campaignProgress as progress,
  names,
  toyName,
  stageLabel,
  stageNo,
  royalToy,
  bossGain,
  gates,
  upgrades,
  type Journey,
} from './claw-journey.ts'
export function Stamp({ id }: { id: number }) {
  return <Item tile={cardArt[id]} />
}
export function PowerCard({
  id,
  title,
  value,
  detail,
  choose,
  pass,
  tier,
  recommended,
}: {
  recommended?: boolean
  id: number
  title: string
  value: string
  detail?: string
  choose: () => void
  pass?: number
  tier: 0 | 1 | 2 | 3
}) {
  const type = [2, 3, 5].includes(id) ? 'loot' : [4, 7, 8, 12].includes(id) ? 'assist' : 'gear'
  return (
    <button
      type="button"
      className="powerCard"
      data-type={type}
      data-grade={tier}
      data-pass={pass}
      data-recommended={recommended || undefined}
      aria-describedby={recommended ? 'cardTip' : undefined}
      onClick={choose}
    >
      <span className="cardFlag">
        <Crest tier={tier} />
        <span className="gradeName">{grades[tier]}</span>
      </span>
      <Item className="demoLoop" tile={cardArt[id]} data-demo={id} />
      <strong>{title}</strong>
      <em>{value}</em>
      {detail && <span className="cardFlavor">{detail}</span>}
      <b aria-hidden="true">장착</b>
    </button>
  )
}
function Encounter({ p, next }: { p: Journey; next: ReturnType<typeof mission> }) {
  const r = next.rig!,
    royal = r.bossIndex !== undefined,
    slot = r.bossIndex ?? r.bonus!
  const id = r.toys[slot]
  const unlock = progress(p).next
  const gain = bossGain(p.contract + 1) - bossGain(p.contract)
  const upgrade = gates.indexOf(p.contract + 1) - 1
  const change = royal
    ? toyName(id, r.forms?.[slot]) + (r.boxed?.[slot] ? ' 상자' : '') + ' · ' + r.weights![slot] + 'g'
    : r.order
      ? toyName(id, r.forms?.[slot]) + (r.order === 'species' ? ' · 같은 종류' : ' · 지정 경품')
      : r.event?.chill
        ? '얼음 시계 · 인형 정지'
        : p.done === 1
          ? '좌우로 움직이는 인형'
          : r.kit?.clean
            ? '청소 로봇 가동 중'
            : next.balls!.length
              ? '빨간 공 ' + next.balls!.length + '개'
              : '더 빨라진 인형'
  const prize =
    royal && stageUnlock(p.contract + 1)
      ? stageUnlock(p.contract + 1) + ' 해금'
      : royal && recruitAt(stageNo(p))
        ? '보스 구출 · 펫 획득'
        : unlock?.wins === p.road + 1
          ? unlock.title + ' 해금'
          : royal
            ? upgrade >= 0
              ? upgrades[upgrade]
              : gain
                ? '영구 하중 +' + gain + 'g'
                : '코인 +30개'
            : p.done === 2
              ? '세 번째 카드'
              : '두 번째 카드'
  return (
    <div className="encounter" data-royal={royal} data-round={stageLabel(p)}>
      <span className="advanceFace" aria-hidden="true">
        <Face id={id} form={r.forms?.[slot]} star={false} />
        {royal ? <Badge name="왕관" /> : <i>★</i>}
      </span>
      <div>
        <strong>
          <em>{stageLabel(p)}</em> {change}
        </strong>
        <small>
          <Badge name={royal ? '왕관' : '선물'} />
          구출하면 {prize}
        </small>
      </div>
    </div>
  )
}
export function spanChange(r: Rig) {
  const jumbo = r.giant !== undefined
  return '집게 폭 ' + jawSpan(jumbo, false) + '→' + jawSpan(jumbo, true) + 'mm'
}
export function aimSummary(r: Rig) {
  const toy = aimBonus(r, false),
    box = aimBonus(r, true)
  if (r.boxed?.every(Boolean) && r.boxed.length) return '상자 조준 합계 +' + box + 'mm'
  if (!r.boxed?.some(Boolean) || toy === box) return '조준 여유 합계 +' + toy + 'mm'
  return '조준 합계 · 인형 +' + toy + 'mm · 상자 +' + box + 'mm'
}
export function AimChart({ rig, tap }: { rig: Rig; tap: number }) {
  const toy = aimBonus(rig, false),
    box = aimBonus(rig, true)
  const rows: [string, number][] = []
  if (guarded(rig)) rows.push(['파츠', Math.round(partRadius(toy) - 42)])
  if (!rig.boxed?.every(Boolean)) rows.push(['인형', toy])
  if (rig.boxed?.some(Boolean)) rows.push(['상자', box])
  const scale = Math.max(tap, box, toy)
  return (
    <section className="aimChart" aria-label="조준 여유 비교">
      <b>조준 여유 합계 · 빗나가도 깊게 잡는 거리</b>
      {([['방향키 한 번', tap], ...rows] as [string, number][]).map(([label, value], i) => (
        <div key={label}>
          <span>{label}</span>
          <i>
            <span style={{ width: (100 * value) / scale + '%' }} />
          </i>
          <strong>
            {i ? '+' : ''}
            {value}mm
          </strong>
        </div>
      ))}
    </section>
  )
}
export function passPreview(id: number, p: Journey, next: ReturnType<typeof mission>) {
  switch (id) {
    case 12: {
      const r = next.rig!
      const pattern = v3 && r.bossIndex !== undefined && attackPattern(stageNo(p))
      if (pattern && !r.event?.chill && !r.event?.frozen) {
        const sec = (speed: number) => (warningTicks(pattern.windup, speed) / 60).toFixed(2)
        return sec(r.pace ?? 1) + ' → ' + sec(Math.max(0.4, (r.pace ?? 1) * 0.75)) + '초'
      }
      return passes[id][2]
    }
    case 4:
      if (!next.balls?.length) return '보스까지 방해 공 차단'
      return '방해 공 ' + next.balls!.length + ' → 0개'
    case 10:
    case 13:
    case 6: {
      const capacity = next.rig!.capacity!
      return capacity + ' → ' + (capacity + loadCards[id]) + 'g'
    }
    case 8:
      return '하트 ' + remainingLives(p) + ' → ' + (remainingLives(p) + 1) + '개'
    case 9:
      return next.rig!.boxed?.some(Boolean) && !next.rig!.boxed.every(Boolean)
        ? '인형 +' + wideMargin(false) + 'mm · 상자 +' + wideMargin(true) + 'mm'
        : next.rig!.boxed?.every(Boolean)
          ? '상자 조준 +' + wideMargin(true) + 'mm'
          : '인형 조준 +' + wideMargin(false) + 'mm'
    default:
      return passes[id][2]
  }
}

// Show the shortfall against the actual marked prize. Species orders allow
// different weights, so don't promise that one motor covers the whole bin.
function cardReason(id: number, next: ReturnType<typeof mission>) {
  const r = next.rig!
  if (v3 && id === 12) {
    if (
      r.bossIndex !== undefined &&
      attackPattern(r.event!.stage) &&
      !r.event?.chill &&
      !r.event?.frozen
    )
      return '보스 공격 예고가 길어져요'
    if (r.event?.special === 'delivery') return '배송 집게가 천천히 왕복해요'
    if (r.event?.special === 'rail') return '자동 레일이 느려져요'
    if (r.event?.exhibit && ['puffer', 'hedgehog', 'ghost'].includes(r.event.exhibit.item.id))
      return '잡을 수 있는 시간이 길어져요'
  }
  if (v3 && guarded(r) && [1, 9, 11, 0].includes(id)) return '파츠와 본체의 조준을 도와요'
  if (v3 && id === 9 && r.event?.exhibit?.item.id === 'puffer') return '부푼 복어도 잡을 수 있어요'
  if (id === 9) return spanChange(r)
  const target = r.bossIndex ?? r.bonus
  if (
    loadCards[id] &&
    target !== undefined &&
    r.order !== 'species' &&
    (r.order === 'exact' || r.bossIndex !== undefined)
  ) {
    const deficit = r.weights![target] - r.capacity!
    if (deficit > 0) {
      const effect = deficit <= loadCards[id] ? '하중 충족' : deficit - loadCards[id] + 'g 부족'
      return id === 6 ? effect + ' · 하트 +1' : effect
    }
  }
  return passes[id][1]
}

export function Tickets({
  p,
  choose,
  redraw,
  guide,
  tap,
}: {
  guide: boolean
  tap: number
  redraw: (ticket: boolean) => void
  p: Journey
  choose: (id: number) => void
}) {
  const next = mission(p)
  const intro = openingDraft(p)
  const teach = intro || guide
  return (
    <section className="passRack" aria-label="강화 카드 선택">
      <header>
        <Encounter p={p} next={next} />
        <h3>
          {p.forge.ride === p.contract && p.done === 2
            ? '급행 카드 ' + (p.stageCards.length + 1) + ' / 2'
            : '카드 한 장 선택'}
        </h3>
        <p>
          하트 {remainingLives(p)}개
          {next.rig?.covers?.length ? ' (위 인형 +' + next.rig.covers.length + ')' : ''} · 선택 즉시{' '}
          {stageNo(p)}-4까지 적용
        </p>
      </header>
      <div className={'cardSpread' + (teach ? ' teachCards' : '')} key={p.offers.join('-')}>
        {intro ? (
          <aside id="cardTip" role="tooltip">
            <strong>추천 · 자석 집게</strong> 조금 빗나가도 잡기 쉬워요
          </aside>
        ) : (
          guide && <aside role="tooltip">한 장을 골라요 · {stageNo(p)}-4까지 적용!</aside>
        )}
        {p.offers.map((id) => (
          <PowerCard
            key={id}
            id={id}
            pass={id}
            recommended={intro && id === openingPick}
            tier={passGrade[id]}
            title={passes[id][0]}
            value={passPreview(id, p, next)}
            detail={cardReason(id, next)}
            choose={() => choose(id)}
          />
        ))}
      </div>
      <footer>
        {p.redrawCost > 0 && (
          <div className="redrawStock">
            <Item tile={9} />
            {'보유 ' + p.parts + '개 · 새로 뽑기 ' + p.redrawCost + '개'}
          </div>
        )}
        {p.offers.some((i) => [0, 1, 9, 11].includes(i)) && (
          <p className="tapDistance">조준 여유만큼 빗나가도 깊게 잡아요 · 방향키 한 번 ≈ {tap}mm</p>
        )}
        <div className="socketRail">
          <CardSlots p={p} empty />
          {intro ? (
            <span>다음 선택부터 새로 뽑기</span>
          ) : (
            <button
              className="redraw"
              disabled={p.parts < p.redrawCost}
              aria-label={
                '후보 세 장 새로 뽑기, ' +
                (!p.redrawCost
                  ? '첫 1회 무료'
                  : '부품 ' + p.redrawCost + '개 사용, 보유 ' + p.parts + '개')
              }
              onClick={() => redraw(false)}
            >
              <Glyph name="refresh" />
              {!p.redrawCost ? (
                '무료'
              ) : (
                <>
                  <Item tile={9} />
                  <span>{p.parts < p.redrawCost ? '부족' : <Amount value={'−' + p.redrawCost} />}</span>
                </>
              )}
            </button>
          )}
          {p.redrawCost > 0 && p.redraws > 0 && (
            <button
              className="redraw ticketRedraw"
              aria-label={'교체권 1장 사용, ' + p.redraws + '장 남음'}
              onClick={() => redraw(true)}
            >
              교체권 ×{p.redraws}
            </button>
          )}
        </div>
      </footer>
    </section>
  )
}

export function CardSlots({ p, empty = false }: { p: Journey; empty?: boolean }) {
  return (
    <span className="cardSlots" aria-label={'이번 스테이지 카드 ' + p.stageCards.length + '장'}>
      {Array.from({ length: empty ? 3 : p.stageCards.length }, (_, i) => {
        const id = p.stageCards[i]
        return id === undefined ? (
          <span key={i} className="vacant" aria-hidden="true" />
        ) : (
          <span
            key={i}
            data-active-card={id}
            data-grade={passGrade[id]}
            aria-label={grades[passGrade[id]] + ' ' + passes[id].join(' ')}
          >
            <Stamp id={id} />
            <Crest tier={passGrade[id]} />
          </span>
        )
      })}
    </span>
  )
}
