import { version } from './claw-v3.ts'
import React, { useState } from 'react'
import { Badge, Item } from './claw-icons.tsx'
import { Face } from './claw-ui.tsx'
import { routeLength } from './claw-journey.ts'
import { shelves, entriesFor, type Practice } from './claw-catalog.ts'
import { wireMenuScroll } from './claw-scroll.ts'
export function PracticeMenu({
  choose,
  initial,
}: {
  choose: (item: Practice) => void
  initial?: Practice
}) {
  const [page, show] = useState(
    Math.max(
      0,
      shelves.findIndex((s) =>
        initial && initial.tab === undefined
          ? initial.stage >= s.start && initial.stage <= s.end
          : initial && s.items.some((item) => item.id === initial.id),
      ),
    ),
  )
  const [expanded, expand] = useState(!!initial?.expanded)
  const full = expanded && !!shelves[page].start
  const items = entriesFor(page, full)
  React.useEffect(wireMenuScroll, [])
  const [stage, move] = useState(initial?.stage ?? 1)
  const [round, step] = useState(initial?.round ?? 1)
  React.useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (initial) {
        const button = document.querySelector<HTMLButtonElement>(
          initial.id === 'jump' ? '.tryJump button' : '[data-try="' + initial.id + '"]',
        )
        button?.focus({ preventScroll: true })
        if (initial.id !== 'jump') button?.scrollIntoView?.({ block: 'nearest' })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [initial])
  return (
    <main className="pilot practiceMenu" data-version="2" data-screen="practice">
      <section className="practicePanel">
        <div className="practiceHead">
          <Badge name="뽑기" />
          <div>
            <h1>{version.toUpperCase()} 체험실</h1>
            <p>본편 기록은 그대로 유지돼요</p>
          </div>
          <a href={'/' + version + '/'}>
            본편 <Badge name="오른쪽" />
          </a>
        </div>
        <div className="practiceTabs" role="group" aria-label="스테이지 구간별 체험">
          {shelves.map(({ name }, i) => (
            <button key={name} aria-pressed={page === i} onClick={() => show(i)}>
              {name}
            </button>
          ))}
        </div>
        {shelves[page].start > 0 && (
          <div className="tryModes" role="group" aria-label="체험 목록">
            <button aria-pressed={!full} onClick={() => expand(false)}>
              대표 기능
            </button>
            <button aria-pressed={full} onClick={() => expand(true)}>
              반복 판 포함
            </button>
            <b>{items.length}개</b>
          </div>
        )}
        <div
          className="roomScroll practiceCards"
          data-list={full}
          data-count={items.length}
          key={page + '-' + full}
        >
          {items.map((item) => (
            <button key={item.id} data-try={item.id} onClick={() => choose({ ...item, expanded: full })}>
              {!full && (
                <span className="tryPortrait">
                  {item.face !== undefined ? (
                    <Face star={false} id={item.face} />
                  ) : (
                    <Item tile={item.tile!} />
                  )}
                </span>
              )}
              <span className="tryNumber">
                {item.tab !== undefined ? '체험' : item.stage + '-' + item.round}
              </span>
              <b>{item.title}</b>
              <small>{item.hint}</small>
            </button>
          ))}
        </div>
        <div className="tryJump">
          <h2>스테이지 직접 선택</h2>
          <div>
            <select aria-label="스테이지" value={stage} onChange={(e) => move(Number(e.target.value))}>
              {Array.from({ length: routeLength }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} 스테이지
                </option>
              ))}
            </select>
            <select aria-label="단계" value={round} onChange={(e) => step(Number(e.target.value))}>
              {[1, 2, 3, 4].map((i) => (
                <option key={i} value={i}>
                  {i}단계
                </option>
              ))}
            </select>
            <button onClick={() => choose({ stage, round, id: 'jump', expanded: full })}>
              시작 <Badge name="오른쪽" />
            </button>
          </div>
        </div>
      </section>
    </main>
  )
}
