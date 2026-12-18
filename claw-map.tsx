import { wireMapWheel } from './claw-scroll.ts'
import { mountRouteWorld } from './claw-route-world.ts'
import { StoryBook, storyEnabled } from './claw-storybook.tsx'
import { v3 } from './claw-v3.ts'
import { v2 } from './claw-v2.ts'
import { reliefs } from './claw-scenery.ts'
import { useBackLayer } from './claw-back.ts'
import { BackKey, Badge, Item } from './claw-icons.tsx'
import { Face } from './claw-ui.tsx'
import { machine } from './claw-arcade.ts'
import React, { useLayoutEffect, useRef, useState } from 'react'
import {
  mission,
  stageUnlock,
  recruitAt,
  regions,
  cabinetLabel,
  gates,
  upgrades,
  routeLength,
  royalToy,
  royalSkills,
  crowned,
  stations,
  stageNo,
  stageLabel,
  nextPlayLabel,
  names,
  type Journey,
} from './claw-journey.ts'
import { plans } from './claw-forge.ts'
import { chapters } from './claw-nightline.ts'
import type { Preferences } from './claw-settings.tsx'
import { Stage } from './claw-stage.tsx'

// The train moves up the map. Each entrance occupies its own space between
// stops, so neither a sign nor a lock can cover a playable node.
const pitch = 29
const gateHeight = 18
function buildRoute() {
  const shown = regions
  const limit = routeLength
  const height = limit * pitch + shown.length * gateHeight + 3
  const districts = shown.map((region) => {
    const bottom = height - (region.first - 1) * pitch - region.area * gateHeight
    const entrance = bottom - gateHeight
    const top = entrance - (Math.min(limit, region.last) - region.first + 1) * pitch
    return { ...region, bottom, entrance, top: region.last >= limit ? 0 : top }
  })
  const stops = districts.flatMap(({ first, last, area, entrance }) =>
    Array.from({ length: Math.min(last, limit) - first + 1 }, (_, i) => ({
      no: first + i,
      x: 50 + Math.sin(((first + i - 1) * Math.PI) / 3) * 29,
      y: entrance - (i + 0.5) * pitch,
      area,
    })),
  )
  const rails = stops.slice(1).map((n, i) => {
    const p = stops[i]
    return (
      'M' +
      p.x +
      ' ' +
      p.y +
      ' C' +
      p.x +
      ' ' +
      (p.y - 13) +
      ' ' +
      n.x +
      ' ' +
      (n.y + 13) +
      ' ' +
      n.x +
      ' ' +
      n.y
    )
  })
  rails.push(`M50 ${stops[0].y}V${height}`)
  return { height, districts, stops, rails }
}
export function Landmark({ area }: { area: number }) {
  const rows =
    reliefs[
      v3 && area >= 10 ? [33, 36, 37, 32][area - 10] : area * 3 + [0, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2][area]
    ]
  return (
    <svg className="landmark" aria-hidden="true" viewBox="0 0 11 11" shapeRendering="crispEdges">
      {['#161c34', '#5485ab', '#ffbc59', '#fff3bb'].map((color, i) => (
        <path
          key={i}
          fill={color}
          d={rows
            .map((row, y) =>
              [...row]
                .map((pixel, x) => (+pixel === i + 1 ? 'M' + (x + 1) + ' ' + (y + 1) + 'h1v1h-1Z' : ''))
                .join(''),
            )
            .join('')}
        />
      ))}
    </svg>
  )
}
// Keep the baseline independent of the browser's button and line box metrics.
// Use the same 1000-unit Jua coordinate system as reward amounts.
const measured = new Map<string, { width: number; x: number; y: number }>()
let pen: CanvasRenderingContext2D | null = null
function MapInk({ children }: { children: string | number }) {
  const text = String(children)
  if (!v3) return <>{text}</>
  let metrics = measured.get(text)
  if (!metrics && document.fonts?.check?.('400 16px JuaGame', text)) {
    pen ??= document.createElement('canvas').getContext('2d')
    if (pen) {
      pen.font = '400 1000px JuaGame'
      const b = pen.measureText(text)
      const width = b.actualBoundingBoxRight + b.actualBoundingBoxLeft + 60
      metrics = {
        width,
        x: 30 + b.actualBoundingBoxLeft,
        y: 500 + (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 2,
      }
      measured.set(text, metrics)
    }
  }
  const width =
    metrics?.width ??
    [...text].reduce(
      (w, ch) => w + (/[\uac00-\ud7a3]/.test(ch) ? 860 : /[0-9?~]/.test(ch) ? 575 : 310),
      40,
    )
  return (
    <span className="mapInk" style={{ width: width / 1000 + 'em' }}>
      <svg viewBox={'0 0 ' + width + ' 1000'}>
        <text
          x={metrics?.x ?? width / 2}
          textAnchor={metrics ? 'start' : 'middle'}
          y={metrics?.y ?? (/[\uac00-\ud7a3]/.test(text) ? 880 : 860)}
          fill="currentColor"
          style={{ font: '400 1000px JuaGame', letterSpacing: 0 }}
        >
          {text}
        </text>
      </svg>
    </span>
  )
}
// Opposite the rail bend. Keep the plate on the outside of the track even
// when the nominal x coordinate is exactly 50 (the switchback).
function StopScene({
  no,
  y,
  area,
  now,
  secret,
}: {
  no: number
  y: number
  area: number
  now: number
  secret: boolean
}) {
  const t = machine(no, area)
  const pos = (no - 1) % 6
  const left = pos >= 1 && pos <= 3
  const milestone = no % 2 === 0
  const caption =
    pos === 1
      ? '출발 · ' + (no - 1) + '~' + no
      : pos === 3
        ? '중간 보스 · ' + (no - 1) + '-4'
        : '구역 보스 · ' + no + '-4'
  return (
    <div
      className="mapScene scenicStop"
      data-landscape={no}
      data-side={left ? 'left' : 'right'}
      data-state={no === now ? 'current' : no < now ? 'done' : 'ahead'}
      style={
        {
          top: y - 13.6 + 'cqw',
          left: left ? '1%' : '62%',
          '--series': t.shell,
          '--island-x': (((no - 1) % 12) * 100) / 11 + '%',
          '--island-y': (Math.floor((no - 1) / 12) * 100) / 6 + '%',
        } as React.CSSProperties
      }
    >
      <div className="islandModel" role="img" aria-label={t.name + ' 풍경'} />
      {milestone ? (
        <div className="seriesMarker" data-hidden={secret}>
          {secret ? (
            <span className="hiddenKing">
              <MapInk>?</MapInk>
            </span>
          ) : (
            <Face id={royalToy(pos === 3 ? no - 1 : no)} star={false} />
          )}
          <b>
            <MapInk>{caption}</MapInk>
          </b>
        </div>
      ) : (
        <span className="scenicName">
          <MapInk>{t.name}</MapInk>
        </span>
      )}
    </div>
  )
}
export function RouteMap({
  p,
  prefs,
  letter,
  back,
  start,
}: {
  p: Journey
  prefs: Preferences
  letter: boolean
  back: () => void
  start: () => void
}) {
  const now = stageNo(p),
    [selected, select] = useState(now),
    [open, show] = useState(letter)
  useBackLayer(open, () => show(false))
  const active = regions.findIndex((r) => now <= r.last)
  const { height, districts, stops, rails } = React.useMemo(buildRoute, [])
  const hidden = (n: number) => n >= now || !crowned(p, royalToy(n))
  const place = stops[selected - 1].area
  const markerStage = (no: number) => (v3 && no % 6 === 4 ? no - 1 : no)
  const region = districts[place]
  const upgrade = gates.indexOf(selected) - 1
  const index = useRef<HTMLOListElement>(null)
  useLayoutEffect(() => wireMapWheel(index.current!), [])
  useLayoutEffect(() => {
    const list = index.current
    const chip = list?.children[place] as HTMLElement | undefined
    if (!list || !chip) return
    const x = chip.offsetLeft - list.scrollLeft
    if (x < 0 || x + chip.offsetWidth > list.clientWidth)
      list.scrollLeft = chip.offsetLeft + (chip.offsetWidth - list.clientWidth) / 2
  }, [place])
  const preview = (area: number) => (area === active ? now : districts[area].first)
  const centeredArea = useRef(active)
  const port = useRef<HTMLDivElement>(null)
  // Vertical coordinates use container units, while the horizontal extent
  // excludes the web scrollbar. Derive the scroll scale from the atlas itself.
  const scale = useRef(0)
  const unit = (el: HTMLDivElement) =>
    scale.current ||
    (scale.current =
      el.firstElementChild!.getBoundingClientRect().height / height || el.clientWidth / 100)
  const center = (n: number) => {
    const el = port.current
    if (el) el.scrollTop = stops[n - 1].y * unit(el) - el.clientHeight * 0.56
  }
  const [fontsLoaded, fontsReady] = useState(false)
  useLayoutEffect(() => {
    if (!v3 || !document.fonts) return
    let alive = true
    document.fonts.load('400 16px JuaGame', '출발 1').then(() => {
      if (alive) fontsReady(true)
    })
    return () => {
      alive = false
    }
  }, [])
  const jump = (n: number) => {
    centeredArea.current = stops[n - 1].area
    center(n)
    select(n)
  }
  function browse(el: HTMLDivElement) {
    if (!el.clientWidth) return
    const y = (el.scrollTop + el.clientHeight * 0.56) / unit(el)
    const area = districts.find((d) => y >= d.top && y < d.bottom)?.area
    if (area === undefined || centeredArea.current === area) return
    centeredArea.current = area
    // Scrolling changes the preview only. Only a deliberate tab jump recenters the map.
    select(preview(area))
  }
  const currentSelection = useRef(selected)
  currentSelection.current = selected
  useLayoutEffect(() => {
    const el = port.current!
    let width = el.clientWidth
    center(currentSelection.current)
    // Selection and changes to the footer must not pull a stop out from
    // under the finger. Only reframe stops when the map scale changes.
    const setPosition = () => {
      if (width === el.clientWidth) return
      width = el.clientWidth
      scale.current = 0
      center(currentSelection.current)
    }
    const observer = new ResizeObserver(setPosition)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  useLayoutEffect(() => {
    if (!v3 || prefs.flat || open) return
    return mountRouteWorld(port.current!, stops, height, prefs.still)
  }, [prefs.flat, prefs.still, open, stops, height])
  const job = React.useMemo(
    () => (selected === now && now >= 9 ? (mission({ ...p, done: 3, trip: 'road' }).rig?.job ?? -1) : -1),
    [now, selected, p, p.forge.plans],
  )
  const unlocked = place <= active || !!p.loops
  const busy = p.trip === 'tower'
  // Changing the preview must not rebuild every landmark and SVG track.
  const scenery = React.useMemo(
    () => (
      <>
        {districts.map(({ area, top, bottom }) => (
          <div
            className="land"
            key={area}
            data-zone={area}
            aria-hidden="true"
            style={{
              top: top + 'cqw',
              height: bottom - top + 'cqw',
              backgroundPositionX: ([0, 2, 3, 3, 4, 4, 5, 5, 1, 6, 6, 1, 5, 6][area] * 100) / 6 + '%',
              backgroundColor: 'var(--zone)',
              backgroundBlendMode: 'multiply',
            }}
          />
        ))}
        <svg
          aria-hidden="true"
          viewBox={'0 0 100 ' + height}
          className="track"
          preserveAspectRatio="none"
        >
          {v3 && (
            <path
              d={rails.join(' ')}
              transform="translate(0 1.1)"
              fill="none"
              stroke="#03152aba"
              strokeWidth="8"
            />
          )}
          {rails.map((d, i) => (
            <g fill="none" key={i}>
              <path d={d} stroke="#09172b" strokeWidth="6" />
              <path d={d} stroke="#85664f" strokeDasharray="1.4 2" strokeWidth="7.7" />
              <path
                d={d}
                stroke={i === rails.length - 1 || i < now - 1 ? '#79e7ca' : '#90a1b2'}
                strokeWidth="5"
              />
              <path d={d} stroke="#282f40" strokeWidth="3.1" />
            </g>
          ))}
        </svg>
        {districts.map(({ area, entrance, first, last, name, number }) => (
          <div
            key={name}
            className="zoneGate"
            role="heading"
            aria-level={2}
            data-zone={area}
            data-state={area < active ? 'done' : area === active ? 'current' : 'locked'}
            style={{ top: entrance + 'cqw', height: gateHeight + 'cqw' }}
          >
            <div className="zoneBoard">
              <Landmark area={area} />
              <div>
                <small>
                  {number}구역 · 스테이지 {first}–{last}
                </small>
                <b>{name}</b>
              </div>
              <span className="zoneStatus">
                {area < active ? (
                  <>
                    <Badge name="왕관" />
                    <MapInk>통과</MapInk>
                  </>
                ) : area === active ? (
                  <MapInk>진행 중</MapInk>
                ) : (
                  <>
                    <Item tile={51} />
                    <MapInk>잠김</MapInk>
                  </>
                )}
              </span>
            </div>
          </div>
        ))}
        {stops.map(({ no, y, area, x }) => (
          <React.Fragment key={no}>
            {v3 ? (
              <StopScene {...{ no, y, area, now }} secret={hidden(markerStage(no))} />
            ) : (
              (no - districts[area].first) % (v2 ? 2 : 3) === 1 && (
                <div className="mapScene" style={{ top: y - 12 + 'cqw', left: (x >= 50 ? 5 : 71) + '%' }}>
                  <div
                    className="seriesMarker"
                    data-hidden={hidden(markerStage(no))}
                    style={{ '--series': machine(no, area).shell } as React.CSSProperties}
                  >
                    {hidden(markerStage(no)) ? (
                      <span className="hiddenKing">
                        <MapInk>?</MapInk>
                      </span>
                    ) : (
                      <Face id={royalToy(markerStage(no))} star={false} />
                    )}
                    <b>
                      {v2
                        ? no % 6 === 0
                          ? '구역 보스 · ' + no + '-4'
                          : no % 6 === 4
                            ? '중간 보스 · ' + (no - 1) + '-4'
                            : '출발 · ' + (no - 1) + '~' + no
                        : machine(no, area).stop + ' · ' + (no - 1) + '~' + (no + 1)}
                    </b>
                  </div>
                </div>
              )
            )}
          </React.Fragment>
        ))}
      </>
    ),
    [districts, rails, stops, active, now, p, fontsLoaded],
  )
  return (
    <section className="stationPage hub route" aria-label="별밤호 스테이지 맵">
      <header data-zone={place}>
        <BackKey aria-label="로비로 돌아가기" onClick={back} />
        <div className="zoneHeading" aria-live="polite" aria-atomic="true">
          <b>
            {region.number}구역 · {region.name}
          </b>
          <small>
            스테이지 {region.first}–{region.last}
          </small>
        </div>
        <span>{p.loops + 1}회차</span>
      </header>
      <ol ref={index} className="mapIndex" aria-label="구역 이동">
        {districts.map(({ name, number, area: i, first, last }) => (
          <li key={name} data-zone={i}>
            <button
              aria-label={name}
              aria-pressed={i === place}
              aria-current={i === active ? 'location' : undefined}
              aria-description={`스테이지 ${first}–${last} · ${i < active ? '통과' : i === active ? '진행 중' : '잠김'}`}
              onClick={() => {
                show(false)
                jump(preview(i))
              }}
            >
              <Landmark area={i} />
              <MapInk>{number}</MapInk>
            </button>
          </li>
        ))}
      </ol>
      <div className="routeView">
        <div
          className="railPort"
          ref={port}
          tabIndex={0}
          aria-label="스테이지 철길"
          onScroll={(e) => browse(e.currentTarget)}
        >
          <div className="atlas" style={{ height: height + 'cqw' }}>
            {scenery}
            {stops.map(({ no, x, y, area }) => (
              <button
                key={no}
                data-stop={no}
                data-zone={area}
                className="mapStop"
                style={{ left: x + '%', top: y + 'cqw' }}
                disabled={no > now}
                aria-current={no === now ? 'step' : undefined}
                aria-label={
                  stations[area] +
                  ' 스테이지 ' +
                  no +
                  (no < now ? ' 통과' : no === now ? ' 진행 중' : ' 잠김')
                }
                aria-pressed={selected === no}
                onClick={() => {
                  show(false)
                  select(no)
                }}
              >
                <MapInk>{no}</MapInk>
                <small>
                  {no < now ? (
                    <Badge name="왕관" />
                  ) : no === now ? (
                    p.done === 3 ? (
                      <Badge name="왕관" />
                    ) : (
                      <MapInk>{stageLabel(p)}</MapInk>
                    )
                  ) : (
                    <svg viewBox="0 0 20 22" width="100%" height="100%" fill="#e2ecf2">
                      <path
                        d="M3 9V7a7 7 0 1 1 14 0v2h2v12H1V9Zm3 0h8V7a4 4 0 1 0-8 0Z"
                        fillRule="evenodd"
                      />
                    </svg>
                  )}
                </small>
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="mapDock">
        <div className="mapDestination">
          <span className="advanceFace" data-hidden={hidden(selected)} data-earned={!hidden(selected)}>
            {hidden(selected) ? (
              <span className="hiddenKing">
                <MapInk>?</MapInk>
              </span>
            ) : (
              <Face id={royalToy(selected)} star={false} />
            )}
            <Badge name="왕관" />
          </span>
          <div key={selected}>
            <small>
              {machine(selected, place).name} ·{' '}
              {cabinetLabel({ ...p, contract: selected - 1, done: selected === now ? p.done : 0 })} ·{' '}
              {selected === now
                ? p.done === 3
                  ? '진행 중'
                  : stageLabel(p)
                : selected < now
                  ? '통과'
                  : '잠김'}
            </small>
            <h3>
              {selected}-4　
              {hidden(selected) ? '???' : names[royalToy(selected)]}
            </h3>
          </div>
          <button className="mapLetter" onClick={() => show(!open)} disabled={!unlocked}>
            <MapInk>
              {open
                ? '접기'
                : storyEnabled && selected < now
                  ? '장면 보기'
                  : p.letters[place] >= 0
                    ? '편지 보기'
                    : '운행 일지'}
            </MapInk>
          </button>
        </div>
        <p>
          {selected === 1 && p.contract === 0
            ? '뽑기 연습 · 2스테이지부터 카드 선택'
            : hidden(selected) && selected === now
              ? '왕관 인형 구출 후 공개'
              : selected === now && stageUnlock(p.contract + 1)
                ? now + 1 + '-1 · ' + stageUnlock(p.contract + 1)
                : place > active
                  ? region.first - 1 + '-4 완료 시 ' + region.name + ' 개방'
                  : recruitAt(selected)
                    ? '보스 구출 · 펫 획득'
                    : job >= 0
                      ? '도면 의뢰 · ' + plans[job]
                      : !hidden(selected) && !!p.pets[royalToy(selected)]
                        ? '펫 기술 · ' + royalSkills[royalToy(selected)]
                        : upgrade >= 0 && p.loops === 0 && selected >= now
                          ? '진화 · ' + upgrades[upgrade]
                          : selected === now
                            ? p.done === 3
                              ? '왕관 인형 구출 · 카드 ' + p.stageCards.length + '장'
                              : names[royalToy(selected)] + ' · ' + selected + '-4 왕관 구출'
                            : selected < now
                              ? '클리어 완료'
                              : '이전 스테이지 완료 시 해금'}
        </p>
        <button
          className="wide mapPlay"
          onClick={
            selected === now
              ? start
              : () => {
                  show(false)
                  jump(now)
                }
          }
        >
          <MapInk>{selected !== now ? '현재 위치로' : busy ? '타워 이어하기' : nextPlayLabel(p)}</MapInk>
        </button>
      </div>
      {open && storyEnabled ? (
        <StoryBook
          p={p}
          initialArea={letter && p.contract >= 84 && selected === now ? regions.length - 1 : place}
          initialScene={
            letter && p.contract >= 84 && selected === now ? 84 : selected < now ? selected : 0
          }
          close={() => show(false)}
        />
      ) : (
        open && (
          <div className="letterSheet">
            <Stage kind="train" p={p} prefs={prefs} id={p.letters[place]} label="별밤호" />
            <div className="postcard">
              <small>
                운행 일지 {region.number} · {stations[place]}
              </small>
              <h3>{chapters[place][0]}</h3>
              <p>{chapters[place][1]}</p>
              <b>
                {p.letters[place] >= 0 && <Face id={p.letters[place]} star={false} />}
                {p.letters[place] >= 0 ? names[p.letters[place]] + '의 편지' : '편지를 기다리는 중'}
              </b>
              <p>
                {p.letters[place] >= 0
                  ? chapters[place][2]
                  : '이 지역에서 목표 인형을 구하면 편지가 열리고 오락실 수입이 분당 1코인 늘어요.'}
              </p>
            </div>
            <button className="wide" onClick={() => show(false)}>
              맵으로 돌아가기
            </button>
          </div>
        )
      )}
    </section>
  )
}
