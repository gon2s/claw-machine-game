import { previewFile } from './claw-routes.mjs'
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { ready, aim, press, release, step } from './claw-engine.ts'
import { valid, custom } from './claw-journey.ts'

export function arcade(path) {
  const db = new DatabaseSync(path)
  db.exec(
    'CREATE TABLE IF NOT EXISTS machines(code TEXT PRIMARY KEY,name TEXT,plays INTEGER,wins INTEGER,best INTEGER)',
  )
  const list = db.prepare('SELECT * FROM machines ORDER BY plays DESC,rowid DESC LIMIT 100')
  const make = db.prepare('INSERT OR IGNORE INTO machines VALUES (?,?,1,1,?)')
  const play = db.prepare('UPDATE machines SET plays=plays+1,wins=wins+?,best=min(best,?) WHERE code=?')
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    const fail = (status) => res.writeHead(status).end()
    if (!/^127\.0\.0\.1(:\d+)?$|^localhost(:\d+)?$/.test(req.headers.host || '')) return fail(403)
    if (req.headers.origin && req.headers.origin !== 'http://' + req.headers.host) return fail(403)
    const page = req.url.split('?')[0]
    try {
      if (previewFile(page) && ['GET', 'HEAD'].includes(req.method)) {
        res.setHeader('Content-Type', 'text/html; charset=utf-8')
        return res.end(readFileSync(new URL(previewFile(page), import.meta.url)))
      }
      if (page !== '/machines') return fail(404)
      if (req.method === 'POST') {
        if (req.headers['content-type'] !== 'application/json') return fail(415)
        let body = ''
        req.setEncoding('utf8')
        for await (const chunk of req) {
          body += chunk
          if (body.length > 1024) return fail(413)
        }
        const { code, action, ticks, name, x, z } = JSON.parse(body) ?? {}
        if (!valid(code) || !Number.isSafeInteger(ticks) || ticks < 1 || ticks > 216000) return fail(400)
        // Recompute the marked prize and obstacle at release. Do not accept a client result.
        if (!Number.isFinite(x) || !Number.isFinite(z) || x < 119 || x > 681 || z < -312 || z > 56)
          return fail(400)
        const rig = custom(code),
          s = press(ready(0, rig))
        s.ticks = ticks
        s.cx = x
        s.cz = z
        let won = false
        if (Math.hypot(x - 340, z + 48) <= ticks * 36 && aim(s, rig).hit.kind === 'deep') {
          let replay = release(s, () => 0.999)
          for (let i = 0; i < 250 && replay.phase !== 'result'; i++) replay = step(replay)
          won = replay.outcome === 'escape'
        }
        if (action === 'publish') {
          if (
            !won ||
            typeof name !== 'string' ||
            !name.trim() ||
            name.length > 20 ||
            /[\u0000-\u001f]/.test(name)
          )
            return fail(400)
          if (!make.run(code, name.trim(), ticks).changes) return fail(409)
        } else if (action === 'play') {
          if (!play.run(Number(won), won ? ticks : 2147483647, code).changes) return fail(404)
        } else return fail(400)
      } else if (req.method !== 'GET') return fail(405)
      res.setHeader('Content-Type', 'application/json; charset=utf-8')
      res.end(JSON.stringify(list.all()))
    } catch (err) {
      fail(err instanceof SyntaxError ? 400 : 500)
    }
  })
  server.on('close', () => db.close())
  return server
}
export function listen() {
  const path = fileURLToPath(new URL('./claw-machines.sqlite', import.meta.url))
  const server = arcade(path)
  server.listen(Number(process.env.CLAW_PORT || 4179), '127.0.0.1', () =>
    console.log('http://127.0.0.1:' + server.address().port + '/'),
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) listen()
