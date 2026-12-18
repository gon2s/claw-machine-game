import { grades } from './claw-nightline.ts'
import { Item } from './claw-icons.tsx'
import React, { useRef, useEffect } from 'react'
import { portrait } from './claw-art.ts'
function shortBalance(value: number) {
  if (value < 100_000) return value.toLocaleString()
  const unit = value >= 100_000_000 ? 100_000_000 : 10_000
  const precision = value >= unit * 1000 ? 1 : 10
  return Math.floor((value * precision) / unit) / precision + (unit === 10_000 ? '만' : '억')
}

// A cast weight with a handle, distinct from the crane jaw on the capacity readout.
export function WeightIcon() {
  return (
    <svg className="weightIcon" aria-hidden="true" viewBox="0 0 40 40" strokeLinejoin="round">
      <circle cx="20" cy="10" r="6.6" fill="none" stroke="#0e1b30" strokeWidth="7" />
      <circle cx="20" cy="10" r="6.6" fill="none" stroke="#ffe290" strokeWidth="3.6" />
      <path
        fill="#e99428"
        stroke="#091831"
        strokeWidth="3"
        d="M10 14H30L37 35Q37 37 34 37H6Q3 37 3 35Z"
      />
      <path fill="#ffdc75" d="M11 16H29L32 27H8Z" />
      <path fill="#fff4c6" d="M12 16H28L29 19H11Z" />
      <path fill="#583127" d="M20 20L25 25H22V32H18V25H15Z" />
    </svg>
  )
}
export function Mass({ value }: { value: number }) {
  return (
    <b className="grams">
      {value}
      <sup>g</sup>
    </b>
  )
}
// Shape is meaningful even in grayscale. The same crest is used on tiny sockets and full badges.
const crests = [
  'M12 2 21 7V17L12 22 3 17V7Z M7 10V14H17V10Z',
  'M14 1 3 14H10L8 23 21 9H14L17 1Z',
  'M12 0 15 7 22 3 19 10 24 12 19 14 22 21 15 17 12 24 9 17 2 21 5 14 0 12 5 10 2 3 9 7Z M12 8 9 12 12 16 15 12Z',
  'M0 5 7 10 12 1 17 10 24 5 21 17H3Z M3 19H21V22H3Z M12 9 10 12 12 15 14 12Z',
]
export function Crest({ tier }: { tier: number }) {
  return (
    <i className="crestMark" aria-hidden="true" data-seal={tier}>
      <svg viewBox="0 0 24 24">
        <path fill="currentColor" fillRule="evenodd" d={crests[tier]} />
      </svg>
    </i>
  )
}
export function GradeTag({ tier, label = grades[tier] }: { tier: number; label?: string }) {
  return (
    <em className="gradeTag" data-grade={tier} key={tier}>
      <Crest tier={tier} />
      <span className="gradeName">{label}</span>
    </em>
  )
}

