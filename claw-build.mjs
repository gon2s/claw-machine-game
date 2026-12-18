// Existing packages only. Vite builds in memory; HTML embeds the JS and CSS.
import { createRequire } from 'node:module'
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { pixelArt } from './claw-pixels.mjs'
const v3 = process.argv.includes('--v3')
const v2 = v3 || process.argv.includes('--v2')
const root = dirname(fileURLToPath(import.meta.url))
const deps = [
  process.env.CLAW_DEPS,
  join(root, 'node_modules'),
  join(process.env.HOME || '', 'github/WDP/react-vite-boilerplate/node_modules'),
].find((p) => p && existsSync(join(p, 'vite/package.json')) && existsSync(join(p, 'react/package.json')))
if (!deps)
  throw Error(
    'Point CLAW_DEPS to an existing node_modules with React, React DOM, Vite, TypeScript and React types',
  )
const fromDeps = createRequire(resolve(deps, 'entry.cjs'))
const ts = fromDeps('typescript')
const options = {
  noEmit: true,
  strict: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.React,
  allowImportingTsExtensions: true,
  skipLibCheck: true,
  typeRoots: [resolve(deps, '@types')],
  types: ['react', 'react-dom'],
  paths: {
    react: [resolve(deps, '@types/react/index.d.ts')],
    'react-dom/client': [resolve(deps, '@types/react-dom/client.d.ts')],
  },
}
const entry = join(root, 'claw-app.tsx')
const errors = ts.getPreEmitDiagnostics(ts.createProgram([entry], options))
if (errors.length) {
  console.error(
    ts.formatDiagnosticsWithColorAndContext(errors, {
      getCurrentDirectory: () => root,
      getCanonicalFileName: (s) => s,
      getNewLine: () => '\n',
    }),
  )
  process.exit(1)
}
const { build } = await import(pathToFileURL(resolve(deps, 'vite/dist/node/index.js')))
// Compile only the playable rows of the manuscript, never the design notes or future episodes.
const scenes = v3
  ? readFileSync(join(root, 'claw-v3-story.md'), 'utf8')
      .split('\n')
      .filter((row) => /^\| \d+ /.test(row))
      .map((row, i) => {
        const [, stop, , incident, outcome] = row.split('|').map((x) => x.trim())
        if (!stop.startsWith(i + 1 + ' ') || !incident || !outcome)
          throw Error('Missing story at stage ' + (i + 1))
        return [stop, incident, outcome]
      })
  : []
const result = await build({
  root,
  configFile: false,
  envFile: false,
  publicDir: false,
  cacheDir: resolve(deps),
  logLevel: 'error',
  define: { 'process.env.NODE_ENV': '"production"', __CLAW_SCENES__: JSON.stringify(scenes) },
  resolve: {
    alias: {
      'react-dom/client': fromDeps.resolve('react-dom/client'),
      'react-dom': fromDeps.resolve('react-dom'),
      react: fromDeps.resolve('react'),
    },
  },
  build: {
    write: false,
    emptyOutDir: false,
    reportCompressedSize: false,
    minify: 'esbuild',
    target: 'es2020',
    rollupOptions: { input: entry, output: { format: 'iife', inlineDynamicImports: true } },
  },
})
const js = result.output.find((o) => o.type === 'chunk').code.replaceAll('</script', '<\\/script')
const art = pixelArt()
// Rendered with claw-render.mjs from the same Three.js patterns as the playable machine.
const baked = (name) => readFileSync(join(root, 'claw-' + name + '.png'))
art.items = baked('badges')
art.rig = baked('rescue')
art.commuter = baked('express')
// Jua, SIL OFL 1.1. Embed the game's Hangul and Latin subset in the standalone build.
const font = readFileSync(join(root, 'claw-jua-game.ttf')).toString('base64')
const css = (
  readFileSync(join(root, 'claw-style.css'), 'utf8') +
  (v2 ? readFileSync(join(root, 'claw-v2.css'), 'utf8') : '')
)
  .replace('__MAP_ISLANDS__', v3 ? readFileSync(join(root, 'claw-islands.webp')).toString('base64') : '')
  .replace('__JUA_GAME__', font)
  .replace('__JUA_EXTRA__', readFileSync(join(root, 'claw-jua-extra.ttf')).toString('base64'))
  .replace(/__PIXEL_(\w+)__/g, (_, name) => art[name].toString('base64'))
const items = art.items.toString('base64')
const html =
  '<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>인형뽑기 대탈출 · 뽑혀야 산다</title>' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
  '<meta name="theme-color" content="#101735"><link rel="icon" href="data:,"><style>' +
  css +
  '</style></head>' +
  '<body><img id="itemSheet" alt="" hidden src="data:image/png;base64,' +
  items +
  '"><img id="plushSheet" alt="" hidden src="data:image/png;base64,' +
  baked(v3 ? 'portraits-v3' : 'portraits').toString('base64') +
  '"><img id="costumeSheet" alt="" hidden src="data:image/png;base64,' +
  baked('outfits').toString('base64') +
  '"><div id="root"></div><script>' +
  // Reuse the canvas source in the menu icons without duplicating the sheet.
  'document.querySelector("style").sheet.insertRule(".pilot svg.miniature{background-image:url("+document.getElementById("itemSheet").src+")}");' +
  '/*' +
  readFileSync(join(root, 'claw-jua.LICENSE'), 'utf8') +
  '\n' +
  readFileSync(join(root, 'claw-three.LICENSE'), 'utf8') +
  '\n' +
  readFileSync(join(root, 'claw-cannon.LICENSE'), 'utf8') +
  '*/' +
  (v2 ? 'globalThis.__CLAW_V2__=true;' : '') +
  (v3 ? 'globalThis.__CLAW_V3__=true;' : '') +
  js +
  '</script></body></html>'
writeFileSync(join(root, v3 ? 'claw-v3.html' : v2 ? 'claw-v2.html' : '뽑혀야-산다.html'), html)
console.log('Types checked. Built standalone HTML:', Buffer.byteLength(html), 'bytes')

// Keep the rest of the workspace private. Never launch a browser.
if (process.argv.includes('--serve')) {
  const { listen } = await import('./claw-server.mjs')
  listen()
}
