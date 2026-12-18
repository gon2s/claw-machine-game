import React, { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { v3 } from './claw-v3.ts'
import { useBackLayer } from './claw-back.ts'
import { district, names, regions, royalToy, type Journey } from './claw-journey.ts'
import { Face } from './claw-ui.tsx'
import { Badge } from './claw-icons.tsx'
import { journal, latestScene, letters, passenger, trainSeat, voices } from './claw-story.ts'

declare const __CLAW_SCENES__: [string, string, string][]
const scenes = __CLAW_SCENES__
export const storyEnabled = v3 && !new URLSearchParams(location.search).has('play')
const chapterNames = [
  '모자로 맡아 둔 자리',
  '폐점 방송',
  '우리보다 앞선 열차',
  '두 번 깜빡이는 등',
  '꼬리를 찾는 기차',
  '아이들이 보낸 선물',
  '빈자리 하나',
  '사라진 구조차',
  '창문 너머의 눈',
  '멈춰 둔 자정',
  '종을 세 번 울리면',
  '거울에 비친 손',
  '돌아가는 레일',
  '용이 붙들고 있던 것',
]

export function Ticket({ p }: { p: Journey }) {
  return (
    <span className="zeroTicket" data-missing={p.contract >= 44 && p.contract < 84}>
      <svg viewBox="0 0 64 48" aria-hidden="true">
        <path
          d="M5 3h54v13q-12 8 0 16v13H5V32q12-8 0-16Z"
          fill="#ffda83"
          stroke="#663d26"
          strokeWidth="3"
        />
        <path stroke="#af6d32" strokeDasharray="3 2" strokeWidth="2" d="M46 5v38" />
        <ellipse cx="29" cy="24" rx="8" ry="12" stroke="#663d26" strokeWidth="5" fill="none" />
      </svg>
    </span>
  )
}

function Seat({ p }: { p: Journey }) {
  const away = p.contract >= 44 && p.contract < 84
  return (
    <span className="storySeat" data-empty={away}>
      <svg viewBox="0 0 72 74" aria-hidden="true">
        <rect
          x="6"
          y="4"
          width="60"
          height="59"
          rx="12"
          fill="#95394a"
          stroke="#271e37"
          strokeWidth="4"
        />
        <path d="M11 44V15Q11 9 17 9H55Q61 9 61 15V44Z" fill="#d66458" />
        <rect
          x="3"
          y="46"
          width="66"
          height="22"
          rx="7"
          fill="#e69569"
          stroke="#381d36"
          strokeWidth="4"
        />
        <path d="M8 59H64" stroke="#ac4240" strokeWidth="6" />
        {away && (
          <g fill="#254265" stroke="#101e34" strokeWidth="3">
            <path d="M16 42l-5-12q25-16 50 0l-5 12Z" />
            <path d="M16 41h40q-20 21-40 0Z" />
            <path d="M15 38h42" stroke="#ffc84c" strokeWidth="4" />
          </g>
        )}
      </svg>
      {!away && <Face id={royalToy(1)} star={false} />}
    </span>
  )
}

export function StoryLink({
  p,
  source,
  id = -1,
}: {
  p: Journey
  source: 'train' | 'workshop' | 'pet' | 'crew' | 'income'
  id?: number
}) {
  const [host, show] = useState<HTMLElement | null>(null)
  const close = () => show(null)
  useBackLayer(!!host, close)
  if (!storyEnabled) return null
  const visitor = id >= 0 ? passenger(p, id) : null
  const last = latestScene(p)
  const scene = visitor ? visitor.scene : source === 'train' ? last : 0
  const area = visitor?.area ?? (scene ? regions.findIndex((r) => r.last >= scene) : district(p))
  const tag =
    source === 'workshop'
      ? '정비 일지'
      : source === 'income'
        ? '받은 편지'
        : visitor
          ? names[id] + '의 이야기'
          : '0번 좌석 · 운행 일지'
  const note =
    visitor?.note ??
    (source === 'workshop'
      ? letters[area][2]
      : source === 'income'
        ? '편지 한 통마다 분당 1코인 추가'
        : trainSeat(p))
  return (
    <>
      <button
        className="storyLink"
        data-story={source}
        aria-haspopup="dialog"
        onClick={(e) => show(e.currentTarget.closest<HTMLElement>('.hub'))}
      >
        {visitor ? (
          <Face id={id} star={false} form={p.outfit[id]} />
        ) : source === 'train' ? (
          <Seat p={p} />
        ) : (
          <Ticket p={p} />
        )}
        <span>
          <b>{tag}</b>
          <span>{note}</span>
        </span>
        <Badge name="오른쪽" />
      </button>
      {host &&
        createPortal(
          <StoryBook
            p={p}
            initialArea={area}
            initialScene={scene}
            entryNote={source === 'workshop' || (visitor && !scene) ? { tag, note } : undefined}
            close={close}
          />,
          host,
        )}
    </>
  )
}

export function StoryBook({
  p,
  initialArea,
  initialScene = 0,
  entryNote,
  close,
}: {
  p: Journey
  initialArea: number
  initialScene?: number
  entryNote?: { tag: string; note: string }
  close: () => void
}) {
  const [area, select] = useState(initialArea)
  const [scene, read] = useState(initialScene)
  const panel = useRef<HTMLDivElement>(null)
  const book = journal(p, area)
  const region = regions[area]
  const no = scene >= region.first && scene <= region.last && scene <= latestScene(p) ? scene : 0
  const sender = no ? royalToy(no) : book.sender
  const [title, incident, outcome] = scenes[no - 1] ?? []
  const change = (to: number) => {
    select(to)
    read(0)
  }
  useLayoutEffect(() => {
    const el = panel.current!
    const before = document.activeElement as HTMLElement | null
    const siblings = Array.from(el.parentElement!.children).filter(
      (node): node is HTMLElement => node instanceof HTMLElement && node !== el && !node.inert,
    )
    siblings.forEach((node) => (node.inert = true))
    el.querySelector<HTMLButtonElement>('.bookClose')?.focus({ preventScroll: true })
    return () => {
      siblings.forEach((node) => (node.inert = false))
      before?.focus({ preventScroll: true })
    }
  }, [])
  useLayoutEffect(() => {
    panel.current!.scrollTop = 0
  }, [area, no])
  return (
    <div
      className="letterSheet storyBook"
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="별밤호 운행 일지"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          close()
        }
      }}
    >
      <div className="bookTop">
        <button className="bookClose" onClick={close} aria-label="일지 닫기">
          <Badge name="왼쪽" />
        </button>
        <strong>별밤호 운행 일지</strong>
        <Ticket p={p} />
      </div>
      <div className="bookZone">
        <button disabled={!area} aria-label="이전 구역" onClick={() => change(area - 1)}>
          <Badge name="왼쪽" />
        </button>
        <div>
          <b>
            {region.number} · {region.name}
          </b>
          <span>{chapterNames[area]}</span>
        </div>
        <button
          disabled={area + 1 >= regions.length || p.contract < region.last}
          aria-label="다음 구역"
          onClick={() => change(area + 1)}
        >
          <Badge name="오른쪽" />
        </button>
      </div>
      <div className="bookPages" aria-label="구역 편지와 구출 장면">
        <button aria-pressed={!no} onClick={() => read(0)}>
          편지
        </button>
        {Array.from({ length: region.last - region.first + 1 }, (_, i) => region.first + i).map((n) => (
          <button
            key={n}
            data-episode={n}
            disabled={n > latestScene(p)}
            aria-label={n + ' 스테이지 ' + (n > latestScene(p) ? '미완료' : '이야기')}
            aria-pressed={no === n}
            onClick={() => read(n)}
          >
            {n}
          </button>
        ))}
      </div>
      <article className="bookPage" key={area + '-' + no} aria-live="polite">
        <div className="bookSender">
          {sender >= 0 ? <Face id={sender} star={false} /> : <Ticket p={p} />}
          <div>
            <span>
              {no ? title : book.sender >= 0 ? '별밤호 우편 · 분당 +1코인' : '별밤호에서 온 소식'}
            </span>
            <strong>
              {no ? names[sender] : sender >= 0 ? names[sender] + '의 편지' : '첫 편지를 기다리는 중'}
            </strong>
          </div>
        </div>
        {no ? (
          <>
            <p>{incident}</p>
            <p>{outcome}</p>
            <blockquote>“{voices[no - 1]}”</blockquote>
            {no === 84 && (
              <div className="glassScene">
                <b>0번 승강장 · 유리 반대편</b>
                <p>곰이 모자를 털어 빈자리에 놓는다. “조금만 더 맡아 둘게.”</p>
                <p>
                  너구리가 달아 둔 손잡이를 당겨 검표구에 0번 표를 넣는다. 철컥. 문 너머로 유리벽이 한 겹
                  더 보인다.
                </p>
                <p>별밤호는 더 큰 인형뽑기 기계 속에 있다. 열차 위로 거대한 집게가 내려온다.</p>
                <p>“잠깐만. 기차 안에 누가 타고 있어.”</p>
                <p>집게가 멈춘다. 곰이 창문을 두 번 두드린다. 톡, 톡.</p>
              </div>
            )}
          </>
        ) : book.sender >= 0 ? (
          <>
            <p>{letters[area][0]}</p>
            {book.postscript ? (
              <>
                <b>추신</b>
                <p>{book.postscript}</p>
              </>
            ) : (
              <div className="sealedNote">{region.last}-4 구출 후 뒷면 공개</div>
            )}
          </>
        ) : (
          <>
            <p>
              {area === 0
                ? '내일 아침이면 오락실이 사라져. 집게로 친구들을 꺼내 막차 별밤호에 태워 줘.'
                : trainSeat(p)}
            </p>
            <div className="sealedNote">이 구역의 목표 인형을 구출하면 편지가 도착해요.</div>
          </>
        )}
        {entryNote && !no && area === initialArea && (
          <blockquote>
            {entryNote.tag} · {entryNote.note}
          </blockquote>
        )}
      </article>
      <div className="bookTail">
        <span>
          {book.count} / {region.last - region.first + 1} 장면
        </span>
        {no > 0 && no < latestScene(p) ? (
          <button
            onClick={() => {
              if (no === region.last) select(area + 1)
              read(no + 1)
            }}
          >
            다음 장면
          </button>
        ) : !no && book.count > 0 ? (
          <button onClick={() => read(region.first + book.count - 1)}>최근 장면 보기</button>
        ) : (
          <button onClick={close}>돌아가기</button>
        )}
      </div>
    </div>
  )
}
