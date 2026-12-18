import React from 'react'

// The brass key face sits above the same blue socket in every room.
export function BackKey({ className = '', ...props }: React.ComponentPropsWithoutRef<'button'>) {
  return (
    <button type="button" className={`returnKey ${className}`.trim()} {...props}>
      <svg aria-hidden="true" viewBox="0 0 68 54" strokeLinejoin="round" strokeLinecap="round">
        <path
          d="M4 19 16 5Q19 2 24 2H55Q65 2 65 12V40Q65 51 54 51H23Q18 51 15 47L4 34Q0 27 4 19Z"
          fill="#244575"
          stroke="#081732"
          strokeWidth="4"
        />
        <path
          d="M5 20 17 6Q19 4 24 4H55Q63 4 63 12V36Q63 44 54 44H23Q19 44 16 41L5 29Q2 25 5 20Z"
          fill="#4875af"
          stroke="#81caff"
          strokeWidth="2"
        />
        <path d="M7 26 19 11Q21 9 25 9H54Q59 9 59 14V35Q59 40 54 40H23Q20 40 18 38Z" fill="#1d3462" />
        <path d="M17 6Q19 4 24 4H41M48 4H53" stroke="#dbfaff" strokeWidth="2.5" />
        <path
          d="M12 24 32 9V17Q53 15 53 37Q47 29 32 30V38Z"
          fill="#bd5b29"
          stroke="#101c3a"
          strokeWidth="5"
        />
        <path
          d="M12 23 32 9V16Q53 15 53 34Q46 25 32 27V35Z"
          fill="#ffbc35"
          stroke="#ffca45"
          strokeWidth="1.7"
        />
        <path d="M12 23 32 9V16Q45 15 50 23Q43 20 32 22L17 26Z" fill="#ffe778" />
        <path d="M15 21 31 10M35 16Q42 16 46 19" stroke="#fffacc" fill="none" strokeWidth="2.6" />
      </svg>
    </button>
  )
}

export function InspectIcon({ expanded }: { expanded: boolean }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <circle cx="32" cy="34" r="28" fill="#235182" stroke="#07132f" strokeWidth="4" />
      <circle cx="32" cy="30" r="27" fill="#355a99" stroke="#8adffe" strokeWidth="2.5" />
      <circle cx="32" cy="31" r="23" fill="#142c55" stroke="#213d73" strokeWidth="2" />
      <path d="M12 12Q20 3 32 3" stroke="#e3ffff" strokeWidth="3" fill="none" />
      {expanded ? (
        <g stroke="#0a1934" strokeWidth="2">
          {[0, 1, 2, 3].map((i) => (
            <g key={i} transform={`translate(${15 + (i % 2) * 18} ${13 + Math.floor(i / 2) * 18})`}>
              <rect width="16" height="17" rx="4" fill={i === 0 ? '#ffb536' : '#54e5d9'} />
              <path d="M4 4H12" stroke={i === 0 ? '#fff4b7' : '#d8ffff'} strokeWidth="3" />
              <path d="M4 14H12" stroke={i === 0 ? '#e77d23' : '#2283a6'} />
            </g>
          ))}
        </g>
      ) : (
        <g>
          <path d="M39 37 51 49" stroke="#0a1735" strokeWidth="16" />
          <path d="M39 37 51 49" stroke="#ed8a25" strokeWidth="11" />
          <path d="M42 37 52 47" stroke="#ffdf63" strokeWidth="7" />
          <circle cx="27" cy="26" r="18" fill="#e38521" stroke="#0c1b3b" strokeWidth="3" />
          <circle cx="27" cy="24" r="16" fill="#147994" stroke="#ffdd60" strokeWidth="4" />
          <path d="M14 25Q15 12 28 12Q36 12 39 20Q25 20 16 31Z" fill="#34d5d3" />
          <path d="M13 16Q18 7 29 8" stroke="#fff7bc" strokeWidth="3" fill="none" />
          <path d="M27 17V32M19.5 24.5H34.5" stroke="#fffef0" strokeWidth="5" />
        </g>
      )}
    </svg>
  )
}

export function DialArrow({ next = false }: { next?: boolean }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" strokeLinejoin="round" strokeLinecap="round">
      <g transform={next ? 'translate(48 0) scale(-1 1)' : undefined}>
        <path
          d="M5 20 26 5Q31 1 36 7L41 14V35L35 43Q31 47 26 44L5 29Z"
          fill="#b05227"
          stroke="#281e3b"
          strokeWidth="4"
        />
        <path d="M5 23 28 6Q32 4 35 8L40 14V30L34 38Q32 41 28 39Z" fill="#ffbd39" />
        <path d="M5 23 28 6Q32 4 35 8L40 14 26 21Z" fill="#ffe77b" />
        <path d="M11 19 29 6" stroke="#fff9d5" strokeWidth="3" />
        <path d="M18 22 32 13 29 22 32 31Z" fill="#613544" />
      </g>
    </svg>
  )
}

// Coordinates in the 8 × 7 miniature sheet. Keep the outer SVG so hit
// targets, layout, and reduced-motion handling are the same as the live UI.
const badges: Record<string, number> = {
  카메라: 55,
  왕관: 10,
  선물: 11,
  설정: 12,
  정비소: 13,
  열차: 14,
  도전: 15,
  펫: 16,
  기록: 17,
  제작: 18,
  노선도: 19,
  조작법: 20,
  뽑기: 21,
  홈: 22,
  교체: 23,
  소리: 24,
  조작: 25,
  화면: 26,
  타워: 27,
  친구: 28,
  방해공: 34,
}
export const cardArt = [33, 29, 8, 9, 34, 38, 32, 35, 36, 37, 30, 31, 12, 15, 35, 29, 36, 32]
export function Item({
  tile,
  className = '',
  ...rest
}: { tile: number } & React.SVGAttributes<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 1 1"
      aria-hidden="true"
      className={('miniature ' + className).trim()}
      data-tile={tile}
      style={{
        backgroundPosition: ((tile % 8) / 7) * 100 + '% ' + (Math.floor(tile / 8) / 6) * 100 + '%',
      }}
      {...rest}
    />
  )
}
export function Badge({ name }: { name: string }) {
  if (name === '오른쪽' || name === '왼쪽')
    return (
      <svg viewBox="0 0 40 40" aria-hidden="true">
        <path
          d={name === '오른쪽' ? 'M13 7l16 13-16 13Z' : 'M27 7 11 20l16 13Z'}
          fill="currentColor"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
      </svg>
    )
  return <Item tile={badges[name] ?? 21} />
}

export function GameTabs({
  label,
  options,
  current,
  onPick,
  attr = 'data-pane',
  ping = -1,
}: {
  label: string
  options: readonly (readonly [string, string])[]
  current: number
  onPick: (i: number) => void
  attr?: string
  ping?: number
}) {
  return (
    <nav className="gameTabs" aria-label={label}>
      {options.map(([art, name], i) => (
        <button key={name} {...{ [attr]: i }} aria-pressed={current === i} onClick={() => onPick(i)}>
          <Badge name={art} />
          {name}
          {ping === i && <i />}
        </button>
      ))}
    </nav>
  )
}
