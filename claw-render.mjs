// Optional art rebuild. Existing macOS WebKit host, no browser window or profile.
// Run node claw-render.mjs followed by node claw-build.mjs after model changes.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { existsSync, unlinkSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { pixelArt } from './claw-pixels.mjs'
const map = process.argv.includes('--map')
const v3 = map || process.argv.includes('--v3')
const deps = [
  process.env.CLAW_DEPS,
  'node_modules',
  process.env.HOME + '/github/WDP/react-vite-boilerplate/node_modules',
].find((p) => p && existsSync(resolve(p, 'vite/package.json')))
const require = createRequire(import.meta.url)
const sharp = require(
  require.resolve('sharp', {
    paths: [
      deps,
      process.env.CLAW_CANVAS_DEPS ||
        process.env.HOME + '/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules',
    ],
  }),
)
const { build } = await import(pathToFileURL(resolve(deps, 'vite/dist/node/index.js')))
const result = await build({
  configFile: false,
  envFile: false,
  publicDir: false,
  cacheDir: resolve(deps),
  logLevel: 'error',
  build: {
    write: false,
    emptyOutDir: false,
    target: 'es2020',
    rollupOptions: {
      input: map ? 'claw-islands.ts' : 'claw-miniatures.ts',
      output: { format: 'iife', inlineDynamicImports: true },
    },
  },
})
const js = result.output.find((o) => o.type === 'chunk').code.replaceAll('</script', '<\\/script')
const art = pixelArt()
const host = resolve('.claw-art-host-' + process.pid)
try {
  execFileSync('/usr/bin/clang', [
    '-fobjc-arc',
    '-fno-modules',
    '-framework',
    'Cocoa',
    '-framework',
    'WebKit',
    'claw-layout.m',
    '-o',
    host,
  ])
  const input =
    '<body>' +
    ['items', 'commuter']
      .map((id) => '<img id="' + id + '" src="data:image/png;base64,' + art[id].toString('base64') + '">')
      .join('') +
    '<script>window.onerror=(m,f,l)=>window.out=m+" "+l;' +
    (v3 ? 'window.__CLAW_V2__=window.__CLAW_V3__=true;' : '') +
    js +
    '</script>'
  const sheets = JSON.parse(
    execFileSync(host, ['390', '844'], {
      input,
      encoding: 'utf8',
      timeout: 90000,
      maxBuffer: 36 * 1024 * 1024,
    }),
  )
  for (const [name, url] of Object.entries(sheets)) {
    if (map && name === 'islands') {
      const out = await sharp(Buffer.from(url.split(',')[1], 'base64'))
        .webp({ quality: 88, effort: 5 })
        .toFile('claw-islands.webp')
      console.log(name, out.width, out.height, out.size)
      continue
    }
    if (v3 && name !== 'portraits') continue
    const out = await sharp(Buffer.from(url.split(',')[1], 'base64'))
      .png({ palette: true, colours: 256, dither: 0.15, effort: 5 })
      .toFile('claw-' + name + (v3 ? '-v3' : '') + '.png')
    console.log(name, out.width, out.height, out.size)
  }
} finally {
  if (existsSync(host)) unlinkSync(host)
}
