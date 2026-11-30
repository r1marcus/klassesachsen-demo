// End-to-End-Test: kompletter Durchlauf auf Mobil-Viewport, axe-core (WCAG 2.1 A/AA) auf jedem Bildschirm,
// Offline-Test, Prüfung auf externe Anfragen, Bildbeitrag-Export.
// Aufruf: node tests/e2e.mjs [URL]   (ohne URL: lokaler Server mit dist/)
//         BROWSER=webkit node tests/e2e.mjs
import { chromium, webkit, devices } from 'playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const axeSource = fs.readFileSync(path.join(here, '..', 'node_modules', 'axe-core', 'axe.min.js'), 'utf8')
const outDir = path.join(here, '..', 'test-results')
fs.mkdirSync(outDir, { recursive: true })

let url = process.argv[2]
let server
if (!url) {
  const { start } = await import('../scripts/serve.mjs')
  server = await start(4174)
  url = 'http://localhost:4174/demo/klassesachsen'
}
const engine = process.env.BROWSER === 'webkit' ? webkit : chromium
const deviceName = process.env.DEVICE || (process.env.BROWSER === 'webkit' ? 'iPad (gen 7)' : 'Pixel 7')
const origin = new URL(url).origin

const results = { url, engine: process.env.BROWSER || 'chromium', device: deviceName, axe: {}, checks: [] }
const fail = []
const check = (name, ok, info = '') => {
  results.checks.push({ name, ok, info })
  console.log(`${ok ? 'OK  ' : 'FAIL'} ${name}${info ? ' – ' + info : ''}`)
  if (!ok) fail.push(name)
}

const browser = await engine.launch()
const device = { ...devices[deviceName] }
if (engine === webkit) delete device.defaultBrowserType
const context = await browser.newContext({ ...device, locale: 'de-DE', acceptDownloads: true, serviceWorkers: 'allow', bypassCSP: !!process.env.BYPASS_CSP })
const page = await context.newPage()
const external = []
const consoleErrors = []
page.on('request', (r) => {
  const u = new URL(r.url())
  if (!['data:', 'blob:'].includes(u.protocol) && u.origin !== origin) external.push(r.url())
})
// Hinweis von WebKit zur seitenweiten Content-Security-Policy-Report-Only der Website (nicht aus der App) wird ignoriert.
page.on('console', (m) => m.type() === 'error' && !/delivered in report-only mode/.test(m.text()) && consoleErrors.push(m.text()))
page.on('pageerror', (e) => consoleErrors.push(String(e)))

async function axe(name) {
  await page.addScriptTag({ content: axeSource })
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })
    return res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }))
  })
  results.axe[name] = r
  check(`axe ${name}`, r.length === 0, r.map((v) => `${v.id} (${v.nodes}): ${v.targets.join(' | ')}`).join('; '))
}
const shot = (name) => page.screenshot({ path: path.join(outDir, `${results.engine}-${name}.png`), fullPage: true })

// 1 Start
await page.goto(url, { waitUntil: 'networkidle' })
check('Titel', (await page.title()).includes('klasseSachsen'))
check('noindex-Meta', (await page.locator('meta[name="robots"]').getAttribute('content')) === 'noindex, nofollow')
check('Demo-Label sichtbar', await page.getByText('Angebot Rüb Studio, Vergabe-Nr. 10/26').isVisible())
await axe('start')
await shot('01-start')

// 2 Gruppe
await page.getByRole('link', { name: 'Neue Gruppe starten' }).click()
await axe('gruppe')
await page.getByLabel('Eigene Bezeichnung …').check()
await page.getByRole('button', { name: 'Weiter zur Themenwahl' }).click()
check('Fehlermeldung leere Bezeichnung', await page.getByText('Bitte gebt eine Gruppenbezeichnung ein.').isVisible())
await page.getByLabel('Eigene Gruppenbezeichnung').fill('Team Elbe')
await page.getByRole('button', { name: 'Weiter zur Themenwahl' }).click()
check('Namenshinweis vor dem Speichern', await page.getByRole('dialog').getByText('keine Namen oder Namensteile').isVisible())
await axe('gruppe-dialog')
await page.getByRole('button', { name: 'Ja, ohne Namen – speichern' }).click()

