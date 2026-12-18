import { previewFile } from './claw-routes.mjs'
// Read-only game preview for other devices on the Mac's private Wi-Fi subnet.
import { networkInterfaces } from 'node:os'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'

const link = networkInterfaces()[process.env.CLAW_INTERFACE || 'en0']?.find(
  (x) => x.family === 'IPv4' && /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address),
)
if (!link) throw Error('Connect to a private Wi-Fi network and check CLAW_INTERFACE.')
const port = Number(process.env.CLAW_PHONE_PORT || 4180)
const host = link.address + ':' + port
const bits = (ip) => ip.split('.').reduce((v, n) => (v << 8) | Number(n), 0)
const subnet = (ip) => bits(ip) & bits(link.netmask)
createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  if (req.headers.host !== host || subnet(req.socket.remoteAddress) !== subnet(link.address))
    return res.writeHead(403).end()
  const file = previewFile(req.url.split('?')[0])
  if (!file || !['GET', 'HEAD'].includes(req.method)) return res.writeHead(404).end()
  try {
    const page = await readFile(new URL(file, import.meta.url))
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page)
  } catch {
    res.writeHead(503).end()
  }
}).listen(port, link.address, () => console.log('http://' + host + '/'))
