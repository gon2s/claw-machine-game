import { v3, version } from './claw-v3.ts'
import { exhibitHint, tactics } from './claw-exhibits.ts'
import { crownFlight, moves, moveTitle, shotOf, shots } from './claw-impulse.ts'
import { PracticeMenu } from './claw-practice.tsx'
import { practiceById, practiceJourney, type Practice } from './claw-catalog.ts'
import { wireMenuScroll } from './claw-scroll.ts'
/* Bonus machines parked.
import { BonusRoom } from './claw-bonus-room.tsx'
import { ticketsLeft, bonusName } from './claw-bonus.ts' */
import { UnlockTip, guidedVisit, anchorTip } from './claw-lessons.tsx'
import { jobs, plans } from './claw-forge.ts'
import { gameBack, useGameBack, useBackLayer, useBrowserBack } from './claw-back.ts'
import { ResultScene, type Haul } from './claw-results.tsx'
import { Crest, Glyph, Money, Mass, WeightIcon } from './claw-ui.tsx'
import { prizes } from './claw-arcade.ts'
import {
  passPreview,
  Tickets,
  CardSlots,
  Stamp,
  spanChange,
  aimSummary,
  AimChart,
} from './claw-tickets.tsx'
import { passes, grades, passGrade } from './claw-nightline.ts'
import { Settings, readPrefs, railway, type Preferences } from './claw-settings.tsx'
import { cabinet } from './claw-space.ts'
import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  openingMove,
  liftReading,
  chargeGrip,
  chargeMeter,
  ultraGain,
  powerBand,
  powerGain,
  Clock,
  moveClaw,
  driveClaw,
  prize,
  STEP,
  W,
  H,
  press,
  release,
  type State,
  type Rig,
} from './claw-engine.ts'
import { Badge, Item } from './claw-icons.tsx'
import { Station, type StationPage } from './claw-station.tsx'
import { BootSplash } from './claw-emblem.tsx'
import { board, Hub, Hand, tabs, Face } from './claw-hub.tsx'
import {
  restore,
  available,
  tabOpen,
  campaignTab,
  canRide,
  campaignProgress as progress,
  latest,
  onceFlags,
  toyName,
  royalToy,
  names,
  act,
  report,
  switchTrip,
  mission,
  settle,
  stations,
  stageLabel,
  remainingLives,
  maxLives,
  stageNo,
  gripUnlock,
  ultraUnlock,
  type Journey,
  trackPlay,
  refreshRewards,
  motorReady,
  crownBoost,
  district,
  type Trip,
} from './claw-journey.ts'
import {
  petAssist,
  petExtra,
  companionEffect,
  royalSkills,
  crowned,
  canAccompany,
} from './claw-journey.ts'
import { crownTiming, freight } from './claw-art.ts'

import {
  scanning,
  lockAxis,
  pairStart,
  specialHint,
  unloading,
  sendCargo,
  inChute,
} from './claw-special.ts'
import { crystalGrab } from './claw-boss.ts'
import { guarded, exposed, snapAge, remainingArmor } from './claw-armor.ts'
import { BossMission, trialHint, WolfGoal } from './claw-boss-ui.tsx'
import {
  v2,
  trials,
  trialStart,
  diversion,
  liftedSupport,
  isGift,
  phaseWin,
  wolf,
  wolfHint,
  gifts,
} from './claw-v2.ts'
const trial = v2 ? trials.find((x) => location.pathname.split('/')[2] === x) : undefined
const launchParams = new URLSearchParams(location.search)
// A shared save link always opens with the intro, including older ?claw&run= links.
const directPlay = launchParams.has('claw') && !launchParams.has('run')
const practiceMode = v2 && launchParams.has('play')
const showFrames = launchParams.has('fps')
const debug = new URLSearchParams(location.search).has('t')
const storeKey = v2
  ? 'claw-rabbit:' + version + ':' + (practiceMode ? 'practice' : (trial ?? 'main')) + ':'
  : 'claw-rabbit:'
const session = (() => {
  const key = storeKey + 'session',
    fallback = Date.now().toString(36)
  try {
    const id = sessionStorage.getItem(key) || fallback
    sessionStorage.setItem(key, id)
    return id
  } catch {
    return fallback
  }
})()
const initialTime = performance.timeOrigin
const records: Record<string, unknown>[] = []
const read = (key: string) => {
  try {
    return localStorage.getItem(storeKey + key)
  } catch {
    return null
  }
}
const save = (key: string, value: string) => {
  try {
    localStorage.setItem(storeKey + key, value)
  } catch {}
}
// Keep the phone pilot URL stable. Bump this revision only for a requested
// restart. An older tab's pagehide save cannot overwrite the new playthrough.
const phonePilotRevision = 6
const stageEightPilot = 'journey:10:revision:6'
const journeyKey = (() => {
  if (v2) return 'journey'
  const requested = new URLSearchParams(location.search).get('run')
  const numbered = (id: string | null) => id !== null && /^[1-9]\d{0,3}$/.test(id)
  const explicit = requested === 'original' || numbered(requested)
  if (explicit && requested) save('activeRun', requested)
  const selected = explicit ? requested : read('activeRun')
  if (selected === '10') return 'journey:10:revision:' + phonePilotRevision
  return numbered(selected) ? 'journey:' + selected : 'journey'
})()
function record(action: string, data: Record<string, unknown> = {}) {
  records.push({ event: action, ms: Math.round(performance.now()), ...data })
  if (records.length > 500) records.shift()
  try {
    sessionStorage.setItem(storeKey + 'log', JSON.stringify(records))
  } catch {}
  if (debug) window.dispatchEvent(new Event('clawlog'))
}