// 3 Themenwelt
await page.getByRole('heading', { level: 1, name: 'Welche Themenwelt wollt ihr?' }).waitFor()
await axe('thema')
await page.getByRole('button', { name: 'Eine Stimme mehr für Raketen & Weltall' }).click()
await page.getByRole('button', { name: 'Eine Stimme mehr für Fußball' }).click()
await page.getByRole('button', { name: 'Abstimmung beenden' }).click()
check('Gleichstand erkannt', await page.getByText('Gleichstand zwischen').isVisible())
await page.getByRole('button', { name: 'Eine Stimme mehr für Raketen & Weltall' }).click()
await page.getByRole('button', { name: 'Abstimmung beenden' }).click()

// 4 Karte
await page.getByRole('heading', { level: 1, name: 'Eure Sachsen-Karte' }).waitFor()
await axe('karte')
await shot('02-karte')

// 5 Königstein (vor Ort)
await page.getByRole('link', { name: 'Festung Königstein' }).click()
await axe('ort-ankunft')
await page.getByRole('button', { name: 'Wir sind vor Ort (simuliert)' }).click()
await axe('ort-koenigstein')
const brunnen = page.locator('section.game').nth(0)
check('Hilfe vor Fehlversuch gesperrt', await brunnen.getByRole('button', { name: 'Hilfe 1 ansehen' }).isDisabled())
await brunnen.getByLabel('Oder genau eintippen (Meter)').fill('60')
await brunnen.getByLabel('Oder genau eintippen (Meter)').press('Tab')
await brunnen.getByRole('button', { name: 'Antwort prüfen' }).click()
check('Schätzfrage: Rückmeldung zu flach', await brunnen.getByText('Der Brunnen ist tiefer.').isVisible())
check('Weltall-Rahmung aktiv', await brunnen.getByText('Saturn V').first().isVisible())
await brunnen.getByRole('button', { name: 'Hilfe 1 ansehen' }).click()
check('Hilfe 1 angezeigt', await brunnen.getByText('tiefer als 100 Meter').isVisible())
await axe('ort-hilfe')
await brunnen.getByLabel('Oder genau eintippen (Meter)').fill('150')
await brunnen.getByLabel('Oder genau eintippen (Meter)').press('Tab')
await brunnen.getByRole('button', { name: 'Antwort prüfen' }).click()
check('Schätzfrage gelöst, Item erhalten', await brunnen.getByText('Neues Item: Brunneneimer').isVisible())
const festung = page.locator('section.game').nth(1)
await festung.getByLabel('Einmal', { exact: true }).check()
await festung.getByRole('button', { name: 'Antwort prüfen' }).click()
await festung.getByRole('button', { name: 'Spurenkarte ansehen' }).click()
check('Spurenkarte geöffnet', await festung.getByText('9,5 Hektar').isVisible())
await festung.getByLabel('Kein einziges Mal').check()
await festung.getByRole('button', { name: 'Antwort prüfen' }).click()
check('Station Königstein abgeschlossen', await page.getByRole('heading', { name: 'Station geschafft – Stempel erhalten!' }).isVisible())
await axe('ort-geschafft')
await shot('03-koenigstein')

// 6 Albrechtsburg (Ersatzvariante, Bedienung per Tastatur)
await page.getByRole('link', { name: 'Zur Karte' }).last().click()
await page.getByRole('link', { name: 'Albrechtsburg Meißen' }).click()
await page.getByRole('button', { name: 'Ersatzvariante: nicht vor Ort spielen' }).click()
const bau = page.locator('section.game').nth(0)
await bau.getByLabel('Arnold von Westfalen').focus()
await page.keyboard.press('Space')
await bau.getByRole('button', { name: 'Antwort prüfen' }).focus()
await page.keyboard.press('Enter')
check('Quiz per Tastatur gelöst', await bau.getByText('Neues Item: Baumeister-Zirkel').isVisible())
const zeit = page.locator('section.game').nth(1)
await zeit.getByRole('button', { name: /^Nach oben: Arnold/ }).focus()
await page.keyboard.press('Enter')
await zeit.getByRole('button', { name: /^Nach oben: Johann Friedrich Böttger/ }).focus()
await page.keyboard.press('Enter')
await page.keyboard.press('Enter')
const order = await zeit.locator('.order-text').allTextContents()
check('Zeitstrahl per Tastatur sortiert', order[0].startsWith('Arnold') && order[1].startsWith('Johann') && order[3].startsWith('Die Porzellanmanufaktur zieht aus'), order.join(' / '))
await zeit.getByRole('button', { name: 'Antwort prüfen' }).click()
check('Zeitstrahl gelöst', await zeit.getByText('Neues Item: Porzellanscherbe').isVisible())
await axe('ort-albrechtsburg')
check('Finale Quest freigeschaltet', await page.getByRole('link', { name: 'Finale Quest: Bildbeitrag gestalten' }).isVisible())

