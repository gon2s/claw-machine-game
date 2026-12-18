import { useBackLayer } from './claw-back.ts'
import React, { useState } from 'react'
import { Badge, DialArrow, GameTabs, Item } from './claw-icons.tsx'
import { Face, Glyph } from './claw-ui.tsx'
import { Stage } from './claw-stage.tsx'
import {
  available,
  has,
  latest,
  names,
  perks,
  ranks,
  valid,
  type Board,
  type Journey,
  type Trip,
} from './claw-journey.ts'
import type { Preferences } from './claw-settings.tsx'

type ActivityProps = {
  p: Journey
  prefs: Preferences
  online: boolean
  start: (mode: Trip, code?: string) => void
}
const presets = ['121010', '301111', '632212']
const specs = [
  ['목표 인형', '도감', names.slice(0, 8)],
  ['이동 속도', '조작', ['느림', '보통', '빠름', '터보']],
  ['이동 폭', '뽑기', ['고정', '왕복', '큰 왕복']],
  ['방해 공', '방해공', ['없음', '왼쪽', '오른쪽']],
  ['시작 위치', '노선도', ['왼쪽', '가운데', '오른쪽']],
  ['조명', '화면', ['야간', '석양', '청록']],
] as const
export function MachineLab({
  p,
  prefs,
  online,
  start,
  save,
  install,
  publish,
  clear,
}: {
  save: () => void
  install: () => void
  publish: (title: string) => Promise<void>
  clear: () => void
} & ActivityProps) {
  const [field, pick] = useState(0)
  const [title, name] = useState('')
  const [sending, send] = useState(false)
  const [share, open] = useState(false)
  useBackLayer(share, () => open(false))
  const [copied, copy] = useState('')
  const proof = p.proof > 0 && p.proofX > 0
  const [label, , options] = specs[field]
  const setting = Number(p.design[field])
  function change(i: number) {
    if (i === setting) return
    p.design = p.design.slice(0, field) + i + p.design.slice(field + 1)
    p.proof = 0
    clear()
    copy('')
    save()
  }
  const busy = p.trip === 'tower'
  return (
    <div className="machineLab">
      <div className="labGlass">
        <Stage
          prefs={prefs}
          p={p}
          kind="arcade"
          id={Number(p.design[0])}
          car={Number(p.design[5])}
          design={p.design}
          label="제작 중인 기계"
        />
        <div className="labSockets">
          {specs.map(([n, art], i) => (
            <button
              key={n}
              aria-pressed={i === field}
              onClick={() => {
                pick(i)
                open(false)
                clear()
              }}
              data-spec={i}
            >
              {i === 0 ? (
                <Face id={Number(p.design[0])} star={false} />
              ) : i === 3 ? (
                <i className="bumperIcon" />
              ) : (
                <Badge name={art} />
              )}
              <b>{n}</b>
            </button>
          ))}
        </div>
        <div className="serial">
          <b>{proof ? '인증 완료' : '설계 중'}</b> {p.design}
        </div>
      </div>
      <div className="labTray" key={share ? 'share' : field}>
        {share && proof ? (
          <>
            <h3>내 기계 공유</h3>
            <button
              className="copyCode"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(p.design)
                  copy('복사 완료')
                } catch {
                  copy('이 번호를 알려줘')
                }
              }}
            >
              {p.design}
              <small>{copied || '코드 복사'}</small>
            </button>
            {online ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (sending || !title.trim()) return
                  send(true)
                  try {
                    await publish(title.trim())
                  } finally {
                    send(false)
                  }
                }}
              >
                <input
                  aria-label="기계 이름"
                  maxLength={20}
                  placeholder="기계 이름"
                  value={title}
                  onChange={(e) => name(e.target.value)}
                />
                <button disabled={!title.trim() || sending}>
                  {sending ? '등록 중' : '서버에 등록'}
                </button>
              </form>
            ) : (
              <p>친구가 도전 메뉴에서 이 번호를 입력하면 돼.</p>
            )}
            <button
              onClick={() => {
                open(false)
                clear()
              }}
            >
              설계로 돌아가기
            </button>
          </>
        ) : (
          <>
            <div className="specDial">
              <button
                aria-label="이전 옵션"
                onClick={() => change((setting + options.length - 1) % options.length)}
              >
                <DialArrow />
              </button>
              <div>
                <small>{label}</small>
                <strong key={setting}>{options[setting]}</strong>
              </div>
              <button aria-label="다음 옵션" onClick={() => change((setting + 1) % options.length)}>
                <DialArrow next />
              </button>
            </div>
            <div className="specChoices">
              {options.map((n, i) => (
                <button key={n} aria-pressed={setting === i} aria-label={n} onClick={() => change(i)}>
                  {field === 0 ? <Face id={i} star={false} /> : n}
                </button>
              ))}
            </div>
            <p>
              {busy
                ? '타워 도전을 끝내면 테스트할 수 있어.'
                : proof
                  ? '설계를 바꾸면 다시 인증해야 해.'
                  : field === 1 && p.design[2] === '0'
                    ? '이동 폭을 왕복으로 바꾸면 속도가 적용돼.'
                    : '민트색 목표를 구출하면 공유 코드가 열려!'}
            </p>
            <div className="testKeys">
              <button className="wide arcadeAction" disabled={busy} onClick={() => start('test')}>
                <Glyph name="play" />
                {proof ? '재시험' : '직접 테스트'}
              </button>
              {proof && (
                <>
                  <button disabled={!has(p, 0) || p.installed === p.design} onClick={install}>
                    {p.installed === p.design ? '설치됨' : has(p, 0) ? '오락실 설치' : '오락실 필요'}
                  </button>
                  <button
                    onClick={() => {
                      open(true)
                      clear()
                    }}
                  >
                    공유
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

function Tower({ p, start, resume }: { p: Journey; start: ActivityProps['start']; resume: () => void }) {
  const [confirm, ask] = useState(false)
  useBackLayer(confirm, () => ask(false))
  const active = p.trip === 'tower',
    floor = active ? p.floor : 1
  const buffs = p.buffs.map((n, i) => (n ? perks[i] + ' ×' + n : '')).filter(Boolean)
  return (
    <div className="towerScene">
      <Item tile={27} className="towerArt" />
      <div className="towerBest">
        <Badge name="도전" />
        최고 {p.record}층
      </div>
      <h3>
        무한 타워 <em>{floor}층</em>
      </h3>
      {active ? (
        <>
          <p>보호 {p.shields}회 · 장비와 펫은 쉬는 중</p>
          <div className="buffLine">
            {buffs.length ? buffs.map((b) => <b key={b}>{b}</b>) : '첫 구출 후 타워 카드 선택'}
          </div>
          {confirm ? (
            <>
              <p>포기하면 이번 타워 카드가 사라져.</p>
              <div className="choicePair">
                <button onClick={() => ask(false)}>취소</button>
                <button onClick={() => start('road')}>도전 포기</button>
              </div>
            </>
          ) : (
            <>
              <button className="arcadeAction" onClick={resume}>
                계속하기
                <Glyph name="play" />
              </button>
              <button className="retire" onClick={() => ask(true)}>
                도전 포기
              </button>
            </>
          )}
        </>
      ) : (
        <>
          <p>
            장비와 펫 없이, 매 층 카드 한 장.
            <br />
            실패하면 타워 카드는 초기화돼.
          </p>
          <b className="towerBonus">
            <Badge name="왕관" />
            10층마다 특수 기계 · 코인 +100 · 부품 +10
          </b>
          <button className="wide arcadeAction" onClick={() => start('tower')}>
            1층부터 도전
            <Glyph name="play" />
          </button>
        </>
      )}
    </div>
  )
}
export function Trials({
  p,
  prefs,
  online,
  list,
  openLab,
  start,
  resume,
}: ActivityProps & { list: Board[]; resume: () => void; openLab: () => void }) {
  const tower = available(p, 'tower'),
    busy = p.trip === 'tower'
  const lab = available(p, 'test')
  const [page, open] = useState(tower ? 0 : 1)
  const [code, enter] = useState('')
  const training = page === 1
  const [machine, pick] = useState(0)
  const choice = training ? presets[machine] : valid(code) ? code : undefined
  return (
    <div className="trials">
      {!busy && (
        <GameTabs
          label="도전 종목"
          current={page}
          onPick={(i) => (i === 3 ? openLab() : open(i))}
          ping={lab && latest(p, 2) ? 3 : -1}
          options={[
            ['타워', '무한 타워'],
            ['조작', '연습'],
            ['친구', '친구 기계'],
            ...(lab ? [['제작', '제작'] as const] : []),
          ]}
        />
      )}
      {busy && lab && (
        <button className="towerLab" onClick={openLab}>
          <Badge name="제작" />
          기계 제작
        </button>
      )}
      {page === 0 ? (
        tower ? (
          <Tower {...{ p, start, resume }} />
        ) : (
          <div className="towerScene lockedTower">
            <Badge name="타워" />
            <h3>무한 타워</h3>
            <p>구출 {ranks.find((r) => r.key === 'tower')!.wins - p.road}회 남음</p>
            <button className="arcadeAction" onClick={() => open(1)}>
              연습 기계 보기
            </button>
          </div>
        )
      ) : (
        <div className="vsRoom" key={page}>
          <Stage
            prefs={prefs}
            kind="arcade"
            design={choice}
            car={Number(choice?.[5] ?? 0)}
            id={Number(choice?.[0] ?? 2)}
            label="도전할 기계"
          />
          {training ? (
            <>
              <h3>민트색 인형을 구출해 봐!</h3>
              {presets.map((id, i) => (
                <article key={id} data-chosen={machine === i}>
                  <button
                    className="choosePractice"
                    aria-pressed={machine === i}
                    onClick={() => pick(i)}
                  >
                    <Face id={Number(id[0])} star={false} />
                    <span>
                      {['화물 터미널', '연못 건너기', '빙하 특급'][i]}
                      <small>
                        {id} · {p.personal[id] ? (p.personal[id] / 60).toFixed(2) + '초' : '기록 없음'}
                      </small>
                    </span>
                  </button>
                  <button onClick={() => start('visit', id)}>도전</button>
                </article>
              ))}
              <p>인형을 눌러 미리 보기 · 첫 성공 시 코인 +25</p>
            </>
          ) : (
            <>
              <div className="codeDock">
                <input
                  value={code}
                  placeholder="공유 코드 6자리"
                  aria-label="공유 코드"
                  inputMode="numeric"
                  maxLength={6}
                  onChange={(e) => enter(e.target.value.replace(/\D/g, ''))}
                />
                <button disabled={!valid(code)} onClick={() => start('visit', code)}>
                  도전
                </button>
              </div>
              <p>
                {code.length === 6 && !valid(code)
                  ? '기계 번호를 다시 확인해 줘.'
                  : valid(code)
                    ? '민트색 목표를 구출하면 성공!'
                    : '친구가 제작한 기계의 번호를 입력해.'}
              </p>
              <h3>{online ? '서버 기계 ' + list.length + '대' : '코드로만 도전 가능'}</h3>
              <div className="vsList">
                {list.map((b) => (
                  <article key={b.code}>
                    <div>
                      <b>{b.name}</b>
                      <small>
                        {b.code} · 성공 {b.wins}/{b.plays} · {(b.best / 60).toFixed(2)}초
                      </small>
                    </div>
                    <button onClick={() => start('visit', b.code)}>도전</button>
                  </article>
                ))}
                {!list.length && (
                  <p>{online ? '아직 등록된 기계가 없어.' : '서버에 연결하면 기계 목록이 열려.'}</p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
