import { v3, floorAt } from './claw-v3.ts'
import { exhibitAt } from './claw-exhibits.ts'
import type { Rig, State } from './claw-engine.ts'
import type { Journey } from './claw-journey.ts'

export function special(stage: number, step: number) {
  if (v3) {
    const mode = floorAt(stage, step)
    return mode === 'rail' || mode === 'pair' || mode === 'delivery' ? mode : undefined
  }
  if (stage >= 14 && stage % 6 === 2 && step === 1) return 'rail'
  if (stage >= 7 && stage % 6 === 1 && step === 1) return 'pair'
  if (stage >= 9 && stage % 6 === 3 && step === 2) return 'delivery'
}
export function specialName(stage: number, step: number) {
  const exhibit = exhibitAt(stage, step)
  if (exhibit) return exhibit.title
  const mode = special(stage, step)
  return mode ? ({ pair: '짝 맞추기', delivery: '직접 배송', rail: '자동 레일' } as const)[mode] : ''
}
export function scanning(s: State) {
  return s.phase === 'roll' && s.rig?.event?.special === 'rail' && s.axis !== 2
}
export function scan(s: State) {
  if (!scanning(s)) return
  const r = s.rig!,
    e = r.event!
  const fraction =
    (((s.ticks - (s.scanStart ?? 0)) *
      (v3 ? 0.7 + (0.4 * (e.stage - 32)) / 52 : e.stage >= 38 ? 1 : 0.8) *
      (e.chill || r.brake ? Math.min(0.65, r.pace ?? 1) : (r.pace ?? (r.kit?.slow ? 0.65 : 1)))) %
      240) /
    120
  const pos = fraction > 1 ? 2 - fraction : fraction
  if (s.axis === 1) s.cz = 56 - pos * (r.wide ? 414 : 368)
  else s.cx = (r.wide ? 94 : 119) + pos * (r.wide ? 612 : 562)
}
export function lockAxis(s: State) {
  if (!scanning(s)) return
  s.axis = s.axis === 1 ? 2 : 1
  s.scanStart = s.ticks
}
// Only the first pickup is numbered. The matching slot stays internal on every retry.
export const boxNumber = (r: Rig, i: number) =>
  r.event?.special === 'pair' && r.bonus === undefined ? (i % 7) + 1 : undefined
export const pairStart = (s: State) => s.rig?.event?.special === 'pair' && s.rig.bonus === undefined
export function setupSpecial(p: Journey, r: Rig) {
  const e = r.event!
  e.special = special(e.stage, p.done)
  if (!e.special) return
  r.patrol = r.sweep = false
  r.barrier = 0
  if (e.special === 'rail') {
    r.sway = 0
    r.belt = false
    r.order = 'exact'
  }
  if (e.special === 'pair') {
    const second = p.run.slot >= 0 && p.run.slot < 14
    r.bonus = second ? (p.run.slot + 7) % 14 : undefined
    r.order = second ? 'exact' : undefined
    r.sway = 0
    r.belt = false
  }
}
export const unloading = (s: State) => s.phase === 'carry' && !!s.unload && !s.sent
export const inChute = (x: number) => x >= 565
export function sendCargo(s: State) {
  if (!unloading(s)) return false
  s.sent = true
  return true
}
export function specialHint(r: Rig) {
  const e = r.event!
  if (e.special === 'rail') return '가로와 세로 고정 후 뽑기'
  if (e.special === 'pair')
    return r.bonus === undefined ? '첫 상자를 뽑으면 번호가 사라져!' : '기억한 위치로 집게를 옮겨 봐!'
  if (e.special === 'delivery') return '목표를 잡은 뒤 출구 위에서 놓기'
  return ''
}