const motifs = {
  roll: [350],
  down: [417, 338, 282],
  coronation: [196, 294, 392, 494, 587, 1175, 1568],
  clamp: [150, 960],
  fall: [660, 980, 1319],
  upgrade: [392, 587, 784, 1175, 1568],
  clear: [523, 659, 784, 1047, 784, 1047, 1319, 1568],
  close: [280, 220],
  lift: [500, 610],
  carry: [660, 780],
  miss: [300, 210],
  defeat: [392, 330, 294, 196, 147],
  drop: [415, 310, 230],
  alarm: [622, 466, 622, 466],
  eliminate: [295, 165, 87],
  escape: [523, 659, 784, 1047],
  select: [730],
  collision: [183, 110],
  tug: [195, 127, 84],
  levitate: [294, 440, 587, 880, 1175],
  slip: [460, 340],
  ready: [392, 523],
  start: [392, 523, 659, 784],
  level: [523, 784, 1047, 1319],
  aligned: [880, 1175],
  jackpot: [523, 659, 784, 1047, 1319, 1568, 2093],
}
let audio: AudioContext | undefined
// Start with the player's accessibility and sound choices, keeping later changes local.
const preference = (key: string) => {
  const value = read(key)
  if (!practiceMode || value !== null) return value
  try {
    return localStorage.getItem('claw-rabbit:' + version + ':main:' + key)
  } catch {
    return null
  }
}
let muted = preference('mute') === '1'
let prefs = readPrefs(preference('prefs'))
let music: ReturnType<typeof railway> | undefined
let effects: GainNode | undefined
function mixAudio() {
  if (!audio) return
  if (!effects) {
    effects = audio.createGain()
    effects.connect(audio.destination)
  }
  effects.gain.setTargetAtTime(
    muted || prefs.effectsOff ? 0 : prefs.effects / 70,
    audio.currentTime,
    0.012,
  )
  if (!muted && prefs.music > 0) music ??= railway(audio)
  if (music) {
    music.gain.gain.setTargetAtTime(muted ? 0 : prefs.music / 180, audio.currentTime, 0.035)
    if (!prefs.music) {
      music.player.stop(audio.currentTime + 0.15)
      music = undefined
    }
  }
}
function unlock() {
  try {
    if (muted) return
    audio ??= new AudioContext()
    mixAudio()
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch {}
}
function play(note: keyof typeof motifs) {
  if (!audio || prefs.effectsOff || !prefs.effects || muted || audio.state !== 'running') return
  const ctx = audio
  const spacing =
    note === 'coronation'
      ? (crownTiming.land * STEP) / 1000 / (motifs.coronation.length - 1)
      : note === 'clamp'
        ? 0.014
        : 0.082
  motifs[note].forEach((freq, i) => {
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      start = ctx.currentTime + i * spacing
    o.type = ['close', 'down', 'clamp', 'lift', 'tug', 'alarm', 'eliminate'].includes(note)
      ? 'triangle'
      : 'sine'
    o.frequency.setValueAtTime(freq, start)
    if (note === 'down' || note === 'clamp' || note === 'tug')
      o.frequency.exponentialRampToValueAtTime(freq * (note === 'clamp' ? 0.16 : 0.73), start + 0.105)
    if (note === 'lift' || note === 'roll')
      o.frequency.exponentialRampToValueAtTime(freq * 1.6, start + 0.07)
    g.gain.setValueAtTime(0.001, start)
    g.gain.exponentialRampToValueAtTime(0.08, start + 0.012)
    g.gain.exponentialRampToValueAtTime(0.001, start + 0.175)
    o.connect(g).connect(effects!)
    o.start(start)
    o.stop(start + 0.18)
  })
}
function Icon({ name }: { name: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      fill="currentColor"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="2"
    >
      {name === 'sound' || name === 'mute' ? (
        <>
          <path d="M4 12h5l7-6v20l-7-6H4z" />
          <path
            d={name === 'mute' ? 'M21 12l7 8m0-8l-7 8' : 'M20 10Q26 16 20 22 M24 6Q34 16 24 26'}
            fill="none"
            strokeWidth="3"
          />
        </>
      ) : name === 'pause' ? (
        <path d="M8 7h5v18H8zm11 0h5v18h-5z" />
      ) : name === 'play' ? (
        <path d="M10 6v20l15-10z" />
      ) : name === 'close' ? (
        <path d="M8 8l16 16M8 24L24 8" strokeWidth="4" />
      ) : name === 'star' ? (
        <path
          d="M16 2L21 11L31 13L23 20L25 30L16 25L7 30L9 20L1 13L11 11Z"
          fill="#ffcc49"
          stroke="#a15b33"
        />
      ) : name === 'hold' ? (
        <>
          <path
            d="M10 19V9a2.4 2.4 0 015 0v6-2a2 2 0 014.5 0v2a2 2 0 014.5 0v2a2 2 0 014 0v5l-3 7H13L5 20q-1-4 3-3Z"
            fill="white"
          />
          <path d="M4 12A9 9 0 0 1 21 8" fill="none" />
        </>
      ) : (
        <path d="M6 11A11 11 0 1 1 6 21M5 4v9h9" fill="none" strokeWidth="3.6" />
      )}
    </svg>
  )
}
function Log() {
  const [, refresh] = useState(0)
  const [copied, copy] = useState(false)
  useEffect(() => {
    const listener = () => {
      copy(false)
      refresh((n) => n + 1)
    }
    window.addEventListener('clawlog', listener)
    return () => window.removeEventListener('clawlog', listener)
  }, [])
  const first = (event: string) => records.find((r) => r.event === event)
  const latency = Number(first('press')?.ms) - Number(first('ready')?.ms)
  const count = (event: string) => records.filter((r) => r.event === event).length
  const started = records.filter(
    (r) => r.event === 'press' && Number(r.round) > 1 && r.attempt === 1,
  ).length
  return (
    <details id="log">
      <summary>기록 {records.length}</summary>
      <div>첫 입력 {isFinite(latency) ? (latency / 1000).toFixed(2) + '초' : '대기 중'}</div>
      <div>
        재도전 {count('retry')}회 · 다음 판 조작 {started}회
      </div>
      <div>강화 카드 선택 {count('pass')}회</div>
      <button
        onClick={async () => {
          const data = JSON.stringify(records, null, 2)
          try {
            await navigator.clipboard.writeText(data)
            copy(true)
          } catch {
            const el = document.querySelector<HTMLTextAreaElement>('#log textarea')!
            el.focus()
            el.select()
            copy(document.execCommand?.('copy') ?? false)
          }
        }}
      >
        {copied ? '복사됨' : '기록 복사'}
      </button>
      <textarea readOnly value={JSON.stringify(records)} aria-label="플레이 기록" />
      {records
        .slice(-11)
        .reverse()
        .map((r, i) => (
          <div key={i}>
            {String(r.ms)}ms · {String(r.round ?? '-')}판 · {String(r.event)} {String(r.outcome ?? '')}
          </div>
        ))}
    </details>
  )
}
type Screen = StationPage | 'bonus' | 'splash' | 'settings' | 'game' | 'pause' | 'hub' | 'cards' | 'draft'
const directions = [
  { code: 'ArrowUp', key: 'up', x: 0, z: -1, name: '안쪽' },
  { code: 'ArrowLeft', key: 'left', x: -1, z: 0, name: '왼쪽' },
  { code: 'ArrowDown', key: 'down', x: 0, z: 1, name: '앞쪽' },
  { code: 'ArrowRight', key: 'right', x: 1, z: 0, name: '오른쪽' },
]
type Direction = (typeof directions)[number]
const tips = {
  view: '위에서 보기로 앞뒤 확인',
  up: '길게 눌러 가로선을 인형에 맞춰요',
  down: '길게 눌러 가로선을 인형에 맞춰요',
  left: '정면에서 세로선을 왼쪽으로',
  right: '정면에서 세로선을 오른쪽으로',
  grab: '뽑기를 눌러 집게를 내려요',
  next: '눌러서 강화 카드를 받아요',
}
type Cue = keyof typeof tips
function CoachTip({
  cue,
  coachDetail,
  instruction,
}: {
  cue: Cue
  coachDetail?: string
  instruction?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    const tip = ref.current!,
      root = tip.parentElement!
    const anchor = root.querySelector<HTMLElement>('[aria-describedby="coachTip"]')!
    if (anchor) return anchorTip(root, anchor, tip)
  }, [cue, coachDetail, instruction])
  return (
    <>
      <div className="coachShade" />
      <div id="coachTip" ref={ref} role="tooltip" aria-live="polite">
        {coachDetail && <small>{coachDetail}</small>}
        {instruction || tips[cue]}
      </div>
    </>
  )
}
function LoadSymbol({ help = false }: { help?: boolean }) {
  return (
    <svg
      className={help ? 'loadQuestion' : 'loadWarning'}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
    >
      {help ? (
        <path
          d="M7 9A5 4.5 0 0 1 17 9C17 12.1 12 11.8 12 14.5"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
          strokeLinecap="round"
        />
      ) : (
        <rect x="10" y="3" width="4" height="12" rx="2" />
      )}
      <circle cx="12" cy="19" r="2" />
    </svg>
  )
}
function TargetTag({ rig }: { rig: Rig }) {
  if (rig.event?.special === 'pair') return null
  const topCarton = (rig.reinforcement || rig.slick) && rig.cover !== undefined
  const slot =
    rig.event?.trial?.carrier ??
    (topCarton ? rig.cover : undefined) ??
    rig.bossIndex ??
    rig.target ??
    (rig.order ? rig.bonus : rig.giant)
  if (slot === undefined) return null
  const jumbo = slot === rig.giant && rig.order !== 'species'
  const royal = slot === rig.bossIndex && !rig.event?.shadows?.length
  const id = rig.toys[slot]
  const weight = rig.order === 'species' ? undefined : rig.weights?.[slot]
  const load = weight ? liftReading(rig, slot) : undefined
  const blocked = !!load?.needed
  const over = !!load && load.gap > 0
  const boxed = rig.order !== 'species' && !!rig.boxed?.[slot]
  return (
    <div
      className="targetTag"
      data-hostile={!!rig.reinforcement}
      data-royal={royal}
      data-blocked={blocked}
      data-over={over}
      data-slot={slot}
      role="img"
      aria-label={[
        rig.reinforcement
          ? '보스의 지원군 제거'
          : rig.order === 'species'
            ? '같은 종류'
            : rig.order === 'exact'
              ? '지정 목표'
              : '목표',
        royal ? '왕관' : '',
        rig.covers?.length ? '위에 ' + rig.covers.length + '개' : '',
        jumbo ? '점보' : '',
        toyName(id, rig.forms?.[slot]),
        boxed ? '상자' : '',
        weight ? weight + 'g' : '',
        blocked ? '들기 불가' : over ? '하중 초과' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {royal && (
        <svg className="royalWings" viewBox="0 0 280 44" aria-hidden="true">
          <path
            fill="#ffc54c"
            stroke="#4e1730"
            strokeWidth="3"
            d="M48 9L2 2l9 12 14 4-13 1 13 11 19 4h192l19-4 13-11-13-1 14-4 9-12-46 7Z"
          />
          <path fill="#fff0a6" d="M13 7l26 4 3 7-23-7zm254 0-26 4-3 7 23-7z" />
        </svg>
      )}
      <div className="targetPortrait" data-boxed={boxed}>
        {<Face id={id} form={rig.forms?.[slot]} star={false} />}
        {royal && <Badge name="왕관" />}
      </div>
      <small>
        {rig.reinforcement ? (
          '!'
        ) : topCarton ? (
          boxed ? (
            '위 상자'
          ) : (
            '위 인형'
          )
        ) : rig.covers?.length ? (
          <>
            {'위에 ' + rig.covers.length + '개'}
            {blocked && (
              <>
                <br />
                들기 불가
              </>
            )}
          </>
        ) : blocked ? (
          '들기 불가'
        ) : rig.order === 'species' ? (
          '같은 종류'
        ) : rig.order === 'exact' ? (
          '지정'
        ) : (
          '목표'
        )}
      </small>
      <b>
        {rig.reinforcement ? '보스의 지원군' : (jumbo ? '점보 ' : '') + toyName(id, rig.forms?.[slot])}
      </b>
      {weight && (
        <strong>
          {over ? (
            <span className="loadBang" aria-hidden="true">
              <LoadSymbol />
            </span>
          ) : (
            <WeightIcon />
          )}
          <Mass value={weight} />
        </strong>
      )}
    </div>
  )
}
function Lives({ left, max }: { left: number; max: number }) {
  return (
    <span className="tries" data-total={max} aria-label={'남은 하트 ' + left + '개 / ' + max + '개'}>
      <span className="reader">하트 {left}개</span>
      {max > 6 ? (
        <>
          <Item tile={39} data-full={left > 0} />
          <b>
            {left} / {max}
          </b>
        </>
      ) : (
        Array.from({ length: max }, (_, i) => <Item tile={39} key={i} data-full={i < left} />)
      )}
    </span>
  )
}
function LoadMeter({ s, index, help }: { s: State; index: number; help?: () => void }) {
  const rig = s.rig!
  const hidden = rig.event?.exhibit?.mimic !== undefined && !s.latched && !s.releasedAtExit
  if (hidden) index = rig.bonus!
  const { limit, mass, gap, needed, bonus } = liftReading(
    rig,
    index,
    s.phase === 'roll' || s.hit.kind === 'deep',
  )
  const label =
    mass === undefined
      ? '인형 위로 이동'
      : gap > 0
        ? gap + 'g 초과'
        : gap < 0
          ? -gap + 'g 여유'
          : '한도 도달'
  const ratio = Math.min(1, (0.8 * (mass ?? 0)) / limit)
  return (
    <button
      className="weightGauge"
      type="button"
      data-load={mass === undefined ? 'empty' : needed ? 'blocked' : gap > 0 ? 'over' : 'safe'}
      onClick={help}
      disabled={!help}
      aria-label={
        (mass === undefined
          ? '인형 미선택'
          : toyName(rig.toys[index], rig.forms?.[index]) + ' ' + mass + 'g') +
        ' · 집게 하중 ' +
        limit +
        'g · ' +
        label +
        (needed ? ' · 들기 불가' : '') +
        (help ? ' · 하중 설명 보기' : '')
      }
    >
      <span className="weighedToy" data-boxed={!!rig.boxed?.[index]}>
        {mass !== undefined ? (
          <Face id={rig.toys[index]} form={rig.forms?.[index]} star={false} />
        ) : (
          <WeightIcon />
        )}
      </span>
      <span className="scaleReading">
        <small>{hidden ? '목표' : rig.boxed?.[index] ? '상자' : '인형'} 무게</small>
        {mass === undefined ? (
          <b className="grams">
            --<sup>g</sup>
          </b>
        ) : (
          <Mass value={mass} />
        )}
      </span>
      <span className="gaugeBody">
        <em key={label}>
          {gap > 0 && (
            <i aria-hidden="true">
              <LoadSymbol />
            </i>
          )}
          {label}
        </em>
        {needed ? (
          <strong>들기 불가</strong>
        ) : (
          <span className="loadTrack" aria-hidden="true">
            <i style={{ transform: 'scaleX(' + ratio + ')' }} />
          </span>
        )}
      </span>
      <span className="scaleReading maxReading">
        <small>
          <Item tile={21} />
          {bonus ? '상승 한도' : '집게 한도'}
        </small>
        <Mass value={limit} />
      </span>
      {help && <LoadSymbol help />}
    </button>
  )
}
function needsGripPractice(p: Journey) {
  return (
    p.trip === 'road' &&
    !p.done &&
    ((!p.gripTrained && p.contract === gripUnlock - 1) ||
      (!p.ultraTrained && p.contract === ultraUnlock - 1))
  )
}
function App({ demo, leave }: { demo?: Practice; leave?: () => void }) {
  useEffect(wireMenuScroll, [])
  const frameMeter = useRef<HTMLOutputElement>(null)
  const world = useRef<HTMLCanvasElement>(null)
  const game = useRef<HTMLCanvasElement>(null),
    main = useRef<HTMLButtonElement>(null)

  const [p] = useState(() => {
    if (demo) return practiceJourney(demo)
    const saved = read(journeyKey)
    const state = restore(saved)
    if (trial && saved === null) trialStart(state, trial)
    if (journeyKey === stageEightPilot && saved === null) {
      Object.assign(state, {
        road: 28,
        contract: 7,
        coached: true,
        motor: 4,
        levels: [1, 1, 0],
        equipment: 0,
        coins: 180,
        parts: 36,
        boarded: 28,
        crowns: 127,
        tips: ['magnet', 'motor', 'pets', 'cards', 'stack', 'crown'],
      })
      for (let i = 0; i < 7; i++) {
        state.crew[i] = 4
        state.royalBook[i] = true
      }
      state.pets[0] = 1
    }
    // Keep old tower progress but resume the campaign while the challenges tab is hidden.
    if (['test', 'visit', 'tower'].includes(state.trip)) state.trip = 'road'
    if (directPlay) {
      if (new URLSearchParams(location.search).has('guide')) state.coached = false
      state.direct = true
      state.trip = 'road'
    }
    // Replaying the camera guide must not bypass a required charge lesson.
    if (needsGripPractice(state)) state.coached = true
    return state
  })
  const [boarding, showBoarding] = useState(false)
  const boardingRef = useRef(boarding)
  boardingRef.current = boarding
  useBackLayer(boarding, () => showBoarding(false))
  const [tab, setTab] = useState(demo?.tab ?? 0)
  const [hubEntry, setHubEntry] = useState<{ slot?: number }>({})
  const [haul, setHaul] = useState<Haul | null>(null)
  const beatRef = useRef<'catch' | 'pet' | 'clear'>('catch')
  const [beat, changeBeat] = useState<'catch' | 'pet' | 'clear'>('catch')
  function showBeat(scene: 'catch' | 'pet' | 'clear') {
    beatRef.current = scene
    changeBeat(scene)
  }
  const [summary, announce] = useState<string[]>([])
  const [failed, storageError] = useState(false)
  const [, redraw] = useState(0)
  const lastInput = useRef(-1)
  // Keep this attempt's HUD across report(), which may already reset the next step.
  const heartHud = useRef({ left: remainingLives(p), max: maxLives(p), refund: false, pending: false })
  const roundLabel = useRef(stageLabel(p))
  const announcedStage = useRef(-1)
  const showcase = !!demo && demo.tab === undefined && demo.id !== 'jump'
  const loadRound = () => mission(p, showcase)
  const [view, update] = useState(loadRound)
  const enter = (screen: Screen) => {
    const destination = screen === 'title' && p.started ? 'lobby' : screen
    mode.current = destination
    show(destination)
  }
  function persist(refresh = true) {
    try {
      if (!demo) localStorage.setItem(storeKey + journeyKey, JSON.stringify(p))
    } catch {
      storageError(true)
    }
    if (refresh) redraw((n) => n + 1)
  }
  const startPage: Screen = demo?.tab !== undefined ? 'hub' : demo || directPlay ? 'game' : 'splash'
  const [screen, show] = useState<Screen>(startPage)
  const mode = useRef<Screen>(startPage)
  const previous = useRef<StationPage>('lobby')
  const steer = useRef(new Map<number | string, { dir: Direction; start: number }>())
  const [weighed, setWeighed] = useState(-1)
  const weighedRef = useRef(-1)
  const [pauseReason, setPauseReason] = useState('')
  const signal = useRef<boolean | number>(false)
  const unloadTrack = useRef<HTMLDivElement>(null)
  const aimStatus = useRef<HTMLDivElement>(null)
  const overhead = useRef(false)
  const [topView, setTopView] = useState(false)
  const [cue, setCue] = useState<Cue>('view')
  const lesson = useRef<Cue>('view')
  const acquired = useRef<{ id: number; effect: string } | null>(null)
  const lastRedraw = useRef(-Infinity)
  const rewardLesson = useRef(false)
  const petReward = useRef(false)
  const [practice, setPractice] = useState<'idle' | 'hold' | 'release' | 'retry' | 'done'>('idle')
  useEffect(() => {
    if (practice !== 'done') return
    const id = window.setTimeout(() => setPractice('idle'), 1800)
    return () => window.clearTimeout(id)
  }, [practice])
  function gripPractice() {
    return needsGripPractice(p)
  }
  function teachStep(next: Cue) {
    if (lesson.current === next) return
    stopMove()
    lesson.current = next
    setCue(next)
    if (next === 'grab') play('aligned')
  }
  function coaching() {
    return p.trip === 'road' && !p.coached
  }
  function setDepthView(show: boolean) {
    overhead.current = show
    setTopView(show)
  }
  function guideAxis(s: State) {
    const r = s.rig
    if (!coaching() || r?.bonus === undefined || (!overhead.current && lesson.current === 'view')) return
    const target = prize(r, s.ticks, r.bonus)
    const x = target.x - s.cx,
      z = target.z - s.cz
    if (Math.abs(z) <= 5 && overhead.current) setDepthView(false)
    teachStep(
      Math.abs(z) > 5 ? (z < 0 ? 'up' : 'down') : Math.abs(x) > 5 ? (x < 0 ? 'left' : 'right') : 'grab',
    )
  }
  function changeView() {
    if (clock.current.rig?.event?.special === 'rail') return
    if (
      mode.current !== 'game' ||
      clock.current.phase !== 'roll' ||
      gripPractice() ||
      (coaching() && lesson.current !== 'view')
    )
      return
    unlock()
    play('select')
    stopMove()
    setDepthView(!overhead.current)
    guideAxis(clock.current)
  }
  const charge = useRef<{ key: string | number; start: number } | null>(null)
  const meter = useRef<HTMLDivElement>(null)
  function grippingBoss() {
    return (
      !!charge.current &&
      clock.current.phase === 'roll' &&
      !!clock.current.rig?.slick &&
      clock.current.rig.bossIndex !== undefined
    )
  }
  function cancelCharge() {
    if (grippingBoss()) clock.hold(performance.now())
    charge.current = null
    if (gripPractice()) setPractice('idle')
    if (meter.current) {
      meter.current.hidden = true
      delete meter.current.dataset.practice
    }
  }
  function stopMove() {
    cancelCharge()
    steer.current.clear()
  }
  function navigate(page: StationPage) {
    if (leave && page === 'lobby') {
      stopMove()
      leave()
      return
    }
    if (page === 'guide') previous.current = mode.current === 'title' ? 'title' : 'lobby'
    unlock()
    const starting = mode.current === 'title' && page === 'lobby'
    if (starting) p.started = true
    play(starting ? 'start' : 'select')
    stopMove()
    lastInput.current = -1
    settle(p)
    persist(false)
    enter(page)
    record('screen', { page })
  }
  /* function bonusReady() {
    return p.trip === 'road' && p.done === 0 && p.contract % 3 === 2 && ticketsLeft(p) > 0
  }
  function openBonus() {
    if (p.trip !== 'road' || !ticketsLeft(p)) return
    stopMove()
    unlock()
    play('start')
    enter('bonus')
  }
  */
  function openHub(i: number, slot?: number) {
    if (!campaignTab(i) || !tabOpen(p, i)) return
    unlock()
    play('select')
    settle(p)
    const visit = guidedVisit(p)
    setHubEntry({ slot: slot ?? (visit?.tab === i ? visit.slot : undefined) })
    setTab(i)
    enter('hub')
    log('hub', { tab: tabs[i] })
  }
  function roundStart() {
    const s = loadRound()
    return press(s)
  }
  function launchRound(now = performance.now()) {
    stopMove()
    if (p.trip === 'road' && !remainingLives(p)) {
      if (demo && showcase) Object.assign(p, practiceJourney(demo))
      else act(p, 'restart')
      announcedStage.current = -1
      persist(false)
    }
    if (p.trip === 'road' && p.offers.length) {
      enter('draft')
      return
    }
    setDepthView(false)
    teachStep('view')
    rewardLesson.current = false
    acquired.current = null
    heartHud.current = {
      left: remainingLives(p),
      max: maxLives(p),
      refund: false,
      pending: false,
    }
    clock.speed = 1
    roundLabel.current = stageLabel(p)
    const freshEntry = !p.uncovered && announcedStage.current !== p.contract
    const start = roundStart()
    if (start.rig?.bossIndex !== undefined) {
      announcedStage.current = p.contract
      const previous = clock.current
      const seal = previous.rig?.event?.trial
      const next = start.rig.event?.trial
      if (
        previous.phase === 'result' &&
        previous.outcome === 'escape' &&
        seal &&
        crystalGrab(previous) &&
        next &&
        next.checkpoint === seal.checkpoint + 1 &&
        start.rig.event?.stage === previous.rig?.event?.stage
      ) {
        start.brokeWard = true
        start.crownIntro = next.carrier === undefined
        play(start.crownIntro ? 'coronation' : 'upgrade')
      } else if (freshEntry) {
        start.crownIntro = true
        play('coronation')
      }
    }
    if (start.rig?.reinforcement && !start.rig.resumed) play('alarm')
    clock.set(start, now)
  }
  function setGame(trip: Trip, code = '') {
    if (!switchTrip(p, trip, code)) return
    if (trip === 'road' && mode.current === 'hub') {
      navigate('lobby')
      return
    }
    unlock()
    play('select')
    round.current++
    tries.current = 0
    enter('game')
    launchRound()
    persist()
  }
  function visitNewRoom() {
    const visit = guidedVisit(p)
    if (!visit) return false
    openHub(visit.tab, visit.slot)
    return true
  }
  function playGame(teach = false) {
    if (!p.started) {
      p.started = true
      persist(false)
    }
    unlock()
    if (p.trip === 'tower') {
      if (p.cards.length) {
        enter('cards')
        return
      }
    } else {
      if (p.trip !== 'road') switchTrip(p, 'road')
      if (visitNewRoom()) return
      if (teach && !needsGripPractice(p)) p.coached = false
    }
    enter('game')
    launchRound()
    persist()
    log('start_mode', { trip: p.trip })
  }
  function claim(i: number) {
    if (mode.current !== 'draft') return
    const before = loadRound()
    const preview = passPreview(i, p, before)
    if (!act(p, 'pass', i)) return
    unlock()
    if (p.done !== 3) play('level')
    if (p.offers.length) {
      persist()
      return
    }
    log('pass', { i, road: p.road })
    round.current++
    tries.current = 0
    enter('game')
    launchRound()
    if (i === 4) clock.current.cleanup = before.balls
    const count = before.balls?.length ?? 0
    const effects: Record<number, string> = {
      0: '조준 +18mm · 옆 미끄럼 방지',
      2: '단계 완료 시 코인 +20개',
      3: '단계 완료 시 부품 +3개',
      4: count ? '방해 공 ' + count + '개 제거!' : '방해 공 차단!',
      5: '목표 인형 한 개로 별 +2',
      6: '하중 ' + preview + ' · 하트 +1',
      9: spanChange(clock.current.rig!),
      12: v3 && preview.endsWith('초') ? '공격 예고 ' + preview : preview,
      10: '하중 ' + preview,
      13: '하중 ' + preview,
    }
    acquired.current = { id: i, effect: effects[i] ?? preview }
    persist()
  }
  function choose(i: number) {
    if (mode.current === 'cards' && act(p, 'card', i)) {
      unlock()
      play('level')
      enter('game')
      more()
      persist()
    }
  }
  function markInput() {
    const now = performance.now()
    lastInput.current = now
    if (p.stats.firstPress < 0) p.stats.firstPress = now
  }
  function position(x: number, z: number) {
    const v = clock.current
    if (mode.current !== 'game' || v.phase !== 'roll' || !v.rig?.toys.length) return
    markInput()
    if (!p.coached && p.trip === 'road' && v.rig.bonus !== undefined) {
      const target = prize(v.rig, v.ticks, v.rig.bonus)
      const dx = target.x - v.cx,
        dz = target.z - v.cz
      if (dx * x > 0 && Math.abs(dx) <= Math.abs(x) + 5) {
        x = dx
        stopMove()
      }
      if (dz * z > 0 && Math.abs(dz) <= Math.abs(z) + 5) {
        z = dz
        stopMove()
      }
    }
    if (x && overhead.current) setDepthView(false)
    if (coaching()) moveClaw(v, x, z)
    else driveClaw(v, x, z)
    guideAxis(v)
  }
  function drive(dir: Direction, id?: number | string) {
    if (clock.current.phase !== 'roll' || mode.current !== 'game') return
    if (gripPractice() || (coaching() && lesson.current !== dir.key)) return
    if (clock.current.rig?.event?.special === 'rail') return
    // A thumb still holding depth must not move the parked rail
    // while the other thumb is already steering across the cabinet.
    if (dir.x && overhead.current) stopMove()
    if (id !== undefined) steer.current.set(id, { dir, start: performance.now() })
    position((dir.x * 18 * prefs.speed) / 100, (dir.z * 18 * prefs.speed) / 100)
  }
  function canCharge() {
    if (scanning(clock.current)) return false
    return (
      p.trip === 'road' &&
      (p.contract >= gripUnlock - 1 || p.priorGrip) &&
      !coaching() &&
      !overhead.current
    )
  }
  function beginCharge(key: string | number) {
    if (
      openingMove(clock.current) ||
      !canCharge() ||
      charge.current ||
      mode.current !== 'game' ||
      clock.current.phase !== 'roll'
    )
      return
    unlock()
    markInput()
    charge.current = { key, start: performance.now() }
    if (grippingBoss()) steer.current.clear()
    if (gripPractice()) setPractice('hold')
  }
  function finishCharge(key: string | number) {
    if (charge.current?.key !== key) return
    const elapsed = performance.now() - charge.current.start
    cancelCharge()
    if (gripPractice()) {
      const advanced = !!clock.current.rig?.ultraReady
      const band = chargeMeter(elapsed, advanced)
      if (advanced ? !band.ultra : !band.gold) {
        setPractice('retry')
        return
      }
      if (advanced) p.ultraTrained = true
      else p.gripTrained = true
      play('upgrade')
      setPractice('done')
      persist()
      return
    }
    if (canCharge()) drop(elapsed)
  }
  function pinRail(reset = false) {
    const s = clock.current
    if (mode.current !== 'game' || s.phase !== 'roll' || s.rig?.event?.special !== 'rail') return
    if (reset) {
      s.axis = 0
      s.scanStart = s.ticks
      s.cz = -48
    } else lockAxis(s)
    setDepthView(s.axis === 1)
    unlock()
    markInput()
    play('aligned')
    update({ ...s })
  }
  function unload() {
    if (mode.current === 'game' && sendCargo(clock.current)) {
      play('clamp')
      update({ ...clock.current })
    }
  }
  function drop(elapsed = 0) {
    if (scanning(clock.current)) {
      pinRail()
      return
    }
    if (openingMove(clock.current) || gripPractice() || (coaching() && lesson.current !== 'grab')) return
    const before = clock.current
    if (mode.current !== 'game' || before.phase !== 'roll' || !before.rig?.toys.length) return
    if (overhead.current) {
      changeView()
      return
    }
    unlock()
    stopMove()
    markInput()
    const now = performance.now()
    clock.advance(now)
    if (p.trip === 'road') {
      if (!act(p, 'drop')) return
      heartHud.current.pending = true
      persist(false)
    }
    setDepthView(false)
    const charged = canCharge() ? chargeGrip(clock.current, elapsed) : clock.current
    const s = release(charged)
    if (s.powered) play('upgrade')
    tries.current++
    log('press', { cx: s.cx, cz: s.cz, pick: s.pick, blocked: s.jam })
    clock.set(s, now)
    log('release', { ticks: s.ticks, depth: s.hit.depth })
  }
  function toggleSound() {
    muted = !muted
    mixAudio()
    mute(muted)
    save('mute', muted ? '1' : '0')
    if (!muted) {
      unlock()
      play('select')
    } else if (audio) void audio.suspend().catch(() => {})
  }
  const [quiet, mute] = useState(muted)
  const fromSettings = useRef<Screen>('title')
  function openSettings() {
    fromSettings.current = mode.current
    unlock()
    play('select')
    enter('settings')
  }
  function setPrefs(changes: Partial<Preferences>) {
    prefs = { ...prefs, ...changes }
    try {
      localStorage.setItem(storeKey + 'prefs', JSON.stringify(prefs))
    } catch {
      storageError(true)
    }
    unlock()
    redraw((n) => n + 1)
  }
  const [clock] = useState(() => new Clock())
  const tries = useRef(0),
    round = useRef(1)
  const win = view.phase === 'result' && view.outcome === 'escape'
  const inGame = screen === 'game'
  const log = (action: string, data = {}) =>
    record(action, { stage: clock.current.i + 1, round: round.current, attempt: tries.current, ...data })
  clock.onImpact =
    prefs.still || matchMedia('(prefers-reduced-motion: reduce)').matches
      ? undefined
      : () => play('clamp')
  clock.onChange = (s) => {
    update(s)
    if (s.phase === 'roll' && s.rig?.reinforcement && !s.rig.resumed && s.ticks === 39) play('collision')
    if (s.decoyPop && s.phase === 'fall' && s.t === 0) play('eliminate')
    if (s.pull?.age === snapAge && s.pull.damage) play(s.pull.broken ? 'collision' : 'tug')
    if (s.phase === 'roll' && s.strike && s.strike.since === s.ticks) {
      if ((s.strike.lean || s.strike.action) && s.strike.kind !== 'warn') play('tug')
      if (s.strike.kind === 'hit') {
        stopMove()
        play('collision')
      } else if (s.strike.kind === 'warn') play(s.strike.action === 'alien' ? 'levitate' : 'ready')
    }
    if (
      s.phase === 'fall' &&
      s.outcome === 'drop' &&
      s.rig?.event?.exhibit?.item.id === 'slime' &&
      s.pick === s.rig.bonus &&
      !s.releasedAtExit &&
      !prefs.still
    )
      clock.setSpeed(0.65)
    if (s.phase === 'down') {
      clock.speed = 1.4
      setPractice('idle')
    }
    if (s.phase === 'result') {
      showBeat('catch')
      log('result', { reason: s.failure, outcome: s.outcome, kind: s.hit.kind, depth: s.hit.depth })
      play(
        liftedSupport(s) && s.outcome === 'escape'
          ? 'eliminate'
          : s.outcome === 'escape' &&
              p.trip === 'road' &&
              s.rig?.bonus === s.pick &&
              !p.fever &&
              p.stars + (p.stageCards.includes(5) ? 2 : 1) >= 3
            ? 'jackpot'
            : s.outcome === 'escape' &&
                p.trip === 'road' &&
                progress({ ...p, road: p.road + 1 }).level !== progress(p).level
              ? 'level'
              : s.outcome !== 'escape' &&
                  s.progress !== undefined &&
                  s.progress > (s.rig?.event?.exhibit?.progress ?? 0)
                ? 'upgrade'
                : s.pull?.damage
                  ? 'upgrade'
                  : s.outcome!,
      )
      {
        const visiting = p.trip === 'visit',
          visitor = p.visitor
        settle(p)
        const oldLevel = progress(p).level
        const tutorial = p.trip === 'road' && !p.coached && s.rig?.toys.length
        const rush = p.fever
        const beforeCoins = p.coins,
          beforeParts = p.parts
        const id = s.rig?.toys[s.pick]
        const form = s.rig?.forms?.[s.pick] ?? 0
        const first = id !== undefined && (p.crew[id] === 0 || !(p.formBook[id] & (1 << form)))
        const onRoute =
          (p.trip === 'road' || p.trip === 'tower') &&
          id !== undefined &&
          !liftedSupport(s) &&
          s.outcome === 'escape'

        const beforePet = id === undefined ? 0 : p.pets[id]
        const beforeRedraws = p.redraws
        const stageUses = p.stageUses
        const demoHand =
          journeyKey === stageEightPilot && p.trip === 'road' && p.road === 28 && p.contract === 7
        const mail = p.letters.filter((id) => id >= 0).length
        const extras = report(p, s)
        if (demoHand && p.road === 29 && p.offers.length === 3) p.offers = [9, 1, 11]
        const newPet = id !== undefined && !beforePet && !!p.pets[id]
        petReward.current = !!(
          p.trip === 'road' &&
          onRoute &&
          p.crew[id] &&
          canAccompany(p, id) &&
          available(p, 'buddy') &&
          p.pets[id] > beforePet
        )
        if (
          (s.rig?.event?.rewind && !s.pull?.damage && s.outcome !== 'escape') ||
          (p.trip === 'road' && p.stageUses & ~stageUses & onceFlags.refund)
        )
          heartHud.current.refund = true
        rewardLesson.current = p.openingChoice && p.offers.length > 0
        setHaul(
          onRoute
            ? {
                redraws: p.redraws - beforeRedraws,
                pet: petReward.current,
                newPet,
                coins: p.coins - beforeCoins,
                parts: p.parts - beforeParts,
                first,
                letter: v3 && !practiceMode && p.letters.filter((id) => id >= 0).length > mail,
                marked: s.rig!.bonus === s.pick,
                doubled: !!rush && p.fever < rush,
              }
            : null,
        )
        if (tutorial)
          log('tutorial_result', {
            outcome: s.outcome,
            marked: s.pick === s.rig?.bonus,
            activeMs: Math.round(p.stats.ms),
          })
        if (!rush && p.fever) log('gold_rush', { road: p.road, activeMs: Math.round(p.stats.ms) })
        const rank = progress(p)
        if (oldLevel !== rank.level) {
          record('level', { level: rank.level, msPlayed: p.stats.ms })
        }
        if (visiting)
          void board({ action: 'play', code: visitor, ticks: s.ticks, x: s.pivot, z: s.originZ }).catch(
            () => {
              if (clock.current === s) announce((lines) => [...lines, '개인 기록만 저장됨'])
            },
          )

        announce(extras)
        persist()
      }
    } else if (s.phase === 'roll' && s.rig?.toys.length) return
    else if (s.phase === 'close' && s.jam) play('collision')
    else if (s.phase === 'fall' && liftedSupport(s) && s.releasedAtExit) play('tug')
    else if (s.phase === 'fall' && s.outcome === 'drop' && s.rig?.toys.length) play('slip')
    else if (s.phase === 'lift' && s.hit.kind === 'miss') return
    else if (s.phase in motifs) play(s.phase as keyof typeof motifs)
  }
  function pause(reason: string) {
    if (mode.current !== 'game') return
    stopMove()
    setPauseReason(reason)
    mode.current = 'pause'
    show('pause')
    log('pause', { reason })
    if (audio) void audio.suspend().catch(() => {})
  }
  const backDepth = ['splash', 'title', 'lobby'].includes(screen)
    ? 0
    : screen === 'pause'
      ? 2
      : screen === 'settings' && fromSettings.current === 'pause'
        ? 3
        : screen === 'settings' && fromSettings.current === 'guide'
          ? 2
          : 1
  useGameBack(backDepth, () => {
    if (mode.current === 'game') {
      const phase = clock.current.phase
      // A committed campaign drop must finish before leaving. Practice has no saved cost.
      if (phase === 'result' || (v3 && (demo || phase === 'ready' || phase === 'roll'))) navigate('lobby')
      else pause('back')
    } else if (mode.current === 'cards') navigate('lobby')
    else back()
  })
  function back() {
    if (mode.current === 'splash') return enter('title')
    if (mode.current === 'settings') {
      const page = fromSettings.current
      enter(page)
      if (page === 'pause') {
        if (audio) void audio.suspend().catch(() => {})
      } else {
        unlock()
        play('select')
      }
      return
    }
    if (mode.current === 'cards' || mode.current === 'title' || mode.current === 'lobby') return
    if (mode.current !== 'pause') {
      navigate(mode.current === 'guide' ? previous.current : 'lobby')
      return
    }
    unlock()
    mode.current = 'game'
    show('game')
    log('resume')
    const now = performance.now()
    clock.origin += now - clock.time
    clock.time = now
  }
  function more() {
    if (boardingRef.current) return
    if (mode.current !== 'game') return
    unlock()
    {
      const prev = clock.current
      if (prev.phase === 'result' && p.trip === 'road' && heartHud.current.pending && !remainingLives(p))
        return
      if (prev.phase === 'result' && (diversion(prev) || prev.pull?.damage)) {
        if (!remainingLives(p)) act(p, 'restart')
        launchRound()
        persist()
        return
      }
      if (prev.phase === 'result' && prev.outcome === 'escape' && beatRef.current === 'catch') {
        if (p.trip === 'tower' && p.cards.length) {
          enter('cards')
          return
        }
        if (p.trip === 'road' && p.done === 0 && petReward.current) {
          play('level')
          showBeat('pet')
          return
        }
      }
      if (prev.phase === 'result' && prev.outcome === 'escape' && beatRef.current !== 'clear') {
        if (p.trip === 'road' && p.done === 0) {
          play('clear')
          showBeat('clear')
          return
        }
        if (visitNewRoom()) return
        if (p.trip === 'road' && p.offers.length) {
          play('ready')
          enter('draft')
          return
        }
      }
      if (beatRef.current === 'clear' && visitNewRoom()) return
      /* if (
        prev.phase === 'result' &&
        prev.outcome === 'escape' &&
        beatRef.current === 'clear' &&
        bonusReady()
      )
        return openBonus() */
      if (prev.phase === 'result' && prev.outcome !== 'escape') {
        p.stats.retries++
        log('retry')
      } else {
        round.current++
        tries.current = 0
      }
      launchRound()
      persist(false)
    }
    log('next_layout_start')
  }
  useEffect(() => {
    const el = game.current!,
      ctx = el.getContext('2d')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0,
      last = performance.now(),
      motion = 0,
      resultTime = 0
    let space: ReturnType<typeof cabinet>,
      tried = false
    function spatial(s: State) {
      if (
        prefs.flat ||
        !world.current ||
        !window.WebGL2RenderingContext ||
        !['game', 'pause', 'cards'].includes(mode.current)
      )
        return false
      try {
        if (!tried) {
          tried = true
          space = cabinet(world.current)
        }
        return space?.draw(s, motion, 0, el.width, el.height, reduced.matches || prefs.still) ?? false
      } catch (error) {
        console.warn('3D 화면을 시작할 수 없어 2D로 전환합니다', error)
        space?.dispose()
        space = undefined
        return false
      }
    }
    function paint(s: State) {
      if (s.phase === 'lift' && s.t >= 16 && (s.roar || s.burst) && !signal.current) {
        signal.current = true
        update(s)
      }
      if (s.phase === 'roll') signal.current = false
      if (
        s.phase === 'carry' &&
        s.t >= 42 &&
        s.rig?.mod === 3 &&
        s.rig.tier === 3 &&
        signal.current !== 2
      ) {
        signal.current = 2
        update(s)
      }
      if (unloading(s) && unloadTrack.current) {
        unloadTrack.current.style.setProperty('--cargo', ((clock.current.cx - 190) / 462) * 100 + '%')
        unloadTrack.current.dataset.ready = String(inChute(clock.current.cx))
      }
      if (s.rig && aimStatus.current && s.phase === 'roll') {
        const r = s.rig
        const q = r.event?.trial
        // A live portrait or the extra target grams would give away the disguise.
        const index = guarded(r)
          ? r.bossIndex!
          : r.event?.exhibit?.mimic !== undefined
            ? r.bonus!
            : !s.jam && Math.hypot(s.cx - s.p.x, s.cz - s.pz) <= 76
              ? s.pick
              : -1
        if (weighedRef.current !== index) {
          weighedRef.current = index
          setWeighed(index)
        }
        const kind = s.jam ? 'block' : s.hit.kind
        const el = aimStatus.current
        // Keep the physics grade for replay diagnostics only. No center
        // verdict or live odds while the player is lining up a drop.
        if (el.dataset.kind !== kind) el.dataset.kind = kind
        if (r.toys.length) {
          const pos = Math.round(s.cx) + ',' + Math.round(s.cz)
          if (s.ticks > 126 && acquired.current !== null) {
            acquired.current = null
            redraw((n) => n + 1)
          }
          if (el.dataset.position !== pos) el.dataset.position = pos
          const a = s.strike
          if (a && (a.action || a.lean)) {
            const note =
              a.kind === 'shift'
                ? s.ticks - a.since < crownFlight(a.lean)
                  ? '왕관을 따라가!'
                  : '착지! 지금 조준해!'
                : (a.action
                    ? moveTitle(r.event!.stage, a.action)
                    : (a.lean! < 0 ? '왼쪽' : '오른쪽') + ' 기울기') + ' · 왕관 이동!'
            if (el.textContent !== note) el.textContent = note
          } else if (a?.kind === 'warn' || (a?.kind === 'hit' && s.ticks - a.since < 24)) {
            const shot = shotOf(r)
            const note =
              a.kind === 'hit'
                ? '피격 · 집게 밀림'
                : (shot ? shots[shot][0] + ' · ' : '') +
                  (a.axis === 'x' ? '좌우로 피하기' : '앞뒤로 피하기')
            if (el.textContent !== note) el.textContent = note
          } else if (wolf(r)) {
            const note = wolfHint(r.event!, overhead.current)
            if (el.textContent !== note) el.textContent = note
          } else if (overhead.current || (p.trip === 'road' && !p.coached && r.bonus !== undefined)) {
            if (el.textContent) el.textContent = ''
          } else {
            const mark = r.target ?? r.bonus
            let text = ''
            const atStart = s.cx === 340 && s.cz === -48
            const firstAim = p.trip === 'road' && p.done === 0 && atStart && s.ticks < 240
            if (r.reinforcement)
              text =
                !r.resumed && s.ticks < 56
                  ? '경고! 보스의 지원군 난입'
                  : r.ultraReady
                    ? '지원군 · 파워 또는 울트라로 제거!'
                    : '지원군 제거 · 금색에서 떼세요!'
            else if (guarded(r))
              text = exposed(s) ? '청록색 손잡이를 당겨!' : '공격 예고 때 손잡이가 펴져!'
            else if (v3 && s.jam) text = r.patrol ? '빨간 공이 지나가면 뽑아!' : '빨간 공을 피하세요'
            else if (r.event?.exhibit) text = exhibitHint(s)
            else if (r.event?.action) {
              text =
                r.event.chill || r.event.frozen || r.event.sealed
                  ? '기계 정지 · 목표를 뽑아!'
                  : moves[r.event.action][1]
            } else if (r.event?.motion) {
              text =
                r.event.chill || r.event.frozen || r.event.sealed
                  ? '기계 정지 · 목표를 뽑아!'
                  : {
                      quarter: '90도 회전 · 멈추면 길게 눌러 뽑기',
                      rotate: '회전 중 · 화면 기준으로 이동',
                      tilt: '빙판 · 인형이 밀리는 쪽을 노려!',
                      attack: '보스가 기계를 흔들어!',
                      orbit: '저중력 · 인형이 오르면 뽑기',
                      double: '이중 회전 · 집게 아래로 오면 뽑기',
                    }[r.event.motion]
            } else if (r.event?.special) text = specialHint(r)
            else if (q && !s.jam) text = trialHint(s)
            else if (s.jam) text = '빨간 공을 피하세요'
            else if (r.event?.chill && !r.slick) text = '얼음 시계 · 보스전까지 인형 정지'
            else if (r.slick && r.bossIndex !== undefined)
              text =
                (r.cover === undefined
                  ? '왕관 구출'
                  : r.boxed?.[r.cover]
                    ? '위 상자 구출'
                    : '위 인형 구출') + ' · 길게 눌러 멈추고 금색에서 떼기'
            else if (r.event?.charge) text = '번개 충전 · 이번 뽑기 하중 +80g'
            else if (r.event?.frozen) text = '얼음 펭귄 · 이번 판 이동 정지'
            else if (r.event?.stage === 3 && r.bossIndex !== undefined)
              text = r.cover !== undefined ? '고양이 위의 인형을 옮겨요' : '고양이가 달아나기 전에 잡아!'
            else if (r.event?.gift)
              text = gifts[r.event.gift.id][0] + ' · ' + gifts[r.event.gift.id][1] + ' · 하트 1개'
            else if (r.event?.wheel)
              text = v3
                ? r.bossIndex !== undefined
                  ? '왕관 인형만 구출해!'
                  : '민트색 표시가 있는 목표만 구출해!'
                : '회전판 · 집게 아래로 오면 뽑기'
            else if (firstAim && p.contract === 3 && p.equipment === 0 && p.levels[0])
              text = '자석 작동 · 조준 여유 +' + p.levels[0] * 4 + 'mm'
            else if (atStart && s.ticks < 255 && (r.kit?.wide || r.kit?.magneticCard || r.kit?.pad))
              text = aimSummary(r)
            else if (r.slick) text = '미끄러운 인형 · 길게 눌러 파워 그립'
            else if (firstAim && p.contract === 4 && p.motor)
              text = '모터 +' + p.motor * 30 + 'g · 현재 하중 ' + r.capacity + 'g'
            else if (p.trip === 'road' && p.contract === 9 && !p.done && !p.spent && atStart && r.barrier)
              text = '빨간 공을 피해 인형을 노려요'
            else if (r.parcel !== undefined) text = '겹친 상자 · 구출하면 하트 +1'
            else if (p.bonusStep === p.done && p.trip === 'road') text = '햇살 병아리 · 다음 구출에 별 +1'
            else if (p.trip === 'road' && !p.done && !p.spent && p.stageFailures >= 3)
              text = '재도전 지원 · 조준 여유 +5mm'
            else if (p.trip === 'road' && r.order === 'species') text = '같은 종류라면 어느 인형이든 OK'
            else if (p.trip === 'road' && r.order === 'exact') text = '민트색으로 표시된 경품만 구출'
            else if ((r.job ?? -1) >= 0)
              text = '도면 · ' + jobs[r.job!] + (r.job === 2 ? ' (' + p.forge.chain + '/2)' : '')
            else if (r.trait === 5 && r.kit?.clean) text = '방해 공 제거 완료'
            else if (r.trait !== undefined)
              text = [
                '작은 몸집 · 정밀 조준',
                canCharge() ? '길게 눌러 금색에서 떼면 +40g' : '몸통 중앙을 노려 봐',
                '방향을 바꾸는 순간을 노려 봐',
                '무게중심 주의',
                r.safety ? '안전 고리 자동 적용 중' : '인형 한가운데를 깊게 잡아 봐',
                r.barrier ? '빨간 공이 비킬 때 뽑아 봐' : '몸통 중앙을 노려 봐',
                '상자의 가운데를 노려 봐',
                '불규칙 이동',
              ][r.trait]
            else if (r.bossIndex !== undefined || r.target !== undefined) text = ''
            else if (index >= 0 && r.boxed?.[index]) text = '표시 무게에 포장 8g 포함'
            else if (p.trip === 'road' && p.contract === 0 && p.spent === p.done && p.done === 1)
              text = atStart ? '짧게 눌러 미세 조정' : '움직임을 보고 뽑기'
            else if (mark !== undefined) {
              text = '★ ' + toyName(r.toys[mark], r.forms?.[mark])
            }
            if (el.textContent !== text) el.textContent = text
          }
        }
      }
      if (s.rig) {
        const active = spatial(s)
        const renderer = active ? 'three' : 'canvas'
        if (el.dataset.renderer !== renderer) el.dataset.renderer = renderer
        freight(
          ctx,
          s,
          motion,
          0,
          reduced.matches || prefs.still,
          p.evolved,
          s.phase === 'result' && !liftedSupport(s) && s.outcome === 'escape' && resultTime < 1.5,
          active,
          active ? space?.view() : undefined,
          overhead.current,
        )
      }
    }
    function resize() {
      const scale = Math.max(0.5, Math.min(2, (el.clientWidth / W) * devicePixelRatio))
      el.width = Math.round(W * scale)
      el.height = Math.round(H * scale)
      paint(clock.current)
    }
    let frames = 0,
      sampleStart = 0
    let checkDay = 0
    const syncDay = () => {
      if (refreshRewards(p)) persist()
    }
    const splashEnd = performance.now() + (prefs.still || reduced.matches ? 650 : 1350)
    function anim(now: number) {
      if (now >= checkDay && !document.hidden) {
        checkDay = now + 1000
        syncDay()
      }
      if (mode.current === 'splash' && now >= splashEnd) enter('title')
      if (mode.current === 'game' && !document.hidden) {
        const elapsed = Math.min(100, Math.max(0, now - last)) / 1000
        motion += elapsed
        if (charge.current && meter.current) {
          const dt = now - charge.current.start
          const advanced = !!clock.current.rig?.ultraReady
          const { level, gold, ultra } = chargeMeter(dt, advanced)
          meter.current.hidden = dt < 110
          meter.current.style.setProperty('--fill', level * 100 + '%')
          meter.current.dataset.gold = String(gold)
          meter.current.dataset.ultra = String(ultra)
          if (gripPractice()) {
            const next = (advanced ? ultra : gold) ? 'release' : 'hold'
            if (meter.current.dataset.practice !== next) {
              meter.current.dataset.practice = next
              setPractice(next)
              if (next === 'release') play('aligned')
            }
          }
        }
        // Freeze the cabinet after the last confetti frame. CSS handles the overlay independently.
        const settled = clock.current.phase === 'result' && resultTime >= 1.5
        const entering = clock.current.crownIntro && clock.current.ticks < crownTiming.end
        let state = settled ? clock.current : grippingBoss() ? clock.hold(now) : clock.advance(now)
        // Show the target guide after the entrance title has faded, without locking movement.
        if (entering && state.phase === 'roll' && state.ticks >= crownTiming.end) update(state)
        resultTime = state.phase === 'result' ? resultTime + elapsed : 0
        if (
          state.phase === 'result' &&
          heartHud.current.pending &&
          resultTime >= (state.outcome === 'escape' ? 1.5 : 0.55)
        ) {
          heartHud.current.pending = false
          heartHud.current.left = Math.max(0, heartHud.current.left - 1)
          if (p.trip === 'road' && !remainingLives(p)) play('defeat')
          redraw((n) => n + 1)
        }
        if (state.phase === 'result' && heartHud.current.refund && resultTime >= 1.85) {
          heartHud.current.refund = false
          heartHud.current.left = remainingLives(p)
          redraw((n) => n + 1)
        }
        if (steer.current.size) {
          let x = 0,
            z = 0
          for (const { dir, start } of steer.current.values()) {
            if (now - start < 86) continue
            x += dir.x
            z += dir.z
          }
          const speed = (elapsed * 390 * prefs.speed) / 100 / Math.max(1, Math.hypot(x, z))
          if (x || z) position(x * speed, z * speed)
        }
        if (!settled) paint(state)
        if (showFrames && frameMeter.current && state.phase !== 'result') {
          if (!sampleStart) {
            sampleStart = now
            frames = 0
          } else frames++
          const duration = now - sampleStart
          if (duration >= 1000) {
            frameMeter.current.value =
              (el.dataset.renderer === 'three' ? '3D' : '2D') +
              ' · ' +
              Math.round((frames * 1000) / duration) +
              ' FPS'
            sampleStart = now
            frames = 0
          }
        } else sampleStart = 0
      } else sampleStart = 0
      if (mode.current === 'game' || mode.current === 'bonus') {
        const elapsed = Math.min(100, Math.max(0, now - last)) / 1000
        if (!document.hidden && lastInput.current >= 0 && now - lastInput.current < 15000) {
          const prev = p.stats.ms,
            today = p.dailyMs
          trackPlay(p, elapsed * 1000, session, Date.now())
          for (const { minute } of prizes) {
            if (today < minute * 60000 && p.dailyMs >= minute * 60000) {
              if (!p.stats.milestones.includes(minute)) p.stats.milestones.push(minute)
              record('milestone', { minute })
              persist()
            }
          }
          if (Math.floor(prev / 5000) !== Math.floor(p.stats.ms / 5000)) persist(false)
        }
      }
      last = now
      frame = requestAnimationFrame(anim)
    }
    const key = (e: KeyboardEvent) => {
      const isBack =
        e.code === 'Escape' ||
        e.key === 'Escape' ||
        e.key === 'BrowserBack' ||
        e.code === 'BrowserBack' ||
        e.key === 'GoBack'
      if (
        !isBack &&
        (e.target instanceof HTMLTextAreaElement ||
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLSelectElement)
      )
        return
      if (
        e.code === 'KeyV' &&
        e.type === 'keydown' &&
        !e.repeat &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        changeView()
        return
      }
      const dir = directions.find((d) => d.code === e.code)
      if (dir && mode.current === 'game' && clock.current.rig?.toys.length) {
        e.preventDefault()
        if (e.type === 'keyup') steer.current.delete(e.code)
        else if (!e.repeat) drive(dir, e.code)
        return
      }
      if (isBack && e.type === 'keydown' && !e.defaultPrevented) {
        if (e.repeat) {
          e.preventDefault()
          return
        }
        if (gameBack()) e.preventDefault()
        else if (mode.current === 'splash') back()
        return
      }
      if (e.code !== 'Space' && e.code !== 'Enter') return
      if (e.type === 'keyup' && charge.current?.key === e.code) {
        e.preventDefault()
        finishCharge(e.code)
        return
      }
      if (e.altKey || e.metaKey || e.ctrlKey || (e.code === 'Enter' && e.target !== main.current)) return
      if (mode.current !== 'game' || (e.target instanceof HTMLButtonElement && e.target !== main.current))
        return
      e.preventDefault()
      if (e.type === 'keydown' && !e.repeat) {
        if (clock.current.phase === 'result') more()
        else if (unloading(clock.current)) unload()
        else if (canCharge()) beginCharge(e.code)
        else if (clock.current.rig?.toys.length) drop()
      }
    }
    const up = (e: PointerEvent) => {
      steer.current.delete(e.pointerId)
    }
    const cancel = (e: PointerEvent) => {
      up(e)
      if (charge.current?.key === e.pointerId) cancelCharge()
    }
    const saveProgress = () => persist(false)
    const blur = () => {
      if (!['ready', 'result'].includes(clock.current.phase)) pause('blur')
    }
    const visibility = () => {
      sampleStart = 0
      if (document.hidden) {
        blur()
        saveProgress()
        if (audio) void audio.suspend().catch(() => {})
      } else {
        syncDay()
        if (mode.current === 'game' && clock.current.phase === 'result') paint(clock.current)
        if (audio && mode.current !== 'pause') unlock()
      }
    }
    const obs = new ResizeObserver(resize)
    if (mode.current === 'game') launchRound(last)
    else clock.set(loadRound(), last)
    {
      settle(p)
      p.stats.opened++
      if (mode.current === 'game' && p.cards.length && p.trip === 'tower') enter('cards')
      persist(false)
    }
    window.addEventListener('pagehide', saveProgress)
    resize()
    obs.observe(el)
    record('ready', { load: Math.round(performance.now()), origin: initialTime })
    frame = requestAnimationFrame(anim)
    window.addEventListener('keydown', key)
    window.addEventListener('keyup', key)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', cancel)
    window.addEventListener('lostpointercapture', cancel)
    window.addEventListener('blur', blur)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', saveProgress)
      cancelAnimationFrame(frame)
      space?.dispose()
      obs.disconnect()
      window.removeEventListener('keydown', key)
      window.removeEventListener('keyup', key)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', cancel)
      window.removeEventListener('lostpointercapture', cancel)
      window.removeEventListener('blur', blur)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  const result = view.phase === 'result' ? view.outcome : null
  const rescue = !!view.rig?.toys.length
  const hasReward = prizes.some((r, i) => p.dailyMs >= r.minute * 60000 && !(p.claimed & (1 << i)))
  const selectable = view.phase === 'ready' || view.phase === 'result'
  const onStation =
    screen === 'title' ||
    screen === 'lobby' ||
    screen === 'guide' ||
    screen === 'route' ||
    screen === 'letter'
  const rank = progress(p)
  const feature =
    win &&
    !diversion(view) &&
    !(view.rig?.bossIndex !== undefined && view.pick !== view.rig.bossIndex) &&
    p.trip === 'road' &&
    rank.current.tab >= 0 &&
    campaignTab(rank.current.tab) &&
    rank.current.wins === p.road
      ? latest(p, rank.current.tab)
      : undefined
  const unlockAtClear =
    p.contract === 22 && !p.priorCrew
      ? { tab: 1, key: 'crew', title: '승무원 배치' }
      : p.contract === 27 && !p.priorForge
        ? { tab: 0, key: 'forge', title: '장비 개조' }
        : undefined
  const unlocked =
    win && !diversion(view) && p.trip === 'road' && !p.done ? (unlockAtClear ?? feature) : feature
  const guarding = openingMove(view)
  const summoning = !!view.rig?.reinforcement && !view.rig.resumed && !!guarding
  const holding = view.phase === 'roll'
  const armor = view.rig?.event?.armor
  const hp = armor
    ? remainingArmor(armor) - (view.pull && view.pull.age >= snapAge ? view.pull.damage : 0)
    : 0
  const armorGoal = !hp
    ? '본체 뽑기'
    : armor?.kind === 'ward'
      ? '보석 구출'
      : armor?.kind === 'cover'
        ? '위 인형 치우기'
        : exposed(view)
          ? '손잡이 당기기'
          : '공격 예고 때 뽑기'
  const exhibit = view.rig?.event?.exhibit
  const fragile = exhibit?.item.id === 'slime'
  const special = view.rig?.event?.special
  const rail = special === 'rail'
  const coach = inGame && rescue && holding && p.trip === 'road' && !p.coached
  const bossSlot = view.rig?.bossIndex
  const exhausted = !!result && p.trip === 'road' && rescue && remainingLives(p) === 0
  const defeat = exhausted && !heartHud.current.pending
  const repair =
    !!result &&
    !win &&
    p.trip === 'road' &&
    !view.rig?.reinforcement &&
    motorReady(p) &&
    tabOpen(p, 0) &&
    (view.failure === 'weight' || view.failure === 'strain')
  const supportWin = diversion(view) || (win && bossSlot !== undefined && view.pick !== bossSlot)
  const cleared = win && !supportWin && p.trip === 'road' && rescue && p.done === 0
  const pending = inGame && win && p.trip === 'road' && rescue && p.offers.length > 0
  const offer = screen === 'draft'
  const tour = guidedVisit(p)
  const ride = result && (exhausted || (cleared && beat === 'clear')) && !tour && canRide(p)
  const newBuddy =
    cleared &&
    petReward.current &&
    !tour &&
    available(p, 'buddy') &&
    canAccompany(p, view.rig!.toys[view.pick])
      ? view.rig!.toys[view.pick]
      : -1
  const offerBuddy =
    (beat === 'pet' || !unlocked) && newBuddy >= 0 && newBuddy !== p.partner && newBuddy !== p.staff
  const reveal =
    !!result &&
    win &&
    beat === 'catch' &&
    (cleared || pending || (p.trip === 'tower' && p.cards.length > 0))
  const advanced = !!view.rig?.ultraReady
  const trainingGrip = inGame && holding && gripPractice()
  const focus = trainingGrip ? 'grab' : coach ? cue : pending && rewardLesson.current ? 'next' : undefined
  const measured = view.rig && liftReading(view.rig, weighed)
  const targetMass = measured?.mass
  const excess = measured?.gap ?? 0
  const needed = measured?.needed ?? 0
  const loadHint = fragile
    ? '모터 강화 필요'
    : advanced && needed > powerGain && needed <= ultraGain
      ? '울트라 +70g'
      : needed && needed <= powerGain && (p.contract >= gripUnlock - 1 || p.priorGrip)
        ? '파워 그립 +40g'
        : '하중 +' + needed + 'g 필요'
  const coachDetail =
    focus === 'next'
      ? '한 장을 골라 2-4까지 사용해요'
      : focus === 'view' && !p.contract
        ? ['1-1 · 앞뒤 맞추기', '1-2 · 정면에서 좌우 맞추기'][p.done]
        : focus === 'grab' && targetMass !== undefined
          ? needed
            ? loadHint
            : excess > 0
              ? excess + 'g 초과 · ' + (view.rig?.assisted ? '미끄럼 보호 중' : '미끄럼 주의')
              : '집게 하중 안에 들어와요'
          : undefined
  const teach = (key: Cue) => ({
    disabled: !!focus && focus !== key,
    'aria-describedby': focus === key ? 'coachTip' : undefined,
  })
  const settingsButton = (
    <button className="settingsKey" aria-label="설정" onClick={openSettings}>
      <Badge name="설정" />
      <span>설정</span>
    </button>
  )
  const name =
    p.trip === 'test'
      ? '제작 시험'
      : p.trip === 'visit'
        ? '친구 기계'
        : p.trip === 'tower'
          ? p.floor - (win ? 1 : 0) + '층 · 무한 타워'
          : (view.rig?.theme?.name ?? stations[district(p)])
  return (
    <>
      <main
        className={'pilot'}
        data-version={v2 ? '2' : undefined}
        data-campaign={v3 ? '3' : undefined}
        data-screen={screen}
        data-swap={prefs.swap}
        data-still={prefs.still}
        data-level={rank.level}
        data-trip={p.trip}
        data-rescue={rescue}
        data-coach={coach || trainingGrip}
        data-practice={trainingGrip || undefined}
        data-overhead={holding && topView}
        data-lesson={focus}
        data-gold={!!view.rig?.gold}
        data-offer={offer}
        data-step={p.trip === 'road' ? stageLabel(p) : undefined}
        aria-label={'인형뽑기 대탈출'}
        data-phase={view.phase}
        data-outcome={result ?? ''}
        data-stage={view.i + 1}
      >
        {<canvas ref={world} aria-hidden="true" className="world" />}
        <canvas
          className="game"
          data-sight={topView ? 'depth' : 'lateral'}
          aria-hidden={!inGame}
          ref={game}
          role="img"
          onContextMenu={(e) => e.preventDefault()}
          aria-label={topView ? '위에서 보기 · 앞뒤 조준' : '정면 · 좌우 조준'}
        />
        {screen === 'settings' && (
          <Settings
            guide={fromSettings.current === 'lobby' ? () => navigate('guide') : undefined}
            prefs={prefs}
            quiet={quiet}
            change={setPrefs}
            toggle={toggleSound}
            back={back}
            failed={failed}
            sample={() => {
              unlock()
              play('select')
            }}
          />
        )}
        {/* screen === 'bonus' && (
          <BonusRoom
            p={p}
            still={prefs.still || matchMedia('(prefers-reduced-motion: reduce)').matches}
            home={() => navigate('lobby')}
            resume={() => playGame()}
            sound={play}
            touch={() => {
              unlock()
              markInput()
            }}
            save={() => persist(false)}
          />
        ) */}
        {screen === 'splash' && <BootSplash skip={() => enter('title')} />}
        {onStation && (
          <Station
            prefs={prefs}
            key={screen}
            page={screen}
            p={p}
            failed={failed}
            go={(page) => (screen === 'guide' && page === 'lobby' ? back() : navigate(page))}
            hub={openHub}
            ride={() => showBoarding(true)}
            playGame={playGame}
            settings={settingsButton}
            still={prefs.still}
          />
        )}
        {boarding && (screen === 'lobby' || inGame) && (
          <div className="shade boarding" onClick={() => showBoarding(false)}>
            <div
              className="panel"
              role="dialog"
              aria-modal="true"
              aria-label="급행열차"
              onClick={(e) => e.stopPropagation()}
            >
              <Item tile={25} />
              <h2>급행열차</h2>
              <small>보유 급행권 {p.forge.tickets} / 3</small>
              <strong>
                {stageNo(p)}-1　→　{stageNo(p)}-3
              </strong>
              {p.forge.ride === p.contract ? (
                <p>
                  선택한 두 카드를 그대로 가져가요.
                  <br />
                  이미 받은 보상은 다시 지급되지 않아요.
                </p>
              ) : (
                <>
                  <p>
                    두 판을 건너뛰고 카드 2장을 골라요.
                    <br />
                    인형과 별은 직접 뽑을 때만 받아요.
                  </p>
                  <div>
                    <Money kind="coins" value={12} plus />
                    <Money kind="parts" value={2} plus />
                  </div>
                  <small>보스 4회 구출마다 급행권 1장 · 최대 3장</small>
                </>
              )}
              <button
                className="boardAction"
                type="button"
                autoFocus
                data-board
                onClick={() => {
                  if (!act(p, 'express')) return
                  showBoarding(false)
                  persist()
                  play('start')
                  playGame()
                }}
              >
                <Item tile={25} />
                <span>{p.forge.ride === p.contract ? '무료 재탑승' : '급행권 1장 사용'}</span>
                <b>{stageNo(p)}-3 출발</b>
                <Badge name="오른쪽" />
              </button>
              <button className="cancelRide" onClick={() => showBoarding(false)}>
                닫기
              </button>
            </div>
          </div>
        )}
        {inGame && (
          <header className="gameTop">
            <button
              className="homeKey"
              data-reward={hasReward}
              title={hasReward ? '로비에서 보상을 받으세요' : undefined}
              aria-label={demo ? '체험실로' : '로비로'}
              disabled={!selectable && !holding}
              onClick={() => navigate('lobby')}
            >
              <Badge name="홈" />
            </button>
            <div className="roundName" data-zone={district(p)}>
              <b>
                {p.trip === 'road' && (
                  <small>
                    {view.rig?.wide
                      ? '와이드 머신'
                      : view.rig?.giant !== undefined
                        ? '점보 머신'
                        : (view.rig?.theme?.stop ?? stations[district(p)])}
                  </small>
                )}
                {p.trip === 'road' ? roundLabel.current : name}
              </b>
              {view.rig?.capacity && <Lives left={heartHud.current.left} max={heartHud.current.max} />}
              {p.trip === 'tower' && p.shields > 0 && <span>보호 ×{p.shields}</span>}
            </div>
            <button className="pauseKey" aria-label="일시정지" onClick={() => pause('button')}>
              <Icon name="pause" />
            </button>
            <div className="tripProgress">
              {view.rig?.capacity && !result && (
                <LoadMeter
                  s={view}
                  index={holding ? weighed : view.jam ? -1 : view.pick}
                  help={holding && !coach ? () => pause('load') : undefined}
                />
              )}
              <span className="coinStack">
                <Money kind="coins" value={p.coins} />
                <Money kind="parts" value={p.parts} />
              </span>
            </div>
            {holding && !coach && p.trip === 'road' && p.stageCards.length > 0 && (
              <button className="loadout" aria-label="장착 카드 효과" onClick={() => pause('cards')}>
                <CardSlots p={p} />
              </button>
            )}
          </header>
        )}
        {inGame && holding && !summoning && !armor && p.trip === 'road' && (
          <div className="cabinetInfo">
            {p.contract === 0 ? null : p.fever ? (
              <b>코인 ×2 · {p.fever}회</b>
            ) : (
              <span className="starProgress" aria-label={'별 ' + p.stars + '/3'}>
                {[0, 1, 2].map((i) => (
                  <i className={i < p.stars ? 'litStar' : ''} key={i}>
                    <Icon name="star" />
                  </i>
                ))}
              </span>
            )}
          </div>
        )}
        {inGame &&
          holding &&
          view.rig &&
          (summoning ? (
            <>
              <div className="alertEdges" aria-hidden="true" />
              <div className="callBanner" role="alert">
                <Face id={royalToy(stageNo(p))} star={false} />
                <b>경고</b>
                <strong>보스의 지원군 난입!</strong>
              </div>
            </>
          ) : armor && hp ? (
            <button
              className="armorBar"
              aria-label="보스 파츠 공략 보기"
              data-open={!!(guarded(view.rig) && exposed(view))}
              onClick={() => pause('armor')}
            >
              <b>{armor.name}</b>
              <span>
                저항 {hp}/{armor.hp.length * 100}
                <span className="armorCells">
                  {armor.hp.map((value, i) => (
                    <i key={i}>
                      <em style={{ width: value + '%' }} />
                    </i>
                  ))}
                </span>
              </span>
              <strong>{armorGoal}</strong>
              <i>?</i>
            </button>
          ) : (
            <TargetTag rig={view.rig} />
          ))}
        {inGame && holding && exhibit && !topView && (
          <button
            className="moonSteps exhibitGuide"
            aria-label={exhibit.item.title + ' 공략 보기'}
            onClick={() => pause('exhibit')}
          >
            <b>{exhibit.item.title}</b>
            <span>
              {exhibit.item.id === 'sand' && exhibit.progress
                ? exhibit.progress === 1
                  ? '몸통 뽑기'
                  : '머리 한 번 더'
                : exhibit.item.goal}
            </span>
            <i>?</i>
          </button>
        )}
        {inGame && holding && special && !guarded(view.rig) && !topView && (
          <div className="moonSteps specialGoal" role="status">
            {rail ? (
              <>
                <b>{(view.axis ?? 0) + 1} / 3</b>
                {scanning(view) ? '집게가 목표 위에 오면 멈추기' : '위치 고정 · 뽑기'}
              </>
            ) : special === 'pair' ? (
              <>
                <b>{pairStart(view) ? '1 / 2' : '2 / 2'}</b>
                {pairStart(view) ? '같은 번호의 위치를 기억해!' : '기억한 위치에서 짝 찾기'}
              </>
            ) : (
              <>
                <b>직접 배송</b>뽑기 후 출구에 놓기
              </>
            )}
          </div>
        )}
        {inGame && unloading(view) && (
          <div className="cargoPanel" ref={unloadTrack} data-ready={inChute(view.cx)}>
            <b>출구 위에서 놓기!</b>
            <div className="cargoTrack">
              <i />
              <span>출구</span>
            </div>
            <button className="launch" onClick={unload}>
              <Badge name="뽑기" />
              놓기
            </button>
          </div>
        )}
        {inGame && holding && !topView && view.rig?.event?.trial && <BossMission s={view} />}
        {inGame && holding && wolf(view.rig) && <WolfGoal s={view} />}
        {inGame && holding && !topView && !summoning && acquired.current !== null && (
          <div
            className="equipPop"
            role="status"
            data-equipped={acquired.current.id}
            data-grade={passGrade[acquired.current.id]}
          >
            <Stamp id={acquired.current.id} />
            <Crest tier={passGrade[acquired.current.id]} />
            <span>
              {passes[acquired.current.id][0]}
              {acquired.current.id === 9 && ' · 점선은 기본 폭'}
              <b>{acquired.current.effect}</b>
            </span>
          </div>
        )}
        {inGame && !holding && !result && view.rig && (
          <output className="rigSignal">
            {view.rig.reinforcement && view.pick === view.rig.cover && view.latched
              ? '보스의 지원군 제거 중'
              : view.pull && !view.overloaded
                ? view.pull.closed
                  ? '손잡이가 접혔어'
                  : !view.pull.damage
                    ? '손잡이를 놓쳤어'
                    : view.pull.age < snapAge
                      ? '파츠를 당기는 중!'
                      : view.pull.broken && !hp
                        ? '보호막 파괴!'
                        : view.pull.broken
                          ? '파츠 파괴!'
                          : '저항 −' + view.pull.damage
                : view.attempt && view.phase !== 'down' && !view.overloaded
                  ? {
                      rotate: '상자 회전!',
                      push: '출구 쪽으로!',
                      dig: '조금씩 끌어올리는 중!',
                      wide: '왼쪽을 노려!',
                      center: '상자가 다시 내려앉아!',
                      miss: '집게가 빗나갔어!',
                      curl: '가시 방어!',
                      inflate: '복어 팽창!',
                      phase: '유령 통과!',
                      squeeze: view.phase === 'fall' ? '슬라임이 흘러내려!' : '너무 세게 눌렀어!',
                    }[view.attempt]
                  : view.assistedBy &&
                      (view.phase === 'down' || view.phase === 'close') &&
                      !(view.rig.belt && view.rig.brake)
                    ? '조준 보정 발동 · ' + view.assistedBy + 'mm'
                    : view.wings && view.phase === 'lift'
                      ? '용의 날개 · 상승 +40g'
                      : view.roar
                        ? '티라노 포효!'
                        : view.burst
                          ? '분리 스프링!'
                          : view.foxSaved
                            ? '여우 꼬리 · 미끄럼 방지'
                            : view.phase === 'lift' && view.liftBonus
                              ? '상승 +' + view.liftBonus + 'g'
                              : view.rig.belt && view.rig.brake && view.phase === 'down'
                                ? '벨트 정지'
                                : (view.rig.mod ?? -1) >= 0
                                  ? plans[view.rig.mod!]
                                  : ''}
          </output>
        )}
        {inGame && view.powered && ['down', 'close', 'lift'].includes(view.phase) && (
          <output className="powerHit" data-ultra={view.ultra}>
            {fragile
              ? '너무 세! 충전 없이 뽑아!'
              : view.ultra
                ? '울트라 그랩 +70g · 미끄럼 −50%'
                : '파워 그립 +' + powerGain + 'g'}
          </output>
        )}
        {showFrames && inGame && !result && (
          <output className="frameMeter" ref={frameMeter} aria-live="off">
            측정 중
          </output>
        )}
        {focus && (
          <CoachTip
            cue={focus}
            coachDetail={
              trainingGrip
                ? (advanced ? '울트라 그랩' : '파워 그립') + ' 연습 · 하트 소모 없음'
                : coachDetail
            }
            instruction={
              trainingGrip && advanced
                ? practice === 'release'
                  ? '지금 떼세요! +70g · 미끄럼 −50%'
                  : practice === 'hold'
                    ? '금색을 지나 빨간색에서 떼세요'
                    : practice === 'retry'
                      ? '다시 길게 눌러 빨간색에서 떼세요'
                      : '뽑기를 길게 눌러 빨간색에서 떼세요'
                : trainingGrip
                  ? practice === 'release'
                    ? '지금 떼세요! 하중 +40g'
                    : practice === 'hold'
                      ? '금색까지 계속 누르세요'
                      : practice === 'retry'
                        ? '다시 길게 눌러 금색에서 떼세요'
                        : '뽑기를 길게 눌러 보세요'
                  : undefined
            }
          />
        )}
        {inGame && holding && practice === 'done' && !topView && !charge.current && (
          <output className="powerHit" data-ultra={advanced}>
            {advanced ? '연습 성공! +70g · 미끄럼 −50%' : '연습 성공! 이제 인형을 노려요'}
          </output>
        )}
        <div className="notice" aria-live="polite">
          {inGame && result && (
            <ResultScene
              key={beat}
              s={view}
              {...{ p, beat, cleared, supportWin, defeat, haul, summary }}
            />
          )}
        </div>
        {offer && (
          <button
            type="button"
            className="draftBack"
            onClick={() => navigate('lobby')}
            aria-label="로비로"
          >
            <Badge name="홈" />
          </button>
        )}
        {offer && (
          <Tickets
            p={p}
            choose={claim}
            guide={rewardLesson.current}
            tap={Math.round((18 * prefs.speed) / 100)}
            redraw={(ticket) => {
              if (mode.current !== 'draft' || performance.now() - lastRedraw.current < 350) return
              if (act(p, ticket ? 'ticket' : 'redraw')) {
                lastRedraw.current = performance.now()
                play('ready')
                persist()
              }
            }}
          />
        )}
        {inGame && offerBuddy && (beat === 'clear' || beat === 'pet') && (
          <button className="openUnlock tryBuddy" onClick={() => openHub(5, newBuddy)}>
            <Face id={newBuddy} star={false} />
            <span className="actionLabel">{names[newBuddy]} 펫 보기</span>
            <Badge name="오른쪽" />
          </button>
        )}
        {cleared && !offerBuddy && beat === 'clear' && inGame && !unlocked && !tour && (
          <button className="openUnlock showNextStop" onClick={() => navigate('route')}>
            <span className="actionLabel">맵 보기</span>
            <Badge name="오른쪽" />
          </button>
        )}
        {inGame &&
          result &&
          win &&
          (!cleared || beat === 'clear') &&
          !tour &&
          !offerBuddy &&
          unlocked && (
            <button className="openUnlock" onClick={() => openHub(unlocked.tab)}>
              <span className="actionLabel">{unlocked.title} 열림</span>
              <Badge name="오른쪽" />
            </button>
          )}
        {inGame && (holding || result) && (!exhausted || defeat) && (
          <div className={v3 && result ? 'cabinetDeck resultDeck' : 'cabinetDeck'}>
            {repair && (
              <button
                type="button"
                className="repairKey"
                aria-label="정비소로 · 모터 강화"
                onClick={() => openHub(0, 3)}
              >
                <Badge name="정비소" />
                <span>정비소로</span>
              </button>
            )}
            {ride && (
              <button className="expressKey" aria-haspopup="dialog" onClick={() => showBoarding(true)}>
                <Item tile={25} />
                <span>{exhausted ? '재탑승' : '급행 사용'}</span>
              </button>
            )}
            {result ? (
              <button
                ref={main}
                {...teach('next')}
                className="launch next"
                data-again={(!win && !view.pull?.damage) || defeat}
                onClick={more}
              >
                <span className="actionLabel">
                  {view.rig?.reinforcement && !exhausted
                    ? p.run.supportCleared
                      ? '목표 인형 뽑기'
                      : '지원군 제거 재시도'
                    : view.pull?.damage && !exhausted
                      ? hp
                        ? '손잡이 다시 당기기'
                        : '본체 뽑기'
                      : !diversion(view) && tour && (!cleared || beat === 'clear')
                        ? tour.label
                        : beat === 'pet'
                          ? '다음 스테이지 보기'
                          : reveal
                            ? cleared && haul?.pet
                              ? '펫 확인'
                              : cleared
                                ? '다음 스테이지 보기'
                                : '카드 선택'
                            : /* cleared && bonusReady()
                        ? '보너스 · ' + bonusName(p.bonusGames.played)
                        : */ exhausted
                              ? demo?.id === 'duel'
                                ? '다시 도전'
                                : stageNo(p) + '-1 재도전'
                              : !win
                                ? p.trip === 'road'
                                  ? stageLabel(p) + ' 계속'
                                  : '다시 도전'
                                : win && pairStart(view)
                                  ? '짝 찾기'
                                  : win && (phaseWin(view) || crystalGrab(view))
                                    ? '다음 단계'
                                    : win && isGift(view)
                                      ? '목표 계속 뽑기'
                                      : supportWin
                                        ? '계속 뽑기'
                                        : p.trip === 'road'
                                          ? stageLabel(p) + ' 시작'
                                          : '다음 판'}
                </span>
                {!v3 &&
                  ((win || view.pull?.damage) && !defeat ? (
                    <Badge name="오른쪽" />
                  ) : (
                    <Glyph name="refresh" />
                  ))}
              </button>
            ) : (
              <div className="joystick">
                {rail ? (
                  <button className="railReset" onClick={() => pinRail(true)}>
                    <Glyph name="refresh" />
                    다시 조준
                  </button>
                ) : (
                  <div className="pad" role="group" aria-label="집게 방향키">
                    {directions.map((dir) => (
                      <button
                        key={dir.code}
                        className={dir.key}
                        {...teach(dir.key as Cue)}
                        disabled={!holding || (!!focus && focus !== dir.key)}
                        aria-label={'집게 ' + dir.name + '으로'}
                        onPointerDown={(e) => {
                          if (e.button !== 0) return
                          e.preventDefault()
                          drive(dir, e.pointerId)
                          e.currentTarget.setPointerCapture?.(e.pointerId)
                        }}
                        onClick={(e) => {
                          if (e.detail === 0) drive(dir)
                          e.currentTarget.blur()
                        }}
                      >
                        <Badge name="오른쪽" />
                      </button>
                    ))}
                  </div>
                )}
                <div className="grabStack">
                  {rail ? (
                    <strong className="axisRead">
                      {['가로 이동', '세로 이동', '위치 고정'][view.axis ?? 0]}
                    </strong>
                  ) : (
                    <button
                      className="viewKey"
                      aria-label={topView ? '정면으로 보기' : '위에서 보기'}
                      title="시점 전환 (V)"
                      aria-pressed={topView}
                      {...teach('view')}
                      disabled={!!focus && focus !== 'view'}
                      onClick={(e) => {
                        changeView()
                        e.currentTarget.blur()
                      }}
                    >
                      <Badge name="카메라" />
                      {topView ? '정면으로' : '위에서 보기'}
                    </button>
                  )}
                  {scanning(view) ? (
                    <button className="launch grab" onClick={() => pinRail()}>
                      {topView ? '세로 고정' : '가로 고정'}
                    </button>
                  ) : topView ? (
                    <div className="depthKeys">
                      <b>↑ ↓ 앞뒤 조절</b>
                      <small>{coach ? '맞추면 정면으로' : '← → 정면 전환'}</small>
                    </div>
                  ) : (
                    <button
                      className="launch grab"
                      ref={main}
                      {...teach('grab')}
                      disabled={!!guarding || !holding || (!!focus && focus !== 'grab')}
                      data-charge={!guarding && canCharge()}
                      onPointerDown={(e) => {
                        if (!canCharge() || e.button !== 0) return
                        e.currentTarget.setPointerCapture?.(e.pointerId)
                        beginCharge(e.pointerId)
                      }}
                      onContextMenu={(e) => e.preventDefault()}
                      onPointerUp={(e) => finishCharge(e.pointerId)}
                      onClick={(e) => {
                        if (
                          !canCharge() ||
                          (e.detail === 0 &&
                            !charge.current &&
                            !(e.nativeEvent as PointerEvent).pointerType)
                        )
                          drop()
                      }}
                    >
                      <Badge name="뽑기" />
                      {guarding ? (
                        guarding
                      ) : canCharge() ? (
                        <span>
                          뽑기
                          <small>
                            {needed
                              ? loadHint
                              : fragile
                                ? '짧게 누르기'
                                : advanced
                                  ? '길게 · 울트라'
                                  : '길게 · 파워 그립'}
                          </small>
                        </span>
                      ) : (
                        '뽑기'
                      )}
                    </button>
                  )}
                </div>
              </div>
            )}
            {holding && !topView && canCharge() && (
              <div
                className="powerMeter"
                data-advanced={advanced}
                ref={meter}
                hidden
                style={{ '--gold': powerBand * 100 + '%' } as React.CSSProperties}
              >
                {advanced ? (
                  <>
                    <b className="zoneIdle">
                      {fragile ? '충전 없이 지금 떼!' : '금색 +40g　빨강 +70g · 미끄럼 −50%'}
                    </b>
                    <b className="zonePower">
                      {fragile ? '너무 강해! 빈 구간에서 떼' : '파워 그립 +40g · 다음은 울트라!'}
                    </b>
                    <b className="zoneUltra">
                      {fragile ? '너무 강해! 빈 구간에서 떼' : '지금 떼! 울트라 그랩 +70g'}
                    </b>
                  </>
                ) : (
                  <b>금색에서 떼면 +{powerGain}g</b>
                )}
                {view.rig?.slick && !trainingGrip && (
                  <b className="releaseNow">지금 떼! · 파워 그립 +{powerGain}g</b>
                )}
                <i>
                  <span />
                </i>
              </div>
            )}
            {holding && (
              <div
                ref={aimStatus}
                className="aimHint"
                data-strike={view.strike?.action || view.strike?.lean ? 'shift' : view.strike?.kind}
                data-axis={view.strike?.axis}
                data-strike-index={view.strike?.index}
                data-direction={focus}
                key="aim"
                role="status"
              >
                {exhibit ? exhibitHint(view) : null}
              </div>
            )}
          </div>
        )}
        {screen === 'cards' && <Hand p={p} choose={choose} />}
        {screen === 'hub' && (
          <Hub
            prefs={prefs}
            key={tab}
            initial={tab}
            previewDraw={demo?.id === 'pets'}
            previewCollection={demo?.id === 'collection'}
            {...hubEntry}
            openLab={() => openHub(2)}
            p={p}
            start={setGame}
            resume={() => playGame()}
            save={() => persist()}
            close={back}
            sound={() => {
              unlock()
              play('upgrade')
            }}
          />
        )}
        {screen === 'hub' && (
          <UnlockTip
            key={'tab' + tab}
            p={p}
            page={tab}
            save={() => persist(false)}
            resume={() => playGame()}
          />
        )}
        {screen === 'lobby' && !boarding && !tour && canRide(p) && (
          <UnlockTip p={p} page={-2} save={() => persist(false)} />
        )}
        {inGame &&
          holding &&
          !coach &&
          !trainingGrip &&
          !topView &&
          p.trip === 'road' &&
          (!view.crownIntro ||
            view.ticks >= crownTiming.end ||
            prefs.still ||
            matchMedia('(prefers-reduced-motion: reduce)').matches) && (
            <UnlockTip key={stageLabel(p)} p={p} page={-1} save={() => persist(false)} />
          )}
        {screen === 'pause' && (
          <div className="shade">
            <div className="panel" role="dialog" aria-modal="true" aria-label="일시정지">
              <h2>
                {pauseReason === 'armor'
                  ? '보스 파츠 공략'
                  : pauseReason === 'exhibit' && exhibit
                    ? exhibit.item.title + ' 공략'
                    : pauseReason === 'load'
                      ? '집게 하중'
                      : pauseReason === 'cards'
                        ? '장착 카드 효과'
                        : '일시정지'}
              </h2>
              {pauseReason === 'armor' && armor && view.rig ? (
                <section className="howToGrab">
                  <Face id={view.rig.toys[view.rig.bossIndex!]} star={false} />
                  <strong>
                    {armor.name} · 저항 {hp}
                  </strong>
                  <p>
                    {armor.kind === 'ward'
                      ? '보석을 하나 뽑을 때마다 파츠가 하나 떨어져.'
                      : armor.kind === 'cover'
                        ? '위에 쌓인 인형을 치우면 파츠도 하나씩 떨어져.'
                        : armor.kind === 'core'
                          ? '주황색 손잡이가 청록색으로 펴질 때 뽑기 버튼에서 손을 떼!'
                          : '청록색 손잡이에 집게를 맞춰 당겨. 정확히 잡거나 충전하면 저항이 더 많이 줄어.'}
                  </p>
                  <p>파츠 하나당 저항 100. 부술 때마다 공격 폭이 좁아져. 저항이 0이 되면 본체를 뽑아!</p>
                </section>
              ) : pauseReason === 'exhibit' && exhibit && view.rig ? (
                <section className="howToGrab">
                  <Face id={view.rig.toys[view.rig.bonus!]} star={false} />
                  <strong>{exhibit.item.goal}</strong>
                  <p>{exhibit.item.tip}</p>
                  <p>
                    {exhibit.item.id === 'sand' && exhibit.item.variant
                      ? '눈을 두 번 헤치고, 세 번째에 몸통을 잡아. 높이는 그대로 유지돼.'
                      : tactics[exhibit.item.id]}
                  </p>
                </section>
              ) : view.rig?.reinforcement && pauseReason === 'load' ? (
                <div className="weightHelp">
                  <LoadMeter s={view} index={view.rig.cover!} />
                  <p>보스의 지원군은 일반 집게로 들 수 없어요. 붉은 표식에 맞춰 뽑기를 길게 누르세요.</p>
                  <p>
                    {view.rig.ultraReady
                      ? '금색 파워 +40g · 빨간색 울트라 +70g'
                      : '금색에서 떼면 파워 그립 +40g'}
                  </p>
                  <small>출구까지 옮겨야 목표 인형을 구출할 수 있어요.</small>
                </div>
              ) : view.rig?.capacity && pauseReason === 'load' ? (
                <div className="weightHelp">
                  <LoadMeter s={view} index={weighed} />
                  <p>
                    {view.rig.overload
                      ? '한도보다 ' + view.rig.overload + 'g 이상 무거우면 들 수 없어요.'
                      : '집게 한도보다 무거우면 옮기다가 놓치기 쉬워요.'}{' '}
                    {view.rig.giant !== undefined
                      ? '모든 인형이 35g 더 무거워요.'
                      : '상자는 포장 무게 8g을 포함해요.'}
                  </p>
                  <p>
                    {motorReady(p)
                      ? '부품으로 정비소 모터 강화 · 영구 +30g'
                      : '3-4 완료 후 모터 영구 +30g'}
                    <br />
                    강력 모터 · 하중 +100g / 하트 +1
                    {!!crownBoost(p) && (
                      <>
                        <br />
                        보스전 하중 +{crownBoost(p)}g 적용 중
                      </>
                    )}
                  </p>
                  <small>
                    {needed
                      ? excess + 'g 초과 · ' + loadHint
                      : '하중 안에서도 얕게 잡으면 미끄러질 수 있어요.'}
                  </small>
                </div>
              ) : (
                <>
                  <p>
                    {exhibit
                      ? exhibit.item.tip
                      : view.rig?.reinforcement
                        ? view.rig.ultraReady
                          ? '파워 또는 울트라로 보스의 지원군을 먼저 제거하세요'
                          : '파워 그립으로 보스의 지원군을 먼저 제거하세요'
                        : wolf(view.rig)
                          ? wolfHint(view.rig!.event!)
                          : bossSlot !== undefined
                            ? '왕관을 쓴 ' +
                              toyName(view.rig!.toys[bossSlot], view.rig!.forms?.[bossSlot]) +
                              ' 구출'
                            : view.rig?.event?.special === 'pair'
                              ? specialHint(view.rig)
                              : view.rig?.order === 'species'
                                ? '같은 종류의 인형을 구출하세요'
                                : view.rig?.order === 'exact'
                                  ? '민트색으로 표시된 경품만 구출하세요'
                                  : view.rig?.target !== undefined
                                    ? '민트색 목표 인형을 뽑으세요'
                                    : p.trip === 'tower' || !p.contract
                                      ? '아무 인형이나 구출 · 목표 인형은 코인 +5'
                                      : '자유 구출 · 목표 인형으로 별 3개 모으면 코인 2배'}
                  </p>
                  {p.trip === 'road' && p.partner >= 0 && (
                    <p>
                      {names[p.partner]} · {companionEffect(p, p.partner).join(' +')}
                      {petAssist(p, p.partner) && (
                        <>
                          <br />
                          {petAssist(p, p.partner)}
                        </>
                      )}
                      {petExtra(p, p.partner) && (
                        <>
                          <br />
                          {petExtra(p, p.partner)}
                        </>
                      )}
                      {crowned(p, p.partner) && (
                        <>
                          <br />
                          {royalSkills[p.partner]}
                        </>
                      )}
                    </p>
                  )}
                  {view.rig &&
                  p.trip === 'road' &&
                  (view.rig.reach || view.rig.magnet || view.rig.kit?.wide || view.rig.boxReach) ? (
                    <AimChart rig={view.rig} tap={Math.round((18 * prefs.speed) / 100)} />
                  ) : null}
                  {p.trip === 'road' && p.stageCards.length > 0 && (
                    <div className="cardDetails">
                      {p.stageCards.map((id) => (
                        <div key={id} data-grade={passGrade[id]}>
                          <Stamp id={id} />
                          <div>
                            <b>
                              {passes[id][0]} · {passes[id][2]}
                            </b>
                            <small>
                              <span className="skillGrade">
                                <Crest tier={passGrade[id]} />
                                <span className="gradeName">{grades[passGrade[id]]}</span>
                              </span>
                              <span>
                                {id === 9 && view.rig
                                  ? spanChange(view.rig)
                                  : id === 5 && p.fever
                                    ? '코인 2배가 끝나면 다시 적용돼요'
                                    : passes[id][1]}
                              </span>
                            </small>
                          </div>
                        </div>
                      ))}
                      <p>이번 보스전까지 적용</p>
                    </div>
                  )}
                </>
              )}
              {
                <div className="pauseRow">
                  {settingsButton}
                  <button onClick={() => navigate('lobby')} disabled={!selectable && !holding}>
                    {demo ? '체험실로' : '로비로'}
                  </button>
                </div>
              }
              <button className="primary" autoFocus onClick={back}>
                <Icon name="play" />
                계속하기
              </button>
            </div>
          </div>
        )}
      </main>
      {debug && <Log />}
    </>
  )
}
record('open', { start: 0 })
function PracticeRoom() {
  const [active, select] = useState(() => practiceById(launchParams.get('play')))
  const [last, remember] = useState<Practice>()
  if (!active)
    return (
      <PracticeMenu
        initial={last}
        choose={(entry) => {
          unlock()
          play('start')
          select(entry)
        }}
      />
    )
  return (
    <App
      demo={active}
      leave={() => {
        remember(active)
        select(undefined)
      }}
    />
  )
}
function GameRoot() {
  useBrowserBack()
  return practiceMode ? <PracticeRoom /> : <App />
}
createRoot(document.getElementById('root')!).render(<GameRoot />)
