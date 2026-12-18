import { voices } from './claw-story.ts'
import { storyEnabled, Ticket } from './claw-storybook.tsx'
import { Landmark } from './claw-map.tsx'
import { lastDragon } from './claw-creatures.ts'
import { Badge, Item } from './claw-icons.tsx'
import React from 'react'
import {
  Crest as GradeCrest,
  Amount,
  Burst,
  Face,
  Money,
  Glyph,
  GradeTag,
  Mass,
  WeightIcon,
} from './claw-ui.tsx'
import {
  remainingLives,
  available,
  names,
  toyName,
  motorMax,
  motorReady,
  gripUnlock,
  bossGain,
  crewGrade,
  petGrade,
  companionEffect,
  petExtra,
  royalLoad,
  gates,
  upgrades,
  district,
  regions,
  routeLength,
  stageLabel,
  cabinetKind,
  cabinetLabel,
  campaignProgress as progress,
  secretBoss,
  royalToy,
  stageNo,
  stageUnlock,
  petTicketAt,
  royalSkills,
  type Journey,
} from './claw-journey.ts'
import { liftReading, powerBand, powerGain, ultraGain, slickRisk, type State } from './claw-engine.ts'

export type Haul = {
  letter: boolean
  redraws: number
  coins: number
  parts: number
  first: boolean
  pet: boolean
  newPet: boolean
  marked: boolean
  doubled: boolean
}