// Centers in JuaGame's 1000-unit em, measured from the glyph outlines.
// Keep punctuation on the digit baseline and the signs on the optical axis.
export function Amount({ value }: { value: string }) {
  const sign = value[0] === '+' || value[0] === '−' ? value[0] : ''
  const digits = value.slice(sign.length)
  const offset = sign ? 595 : 0
  const width =
    offset +
    Array.from(digits).reduce(
      (w, c) => w + (c === ',' || c === '.' ? 300 : c === '만' || c === '억' ? 860 : 625),
      0,
    )
  return (
    <svg
      className="amount"
      role="img"
      aria-label={value}
      viewBox={'0 0 ' + width + ' 1000'}
      style={{ width: width / 1000 + 'em', height: '1em' }}
    >
      {sign && (
        <path
          d={sign === '+' ? 'M86 500H486M286 300V700' : 'M86 500H486'}
          stroke="currentColor"
          strokeWidth="110"
          strokeLinecap="round"
        >
          <title>{sign}</title>
        </path>
      )}
      <text
        x={(width + offset) / 2}
        y={860}
        textAnchor="middle"
        fill="currentColor"
        style={{ fontSize: 1000, letterSpacing: 0, fontWeight: 400 }}
      >
        {digits}
      </text>
    </svg>
  )
}
export function Money({
  kind,
  value,
  plus = false,
  compact = false,
}: {
  kind: 'coins' | 'parts'
  value: number
  plus?: boolean
  compact?: boolean
}) {
  const coin = kind === 'coins'
  return (
    <span className="money" data-currency={kind} aria-label={(coin ? '코인 ' : '부품 ') + value + '개'}>
      <Item tile={coin ? 8 : 9} />
      <Amount value={(plus ? '+' : '') + (compact ? shortBalance(value) : value.toLocaleString())} />
    </span>
  )
}
export function TradeLine({ count = 0 }: { count?: number }) {
  const times = count || 1
  return (
    <span
      className="tradeLine"
      role="img"
      aria-label={
        count
          ? '코인 ' + 30 * times + '개 사용, 부품 ' + 2 * times + '개 획득'
          : '코인 30개로 부품 2개 교환'
      }
    >
      <span className="tradeIn">
        <Item tile={8} />
        <b>
          <Amount value={(count ? '−' : '') + (30 * times).toLocaleString()} />
        </b>
      </span>
      <svg
        className="tradeFlow"
        aria-hidden="true"
        viewBox="0 0 36 26"
        strokeLinejoin="round"
        strokeWidth="2"
        stroke="#142343"
      >
        {[0, 1, 2].map((d) => (
          <path
            key={d}
            transform={'translate(' + d * 10 + ' 0)'}
            fill={['#5289bd', '#86daee', '#fff7c5'][d]}
            d="M1 3h7l8 10-8 10H1l7-10Z"
          />
        ))}
      </svg>
      <span className="tradeOut">
        <Item tile={9} />
        <b>
          <Amount value={'+' + (times * 2).toLocaleString()} />
        </b>
      </span>
    </span>
  )
}
export function Burst() {
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: 32 }, (_, i) => (
        <i
          key={i}
          style={
            {
              '--a': i * 137.5 + 'deg',
              '--r': 23 + ((i * 7) % 28) + 'cqw',
              animationDelay: (i % 6) * 36 + 'ms',
            } as React.CSSProperties
          }
        />
      ))}
    </span>
  )
}

