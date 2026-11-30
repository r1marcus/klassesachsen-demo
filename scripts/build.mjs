// Baut den Demonstrator nach dist/: kopiert src/, setzt Version und Precache-Liste in den Service Worker ein.
// Keine Abhängigkeiten, kein Bundler – der ausgelieferte Code ist der Quellcode.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const src = path.join(root, 'src')
const dist = path.join(root, 'dist')
fs.rmSync(dist, { recursive: true, force: true })

const files = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.name.startsWith('.')) continue
    if (e.isDirectory()) walk(p)
    else files.push(path.relative(src, p).split(path.sep).join('/'))
  }
}
walk(src)
files.sort()

const hash = crypto.createHash('sha256')
for (const f of files) {
  if (f === 'sw.js') continue
  hash.update(f)
  hash.update(fs.readFileSync(path.join(src, f)))
}
const version = hash.digest('hex').slice(0, 12)

const precache = files.filter((f) => !['sw.js', 'index.html'].includes(f) && !f.endsWith('.txt'))
for (const f of files) {
  const out = path.join(dist, f)
  fs.mkdirSync(path.dirname(out), { recursive: true })
  if (f === 'sw.js') {
    const sw = fs.readFileSync(path.join(src, f), 'utf8').replace('__VERSION__', version).replace('__ASSETS__', JSON.stringify(precache))
    fs.writeFileSync(out, sw)
  } else fs.copyFileSync(path.join(src, f), out)
}
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(dist, 'LICENSE.txt'))
console.log(`build: ${files.length} Dateien, Version ${version}, Precache ${precache.length}`)