// 7 Moritzburg
await page.goto(url + '#/ort/moritzburg')
await page.getByRole('button', { name: 'Wir sind vor Ort (simuliert)' }).click()
const feder = page.locator('section.game').nth(0)
await feder.getByLabel('Mit Porzellanscherben').check()
await feder.getByRole('button', { name: 'Antwort prüfen' }).click()
await feder.getByLabel('Mit Hirschgeweihen').check()
await feder.getByRole('button', { name: 'Antwort prüfen' }).click()
await feder.getByRole('button', { name: 'Hilfe 1 ansehen' }).click()
await feder.getByRole('button', { name: 'Hilfe 2 ansehen' }).click()
check('Hilfe 2 graut Antworten aus', (await feder.locator('.choice.eliminated').count()) === 2)
await feder.getByLabel('Mit über einer Million bunter Vogelfedern').check()
await feder.getByRole('button', { name: 'Antwort prüfen' }).click()
const zu = page.locator('section.game').nth(1)
const answers = {
  'Ein 152,5 Meter tiefer Brunnen im Fels': 'Festung Königstein',
  'Die erste europäische Porzellanmanufaktur (ab 1710)': 'Albrechtsburg Meißen',
  'Drehort des Märchenfilms „Drei Haselnüsse für Aschenbrödel“': 'Schloss Moritzburg',
  'Gilt als erster Schlossbau Deutschlands': 'Albrechtsburg Meißen',
  'Jagdhaus von Herzog Moritz (1542–1546)': 'Schloss Moritzburg',
}
for (const [label, place] of Object.entries(answers)) await zu.getByLabel(label).selectOption({ label: place })
await zu.getByRole('button', { name: 'Antwort prüfen' }).click()
check('Zuordnen gelöst', await zu.getByText('Neues Item: Haselnuss').isVisible())
await axe('ort-moritzburg')

// 8 Bildbeitrag
await page.goto(url + '#/bildbeitrag')
await page.getByRole('heading', { level: 1, name: 'Finale Quest: euer Bildbeitrag' }).waitFor()
await page.getByLabel('Abendhimmel').check()
await page.getByLabel('Im Raster').check()
await axe('bildbeitrag')
await page.getByRole('button', { name: 'Bildbeitrag erstellen' }).click()
await page.getByRole('heading', { name: 'Euer Bildbeitrag ist fertig!' }).waitFor()
const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'PNG speichern (2048 × 2048)' }).click()])
const pngPath = path.join(outDir, `${results.engine}-bildbeitrag.png`)
await dl.saveAs(pngPath)
const png = fs.readFileSync(pngPath)
check('PNG 2048 × 2048', png.readUInt32BE(16) === 2048 && png.readUInt32BE(20) === 2048, `${png.readUInt32BE(16)}×${png.readUInt32BE(20)}`)
const [dlj] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Metadaten speichern (JSON)' }).click()])
const meta = JSON.parse(fs.readFileSync(await dlj.path(), 'utf8'))
check('Metadaten ohne Gruppenbezeichnung', !JSON.stringify(meta).includes('Team Elbe') && meta.erzeugungsart === 'item-collage' && meta.items.length === 6)
await axe('bildbeitrag-fertig')
await shot('04-bildbeitrag')

// 9 Lehrkräfte-Ansicht
await page.getByRole('link', { name: 'Lehrkräfte' }).click()
await page.getByRole('heading', { level: 1, name: 'Lehrkräfte-Ansicht' }).waitFor()
check('Hinweis kein Prüfungsinstrument', await page.getByText('Kein Prüfungsinstrument.').isVisible())
const codes = await page.evaluate(() => [...new Set(JSON.parse(localStorage.getItem('ks-demo-events-v1')).map((e) => e.code))].sort())
check('Ereignisse E1–E9 erfasst', ['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9'].every((c) => codes.includes(c)), codes.join(','))
const allowed = new Set(['E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8', 'E9', 'E10'])
check('Nur zulässige Ereignisse', codes.every((c) => allowed.has(c)))
const raw = await page.evaluate(() => localStorage.getItem('ks-demo-events-v1'))
check('Keine Gruppenbezeichnung in Ereignissen', !raw.includes('Team Elbe'))
await page.getByRole('button', { name: 'Freigeben' }).click()
check('Bildbeitrag freigegeben', await page.getByText('Status: freigegeben').isVisible())
await axe('lehrkraft')
await shot('05-lehrkraft')
await page.getByRole('button', { name: 'Fiktive Beispielgruppe einblenden' }).click()
await axe('lehrkraft-beispiel')