export function Glyph({ name }: { name: 'refresh' | 'play' | 'close' | 'check' | 'info' }) {
  return (
    <svg
      className="gameGlyph"
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2.5"
    >
      <path
        d={
          {
            refresh: 'M21 4v6h-6m-12 10v-6h6M4 9a8.5 8.5 0 0 1 16-1l1 2m-1 5a8.5 8.5 0 0 1-16 1l-1-2',
            play: 'M6 4l13 8-13 8Z',
            close: 'm6 6 12 12M6 18 18 6',
            check: 'M4 12l5 5L20 6',
            info: 'M12 16v-5m0-4h.01M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
          }[name]
        }
      />
    </svg>
  )
}
// Small in-world demonstrations. The last frame also works as a motion-free illustration.
export function DemoLoop({ id }: { id: number }) {
  const plush = (
    <g stroke="#172438" strokeWidth="2.6">
      <g fill="#f5a55e">
        <circle cx="36" cy="39" r="6" />
        <circle cx="60" cy="39" r="6" />
        <ellipse cx="48" cy="48" rx="17" ry="14" />
      </g>
      <path d="M42 45v2m12-2v2" strokeLinecap="round" />
      <ellipse cx="48" cy="53" rx="6" ry="4" fill="#fff4da" stroke="none" />
      <path d="M46 51h4" />
    </g>
  )
  const coin = (
    <g fill="#ffac28" stroke="#fff399" strokeWidth="3">
      <circle cx="48" cy="26" r="10" />
      <path d="M48 20v12" />
    </g>
  )
  const star = (
    <path
      fill="#ffcb3b"
      stroke="#fff5a2"
      strokeWidth="2"
      d="m48 8 4 9 10 2-7 7 1 10-8-5-9 5 2-10-8-7 10-2Z"
    />
  )
  const rail = id === 10
  return (
    <svg
      className="demoLoop"
      data-demo={id}
      viewBox="0 0 96 76"
      aria-hidden="true"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <rect x="1" y="1" width="94" height="74" rx="17" fill="#142d45" stroke="#7897ae" strokeWidth="2" />
      <path d="M11 65h74" stroke="#537895" strokeWidth="3" />
      {rail ? (
        <g className="trainLoop">
          <rect x="16" y="34" width="64" height="25" rx="6" fill="#ff984e" />
          <path d="M21 45h11m6 0h11m6 0h11" stroke="#bafff3" strokeWidth="9" strokeLinecap="butt" />
          <circle cx="30" cy="60" r="5" fill="#94bccf" />
          <circle cx="65" cy="60" r="5" fill="#94bccf" />
        </g>
      ) : null}
      {[0, 6, 9].includes(id) && (
        <g className={id === 9 ? '' : 'liftLoop'}>
          <path
            d="M48 1v22m-9 2L24 38l4 13m29-26 15 13-4 13"
            stroke="#deedff"
            strokeWidth="6"
            fill="none"
          />
          <rect x="32" y="13" width="32" height="16" rx="7" fill={id === 6 ? '#ffc342' : '#7cf4da'} />
          {plush}
          {id === 0 && <path d="M28 51q20 20 40 0" fill="none" stroke="#76ffba" strokeWidth="5" />}
          {id === 6 && <path d="M81 47V24m-6 6 6-6 6 6" stroke="#ffe45a" strokeWidth="4" fill="none" />}
        </g>
      )}
      {id === 9 && (
        <g className="widenLoop">
          <path
            d="M11 18h17m-11-6-6 6 6 6m51-6h17m-6-6 6 6-6 6"
            stroke="#e2b5ff"
            strokeWidth="4"
            fill="none"
          />
        </g>
      )}
      {id === 1 && (
        <>
          <circle
            cx="48"
            cy="38"
            r="17"
            stroke="#95c0cc"
            strokeWidth="2"
            strokeDasharray="4 4"
            fill="none"
          />
          <circle
            className="magnetLoop"
            cx="48"
            cy="38"
            r="31"
            stroke="#63ffe1"
            strokeWidth="3"
            fill="#67ffe522"
          />
          <g transform="translate(8 -11) scale(.95)">{plush}</g>
          <path d="M23 9v11a8 8 0 0 0 16 0V9" fill="none" stroke="#ff735e" strokeWidth="7" />
        </>
      )}
      {[2, 3, 5, 11].includes(id) && plush}
      {(rail || id === 2) && <g className="coinLoop">{coin}</g>}
      {id === 3 && (
        <g className="coinLoop">
          <circle
            cx="48"
            cy="22"
            r="11"
            stroke="#6bdcff"
            fill="none"
            strokeWidth="9"
            strokeDasharray="4 6"
            strokeLinecap="butt"
          />
          <circle cx="48" cy="22" r="8" stroke="#a0eeff" strokeWidth="4" fill="#254573" />
        </g>
      )}
      {id === 4 && (
        <>
          <g className="cleanLoop">
            <circle cx="34" cy="44" r="17" fill="#fb6346" />
            <path d="M25 44h18" stroke="#fff3af" strokeWidth="6" />
          </g>
          <g className="brushLoop">
            <rect x="57" y="23" width="9" height="29" fill="#88fff9" />
            <rect x="45" y="48" width="33" height="12" rx="5" fill="#78effd" />
          </g>
        </>
      )}
      {id === 5 && (
        <>
          <g transform="translate(-17)">{star}</g>
          <g transform="translate(17)">
            <g className="coinLoop">{star}</g>
          </g>
        </>
      )}
      {(id === 7 || id === 12) && (
        <>
          <path d="M12 28h72m-66-6-6 6 6 6m60-12 6 6-6 6" stroke="#68ffdc" fill="none" strokeWidth="3" />
          <g className="swayLoop">{plush}</g>
        </>
      )}
      {id === 8 && (
        <g className="bonusLoop">
          <circle cx="48" cy="38" r="23" stroke="#bbff91" strokeWidth="3" fill="#205345" />
          <path d="M30 38h15m-7-8v16m15-11 5-5v16" stroke="#d2ffc4" strokeWidth="5" />
        </g>
      )}
      {id === 11 && (
        <g className="coinLoop">
          <path d="M48 14C33 0 24 19 48 31C72 19 63 0 48 14" fill="#ff8798" />
        </g>
      )}
    </svg>
  )
}

export function Face({ id, star, form = 0 }: { id: number; star: boolean; form?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => portrait(ref.current!.getContext('2d')!, id, star, form), [id, star, form])
  return <canvas data-form={form} ref={ref} width="200" height="200" aria-hidden="true" />
}