export function PrizeStar() {
  return <Item tile={38} />
}
function Pincer({ closed = false }: { closed?: boolean }) {
  return <Item tile={closed ? 21 : 37} className="pincer" />
}
function Crest({
  form,
  toy,
  star,
  loss,
  jam,
  first,
}: {
  form?: number
  toy?: number
  star: boolean
  loss: boolean
  jam: boolean
  first: boolean
}) {
  return (
    <div className="crest" aria-hidden="true">
      <svg
        viewBox="0 0 320 156"
        className="laurels"
        strokeWidth="4"
        strokeLinejoin="round"
        stroke="#15203d"
      >
        {[1, -1].map((d) => (
          <g key={d} transform={d === 1 ? '' : 'translate(320) scale(-1 1)'}>
            {loss ? (
              <path d="M71 59 28 36l9 27-21 5 40 20-5-18z" fill="#85b6f1" />
            ) : (
              <>
                <path
                  d="M111 69Q54 64 8 33l21 43 24 7-17 4 20 20 21 1-12 8 37 13 34-32Z"
                  fill="#ffc24a"
                />
                <path d="M98 77 22 48l15 21 59 20M96 95l-41-6 12 10 30 4" fill="#fff7c4" stroke="none" />
                <path d="M68 13l4 13 13 4-13 4-4 13-4-13-13-4 13-4Z" stroke="none" fill="#ffffb8" />
              </>
            )}
          </g>
        ))}
        <circle cx="160" cy="80" r="72" fill={loss ? '#587ca5' : '#f5a540'} />
        <circle
          cx="160"
          cy="77"
          r="65"
          stroke={loss ? '#bbdbff' : '#fffac6'}
          fill={loss ? '#182e53' : '#9d5029'}
        />
      </svg>
      <div className="crestCore">
        {loss && <Pincer />}
        {jam ? (
          <i className="jamOrb" />
        ) : toy !== undefined ? (
          <div className="prizeFace">
            <Face id={toy} form={form} star={star} />
          </div>
        ) : loss ? (
          <i className="emptyGrip" />
        ) : (
          <Pincer closed />
        )}
      </div>
      {first && <b className="newCatch">NEW</b>}
    </div>
  )
}
function GripGuide() {
  return (
    <div className="gripGuide">
      <b>파워 그립으로 잡아 봐!</b>
      <span>
        뽑기 길게 누르기{' '}
        <i aria-hidden="true" style={{ '--gold': powerBand * 100 + '%' } as React.CSSProperties}>
          <span />
        </i>{' '}
        금색에서 떼기
      </span>
    </div>
  )
}
import { guideResult } from './claw-exhibits.ts'
import { GemSockets } from './claw-boss-ui.tsx'
import { crystalGrab, crystalCount } from './claw-boss.ts'
import { pairStart } from './claw-special.ts'
import { v3 } from './claw-v3.ts'
import { wolf, diversion, phaseWin, gifts } from './claw-v2.ts'
function diagnosis(s: State) {
  if (s.rig?.reinforcement)
    return [
      '제거 실패!',
      !s.powered && s.pick === s.rig.cover ? '지원군은 파워 그립이 필요해' : '보스의 지원군이 남아 있어',
      '붉은 표식이 있는 인형을 잡아!',
    ]
  const exhibit = guideResult(s)
  if (exhibit) return exhibit
  if (s.rig?.event?.trial?.carrier !== undefined && s.failure === 'wrong')
    return ['결계에 막혔어!', '보석 인형을 찾아봐', '파란 보석이 달린 인형을 잡아!']
  if (s.rig?.event?.special === 'delivery' && s.failure === 'rim')
    return ['출구 밖이야!', '인형이 기계 안으로 떨어졌어', '초록 구간에서 놓기를 눌러 봐']
  if (s.rig?.event?.special === 'pair' && s.failure === 'wrong')
    return ['다른 상자야!', '첫 상자와 번호가 달라', '기억한 위치에서 다시 뽑아!']

  if (wolf(s.rig) && s.failure === 'wrong' && s.rig!.event!.shadows?.length) {
    const fakes = s.rig!.event!.shadows!
    if (v3)
      return s.decoyPop
        ? [
            '분신이었어!',
            '평범한 인형으로 돌아갔어',
            fakes.length === 1 ? '마지막 한 마리를 뽑아!' : '남은 두 마리 중 하나가 본체야!',
          ]
        : ['아깝다!', '본체를 잡지 못했어', '같은 모습의 인형을 노려 봐!']
    if (!fakes.includes(s.pick))
      return ['다른 인형이야!', '금빛 눈의 늑대를 찾아봐', '본체는 발 아래 그림자가 있어']
    return [
      '분신이었어!',
      '분신은 발 아래 그림자가 없어',
      fakes.length === 1 ? '이제 왕관 늑대를 뽑아!' : '금빛 눈과 그림자가 있는 본체를 뽑아!',
    ]
  }
  const boss = s.rig?.bossIndex !== undefined
  return {
    jam: [
      '덜컥!',
      '빨간 공에 부딪혔어',
      s.rig?.patrol ? '공이 지나간 뒤에 뽑아 봐' : '공 옆으로 살짝 옮겨 봐',
    ],
    wrong: boss
      ? ['아차!', '왕관이 없는 경품이야', '금빛 테두리가 구출 목표야']
      : ['다른 인형이야!', '목표 인형을 찾아봐', '민트색 테두리가 힌트야'],
    miss: ['헛손질!', '인형을 비껴갔어', '위에서 보기로 앞뒤를 맞춰 봐'],
    contact: ['아슬아슬!', '집게발이 안 걸렸어', '주변이 빈 인형을 노려 봐'],
    edge: ['앗, 미끌!', '끝에 살짝 걸렸어', '정면의 세로선도 맞춰 봐'],
    offset: ['앗, 미끌!', '한쪽으로 쏠렸어', '인형 한가운데를 노려 봐'],
    crowd: ['앗, 걸렸다!', '옆 인형에 걸렸어', '주변이 빈 인형을 노려 봐'],
    weight: ['너무 무거워!', '하중을 넘어 미끄러졌어', '부품으로 모터를 강화해 봐'],
    strain: ['힘이 부족해!', '집게가 무게를 못 버텼어', '정비소에서 모터를 강화해 봐'],
    lost: ['아깝다!', '집게발 사이로 쏙 빠졌어', '다른 인형과 떨어진 쪽을 노려 봐'],
    slip: ['앗, 미끌!', '운반 중에 미끄러졌어', '위에서 앞뒤를 맞추고 몸통 중앙을 노려 봐'],
    rim: ['아깝다!', '출구 턱에 걸렸어', '한 번 더 잡아 보자!'],
  }[s.failure ?? 'miss']
}
type Props = {
  p: Journey
  s: State
  beat: 'catch' | 'pet' | 'clear'
  cleared: boolean
  supportWin: boolean
  defeat: boolean
  haul: Haul | null
  summary: string[]
}
function StageRewards({
  summary,
  form,
  p,
  toy,
  haul,
  jackpot,
}: {
  p: Journey
  toy: number
  form?: number
  haul: Haul | null
  summary: string[]
  jackpot: boolean
}) {
  const no = ((p.contract - 1) % routeLength) + 1
  return (
    <div className="bubble stageVictory" data-beat="catch" role="status">
      <Burst />
      <div className="crownPortrait">
        <Crest
          form={form}
          toy={toy}
          star={p.evolved[toy]}
          loss={false}
          jam={false}
          first={!!haul?.first}
        />
        <Badge name="왕관" />
      </div>
      <h2 className="prizeRibbon">
        <span>{toy === lastDragon ? '암흑 드래곤 구출!' : no + ' 스테이지 완료!'}</span>
      </h2>
      <div className="caughtName">
        <GradeTag tier={haul?.pet ? petGrade(toy) : crewGrade(p, toy)} />
        {toyName(toy, form)}
      </div>
      {storyEnabled && p.contract <= routeLength && <div className="memoryLine">“{voices[no - 1]}”</div>}
      {summary.some((t) => /정밀 코어|도면 획득|급행권/.test(t)) ? (
        <div className="forgeLoot">
          {summary
            .filter((t) => /정밀 코어|도면 획득|급행권/.test(t))
            .map((t) => (
              <span key={t}>{t}</span>
            ))}
        </div>
      ) : storyEnabled && p.contract <= routeLength ? null : (
        <div className="fourStops" aria-label="네 단계 모두 완료">
          {[1, 2, 3, 4].map((n) => (
            <i key={n}>
              <PrizeStar />
            </i>
          ))}
        </div>
      )}
      {haul && (
        <div className="haulTotals stageLoot" aria-label="획득 보상">
          <strong>
            <Money kind="coins" value={haul.coins} plus />
            <small>코인</small>
          </strong>
          <strong>
            <Money kind="parts" value={haul.parts} plus />
            <small>부품</small>
          </strong>
          {!!haul.redraws && (
            <strong>
              <span className="redrawPrize">
                <Glyph name="refresh" />
                <Amount value={'+' + haul.redraws} />
              </span>
              <small>교체권</small>
            </strong>
          )}
        </div>
      )}
      {jackpot && <p className="starResult">다음 3회 코인 2배</p>}
    </div>
  )
}
function NextStage({ p, toy }: { p: Journey; toy: number }) {
  const region = regions[district(p)]
  const newZone = stageNo(p) === region.first
  const unlock = progress(p).next
  const nextToy = royalToy(stageNo(p))
  const hidden = secretBoss(p, stageNo(p))
  const upgrade = gates.indexOf(p.contract) - 1
  const base = 270 + 30 * p.motor
  const before = base + bossGain(p.contract - 1)
  const after = base + bossGain(p.contract)
  const first = p.contract === 1
  const showSkill = available(p, 'buddy') && !!p.pets[toy]
  return (
    <div className="bubble clearPrize" data-beat="clear" role="status">
      <div className="winchUpgrade">
        <Item tile={21} />
        <h2>{after > before ? '영구 하중 강화' : '집게 하중'}</h2>
        <div className="liftDelta">
          {after > before && (
            <>
              <Mass value={before} />
              <Badge name="오른쪽" />
            </>
          )}
          <Mass value={after} />
          {after > before && <em>+{after - before}g</em>}
        </div>
      </div>
      <div className="stageUnlocks">
        {p.contract === gripUnlock - 1 && (
          <div className="powerUnlock">
            <Item tile={32} />
            <span>
              <b>파워 그립</b>길게 눌러 +40g
            </span>
          </div>
        )}
        {upgrade >= 0 && (
          <div>
            <Item tile={[29, 20, 30, 31, 10, 8, 9][upgrade]} />
            <span>
              <b>집게 진화</b>
              {upgrades[upgrade]}
            </span>
          </div>
        )}
        {petTicketAt(p.contract) && (
          <div>
            <Badge name="왕관" />
            <span>
              <b>펫 뽑기권 +1</b>펫 도감에서 사용
            </span>
          </div>
        )}
        {showSkill && (
          <div className="unlockedSkill">
            <Face id={toy} form={p.outfit[toy]} star={p.evolved[toy]} />
            <span>
              <b>
                {toyName(toy, p.outfit[toy])} · {p.partner === toy ? '펫 사용 중' : '펫 기술'}
              </b>
              {toy === lastDragon ? companionEffect(p, toy).join(' +') : royalSkills[toy]}
            </span>
          </div>
        )}
      </div>
      {storyEnabled && p.contract === 84 ? (
        <div className="platformZero">
          <b>0번 승강장 · 톡, 톡</b>
          <span>열차 위로 거대한 집게가 내려온다.</span>
          <strong>“잠깐만. 기차 안에 누가 타고 있어.”</strong>
        </div>
      ) : (
        <div
          className={'onDeck' + (newZone ? ' nextZone' : '')}
          data-zone={region.area}
          data-cabinet={cabinetKind(p)}
        >
          <Landmark area={region.area} />
          <span>
            <small>
              {newZone ? (region.area === 0 ? p.loops + 1 + '회차' : '새 구역') + ' · ' : ''}
              {region.name}
            </small>
            <b>
              {stageLabel(p)}　{cabinetLabel(p)}
            </b>
            <em>
              {first
                ? '다음 구출 · 강화 카드'
                : stageUnlock(p.contract)
                  ? stageUnlock(p.contract) + ' 해금'
                  : unlock?.wins === p.road + 1
                    ? unlock.title + ' 해금'
                    : stageNo(p) + '-4 · ' + (hidden ? '???' : names[nextToy])}
            </em>
          </span>
          <span className="nextKing">
            {hidden ? <span className="hiddenKing">?</span> : <Face id={nextToy} star={false} />}
            <Badge name="왕관" />
          </span>
        </div>
      )}
    </div>
  )
}
function LastHeart() {
  return (
    <div className="crest heartBreak" aria-hidden="true">
      <svg viewBox="0 0 128 108" strokeLinejoin="round" strokeLinecap="round">
        <g fill="#fc4969" stroke="#600e37" strokeWidth="5">
          <g className="heartLeft">
            <path d="M61 22C41-4 6 10 8 40Q8 64 54 96L49 70 60 56 45 42Z" />
            <path d="M15 51Q27 70 52 80L54 96Q23 75 15 51" stroke="none" fill="#b82356" />
            <path d="M19 35Q21 23 36 22" fill="none" stroke="#ffeadd" strokeWidth="7" />
          </g>
          <g className="heartRight">
            <path d="M70 21C91-5 122 10 120 40Q121 62 65 98L60 72 72 56 57 42Z" />
            <path d="M119 35Q110 63 62 79L65 98Q122 62 119 35" stroke="none" fill="#b82356" />
            <path d="M86 20Q97 17 105 26" fill="none" stroke="#ffb8b8" strokeWidth="5" />
          </g>
        </g>
      </svg>
      {Array.from({ length: 10 }, (_, i) => (
        <i key={i} style={{ '--turn': 36 * i + 'deg' } as React.CSSProperties} />
      ))}
    </div>
  )
}
function PetPrize({ p, toy, first }: { p: Journey; toy: number; first: boolean }) {
  const tier = petGrade(toy)
  const [title, value] = companionEffect(p, toy)
  const active = p.partner === toy
  const debut = p.contract === 5
  return (
    <div className="bubble petPrize" data-beat="pet" data-grade={tier} role="status">
      <Burst />
      <div className="petMedal">
        <Face id={toy} star={p.evolved[toy]} form={p.outfit[toy]} />
        <Badge name="왕관" />
      </div>
      <h2 className="prizeRibbon">
        <span>{debut ? '첫 펫 획득!' : first ? '새 펫 획득!' : '같은 펫 +1!'}</span>
      </h2>
      <div className="caughtName">
        <GradeTag tier={tier} />
        {toyName(toy, p.outfit[toy])}
      </div>
      <div className="petPerk">
        <strong>
          {title} +{value}
        </strong>
        {petExtra(p, toy) && (
          <span className="petTrait">
            <GradeCrest tier={3} />
            {petExtra(p, toy)}
          </span>
        )}
        <span>왕관 효과 · 보스전 하중 +{royalLoad}g</span>
        <small>
          {active
            ? '장착 중 · 다음 판부터 적용'
            : p.staff === toy
              ? '열차 근무 중 · 펫 메뉴에서 교체'
              : '펫 도감에 추가 · 선택하면 적용'}
        </small>
      </div>
    </div>
  )
}
import { remainingArmor } from './claw-armor.ts'
export function ResultScene({ p, s, beat, cleared, supportWin, defeat, haul, summary }: Props) {
  const win = s.outcome === 'escape',
    r = s.rig
  const actual = r?.toys[s.pick]
  const toy =
    win || s.outcome === 'drop' || s.attempt
      ? actual
      : s.failure === 'wrong'
        ? r?.event?.special === 'pair'
          ? actual
          : r?.toys[r.bossIndex ?? r.target ?? r.bonus ?? s.pick]
        : undefined
  const jackpot = !supportWin && win && p.trip === 'road' && p.fever === 3 && !r?.gold
  if (!defeat && s.pull && r?.event?.armor && !s.overloaded) {
    const a = r.event.armor,
      { damage, broken, closed } = s.pull,
      hp = remainingArmor(a) - damage
    return (
      <div className="bubble moonPrize" data-beat="catch" role="status">
        {!!damage && <Burst />}
        <Crest toy={actual} star={false} loss={!damage} jam={false} first={false} />
        <h2 className="prizeRibbon">
          <span>
            {broken
              ? a.name + ' 파괴!'
              : damage
                ? '저항 −' + damage
                : closed
                  ? '손잡이가 접혔어'
                  : '손잡이를 놓쳤어'}
          </span>
        </h2>
        <strong>{hp ? '남은 저항 ' + hp + ' / ' + a.hp.length * 100 : '저항 0 · 본체를 뽑아!'}</strong>
        <small>
          {!hp
            ? '이제 왕관 인형을 잡을 수 있어'
            : closed
              ? '공격 예고 때 뽑기에서 손을 떼!'
              : broken
                ? '공격 폭 감소 · 남은 손잡이를 당겨!'
                : damage
                  ? '같은 손잡이를 한 번 더 당겨!'
                  : '청록색 손잡이에 집게를 맞춰 봐'}
        </small>
      </div>
    )
  }
  if (!defeat && win && crystalGrab(s)) {
    const e = r!.event!,
      count = e.trial!.checkpoint + 1,
      total = crystalCount(e.stage)
    return (
      <div className="bubble moonPrize" data-beat="catch" role="status">
        <Burst />
        <Crest toy={actual} star={false} loss={false} jam={false} first={false} />
        <h2 className="prizeRibbon">
          <span>{count === 2 ? '보석 2개 획득!' : '보석 획득!'}</span>
        </h2>
        <strong>
          {count < total
            ? '결계 한 겹 남음!'
            : total === 2
              ? '결계 해제 · 하중 +80g!'
              : '결계 해제 · 왕관 구출!'}
        </strong>
        <small className="sealProgress">
          <GemSockets count={count} total={total} won />
          보석 {count} / {total} · 하트 {remainingLives(p)}개 남음
        </small>
      </div>
    )
  }
  if (!defeat && win && pairStart(s))
    return (
      <div className="bubble moonPrize" data-beat="catch" role="status">
        <Burst />
        <Crest toy={actual} star={false} loss={false} jam={false} first={false} />
        <h2 className="prizeRibbon">
          <span>첫 상자 획득!</span>
        </h2>
        <strong>기억한 위치에서 짝을 뽑아!</strong>
        <small>짝 맞추기 1 / 2 · 하트 {remainingLives(p)}개</small>
      </div>
    )
  if (!defeat && r?.reinforcement && p.run.supportCleared)
    return (
      <div className="bubble moonPrize enemyRemoved" data-beat="catch" role="status">
        <div className="enemySeal" aria-hidden="true">
          <Face id={r.toys[r.cover!]} star={false} />
        </div>
        <h2 className="prizeRibbon">
          <span>보스의 지원군 제거!</span>
        </h2>
        <strong>이제 목표 인형을 구출해!</strong>
        <small>하트 {remainingLives(p)}개 남음</small>
      </div>
    )
  if (!defeat && diversion(s)) {
    const e = r!.event!,
      phase = phaseWin(s),
      gift = phase ? undefined : gifts[e.gift!.id]
    return (
      <div className="bubble moonPrize" data-beat="catch" role="status">
        <Burst />
        <Crest toy={actual} star={false} loss={false} jam={false} first={false} />
        <h2 className="prizeRibbon">
          <span>{gift ? gift[0] : e.phase === 0 ? '본체 발견!' : '두 번째 성공!'}</span>
        </h2>
        <strong>
          {gift
            ? gift[1]
            : e.phase === 0
              ? e.sealed || e.chill || e.frozen
                ? '정지한 늑대를 다시 뽑아!'
                : '움직이는 왕관 늑대를 뽑아!'
              : '한 번 더 뽑으면 구출 성공!'}
        </strong>
        <small>
          {gift ? '목표는 그대로 · ' : '다음 단계 ' + (e.phase + 2) + '/3 · '}하트 {remainingLives(p)}개
          남음
        </small>
      </div>
    )
  }
  if (beat === 'pet' && cleared && actual !== undefined)
    return <PetPrize p={p} toy={actual} first={!!haul?.newPet} />
  if (cleared && actual !== undefined)
    return beat === 'catch' ? (
      <StageRewards
        summary={summary}
        form={r?.forms?.[s.pick]}
        p={p}
        toy={actual}
        haul={haul}
        jackpot={jackpot}
      />
    ) : (
      <NextStage p={p} toy={actual} />
    )
  const [exclaim, reason, tip] = diagnosis(s)
  const guide = !win && !!r?.slick && !s.powered
  const cause =
    r?.event?.rewind && !win
      ? '시간 역행 · 하트 복구!'
      : guide && s.failure === 'slip'
        ? '일반 뽑기 · 미끄럼 ' + Math.round(slickRisk * 100) + '%'
        : reason
  const reading = r && liftReading(r, s.pick, s.hit.kind === 'deep')
  const mass = reading?.mass,
    limit = reading?.limit,
    over = reading?.gap ?? 0
  const needed = reading?.needed ?? 0
  const loadFailure = s.failure === 'strain' || s.failure === 'weight'
  const advice = r?.reinforcement
    ? r.ultraReady
      ? '길게 눌러 금색이나 빨간색에서 떼세요'
      : '길게 눌러 금색에서 떼세요'
    : !loadFailure
      ? tip
      : r?.event?.exhibit?.item.id !== 'slime' &&
          r?.ultraReady &&
          !s.ultra &&
          needed &&
          needed <= ultraGain - (s.powered ? powerGain : 0)
        ? '빨간색에서 떼면 울트라 그랩 +70g'
        : r?.event?.exhibit?.item.id !== 'slime' &&
            needed &&
            needed <= powerGain &&
            !s.powered &&
            (p.contract >= gripUnlock - 1 || p.priorGrip)
          ? '길게 눌러 파워 그립 +40g'
          : !motorReady(p)
            ? '인형 한가운데를 깊게 잡아 봐'
            : p.motor < motorMax
              ? '부품을 모아 정비소 모터 강화 · +30g'
              : s.powered
                ? '하중 펫이나 모터 카드를 써 봐'
                : '파워 그립과 하중 펫을 써 봐'
  if (defeat)
    return (
      <div className="bubble defeat" data-beat="defeat" role="status">
        <LastHeart />
        <h2 className="prizeRibbon">
          <span>도전 실패</span>
        </h2>
        <div className="missReport" data-reason={supportWin ? 'support' : s.failure}>
          <strong>{stageLabel(p)} · 하트 소진</strong>
          <small>
            {supportWin
              ? r?.bossIndex !== undefined
                ? '왕관 인형을 구하지 못했어'
                : '목표 인형을 구하지 못했어'
              : cause}
          </small>
          {guide && <GripGuide />}
          <p>{stageNo(p)}-1부터 다시 시작</p>
          {!!p.stageCards.length && <small>카드 초기화 · 영구 강화 유지</small>}
        </div>
      </div>
    )
  const heading =
    win && haul?.pet
      ? '새 펫 획득!'
      : !win
        ? exclaim
        : supportWin
          ? r?.cover === s.pick
            ? (r.covers?.length ?? 1) > 1
              ? '위 인형 구출!'
              : '왕관 발견!'
            : '보조 구출!'
          : jackpot
            ? '별 3개 완성!'
            : p.road === 1 && p.trip === 'road'
              ? '첫 구출 성공!'
              : '구출 성공!'
  const marked =
    p.contract > 0 && haul?.marked && !haul.doubled && !supportWin && p.trip === 'road' && !cleared
  return (
    <div
      className="bubble"
      data-beat={win ? beat : 'retry'}
      data-progress={
        !!(!win && s.progress !== undefined && s.progress > (r?.event?.exhibit?.progress ?? 0))
      }
      data-jackpot={jackpot}
      data-haul={!!haul && win}
      data-pet={haul?.pet || undefined}
    >
      {win && <Burst />}
      <Crest
        form={r?.forms?.[s.pick]}
        toy={toy}
        star={toy !== undefined && p.evolved[toy]}
        loss={!win && !['dig', 'rotate', 'push'].includes(s.attempt ?? '')}
        jam={s.failure === 'jam'}
        first={!!(win && haul?.first)}
      />
      <h2 className="prizeRibbon">
        <span>{heading}</span>
      </h2>
      {win ? (
        <>
          {actual !== undefined && (
            <div className="caughtName">
              <>
                <GradeTag tier={haul?.pet ? petGrade(actual) : crewGrade(p, actual)} />
                {toyName(actual, r?.forms?.[s.pick])}
              </>
            </div>
          )}
          {haul?.pet && actual !== undefined && (
            <div className="petDetail">펫 선택 시 {companionEffect(p, actual).join(' +')}</div>
          )}
          {haul && (haul.coins > 0 || haul.parts > 0) && (
            <div
              className="haulTotals"
              data-coin={!!r?.kit?.coin && !supportWin}
              data-parts={!!r?.kit?.parts && !supportWin}
            >
              {haul.coins > 0 && (
                <strong>
                  <Money kind="coins" value={haul.coins} plus />
                </strong>
              )}
              {haul.parts > 0 && (
                <strong>
                  <Money kind="parts" value={haul.parts} plus />
                </strong>
              )}
            </div>
          )}
          {haul?.letter && (
            <div className="letterDrop">
              <Ticket p={p} />
              {p.road === 1 ? '차표가 한 장 더 나왔어!' : '새 편지 도착 · 로비에서 확인'}
            </div>
          )}
          {!cleared && !haul?.letter && summary[0] && <p className="starResult">{summary[0]}</p>}
          {marked && (
            <div className="prizeStars" aria-label={'별 ' + (jackpot ? 3 : p.stars) + '/3'}>
              {[0, 1, 2].map((i) => (
                <i key={i} data-lit={jackpot || i < p.stars}>
                  <PrizeStar />
                </i>
              ))}
            </div>
          )}
          {jackpot ? (
            <p className="starResult">다음 3회 코인 2배</p>
          ) : haul?.doubled ? (
            <p className="starResult">코인 2배 적용!</p>
          ) : marked && p.road === 5 ? (
            <p className="starResult">별 3개 모으면 코인 2배</p>
          ) : null}
          {!haul && summary.slice(0, 2).map((line) => <p key={line}>{line}</p>)}
        </>
      ) : (
        <div className="missReport" data-reason={s.failure}>
          <strong>
            {!r?.reinforcement && s.failure === 'strain' && needed
              ? '들기 불가 · 하중 +' + needed + 'g 필요'
              : cause}
          </strong>
          {mass !== undefined && limit !== undefined && s.outcome === 'drop' && !s.attempt && (
            <div className="weighIn" data-over={over > 0}>
              <span>
                <WeightIcon />
                {r?.boxed?.[s.pick] ? '상자' : '인형'} <Mass value={mass} />
              </span>
              <i>{over > 0 ? over + 'g 초과' : '하중 이내'}</i>
              <span>
                <Item tile={21} />
                집게 <Mass value={limit} />
              </span>
            </div>
          )}
          {(!guide || (s.failure !== 'slip' && (!loadFailure || needed > powerGain))) && (
            <small>{advice}</small>
          )}
          {guide && <GripGuide />}
          {summary.slice(0, 1).map((line) => (
            <p key={line}>{line}</p>
          ))}
        </div>
      )}
    </div>
  )
}