// 10 Weitere Seiten
for (const [hash, name] of [['#/darstellung', 'darstellung'], ['#/datenschutz', 'datenschutz'], ['#/ueber', 'ueber']]) {
  await page.goto(url + hash)
  await page.locator('h1').waitFor()
  await axe(name)
}
await page.goto(url + '#/darstellung')
await page.getByLabel('Hoher Kontrast').check()
await page.getByLabel('Sehr groß').check()
await page.goto(url + '#/karte')
await page.locator('h1').waitFor()
await axe('karte-kontrast-gross')
await page.goto(url + '#/darstellung')
await page.getByLabel('Hoher Kontrast').uncheck()
await page.getByLabel('Normal').check()

// 11 Offline
await page.goto(url, { waitUntil: 'networkidle' })
const swReady = await page.evaluate(async () => {
  if (!('serviceWorker' in navigator)) return 'kein SW'
  const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))])
  return reg ? reg.scope : 'nicht bereit'
})
check('Service Worker aktiv', swReady.includes('/demo/klassesachsen'), swReady)
await page.waitForTimeout(1000)
await context.setOffline(true)
await page.reload({ waitUntil: 'load' })
await page.locator('h1').waitFor({ timeout: 10000 })
check('Offline: App lädt nach Reload', (await page.locator('h1').textContent()).includes('klasseSachsen'))
await page.goto(url + '#/ort/koenigstein').catch(() => {})
await page.locator('h1').waitFor({ timeout: 10000 })
check('Offline: Station erreichbar', (await page.locator('h1').textContent()) === 'Festung Königstein')
check('Offline: Schrift aus Cache', await page.evaluate(async () => {
  await document.fonts.ready
  return document.fonts.check('16px "Atkinson Hyperlegible"')
}))
const p2 = await context.newPage()
await p2.goto(url + '#/karte', { waitUntil: 'load' }).catch((e) => console.log(String(e)))
check('Offline: neuer Tab lädt', ((await p2.locator('h1').textContent({ timeout: 10000 }).catch(() => '')) || '').includes('Sachsen-Karte'))
await p2.close()
await context.setOffline(false)
await page.waitForTimeout(2500)
const e10 = await page.evaluate(() => JSON.parse(localStorage.getItem('ks-demo-events-v1')).filter((e) => e.code === 'E10').map((e) => e.data.art))
check('E10 Offline-Phase/Synchronisation erfasst', e10.includes('Offline-Phase') && e10.includes('Synchronisation'), e10.join(','))

// 12 Gerät freigeben
await page.goto(url + '#/karte')
await page.getByRole('button', { name: 'Gerät für nächste Gruppe freigeben' }).click()
await page.getByRole('button', { name: 'Ja, freigeben' }).click()
await page.getByRole('link', { name: 'Neue Gruppe starten' }).waitFor()
check('Spielstand gelöscht', await page.evaluate(() => localStorage.getItem('ks-demo-state-v1') === null && localStorage.getItem('ks-demo-events-v1') === null))
await page.goto(url + '#/lehrkraft')
check('Archivierte Gruppe in Lehrkräfte-Ansicht', await page.getByRole('heading', { name: 'Gruppe „Team Elbe“' }).isVisible())

// 13 Datenschutz-Technik
check('Keine externen Anfragen', external.length === 0, external.join(', '))
check('Keine Cookies', (await context.cookies()).length === 0)
check('Keine Konsolenfehler', consoleErrors.length === 0, consoleErrors.join(' | '))

await browser.close()
if (server) server.close()
fs.writeFileSync(path.join(outDir, `${results.engine}-results.json`), JSON.stringify(results, null, 2))
const axeTotal = Object.values(results.axe).reduce((n, v) => n + v.length, 0)
console.log(`\naxe: ${Object.keys(results.axe).length} Bildschirme geprüft, ${axeTotal} Verstöße (WCAG 2.1 A/AA)`)
console.log(fail.length ? `\n${fail.length} Prüfungen fehlgeschlagen` : '\nAlle Prüfungen bestanden')
process.exit(fail.length ? 1 : 0)
