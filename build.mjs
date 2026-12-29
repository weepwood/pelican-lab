import { build } from 'esbuild'
import fs from 'node:fs'

import { firmwareHeader } from './src/profile.js'
fs.writeFileSync('firmware/src/profile.h', firmwareHeader())
const read = (path) => fs.readFileSync(path, 'utf8').replaceAll('\r\n', '\n')
const bundle = await build({
  entryPoints: ['src/app.js'],
  write: false,
  format: 'iife',
  bundle: true,
  minify: true,
  legalComments: 'inline',
})

// The offline application can export its own source. Never embed local logs,
// device credentials, or untracked CAD backups from the working directory.
const manifest = [
  'hardware/generate.mjs',
  'hardware/header.csv',
  'hardware/layout.svg',
  'hardware/PB01-cache.lib',
  'hardware/PB01.kicad_pcb',
  'hardware/PB01.sch',
  'hardware/pins.json',
  'hardware/README.md',
  'hardware/sym-lib-table',
  'hardware/wiring.svg',
  'firmware/platformio.ini',
  'firmware/README.md',
  'firmware/src/main.cpp',
  'firmware/src/remote.h',
  'src/app.js',
  'src/guide.js',
  'src/guide.css',
  'src/catalog.js',
  'src/chapters.js',
  'src/illustrations.js',
  'src/model.js',
  'src/engineering.js',
  'src/step.js',
  'src/scene.js',
  'src/sim.js',
  'src/transmission.js',
  'src/driveView.js',
  'src/profile.js',
  'src/experiment.js',
  'firmware/src/profile.h',
  'src/style.css',
  'web/remote.html',
  'README.md',
  'package.json',
  'package-lock.json',
  'build.mjs',
  'server.mjs',
  'test.mjs',
  'verify_cad.py',
  'LICENSE',
  'LICENSES.txt',
]
const files = Object.fromEntries(manifest.map((path) => [path, read(path)]))
const html =
  '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pelican Lab · 鹈鹕自平衡自行车</title><style>' +
  read('src/style.css') +
  read('src/guide.css') +
  '</style></head><body><script>const ASSETS=' +
  JSON.stringify(files).replaceAll('<', '\\u003c') +
  ';' +
  bundle.outputFiles[0].text.replace(/<\\?\/script/gi, '<\\/script') +
  '</script></body></html>'
fs.writeFileSync('index.html', html + '\n')
