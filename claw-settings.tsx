import { useBackLayer } from './claw-back.ts'
import { DemoLoop } from './claw-ui.tsx'
import { Stage } from './claw-stage.tsx'
import React from 'react'
import { BackKey, Badge, GameTabs } from './claw-icons.tsx'
export const defaults = {
  effects: 70,
  effectsOff: false,
  music: 0,
  speed: 100,
  swap: false,
  still: false,
  flat: false,
}
export type Preferences = typeof defaults
export function readPrefs(text: string | null): Preferences {
  const prefs = { ...defaults }
  try {
    const saved = JSON.parse(text || '{}')
    for (const key of ['effects', 'music', 'speed'] as const) {
      const v = saved[key]
      if (Number.isFinite(v))
        prefs[key] = Math.max(key === 'speed' ? 60 : 0, Math.min(key === 'speed' ? 140 : 100, v))
    }
    for (const key of ['swap', 'still', 'flat', 'effectsOff'] as const) prefs[key] = saved[key] === true
  } catch {}
  return prefs
}

// One short, seamless music-box loop. Only allocate it if the player turns it on.
export function railway(ctx: AudioContext) {
  const rate = ctx.sampleRate,
    beat = 0.375
  const audio = ctx.createBuffer(1, Math.round(rate * beat * 64), rate)
  const data = audio.getChannelData(0)
  function tone(t: number, n: number, volume: number, length: number) {
    const start = Math.round(t * beat * rate)
    const w = (Math.PI * 2 * 440 * 2 ** ((n - 69) / 12)) / rate
    const count = Math.round(length * rate)
    for (let j = 0; j < count; j++) {
      const envelope = Math.min(j / (rate * 0.018), 1) * (1 - j / count) ** 3
      data[(start + j) % data.length] +=
        volume * envelope * (Math.sin(j * w) + 0.14 * Math.sin(j * w * 2))
    }
  }
  const chords = [
    [48, 55, 64, 71],
    [43, 55, 62, 69],
    [45, 52, 60, 67],
    [41, 48, 57, 64],
    [50, 57, 65, 72],
    [43, 50, 59, 65],
    [48, 55, 64, 71],
    [43, 55, 62, 69],
  ]
  const tune = [
    [72, 76, 79, 83],
    [81, 79, 74, 71],
    [72, 76, 79, 76],
    [77, 76, 72, 69],
    [74, 77, 81, 84],
    [83, 79, 77, 74],
    [76, 79, 83, 79],
    [74, 71, 67, 71],
  ]
  chords.forEach((c, i) => {
    tone(i * 8, c[0], 0.16, 2.6)
    for (const j of [1, 2, 3, 5, 6]) tone(i * 8 + j, c[j < 4 ? j : 7 - j], 0.056, 1.3)
    tune[i].forEach((n, j) => tone(i * 8 + [0, 2, 3.5, 6][j], n, 0.08, 1.6))
  })
  const player = ctx.createBufferSource(),
    gain = ctx.createGain()
  gain.gain.value = 0
  player.buffer = audio
  player.loop = true
  player.connect(gain).connect(ctx.destination)
  player.start()
  return { player, gain }
}
const lessons = [
  [
    '집게 조준',
    '앞뒤는 위에서, 좌우는 정면에서',
    '위에서 ↑↓로 가로선을 맞춰. ←→를 누르면 정면으로 돌아와. 세로선까지 맞으면 뽑기!',
    1,
  ],
  [
    '집게 하중',
    '인형 무게와 비교해 봐',
    '주황색은 미끄럼 주의, 빨간색은 들기 불가야. 4스테이지부터 하중계를 눌러 필요한 하중을 확인해 봐. 모터를 강화하면 영구 +30g.',
    6,
  ],
  [
    '방해 공',
    '10-1부터 빨간 공 등장',
    '빨간 공이 지나간 뒤에 뽑아. 특수 기계에도 공이 나타나. 청소 로봇을 고르면 이번 스테이지에서 공이 사라져.',
    4,
  ],
  [
    '구출 판정',
    '출구까지 버텨야 성공',
    '구출 후 카드 선택에 안전 고리가 나오면 눌러 장착해. 조준 여유가 18mm 늘고 깊게 잡으면 옆 미끄럼을 막아 줘. 한도보다 무거우면 놓칠 수 있어.',
    0,
  ],
  [
    '별 모으기',
    '별 3개면 코인 2배',
    '2스테이지부터 목표 인형을 구하면 별을 모을 수 있어. 별이 3개 모이면 다음 구출 3번은 코인이 2배야.',
    5,
  ],
  [
    '보스전',
    '금빛 테두리의 왕관 인형이 목표',
    '기본 하트 3개에 왕관 위 인형 하나당 1개 추가! 한 번 뽑을 때마다 하트 하나를 써. 하트가 다 떨어지면 첫 단계로 돌아가.',
    8,
  ],
  [
    '강화 카드',
    '한 스테이지에 세 장',
    '카드는 고르는 즉시 적용돼. 하트를 다 쓰면 첫 단계로 돌아가서 카드를 다시 골라. 장비 강화는 유지돼.',
    9,
  ],
  [
    '점보 인형',
    '9-4 완료 후 10-1에서 등장!',
    '모두 35g 더 무거워. 8-1에서 배운 파워 그립을 써 봐. 뽑기를 길게 누르고 금색에서 떼면 이번만 +40g!',
    4,
  ],
  [
    '코인과 부품',
    '모터와 장비는 영구 강화',
    '교환 버튼을 누르면 30코인이 부품 2개로 바뀌어. 길게 누르면 계속 교환해. 부품으로 집게와 펫을 강화해 봐.',
    3,
  ],
  [
    '펫 뽑기와 강화',
    '12-1 뽑기 · 14-1 고급 강화',
    '보스 펫은 일반부터 에픽까지야. 부품으로 강화해. 뽑기 펫은 레어부터 전설까지고, 강화할 때 같은 펫과 부품이 필요해. 뽑기권은 11-4부터 두 스테이지마다 한 장 받아.',
    10,
  ],
  [
    '펫과 열차',
    '펫 6-1 · 열차 18-1 · 승무원 23-1',
    '펫은 한 마리만 장착해. 같은 레벨에 같은 능력이면 등급이 높을수록 강해. 전설은 추가 효과도 있어. 승무원은 열차에서 코인을 벌어.',
    10,
  ],
  [
    '울트라 그랩',
    '12-1부터 금색 다음은 빨간색',
    '뽑기를 길게 눌러 금색에서 떼면 +40g, 빨간색에서 떼면 +70g이야. 빨간색은 깊게 잡았을 때 미끄럼 확률도 절반으로 줄여 줘.',
    4,
  ],
  [
    '카드 교체',
    '카드를 고를 때마다 첫 교체 무료',
    '두 번째는 부품 1개, 세 번째는 2개, 그 뒤에는 매번 3개를 써. 교체권을 쓰면 부품이 들지 않아.',
    9,
  ],
] as const
function Manual({ prefs }: { prefs: Preferences }) {
  const [at, pick] = React.useState(0)
  const [, title, tip, demo] = lessons[at]
  return (
    <div className="manual">
      <div className="lessonArt" key={at}>
        <DemoLoop id={demo} />
        <h3>{title}</h3>
        <p>{tip}</p>
        {at === 0 && <b>현재 방향키 한 번 ≈ {Math.round((18 * prefs.speed) / 100)}mm</b>}
      </div>
      <div className="lessonIndex">
        {lessons.map(([label], i) => (
          <button key={label} aria-pressed={at === i} onClick={() => pick(i)}>
            {label}
          </button>
        ))}
      </div>
      <button className="arcadeAction" onClick={() => pick((at + 1) % lessons.length)}>
        다음 팁{' '}
        <span>
          {at + 1} / {lessons.length}
        </span>
        <Badge name="오른쪽" />
      </button>
    </div>
  )
}
export function Settings({
  prefs,
  quiet,
  change,
  toggle,
  back,
  guide,
  sample,
  failed,
}: {
  prefs: Preferences
  quiet: boolean
  change: (changes: Partial<Preferences>) => void
  toggle: () => void
  back: () => void
  guide?: () => void
  sample: () => void
  failed: boolean
}) {
  const settingsBody = React.useRef<HTMLDivElement>(null)
  const [mode, setMode] = React.useState(0)
  React.useLayoutEffect(() => {
    if (settingsBody.current) settingsBody.current.scrollTop = 0
  }, [mode])
  const [help, showHelp] = React.useState(false)
  useBackLayer(help, () => showHelp(false))
  if (help)
    return (
      <section className="hub stationPage settings" aria-label="도움말">
        <header>
          <BackKey
            autoFocus
            className="helpBack"
            aria-label="설정으로 돌아가기"
            onClick={() => showHelp(false)}
          />
          <b>
            <Badge name="조작법" /> 도움말
          </b>
          <span />
        </header>
        <div className="eventPage">
          <Manual prefs={prefs} />
        </div>
      </section>
    )
  const effectsOn = !prefs.effectsOff && prefs.effects > 0
  const slider = (key: 'effects' | 'music' | 'speed', title: string) => (
    <label className="dial">
      <span>
        {title}
        <b>{prefs[key]}%</b>
      </span>
      <input
        type="range"
        style={
          {
            '--fill': (key === 'speed' ? (prefs[key] - 60) * 1.25 : prefs[key]) + '%',
          } as React.CSSProperties
        }
        aria-label={title}
        min={key === 'speed' ? 60 : 0}
        max={key === 'speed' ? 140 : 100}
        step={key === 'speed' ? 10 : 5}
        value={prefs[key]}
        disabled={(key !== 'speed' && quiet) || (key === 'effects' && prefs.effectsOff)}
        onChange={(e) => change({ [key]: Number(e.currentTarget.value) })}
        onPointerUp={() => {
          if (key === 'effects') sample()
        }}
        onKeyUp={() => {
          if (key === 'effects') sample()
        }}
      />
    </label>
  )
  const option = (key: 'swap' | 'still' | 'flat', name: string, description: string) => (
    <button
      role="switch"
      className="setting"
      title={description}
      aria-label={name}
      aria-checked={prefs[key]}
      onClick={() => change({ [key]: !prefs[key] })}
    >
      <span>
        {name}
        <small>{description}</small>
      </span>
      <i />
    </button>
  )
  return (
    <section className="hub stationPage settings" aria-label="설정">
      <header>
        <BackKey autoFocus className="settingsBack" aria-label="뒤로" onClick={back} />
        <b>
          <Badge name="설정" /> 설정
        </b>
        <span>{failed ? '저장 실패' : '자동 저장'}</span>
      </header>
      <div className="roomScroll settingsBody" ref={settingsBody}>
        <Stage
          kind={mode === 0 ? 'sound' : mode === 1 ? 'stick' : 'train'}
          prefs={prefs}
          quiet={quiet}
          checked={mode === 0 ? effectsOn : undefined}
          action={
            mode === 0
              ? () => change({ effectsOff: effectsOn, effects: prefs.effects || defaults.effects })
              : mode === 1
                ? () => change({ swap: !prefs.swap })
                : () => change({ still: !prefs.still })
          }
          label={
            mode === 0
              ? '효과음'
              : mode === 1
                ? '좌우 바꾸기'
                : prefs.still
                  ? '움직임 켜기'
                  : '움직임 줄이기'
          }
        />
        <GameTabs
          attr="data-setting"
          label="설정 항목"
          current={mode}
          onPick={(i) => (i === 3 ? showHelp(true) : setMode(i))}
          options={[
            ['소리', '소리'],
            ['조작', '조작'],
            ['화면', '화면'],
            ['조작법', '도움말'],
          ]}
        />
        <div className="scroll">
          <div className="consolePanel" hidden={mode !== 0}>
            <button
              className="setting"
              role="switch"
              aria-checked={quiet}
              aria-label="전체 음소거"
              onClick={toggle}
            >
              전체 음소거
              <i />
            </button>
            {slider('effects', '효과음 음량')}
            {slider('music', '배경음악')}
          </div>
          <div className="consolePanel" hidden={mode !== 1}>
            {guide && (
              <button className="setting replayGuide" onClick={guide}>
                <span>조작법 다시 보기</span>
                <Badge name="오른쪽" />
              </button>
            )}
            {slider('speed', '이동 속도')}
            {option('swap', '방향키 오른쪽에 놓기', '뽑기 버튼과 방향키의 위치를 바꿔요.')}
          </div>
          <div className="consolePanel" hidden={mode !== 2}>
            {option('still', '화면 움직임 줄이기', '카메라 시차와 배경 움직임을 줄여요.')}
            {option('flat', '2D 모드', '3D 화면이 끊기면 켜 보세요.')}
          </div>
          <button
            className="resetPrefs"
            onClick={() => {
              change(defaults)
              if (quiet) toggle()
            }}
          >
            설정만 초기화
          </button>
        </div>
      </div>
    </section>
  )
}
