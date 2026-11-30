// Erzeugt PNG-Icons aus src/icons/icon.svg (einmalig; Ergebnis liegt im Repository).
import { chromium } from 'playwright'
import fs from 'node:fs'
const svg = fs.readFileSync(new URL('../src/icons/icon.svg', import.meta.url), 'utf8')
const browser = await chromium.launch()
const page = await browser.newPage()
for (const [size, name] of [[192, 'icon-192.png'], [512, 'icon-512.png'], [180, 'apple-touch-icon.png']]) {
  await page.setViewportSize({ width: size, height: size })
  await page.setContent(`<html><body style="margin:0">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`)
  await page.screenshot({ path: new URL(`../src/icons/${name}`, import.meta.url).pathname, omitBackground: false })
}
await browser.close()
console.log('icons ok')
