import {
  carrier,
  cup,
  feeder,
  launcher,
  pegs,
  stepHz,
  type Shot,
  type Ticket,
  type Kit,
} from './claw-bonus.ts'
import { portrait } from './claw-art.ts'

const smooth = (v: number) => {
  const k = Math.max(0, Math.min(1, v))
  return k * k * (3 - 2 * k)
}
export function bonusBoard(canvas: HTMLCanvasElement, ball: boolean, still: boolean, kit: Kit) {
  const c = canvas.getContext('2d')!
  const ink = '#081a36',
    gold = '#ffcd53',
    mint = '#64ffdb',
    ice = '#c8f4ff'
  const sprites = [0, 2, 4, 1, 3, 5].map((id, i) => {
    const a = document.createElement('canvas')
    a.width = a.height = 200
    portrait(a.getContext('2d')!, id, i === 0)
    return a
  })
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    colors: string[],
    stroke = ink,
    line = 4,
  ) {
    const g = c.createLinearGradient(0, y, 0, y + h)
    colors.forEach((color, i) => g.addColorStop(i / Math.max(1, colors.length - 1), color))
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fillStyle = g
    c.fill()
    if (line) {
      c.strokeStyle = stroke
      c.lineWidth = line
      c.stroke()
    }
  }
  function orb(x: number, y: number, r: number, light: string, dark: string) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.08, x, y, r)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.31, light)
    g.addColorStop(1, dark)
    c.fillStyle = g
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
    c.strokeStyle = ink
    c.lineWidth = 2.8
    c.stroke()
  }
  function label(x: number, y: number, text: string, color: string, size = 28) {
    c.font = '900 ' + size + 'px JuaGame, sans-serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.strokeStyle = ink
    c.lineWidth = 6
    c.strokeText(text, x, y)
    c.fillStyle = color
    c.fillText(text, x, y)
  }
  function line(x: number, y: number, a: number, b: number, color: string, w: number) {
    c.strokeStyle = color
    c.lineWidth = w
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(a, b)
    c.stroke()
  }
  function toy(id: number, x: number, y: number, angle = 0) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.drawImage(sprites[id], -48, -48, 96, 96)
    c.restore()
  }
  function arrow(x: number, y: number, color: string, down = false) {
    c.save()
    c.translate(x, y)
    if (down) c.rotate(Math.PI / 2)
    line(-8, -11, 4, 0, color, 8)
    line(-8, 11, 4, 0, color, 8)
    c.restore()
  }
  function goal(x: number, y: number, w: number) {
    rect(x - w / 2, y, w, 65, 14, ['#20435a', '#123242'], mint)
    rect(x - w / 2 - 4, y - 5, w + 8, 15, 7, [ice, mint, '#06a68d'])
    label(x, y + 39, 'GOAL', '#fff4a5', 30)
  }
  // Fixed scenery is rasterized once. The moving figures reuse the game atlas.
  const wall = document.createElement('canvas')
  wall.width = canvas.width
  wall.height = canvas.height
  const scale = canvas.width / 600
  c.scale(scale, scale)
  c.lineCap = c.lineJoin = 'round'
  rect(
    0,
    0,
    600,
    660,
    0,
    ball ? ['#32235e', '#6442a0', '#182350'] : ['#102943', '#195e80', '#101b45'],
    ink,
    0,
  )
  for (let i = 0; i < 13; i++) line(i * 50, 0, i * 50, 660, '#ffffff0c', 2)
  for (let i = 0; i < 14; i++) line(0, i * 50, 600, i * 50, '#ffffff0c', 2)
  for (const x of [7, 593]) {
    line(x, 10, x, 650, ink, 14)
    line(x, 12, x, 648, ball ? '#f5aaff' : mint, 5)
  }
  rect(12, 9, 576, 23, 8, ['#4079ac', ice, '#345071'])
  for (let i = 0; i < 14; i++) orb(40 + i * 40, 20, 5, gold, '#ef7727')
  if (ball) {
    for (const { x, y } of pegs) {
      if (kit.clear && y === 336) continue
      orb(x, y + 6, 13, '#5a50a9', '#211940')
      orb(x, y, 11, ice, '#5d98d5')
    }
    rect(26, 588, 548, 23, 10, ['#725aa6', ink])
  } else {
    rect(292, 94, 263, 152, 25, ['#102544', '#243760'], '#5077a1', 5)
    rect(302, 104, 243, 132, 19, ['#091930'], '#13294c', 3)
    label(424, 138, 'PUSH', '#ffda67', 52)
    for (let i = 0; i < 5; i++) arrow(341 + i * 42, 198, i % 2 ? mint : '#25aa9f')
    rect(32, 442, 459, 113, 18, ['#2a6787', '#142842'])
    rect(42, 462, 439, 19, 8, [ink, '#5285b3'])
    rect(273, 415, 235, 60, 28, ['#76d6e9', '#1e4666', '#0a1b38'])
    for (let i = 0; i < 3; i++) {
      rect(277 + i * 80, 497, 75, 35, 9, ['#12283f', '#0e233d'])
      arrow(315 + i * 80, 514, '#ffcf69')
    }
    for (let i = 0; i < 3; i++) arrow(549, 423 + i * 42, mint, true)
    rect(20, 569, 460, 62, 16, ['#0e1e39', '#233c65'])
    for (let x = 0; x < 10; x++) line(48 + 44 * x, 608, 61 + 44 * x, 592, '#3b6489', 9)
  }
  wall.getContext('2d')!.drawImage(canvas, 0, 0)
  return (ticket: Ticket, time: number, grip: number, shot?: Shot) => {
    c.drawImage(wall, 0, 0, 600, 660)
    const elapsed = shot ? time - shot.time : 0
    const after = shot ? elapsed - shot.duration : 0
    const hit = !!shot?.hit && after >= 0
    const ride = hit ? smooth(after / 0.3) : 0
    const push = hit ? smooth((after - 0.3) / 0.45) : 0
    const end = time - after
    const grabX = ball ? launcher(time * kit.speed) : feeder(Math.max(0, grip - 1) * kit.speed)
    const pt = shot?.path[Math.min(shot.path.length - 1, Math.max(0, Math.floor(elapsed * stepHz)))]
    const returnToRail = smooth((after - 0.82) / 0.38)
    const gx = shot ? shot.path[0].x : grabX
    if (ball) {
      const bx = hit ? cup(end, kit) + (cup(time, kit) - cup(end, kit)) * returnToRail : cup(time, kit)
      rect(bx - 90, 556, 180, 68, 17, ['#f5ffd9', '#1ab89f'])
      goal(bx, 560, 174)
      if (kit.reach) line(bx - 79 - kit.reach, 548, bx + 79 + kit.reach, 548, mint, 6)
      rect(gx - 36, 23, 72, 68, 15, ['#fee392', '#f98038'])
      rect(gx - 24, 75, 48, 20, 8, [ice, '#466697'])
      if (!shot) orb(gx, 112, 16, gold, '#f47321')
      if (shot && pt) {
        const n = Math.min(shot.path.length - 1, Math.floor(elapsed * stepHz))
        for (let i = 1; i <= 5; i++) {
          const q = shot.path[n - 3 * i]
          if (q && !still && after < 0) {
            c.globalAlpha = 0.45 - i * 0.07
            orb(q.x, q.y, 15 - i * 2, gold, '#ff7428')
          }
        }
        c.globalAlpha = 1
        if (after < 0 || !hit) orb(pt.x, pt.y + Math.max(0, after) ** 2 * 1150, 16, gold, '#ed681d')
      }
    } else {
      const landX = carrier(end, kit)
      const car = hit
        ? (landX + (235 - landX) * ride) * (1 - returnToRail) + carrier(time, kit) * returnToRail
        : carrier(time, kit)
      for (let i = 0; i < 5; i++) {
        const x = 304 + 43 * i
        orb(x, 447, 19, ice, '#39669c')
        const a = push * 5
        line(
          x - 9 * Math.cos(a),
          447 - 9 * Math.sin(a),
          x + 9 * Math.cos(a),
          447 + 9 * Math.sin(a),
          ink,
          5,
        )
      }
      rect(car - 57, 415, 114, 53, 14, ['#fff5b5', '#ffb51d', '#d06014'])
      if (kit.reach || kit.clear) {
        const range = 54 + kit.reach + (kit.clear ? 6 : 0)
        line(car - range, 416, car + range, 416, mint, 6)
      }
      for (let i = -1; i <= 1; i++) arrow(car + i * 27, 442, ink)
      const descent = grip < 0 ? 0 : smooth(grip / 0.43) - smooth((grip - 0.53) / 0.47)
      const clawY = 112 + descent * 212
      const rise = grip >= 0.48
      const supply = grip < 0.64
      if (supply) rect(26, 362, 107, 24, 8, [ice, '#2a94b7'])
      line(gx, 28, gx, clawY - 47, ink, 12)
      line(gx, 28, gx, clawY - 47, '#7596b8', 5)
      const open = shot ? smooth(elapsed / 0.12) : 1 - smooth((grip - 0.41) / 0.1)
      for (const d of [-1, 1]) {
        for (const [w, col] of [
          [19, ink],
          [11, ice],
        ] as const) {
          line(gx + d * 15, clawY - 53, gx + d * (42 + open * 9), clawY - 12, col, w)
          line(gx + d * (42 + open * 9), clawY - 12, gx + d * (26 + open * 30), clawY + 21, col, w)
        }
      }
      rect(gx - 30, clawY - 77, 60, 35, 13, ['#fff1a8', '#ec7e2c'])
      orb(gx, clawY - 59, 9, mint, '#168594')
      if (!shot) {
        if (rise) {
          c.setLineDash([6, 13])
          line(gx, 161, gx, 397, '#ddffff88', 3)
          c.setLineDash([])
        }
        toy(ticket.hits + 2, rise ? gx : 79, rise ? clawY : 324)
      }
      if (shot && pt) {
        if (hit)
          toy(
            ticket.hits + 2,
            pt.x + (235 - pt.x) * ride + 80 * push,
            382 - 9 * Math.sin(push * Math.PI),
          )
        else toy(ticket.hits + 2, pt.x, pt.y + Math.max(0, after) * 1000, elapsed * 0.5)
      }
      for (let i = 0; i <= ticket.hits + 1; i++) {
        const x = 315 + 80 * (ticket.hits + 1 - i + push)
        const fall = i === 0 && ticket.hits === 1 && hit ? Math.max(0, after - 0.59) : 0
        if (fall < 0.45) toy(i, x, 382 + 1250 * fall ** 2 - 6 * Math.sin(push * Math.PI), fall * 3)
      }
      goal(546, 554, 94)
    }
    if (hit && !still) {
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4
        const finish = !ball && ticket.hits === 1
        const dt = finish ? after - 0.92 : after
        if (dt < 0 || dt > 0.5) continue
        const x = ball ? cup(end, kit) : finish ? 545 : carrier(end, kit)
        const y = ball || finish ? 550 : 405
        c.fillStyle = [mint, ice, gold, '#fc7654'][i % 4]
        c.fillRect(
          x + Math.cos(a) * dt * 230,
          y + Math.sin(a) * dt * 220 - 350 * dt + 650 * dt ** 2,
          8,
          10,
        )
      }
    }
  }
}
