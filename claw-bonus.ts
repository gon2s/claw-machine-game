// The machine alternates every third boss. Skipping a ticket keeps it in the queue.
export type Ticket = { played: number; used: number; hits: number }
type Campaign = {
  bonusDecks: Record<number, number[]>
  contract: number
  bonusGames: Ticket
  parts: number
  coins: number
}
export const ticketsEarned = (contract: number) => Math.floor((contract + 1) / 3)
export const ticketsLeft = (p: Campaign) => ticketsEarned(p.contract) - p.bonusGames.played
export const bonusName = (n: number) => (n % 2 ? '구슬 골인' : '인형 밀어내기')
export const goalHits = (n: number) => (n % 2 ? 1 : 2)
export type Kit = {
  reach: number
  speed: number
  sway: number
  parts: number
  coins: number
  tries: number
  clear: boolean
}
export const basic: Kit = { reach: 0, speed: 1, sway: 1, parts: 5, coins: 10, tries: 3, clear: false }
export function restoreTicket(raw: Ticket | undefined, contract: number): Ticket {
  const earned = ticketsEarned(contract)
  const played =
    raw && Number.isSafeInteger(raw.played) && raw.played >= 0 && raw.played <= earned ? raw.played : 0
  if (
    raw &&
    played < earned &&
    Number.isInteger(raw.used) &&
    raw.used >= 0 &&
    raw.used < 4 &&
    Number.isInteger(raw.hits) &&
    raw.hits >= 0 &&
    raw.hits <= raw.used &&
    raw.hits < goalHits(played)
  )
    return { played, used: raw.used, hits: raw.hits }
  return { played, used: 0, hits: 0 }
}
export const pegs = Array.from({ length: 5 }, (_, row) =>
  Array.from({ length: row % 2 ? 6 : 5 }, (_, col) => ({
    x: (row % 2 ? 70 : 116) + 92 * col,
    y: 200 + row * 68,
  })),
).flat()
export const feeder = (time: number) => 150 - 71 * Math.cos(time * 2.15)
export const carrier = (time: number, kit = basic) =>
  150 + 71 * kit.sway * Math.cos(time * 2.65 * kit.speed)
export const launcher = (time: number) => 300 + 230 * Math.sin(time * 1.73)
export const cup = (time: number, kit = basic) =>
  300 - 188 * kit.sway * Math.sin(time * 1.94 * kit.speed)
export const stepHz = 120
export type Point = { x: number; y: number; bounce?: boolean }
// Generate one fixed-step path at release. Rendering speed never changes a landing.
export function shoot(ticket: Ticket, time: number, kit = basic, held = time) {
  const ball = ticket.played % 2 === 1
  const path: Point[] = []
  const start = ball ? launcher(time * kit.speed) : feeder(held * kit.speed)
  let x = start,
    y = 112,
    vx = 0,
    vy = 0
  let hit = false
  for (let i = 0; i <= stepHz * 8; i++) {
    let bounce = false
    if (i > 0) {
      vy += (ball ? 1210 : 2920) / stepHz
      x += vx / stepHz
      y += vy / stepHz
    }
    if (ball) {
      if (x < 36 || x > 564) {
        x = Math.min(564, Math.max(36, x))
        vx *= -0.75
        bounce = true
      }
      for (const peg of pegs) {
        if (kit.clear && peg.y === 336) continue
        const dx = x - peg.x,
          dy = y - peg.y,
          d = Math.hypot(dx, dy)
        if (d >= 27 || !d) continue
        const nx = dx / d,
          ny = dy / d,
          v = vx * nx + vy * ny
        x = peg.x + nx * 27
        y = peg.y + ny * 27
        if (v < 0) {
          vx -= 1.54 * v * nx
          vy -= 1.54 * v * ny
          // A perfectly centred ball needs a nudge off a round peg.
          if (Math.abs(vx) < 12) vx = x > 300 ? -30 : 30
          bounce = true
        }
      }
    }
    path.push({ x, y, bounce })
    const at = time + i / stepHz
    if (ball && y >= 548) {
      hit = Math.abs(x - cup(at, kit)) <= 79 + kit.reach
      break
    }
    if (!ball && y >= 382) {
      hit = Math.abs(x - carrier(at, kit)) <= 54 + kit.reach + (kit.clear ? 6 : 0)
      break
    }
  }
  return { ticket: { ...ticket }, kit, time, path, hit, ball, duration: (path.length - 1) / stepHz }
}
export type Shot = ReturnType<typeof shoot>
export function settleShot(p: Campaign, shot: Shot) {
  const a = p.bonusGames,
    before = shot.ticket
  if (
    ticketsLeft(p) <= 0 ||
    a.played !== before.played ||
    a.used !== before.used ||
    a.hits !== before.hits
  )
    return
  const hits = a.hits + Number(shot.hit),
    used = a.used + 1
  const won = hits === goalHits(a.played),
    done = won || used >= shot.kit.tries
  const parts = won ? shot.kit.parts : 0,
    coins = done ? hits * shot.kit.coins : 0
  if (done) delete p.bonusDecks[a.played]
  p.parts += parts
  p.coins += coins
  p.bonusGames = done ? { played: a.played + 1, hits: 0, used: 0 } : { played: a.played, hits, used }
  return { hits, used, done, won, parts, coins }
}
