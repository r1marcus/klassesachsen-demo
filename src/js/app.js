// klasseSachsen – Demonstrator. Hash-Router und Bildschirme.

import { THEMES, GROUP_SUGGESTIONS, ROLES, STATIONS, GAMES, ITEMS, SOURCES } from './content.js'
import * as store from './store.js'
import { h, announce, confirmDialog, downloadBlob, nextId } from './ui.js'
import { artSvg } from './art.js'
import { renderGame, stationProgress } from './games.js'
import { DEFAULT_COLLAGE, MOODS, LAYOUTS, SIZES, BACKGROUNDS, drawCollage, describeCollage, exportCollage } from './collage.js'
import { renderGroup, sampleGroup } from './teacher.js'

const main = document.getElementById('main')
const APP = 'klasseSachsen · Demonstrator'
const themeOf = () => (store.getState().group && store.getState().group.theme) || 'fussball'
const themeLabel = (id) => (THEMES.find((t) => t.id === id) || {}).label || ''

/* ---------- Darstellung ---------- */
function applySettings() {
  const s = store.getSettings()
  document.documentElement.style.fontSize = `${Math.round(s.fontScale * 100)}%`
  document.documentElement.toggleAttribute('data-contrast', !!s.contrast)
  document.documentElement.toggleAttribute('data-reduce-motion', !!s.reduceMotion)
}

/* ---------- Zeitmessung je Station (E9) ---------- */
let active = null // { station, since }
function pauseTimer() {
  if (active && active.since) {
    const st = store.station(active.station)
    st.activeMs += Date.now() - active.since
    active.since = null
    store.saveState()
  }
}
function resumeTimer() {
  if (active && !active.since && document.visibilityState === 'visible') active.since = Date.now()
}
document.addEventListener('visibilitychange', () => (document.visibilityState === 'visible' ? resumeTimer() : pauseTimer()))

function leaveStation() {
  if (!active) return
  pauseTimer()
  const id = active.station
  active = null
  const st = store.getState().stations[id]
  if (st && st.status === 'offen') logStationContext(id)
}
function logStationContext(id) {
  const st = store.station(id)
  store.logEvent('E7', { station: id, eingaben: Object.fromEntries(ROLES.map((r) => [r, st.roleInputs[r] || 0])) })
  store.logEvent('E9', { station: id, aktivSek: Math.round(st.activeMs / 1000) })
}

/* ---------- Router ---------- */
const routes = {
  '': screenStart,
  gruppe: screenGroup,
  thema: screenTheme,
  karte: screenMap,
  ort: screenStation,
  bildbeitrag: screenCollage,
  lehrkraft: screenTeacher,
  darstellung: screenSettings,
  datenschutz: screenPrivacy,
  ueber: screenAbout,
}
let firstRender = true
function render() {
  const [name, param] = location.hash.replace(/^#\/?/, '').split('/')
  leaveStation()
  const fn = routes[name] || screenStart
  main.replaceChildren()
  const needsGroup = ['thema', 'karte', 'ort', 'bildbeitrag'].includes(name)
  const g = store.getState().group
  if (needsGroup && !g) {
    location.replace('#/gruppe')
    return
  }
  if (needsGroup && name !== 'thema' && !g.theme) {
    location.replace('#/thema')
    return
  }
  const title = fn(param)
  document.title = `${title} – ${APP}`
  updateNav(name)
  if (!firstRender) {
    const h1 = main.querySelector('h1')
    if (h1) {
      h1.setAttribute('tabindex', '-1')
      h1.focus()
    }
    window.scrollTo(0, 0)
  }
  firstRender = false
}
function updateNav(name) {
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.getAttribute('data-nav') === name) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  })
}
window.addEventListener('hashchange', render)

const go = (hash) => {
  if (location.hash === hash) render()
  else location.hash = hash
}

/* ---------- Bausteine ---------- */
function groupBadge() {
  const g = store.getState().group
  if (!g) return null
  return h(
    'div',
    { class: 'group-badge' },
    g.theme ? artSvg(THEMES.find((t) => t.id === g.theme).icon, { size: 40 }) : null,
    h('div', {}, h('p', { class: 'group-name', text: g.label }), h('p', { class: 'small muted', text: `${g.theme ? themeLabel(g.theme) + ' · ' : ''}${g.mode === 'schule' ? 'Schulklasse' : 'Familie/Freizeit – ohne Erfassung'}` })),
  )
}

async function releaseFlow() {
  const ok = await confirmDialog({
    title: 'Gerät für die nächste Gruppe freigeben?',
    body: 'Spielstand, Items und Hilfeverlauf dieser Gruppe werden von diesem Gerät gelöscht. Bei Schulklassen gelten die Gruppenereignisse als übertragen und bleiben für die Lehrkraft sichtbar (im Demonstrator: simuliert).',
    confirm: 'Ja, freigeben',
    cancel: 'Abbrechen',
  })
  if (!ok) return
  store.releaseDevice()
  announce('Das Gerät ist frei für die nächste Gruppe.')
  go('#/')
}

/* ================= Bildschirme ================= */

function screenStart() {
  const g = store.getState().group
  main.append(
    h(
      'section',
      { class: 'hero' },
      h('p', { class: 'eyebrow', text: '5. Sächsische Landesausstellung · Albrechtsburg Meißen' }),
      h('h1', { text: 'klasseSachsen: Entdeckt Sachsen als Team' }),
      h('p', { class: 'lead', text: 'Besucht Orte in Sachsen, löst Minigames, sammelt Items – und gestaltet am Ende auf der Albrechtsburg euren eigenen Bildbeitrag.' }),
      h(
        'div',
        { class: 'row' },
        g && g.theme
          ? h('a', { class: 'btn btn-primary', href: '#/karte', text: `Weiterspielen als „${g.label}“` })
          : h('a', { class: 'btn btn-primary', href: '#/gruppe', text: 'Neue Gruppe starten' }),
        h('a', { class: 'btn btn-secondary', href: '#/lehrkraft', text: 'Lehrkräfte-Ansicht' }),
      ),
      g ? h('button', { type: 'button', class: 'btn btn-link', text: 'Gerät für nächste Gruppe freigeben', onclick: releaseFlow }) : null,
    ),
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'so' },
      h('h2', { id: 'so', text: 'So funktioniert es' }),
      h(
        'ol',
        { class: 'steps' },
        h('li', {}, h('strong', { text: 'Gruppe anlegen: ' }), 'ohne Anmeldung, ohne Namen – nur eine Gruppenbezeichnung.'),
        h('li', {}, h('strong', { text: 'Themenwelt abstimmen: ' }), 'Fußball, Weltall, Ritter & Prinzessinnen oder Tiere. Die Fakten bleiben gleich, nur die Einkleidung ändert sich.'),
        h('li', {}, h('strong', { text: 'Orte frei wählen: ' }), 'drei Quest-Orte auf der Sachsen-Karte, in beliebiger Reihenfolge – vor Ort oder als Ersatzvariante.'),
        h('li', {}, h('strong', { text: 'Bildbeitrag gestalten: ' }), 'aus euren Items eine Collage für die Ausstellung.'),
      ),
      h('p', { class: 'small muted', text: 'Dieser Demonstrator speichert nur auf diesem Gerät, setzt keine Cookies und sendet keine Daten. Er funktioniert nach dem ersten Laden auch offline.' }),
    ),
  )
  return 'Start'
}

function screenGroup() {
  const nameField = 'grpname'
  const customId = nextId('custom')
  const customInput = h('input', { type: 'text', id: customId, maxlength: '30', autocomplete: 'off', 'aria-describedby': `${customId}-hint` })
  const customWrap = h(
    'div',
    { class: 'custom-name', hidden: true },
    h('label', { for: customId, text: 'Eigene Gruppenbezeichnung' }),
    customInput,
    h('p', { id: `${customId}-hint`, class: 'small warn', text: 'Bitte keine Namen oder Namensteile von Kindern verwenden.' }),
  )
  const error = h('p', { class: 'feedback feedback-wrong', hidden: true, id: 'grp-error' })
  const opts = [...GROUP_SUGGESTIONS, '__custom']
  const radios = opts.map((v, i) => {
    const id = `${nameField}-${i}`
    const input = h('input', { type: 'radio', name: nameField, id, value: v, checked: i === 0 })
    input.addEventListener('change', () => (customWrap.hidden = v !== '__custom'))
    return h('label', { class: 'choice', for: id }, input, h('span', { text: v === '__custom' ? 'Eigene Bezeichnung …' : v }))
  })
  const modeName = 'grpmode'
  const form = h(
    'form',
    { class: 'card form', novalidate: true },
    h('fieldset', { class: 'choices grid-2' }, h('legend', { text: 'Wie heißt eure Gruppe?' }), radios),
    customWrap,
    h(
      'fieldset',
      { class: 'choices' },
      h('legend', { text: 'Wer spielt?' }),
      h(
        'label',
        { class: 'choice', for: 'mode-schule' },
        h('input', { type: 'radio', name: modeName, id: 'mode-schule', value: 'schule', checked: true }),
        h('span', {}, h('strong', { text: 'Schulklasse' }), h('span', { class: 'block small', text: 'Die Lehrkraft sieht Beobachtungen auf Gruppenebene (Ereignisse E1–E10).' })),
      ),
      h(
        'label',
        { class: 'choice', for: 'mode-familie' },
        h('input', { type: 'radio', name: modeName, id: 'mode-familie', value: 'familie' }),
        h('span', {}, h('strong', { text: 'Familie oder Freizeit' }), h('span', { class: 'block small', text: 'Es werden keine Ereignisse erfasst. Der Spielstand bleibt nur auf diesem Gerät.' })),
      ),
    ),
    error,
    h('div', { class: 'row actions' }, h('button', { type: 'submit', class: 'btn btn-primary', text: 'Weiter zur Themenwahl' })),
    h('p', { class: 'small muted', text: 'In der Schulversion legt die Lehrkraft die Gruppen vorab an und wählt aus neutralen Vorschlägen (Anlage 2, Ziffer 4.1).' }),
  )
  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    const choice = form.querySelector(`input[name="${nameField}"]:checked`).value
    const mode = form.querySelector(`input[name="${modeName}"]:checked`).value
    let label = choice
    if (choice === '__custom') {
      label = customInput.value.trim()
      if (!label) {
        error.hidden = false
        error.textContent = 'Bitte gebt eine Gruppenbezeichnung ein.'
        customInput.setAttribute('aria-invalid', 'true')
        customInput.setAttribute('aria-describedby', `${customId}-hint grp-error`)
        customInput.focus()
        return
      }
      const ok = await confirmDialog({
        title: 'Kurz prüfen',
        body: `Die Bezeichnung „${label}“ darf keine Namen oder Namensteile von Kindern enthalten. Ist das so?`,
        confirm: 'Ja, ohne Namen – speichern',
        cancel: 'Bezeichnung ändern',
      })
      if (!ok) {
        customInput.focus()
        return
      }
    }
    store.setGroup({ id: store.uid(), label, mode, theme: null, createdAt: new Date().toISOString() })
    go('#/thema')
  })
  main.append(h('h1', { text: 'Gruppe anlegen' }), h('p', { class: 'lead', text: 'Ihr spielt als Team auf einem Gerät. Wir brauchen keine Namen und kein Konto.' }), form)
  return 'Gruppe anlegen'
}

function screenTheme() {
  const g = store.getState().group
  const votes = Object.fromEntries(THEMES.map((t) => [t.id, 0]))
  const msg = h('p', { class: 'feedback', hidden: true })
  const counters = {}
  const cards = THEMES.map((t) => {
    const out = h('output', { class: 'votes', id: `votes-${t.id}`, text: '0 Stimmen' })
    counters[t.id] = out
    const change = (d) => {
      votes[t.id] = Math.max(0, votes[t.id] + d)
      out.textContent = `${votes[t.id]} ${votes[t.id] === 1 ? 'Stimme' : 'Stimmen'}`
      announce(`${t.label}: ${out.textContent}`)
    }
    const hid = `th-${t.id}`
    return h(
      'li',
      { class: 'theme-card', 'aria-labelledby': hid },
      artSvg(t.icon, { size: 56 }),
      h('h2', { id: hid, class: 'h3', text: t.label }),
      h('p', { class: 'small', text: GAMES['a-baumeister'].framing[t.id] }),
      out,
      h(
        'div',
        { class: 'row' },
        h('button', { type: 'button', class: 'btn btn-secondary btn-small', 'aria-label': `Eine Stimme weniger für ${t.label}`, text: '−1', onclick: () => change(-1) }),
        h('button', { type: 'button', class: 'btn btn-primary btn-small', 'aria-label': `Eine Stimme mehr für ${t.label}`, text: '+1 Stimme', onclick: () => change(1) }),
      ),
    )
  })
  const finish = () => {
    const max = Math.max(...Object.values(votes))
    msg.hidden = false
    if (max === 0) {
      msg.className = 'feedback feedback-info'
      msg.textContent = 'Es gibt noch keine Stimmen. Jede und jeder tippt einmal auf „+1 Stimme“.'
      announce(msg.textContent)
      return
    }
    const top = THEMES.filter((t) => votes[t.id] === max)
    if (top.length > 1) {
      msg.className = 'feedback feedback-info'
      msg.textContent = `Gleichstand zwischen ${top.map((t) => t.label).join(' und ')}! Besprecht euch kurz und gebt noch eine Stimme ab.`
      announce(msg.textContent)
      return
    }
    g.theme = top[0].id
    store.saveState()
    store.logEvent('E8', { art: 'Themenwelt', stimmen: { ...votes }, ergebnis: top[0].label })
    announce(`Entschieden: ${top[0].label}.`)
    go('#/karte')
  }
  main.append(
    h('h1', { text: 'Welche Themenwelt wollt ihr?' }),
    h('p', { class: 'lead', text: 'Stimmt gemeinsam ab: Jede und jeder hat eine Stimme. Die Themenwelt ändert nur die Einkleidung der Aufgaben – Fakten und Lösungen bleiben gleich.' }),
    h('ul', { class: 'theme-grid' }, cards),
    msg,
    h('div', { class: 'row actions' }, h('button', { type: 'button', class: 'btn btn-primary', text: 'Abstimmung beenden', onclick: finish })),
    h('p', { class: 'small muted', text: 'Die Rahmungen sind vorab geschrieben und freigegeben. Die App wählt sie nach festen Regeln aus – es ist kein KI-System beteiligt.' }),
  )
  return 'Themenwelt wählen'
}

/* ---------- Karte ---------- */
const SAXONY = [
  [12.18, 51.45], [12.6, 51.48], [12.92, 51.66], [13.2, 51.6], [13.55, 51.5], [13.85, 51.55], [14.2, 51.53], [14.55, 51.62], [14.73, 51.58],
  [14.95, 51.4], [15.04, 51.25], [14.98, 51.08], [14.83, 50.87], [14.6, 50.93], [14.5, 51.03], [14.3, 51.05], [14.25, 50.9], [13.9, 50.79],
  [13.5, 50.62], [13.2, 50.5], [12.9, 50.42], [12.5, 50.35], [12.3, 50.18], [12.05, 50.3], [12.2, 50.6], [12.3, 50.8], [12.25, 51.0], [12.15, 51.2],
]
const ELBE = [[14.23, 50.89], [14.15, 50.92], [14.07, 50.92], [13.94, 50.96], [13.74, 51.05], [13.55, 51.11], [13.47, 51.16], [13.29, 51.31], [13.0, 51.56], [12.92, 51.65]]
const proj = ([lon, lat]) => [((lon - 11.8) * 125.8).toFixed(1), ((51.75 - lat) * 200).toFixed(1)]
const CITIES = [
  { name: 'Leipzig', lon: 12.37, lat: 51.34 },
  { name: 'Dresden', lon: 13.74, lat: 51.05 },
  { name: 'Chemnitz', lon: 12.92, lat: 50.83 },
]

function mapSvg() {
  const NS = 'http://www.w3.org/2000/svg'
  const el = (tag, attrs, text) => {
    const e = document.createElementNS(NS, tag)
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v))
    if (text) e.textContent = text
    return e
  }
  const svg = el('svg', { viewBox: '22 10 396 310', class: 'map', role: 'img', 'aria-labelledby': 'map-title map-desc' })
  svg.append(
    el('title', { id: 'map-title' }, 'Vereinfachte Karte von Sachsen'),
    el('desc', { id: 'map-desc' }, 'Die Quest-Orte Albrechtsburg Meißen, Schloss Moritzburg und Festung Königstein liegen an oder nahe der Elbe rund um Dresden. Die Orte sind unten als Liste aufgeführt.'),
    el('polygon', { points: SAXONY.map((p) => proj(p).join(',')).join(' '), class: 'map-land' }),
    el('polyline', { points: ELBE.map((p) => proj(p).join(',')).join(' '), class: 'map-river' }),
  )
  svg.append(el('text', { x: 140, y: 74, class: 'map-river-label' }, 'Elbe'))
  for (const c of CITIES) {
    const [x, y] = proj([c.lon, c.lat])
    svg.append(el('circle', { cx: x, cy: y, r: 3.5, class: 'map-city' }), el('text', { x: Number(x) + 6, y: Number(y) + 4, class: 'map-city-label' }, c.name))
  }
  const st = store.getState().stations
  for (const s of STATIONS) {
    const done = st[s.id] && st[s.id].status === 'abgeschlossen'
    const g = el('g', { class: `map-station${done ? ' is-done' : ''}`, 'data-station': s.id })
    g.append(el('circle', { cx: s.x, cy: s.y, r: 10, class: 'map-pin' }))
    if (done) g.append(el('path', { d: `M${s.x - 5} ${s.y} l3.5 3.5 l6.5 -7`, class: 'map-check' }))
    const tx = s.labelSide === 'left' ? s.x - 14 : s.x + 14
    g.append(el('text', { x: tx, y: s.y + (s.id === 'moritzburg' ? -8 : 5), 'text-anchor': s.labelSide === 'left' ? 'end' : 'start', class: 'map-label' }, s.name.replace(' Meißen', '')))
    g.addEventListener('click', () => go(`#/ort/${s.id}`))
    svg.append(g)
  }
  return svg
}

function screenMap() {
  const state = store.getState()
  const list = h(
    'ul',
    { class: 'station-list' },
    STATIONS.map((s) => {
      const st = state.stations[s.id]
      const done = stationProgress(s.id, s.games)
      const status = !st || st.status === 'neu' ? 'Noch nicht besucht' : st.status === 'abgeschlossen' ? 'Abgeschlossen – Stempel erhalten' : st.status === 'abgebrochen' ? 'Abgebrochen – ihr könnt jederzeit weitermachen' : `Begonnen – ${done} von ${s.games.length} Aufgaben gelöst`
      return h(
        'li',
        { class: `station-card${st && st.status === 'abgeschlossen' ? ' is-done' : ''}` },
        h('h3', {}, h('a', { href: `#/ort/${s.id}`, class: 'stretched', text: s.name })),
        h('p', { class: 'small', text: s.teaser }),
        h('p', { class: 'status' }, h('span', { class: 'stamp', 'aria-hidden': 'true', text: st && st.status === 'abgeschlossen' ? '✓' : '' }), status),
        s.final ? h('p', { class: 'small tag-final', text: 'Hier wartet die finale Quest: euer Bildbeitrag.' }) : null,
      )
    }),
  )
  const items = Object.keys(ITEMS)
  const albDone = state.stations.albrechtsburg && state.stations.albrechtsburg.status === 'abgeschlossen'
  main.append(
    h('div', { class: 'map-head' }, h('div', {}, h('h1', { text: 'Eure Sachsen-Karte' }), h('p', { class: 'lead', text: 'Wählt einen Ort – die Reihenfolge bestimmt ihr. Kein Ort ist gesperrt.' })), groupBadge()),
    h('div', { class: 'card map-card' }, mapSvg()),
    h('h2', { text: 'Quest-Orte' }),
    list,
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'coll' },
      h('h2', { id: 'coll', text: `Eure Sammlung (${state.items.length} von ${items.length} Items)` }),
      h(
        'ul',
        { class: 'item-grid' },
        items.map((k) => {
          const has = state.items.includes(k)
          return h('li', { class: `item-slot${has ? '' : ' is-empty'}` }, has ? artSvg(k, { size: 56 }) : h('span', { class: 'qmark', 'aria-hidden': 'true', text: '?' }), h('span', { class: 'small', text: has ? ITEMS[k].label : 'Noch nicht gefunden' }))
        }),
      ),
      h('p', { class: 'small muted', text: 'Items gibt es für jede abgeschlossene Aufgabe – nie per Zufall.' }),
    ),
    h(
      'section',
      { class: 'card final-card', 'aria-labelledby': 'fin' },
      h('h2', { id: 'fin', text: 'Finale Quest: Bildbeitrag' }),
      h('p', { text: albDone ? 'Ihr habt die Albrechtsburg geschafft. Gestaltet jetzt aus euren Items einen Bildbeitrag für die Ausstellung.' : 'Der Bildbeitrag entsteht auf der Albrechtsburg Meißen. Schließt dort beide Aufgaben ab – je mehr Items ihr vorher sammelt, desto bunter wird eure Collage.' }),
      albDone ? h('a', { class: 'btn btn-primary', href: '#/bildbeitrag', text: 'Bildbeitrag gestalten' }) : h('a', { class: 'btn btn-secondary', href: '#/ort/albrechtsburg', text: 'Zur Albrechtsburg' }),
    ),
    h('div', { class: 'row actions' }, h('button', { type: 'button', class: 'btn btn-link', text: 'Gerät für nächste Gruppe freigeben', onclick: releaseFlow })),
  )
  return 'Karte'
}

/* ---------- Station ---------- */
function screenStation(id) {
  const s = STATIONS.find((x) => x.id === id)
  if (!s) {
    main.append(h('h1', { text: 'Ort nicht gefunden' }), h('a', { href: '#/karte', class: 'btn btn-primary', text: 'Zur Karte' }))
    return 'Ort nicht gefunden'
  }
  const st = store.station(s.id)
  const theme = themeOf()
  main.append(
    h('p', {}, h('a', { href: '#/karte', class: 'back', text: '← Zur Karte' })),
    h('h1', { text: s.name }),
    h('p', { class: 'lead', text: s.teaser }),
  )
  const area = h('div', { class: 'station-area' })
  main.append(area)

  const startStation = (mode) => {
    st.verified = mode
    st.status = 'offen'
    st.startedAt = new Date().toISOString()
    st.roleIndex = STATIONS.indexOf(s) % ROLES.length
    store.saveState()
    store.logEvent('E1', { station: s.id, phase: 'Beginn' })
    announce(mode === 'vor-ort' ? 'Station erreicht. Los geht’s!' : 'Ersatzvariante gestartet. Los geht’s!')
    renderStation(true)
  }

  function renderArrival() {
    area.replaceChildren(
      h(
        'section',
        { class: 'card', 'aria-labelledby': 'arr' },
        h('h2', { id: 'arr', text: 'Seid ihr am Ort?' }),
        h('p', { text: 'In der fertigen App bestätigt ihr den Ort mit dem QR-Code an der Station (optional per GPS). Das Ergebnis „Station erreicht“ bleibt auf dem Gerät – Standortdaten werden nicht gespeichert.' }),
        h(
          'div',
          { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-primary', text: 'Wir sind vor Ort (simuliert)', onclick: () => startStation('vor-ort') }),
          h('button', { type: 'button', class: 'btn btn-secondary', text: 'Ersatzvariante: nicht vor Ort spielen', onclick: () => startStation('ersatz') }),
        ),
        h('p', { class: 'small muted', text: 'Die Ersatzvariante enthält dieselben Aufgaben – zum Beispiel für die Vorbereitung im Klassenzimmer oder bei schlechtem Wetter.' }),
      ),
    )
  }

  function roleBar() {
    const role = ROLES[st.roleIndex % ROLES.length]
    const out = h('strong', { text: role })
    return h(
      'section',
      { class: 'role-bar', 'aria-label': 'Rollenposition am Gerät' },
      h('p', {}, 'Am Gerät gerade: ', out),
      h('button', {
        type: 'button',
        class: 'btn btn-secondary btn-small',
        text: 'Gerät weitergeben',
        onclick: () => {
          st.roleIndex = (st.roleIndex + 1) % ROLES.length
          store.saveState()
          out.textContent = ROLES[st.roleIndex]
          announce(`Jetzt am Gerät: ${ROLES[st.roleIndex]}.`)
        },
      }),
      h('p', { class: 'small muted', text: 'Rollen sind Positionen, keine Personen: Navigation, Protokoll, Recherche.' }),
    )
  }

  function countInput() {
    const role = ROLES[st.roleIndex % ROLES.length]
    st.roleInputs[role] = (st.roleInputs[role] || 0) + 1
  }

  function onGameDone() {
    const all = s.games.every((gid) => store.game(s.id, gid).done)
    if (all && st.status !== 'abgeschlossen') {
      pauseTimer()
      st.status = 'abgeschlossen'
      st.finishedAt = new Date().toISOString()
      logStationContext(s.id)
      store.logEvent('E2', { station: s.id, status: 'abgeschlossen' })
      store.logEvent('E1', { station: s.id, phase: 'Abschluss' })
      store.saveState()
      resumeTimer()
      completion.replaceChildren(...completionContent())
      const abort = area.querySelector('.abort-row')
      if (abort) abort.remove()
    }
  }
  const completion = h('div', { class: 'completion' })
  function completionContent() {
    if (st.status !== 'abgeschlossen') return []
    return [
      h(
        'section',
        { class: 'card done-card', 'aria-labelledby': 'done-h' },
        h('h2', { id: 'done-h', text: 'Station geschafft – Stempel erhalten!' }),
        s.final
          ? h('p', { text: 'Jetzt wartet die finale Quest: Gestaltet aus euren Items einen Bildbeitrag für die Ausstellung.' })
          : h('p', { text: 'Weiter geht’s – sucht euch auf der Karte den nächsten Ort aus.' }),
        h(
          'div',
          { class: 'row' },
          s.final ? h('a', { class: 'btn btn-primary', href: '#/bildbeitrag', text: 'Finale Quest: Bildbeitrag gestalten' }) : null,
          h('a', { class: `btn ${s.final ? 'btn-secondary' : 'btn-primary'}`, href: '#/karte', text: 'Zur Karte' }),
        ),
      ),
    ]
  }

  function renderStation() {
    area.replaceChildren(
      h('p', { class: 'small muted verified', text: st.verified === 'vor-ort' ? '✓ Station erreicht (lokal bestätigt, ohne Standortdaten)' : 'Ersatzvariante (nicht vor Ort)' }),
      roleBar(),
      ...s.games.map((gid) => renderGame(gid, { theme, onDone: onGameDone, countInput })),
      completion,
    )
    completion.replaceChildren(...completionContent())
    if (st.status !== 'abgeschlossen') {
      area.append(
        h(
          'div',
          { class: 'row actions abort-row' },
          h('button', {
            type: 'button',
            class: 'btn btn-link',
            text: 'Station abbrechen',
            onclick: () => {
              pauseTimer()
              st.status = 'abgebrochen'
              store.saveState()
              logStationContext(s.id)
              store.logEvent('E2', { station: s.id, status: 'abgebrochen' })
              active = null
              go('#/karte')
            },
          }),
        ),
      )
    }
  }

  if (!st.verified) renderArrival()
  else {
    if (st.status === 'abgebrochen') {
      st.status = 'offen'
      store.saveState()
    }
    renderStation()
  }
  active = { station: s.id, since: null }
  resumeTimer()
  return s.name
}

/* ---------- Bildbeitrag ---------- */
let lastExport = null
function screenCollage() {
  const state = store.getState()
  const alb = state.stations.albrechtsburg
  main.append(h('p', {}, h('a', { href: '#/karte', class: 'back', text: '← Zur Karte' })), h('h1', { text: 'Finale Quest: euer Bildbeitrag' }))
  if (!alb || alb.status !== 'abgeschlossen') {
    main.append(
      h(
        'div',
        { class: 'card' },
        h('p', { text: 'Den Bildbeitrag gestaltet ihr nach der finalen Quest auf der Albrechtsburg Meißen. Schließt dort beide Aufgaben ab.' }),
        h('a', { class: 'btn btn-primary', href: '#/ort/albrechtsburg', text: 'Zur Albrechtsburg' }),
      ),
    )
    return 'Bildbeitrag'
  }
  const cfg = { ...DEFAULT_COLLAGE, ...(state.collage || {}) }
  if (!state.collage) cfg.items = state.items.slice()
  cfg.items = cfg.items.filter((k) => state.items.includes(k))

  const canvas = h('canvas', { width: '768', height: '768', class: 'collage-canvas', role: 'img' })
  const desc = h('p', { class: 'small muted', id: 'collage-desc' })
  const redraw = () => {
    drawCollage(canvas, cfg)
    const d = describeCollage(cfg)
    canvas.setAttribute('aria-label', `Vorschau des Bildbeitrags. ${d}`)
    desc.textContent = d
    state.collage = { ...cfg }
    store.saveState()
  }
  const radioGroup = (legend, name, options, key) =>
    h(
      'fieldset',
      { class: 'choices compact' },
      h('legend', { text: legend }),
      Object.entries(options).map(([val, lab]) => {
        const id = `${name}-${val}`
        const input = h('input', { type: 'radio', name, id, value: val, checked: cfg[key] === val })
        input.addEventListener('change', () => {
          cfg[key] = val
          redraw()
        })
        return h('label', { class: 'choice', for: id }, input, h('span', { text: lab }))
      }),
    )
  const itemBoxes = h(
    'fieldset',
    { class: 'choices compact' },
    h('legend', { text: 'Welche Items kommen in die Collage?' }),
    state.items.map((k) => {
      const id = `ci-${k}`
      const input = h('input', { type: 'checkbox', id, value: k, checked: cfg.items.includes(k) })
      input.addEventListener('change', () => {
        cfg.items = Object.keys(ITEMS).filter((key) => (key === k ? input.checked : cfg.items.includes(key)))
        redraw()
      })
      return h('label', { class: 'choice', for: id }, input, artSvg(k, { size: 32 }), h('span', { text: ITEMS[k].label }))
    }),
  )
  const result = h('div', { class: 'export-result' })
  const createBtn = h('button', { type: 'button', class: 'btn btn-primary', text: 'Bildbeitrag erstellen' })
  createBtn.addEventListener('click', async () => {
    if (!cfg.items.length) {
      announce('Wählt mindestens ein Item aus.')
      result.replaceChildren(h('p', { class: 'feedback feedback-info', text: 'Wählt mindestens ein Item aus.' }))
      return
    }
    createBtn.disabled = true
    const exp = await exportCollage(cfg)
    const meta = {
      kennung: store.uid(),
      erstellt: new Date().toISOString(),
      erzeugungsart: 'item-collage',
      ki_generiert: false,
      items: cfg.items.slice(),
      einstellungen: { anordnung: cfg.layout, groesse: cfg.size, farbstimmung: cfg.mood, hintergrund: cfg.background },
      format: { png: '2048x2048', vorschau: exp.preview.type },
    }
    lastExport = { ...exp, meta }
    state.contribution = { id: meta.kennung, createdAt: meta.erstellt, items: meta.items, released: null, thumb: exp.thumbDataUrl, description: describeCollage(cfg) }
    store.saveState()
    createBtn.disabled = false
    renderResult()
    announce('Euer Bildbeitrag ist fertig. Ihr könnt ihn jetzt speichern. Eure Lehrkraft entscheidet über die Freigabe für die Ausstellung.')
    result.querySelector('h2').focus()
  })
  function renderResult() {
    if (!state.contribution) return
    const short = state.contribution.id.slice(0, 8)
    const ensure = async () => {
      if (!lastExport || lastExport.meta.kennung !== state.contribution.id) {
        const exp = await exportCollage(cfg)
        lastExport = {
          ...exp,
          meta: { kennung: state.contribution.id, erstellt: state.contribution.createdAt, erzeugungsart: 'item-collage', ki_generiert: false, items: state.contribution.items, format: { png: '2048x2048', vorschau: exp.preview.type } },
        }
      }
      return lastExport
    }
    result.replaceChildren(
      h(
        'section',
        { class: 'card done-card', 'aria-labelledby': 'res-h' },
        h('h2', { id: 'res-h', tabindex: '-1', text: 'Euer Bildbeitrag ist fertig!' }),
        h('p', { text: 'Das Bild enthält keine Namen und keine Gruppenbezeichnung. In die Ausstellung kommt es erst, wenn eure Lehrkraft es freigibt.' }),
        h(
          'div',
          { class: 'row' },
          h('button', { type: 'button', class: 'btn btn-secondary', text: 'PNG speichern (2048 × 2048)', onclick: async () => downloadBlob((await ensure()).png, `bildbeitrag-${short}.png`) }),
          h('button', {
            type: 'button',
            class: 'btn btn-secondary',
            text: 'Vorschau speichern',
            onclick: async () => {
              const e = await ensure()
              downloadBlob(e.preview, `bildbeitrag-${short}-vorschau.${e.preview.type === 'image/webp' ? 'webp' : 'jpg'}`)
            },
          }),
          h('button', {
            type: 'button',
            class: 'btn btn-secondary',
            text: 'Metadaten speichern (JSON)',
            onclick: async () => downloadBlob(new Blob([JSON.stringify((await ensure()).meta, null, 2)], { type: 'application/json' }), `bildbeitrag-${short}.json`),
          }),
        ),
      ),
    )
  }
  main.append(
    h('p', { class: 'lead', text: 'Komponiert aus euren Items eine Collage. Alles wird nach festen Regeln gezeichnet – ohne KI.' }),
    h(
      'div',
      { class: 'collage-layout' },
      h('div', { class: 'card collage-preview' }, canvas, desc),
      h(
        'div',
        { class: 'card collage-controls' },
        itemBoxes,
        radioGroup('Anordnung', 'layout', LAYOUTS, 'layout'),
        radioGroup('Größe', 'size', SIZES, 'size'),
        radioGroup('Farbstimmung', 'mood', Object.fromEntries(Object.entries(MOODS).map(([k, v]) => [k, v.label])), 'mood'),
        radioGroup('Hintergrund', 'bg', BACKGROUNDS, 'background'),
        h('div', { class: 'row actions' }, createBtn),
      ),
    ),
    result,
    h(
      'aside',
      { class: 'card note', 'aria-labelledby': 'opt1' },
      h('h2', { id: 'opt1', class: 'h3', text: 'Ausblick: KI-Bildbeitrag (Option 1)' }),
      h('p', {
        text: 'Im Angebot ist zusätzlich ein KI-gestützter Bildbeitrag beschrieben (Option 1). Der Prompt entsteht dort ausschließlich aus den Items und denselben Reglern – es gibt kein Freitextfeld. Das Bild wird als „KI-generiert“ gekennzeichnet; bei Ausfall oder nach 30 Sekunden greift automatisch diese Item-Collage. Im Demonstrator ist Option 1 bewusst nicht enthalten.',
      }),
    ),
  )
  redraw()
  if (state.contribution) renderResult()
  return 'Bildbeitrag'
}

/* ---------- Lehrkräfte-Ansicht ---------- */
let showSample = false
function screenTeacher() {
  const settings = store.getSettings()
  const cur = store.currentGroupRecord()
  const archive = store.getArchive()
  const groups = [...(cur ? [cur] : []), ...archive.slice().reverse()]
  if (showSample) groups.push(sampleGroup())
  const g = store.getState().group
  const handlers = {
    release(rec, val) {
      if (rec.sample) return
      store.setContributionRelease(rec.id, val)
      announce(val ? 'Bildbeitrag freigegeben.' : 'Freigabe verweigert.')
      render()
    },
    async remove(rec) {
      if (rec.sample) {
        showSample = false
        render()
        return
      }
      const ok = await confirmDialog({ title: 'Gruppendaten löschen?', body: `Alle erfassten Ereignisse der Gruppe „${rec.label}“ werden unwiderruflich gelöscht.`, confirm: 'Endgültig löschen' })
      if (!ok) return
      if (rec.current) store.deleteCurrentGroupEvents()
      else store.deleteArchived(rec.id)
      announce('Gruppendaten gelöscht.')
      render()
    },
  }
  const helpName = 'helpmode'
  main.append(
    h('h1', { text: 'Lehrkräfte-Ansicht' }),
    h(
      'div',
      { class: 'notice', role: 'note' },
      h('p', {}, h('strong', { text: 'Kein Prüfungsinstrument. ' }), 'Diese Ansicht zeigt Beobachtungen auf Gruppenebene als Grundlage für Gespräche, Kompetenzraster und Verbaleinschätzung. Sie vergibt keine Note, keine Punktzahl und bildet kein Ranking. Einzelne Kinder werden nicht erfasst.'),
    ),
    h('p', { class: 'small muted', text: 'Demo-Modus: Die Daten stammen aus den Spieldurchläufen auf diesem Gerät. In der fertigen App melden sich Lehrkräfte über Schullogin an und sehen nur ihre eigenen Lerngruppen. Gruppendaten werden 12 Wochen nach Questende automatisch gelöscht.' }),
  )
  main.append(
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'hs' },
      h('h2', { id: 'hs', class: 'h3', text: 'Hilfen für dieses Gerät' }),
      h(
        'fieldset',
        { class: 'choices compact' },
        h('legend', { class: 'visually-hidden', text: 'Hilfen einstellen' }),
        [
          ['gestuft', 'Gestuft: Hilfe 1 nach einem Fehlversuch, Hilfe 2 nach zwei, Lösung nach drei (Standard)'],
          ['sofort', 'Sofort verfügbar: alle Hilfestufen ohne Fehlversuch abrufbar (z. B. für Förderschulgruppen)'],
        ].map(([val, lab]) => {
          const id = `${helpName}-${val}`
          const input = h('input', { type: 'radio', name: helpName, id, value: val, checked: settings.helpMode === val })
          input.addEventListener('change', () => {
            store.setSettings({ helpMode: val })
            announce('Einstellung gespeichert.')
          })
          return h('label', { class: 'choice', for: id }, input, h('span', { text: lab }))
        }),
      ),
    ),
  )
  if (g && g.mode === 'familie') {
    main.append(h('p', { class: 'notice', text: `Die Gruppe „${g.label}“ spielt im Familienmodus. Dabei werden keine Ereignisse erfasst – es gibt hier deshalb nichts anzuzeigen.` }))
  }
  if (!groups.length) {
    main.append(h('p', { class: 'card', text: 'Auf diesem Gerät hat noch keine Schulgruppe gespielt.' }))
  }
  for (const rec of groups) main.append(renderGroup(rec, handlers))
  main.append(
    h(
      'div',
      { class: 'row actions' },
      h('button', {
        type: 'button',
        class: 'btn btn-secondary',
        text: showSample ? 'Beispieldaten ausblenden' : 'Fiktive Beispielgruppe einblenden',
        onclick: () => {
          showSample = !showSample
          render()
        },
      }),
    ),
  )
  return 'Lehrkräfte-Ansicht'
}

/* ---------- Darstellung ---------- */
function screenSettings() {
  const s = store.getSettings()
  const sizes = [
    [1, 'Normal'],
    [1.25, 'Groß'],
    [1.5, 'Sehr groß'],
  ]
  const form = h(
    'div',
    { class: 'card form' },
    h(
      'fieldset',
      { class: 'choices compact' },
      h('legend', { text: 'Schriftgröße' }),
      sizes.map(([v, l]) => {
        const id = `fs-${String(v).replace('.', '-')}`
        const input = h('input', { type: 'radio', name: 'fs', id, checked: s.fontScale === v })
        input.addEventListener('change', () => {
          store.setSettings({ fontScale: v })
          applySettings()
          announce(`Schriftgröße ${l}.`)
        })
        return h('label', { class: 'choice', for: id }, input, h('span', { text: l }))
      }),
    ),
    toggle('ct', 'Hoher Kontrast', 'Schwarz-Weiß-Darstellung mit kräftigen Rändern.', s.contrast, (v) => {
      store.setSettings({ contrast: v })
      applySettings()
    }),
    toggle('rm', 'Bewegungen reduzieren', 'Schaltet Animationen ab. Das passiert auch automatisch, wenn euer Gerät „Bewegung reduzieren“ eingestellt hat.', s.reduceMotion, (v) => {
      store.setSettings({ reduceMotion: v })
      applySettings()
    }),
  )
  main.append(
    h('h1', { text: 'Darstellung und Bedienung' }),
    form,
    h(
      'section',
      { class: 'card', 'aria-labelledby': 'vl' },
      h('h2', { id: 'vl', class: 'h3', text: 'Vorlesen, einfache Sprache, Tempo' }),
      h(
        'ul',
        {},
        h('li', { text: 'Vorlesen: Nutzt die Vorlesefunktion eures Geräts (iPad: Einstellungen → Bedienungshilfen → Gesprochene Inhalte). In der fertigen App gibt es zusätzlich echte Sprachaufnahmen mit einstellbarem Tempo (0,75–1,5×), die offline funktionieren.' }),
        h('li', { text: 'Einfache Sprache: In der fertigen App lassen sich alle Texte auf Fassungen in einfacher Sprache umschalten.' }),
        h('li', { text: 'Tempo: Kein Minigame hat ein Zeitlimit. Ihr könnt euch so viel Zeit lassen, wie ihr braucht.' }),
        h('li', { text: 'Alles ist auch mit Tastatur, Schaltersteuerung und Screenreader bedienbar.' }),
      ),
    ),
  )
  return 'Darstellung'
}
function toggle(id, label, hint, checked, onChange) {
  const input = h('input', { type: 'checkbox', id, checked, 'aria-describedby': `${id}-hint` })
  input.addEventListener('change', () => {
    onChange(input.checked)
    announce(`${label}: ${input.checked ? 'an' : 'aus'}.`)
  })
  return h('div', { class: 'toggle' }, h('label', { class: 'choice', for: id }, input, h('span', { text: label })), h('p', { id: `${id}-hint`, class: 'small muted', text: hint }))
}

/* ---------- Datenschutz ---------- */
function screenPrivacy() {
  main.append(
    h('h1', { text: 'Datenschutz' }),
    h(
      'section',
      { class: 'card prose' },
      h('p', { text: 'Dieser Demonstrator ist eine statische Web-Anwendung. Er verarbeitet keine personenbezogenen Daten auf einem Server.' }),
      h('h2', { class: 'h3', text: 'Was gespeichert wird' }),
      h('ul', {}, [
        'Gruppenbezeichnung, Themenwelt, Spielstand, Items und Darstellungs-Einstellungen – nur im lokalen Speicher (localStorage) dieses Browsers.',
        'Im Modus „Schulklasse“ zusätzlich die Gruppenereignisse E1–E10 nach Anlage 2 der Vergabeunterlagen, ebenfalls nur lokal. Die „Synchronisation“ wird im Demonstrator nur simuliert; es wird nichts gesendet.',
        'Im Modus „Familie oder Freizeit“ werden keine Ereignisse erfasst.',
      ].map((t) => h('li', { text: t }))),
      h('h2', { class: 'h3', text: 'Was nicht passiert' }),
      h('ul', {}, [
        'Keine Cookies, kein Tracking, keine Analyse-Werkzeuge, keine Werbung.',
        'Keine Anfragen an fremde Server: Schriften, Grafiken und Programmcode liegen auf ruebstudio.de und werden für die Offline-Nutzung im Browser zwischengespeichert.',
        'Keine Standortdaten: „Vor Ort“ wird nur simuliert. Keine Kamera, kein Mikrofon, keine Sprachsynthese.',
        'Keine Namen von Kindern: Die Gruppenbezeichnung ist der einzige Bezugspunkt.',
      ].map((t) => h('li', { text: t }))),
      h('h2', { class: 'h3', text: 'Löschen' }),
      h('p', { text: '„Gerät für nächste Gruppe freigeben“ löscht Spielstand und Hilfeverlauf. In der Lehrkräfte-Ansicht lassen sich Gruppendaten jederzeit löschen; ältere als 12 Wochen löscht die App automatisch. Alles Übrige entfernt ihr über die Browser-Einstellungen („Websitedaten löschen“).' }),
      h('h2', { class: 'h3', text: 'Server-Protokolle' }),
      h('p', {}, 'Beim Abruf der Seite verarbeitet der Hosting-Anbieter technisch notwendige Verbindungsdaten. Einzelheiten stehen in der ', h('a', { href: 'https://www.ruebstudio.de/de/datenschutz', text: 'Datenschutzerklärung von Rüb Studio' }), '.'),
    ),
  )
  return 'Datenschutz'
}

/* ---------- Über den Demonstrator ---------- */
function screenAbout() {
  const rows = [
    ['Offline-fähige Progressive Web App', 'Service Worker und Web-App-Manifest; nach dem ersten Laden läuft alles ohne Netz.', 'LV 4.1'],
    ['Gruppe ohne Login, ohne Personendaten', 'Neutrale Vorschläge; Hinweis vor dem Speichern freier Bezeichnungen.', 'Anlage 2, 4.1'],
    ['Themenwelt per Gruppenabstimmung', 'Vorab geschriebene Rahmungen, regelbasiert ausgewählt – kein KI-System.', 'LV 4.2, E8'],
    ['Sachsen-Karte mit frei wählbaren Orten', 'Kein Ort gesperrt; Ortsverifikation simuliert, Ersatzvariante je Station.', 'LV 4.2'],
    ['Vier Minigame-Formate', 'Quiz, Schätzfrage, Zeitstrahl, Zuordnen – mit Spurenkarte und gestuften Hilfen.', 'LV 4.2'],
    ['Items, Stempel, persistenter Fortschritt', 'Items für jede abgeschlossene Aufgabe, nie zufällig; Spielstand bleibt lokal.', 'LV 4.2'],
    ['Bildbeitrag als Item-Collage', 'PNG 2048 × 2048, Vorschau WebP/JPEG, Metadaten-JSON; Freigabe durch die Lehrkraft.', 'LV 4.4'],
    ['Lehrkräfte-Ansicht', 'Nur Gruppenebene, nur E1–E10, beschreibend, „kein Prüfungsinstrument“, Löschung.', 'LV 4.3, Anlage 2'],
    ['Barrierefreiheit', 'WCAG 2.1 AA als Ziel, mit axe-core automatisiert geprüft; Tastatur, Screenreader, Schriftgröße, Kontrast, reduzierte Bewegung.', 'LV 4.5'],
  ]
  main.append(
    h('h1', { text: 'Über diesen Demonstrator' }),
    h(
      'section',
      { class: 'card prose' },
      h('p', { text: 'Dieser Demonstrator gehört zum Angebot der Rueb Holding UG (haftungsbeschränkt), Rüb Studio, für die Vergabe Nr. 10/26 „App-Entwicklung klasseSachsen (AT)“. Er zeigt im kleinen Maßstab, wie das Grobkonzept umgesetzt wird. Er ist kein Produkt der Auftraggeberin.' }),
      h('h2', { class: 'h3', text: 'Was der Demonstrator zeigt' }),
      h(
        'div',
        { class: 'table-wrap', role: 'region', 'aria-label': 'Funktionen und Bezug zum Leistungsverzeichnis', tabindex: '0' },
        h(
          'table',
          {},
          h('caption', { class: 'visually-hidden', text: 'Funktionen und Bezug zum Leistungsverzeichnis' }),
          h('thead', {}, h('tr', {}, ['Funktion', 'Umsetzung', 'Bezug'].map((t) => h('th', { scope: 'col', text: t })))),
          h('tbody', {}, rows.map(([a, b, c]) => h('tr', {}, h('th', { scope: 'row', text: a }), h('td', { text: b }), h('td', { text: c })))),
        ),
      ),
      h('h2', { class: 'h3', text: 'Regeln der gestuften Hilfen' }),
      h('ul', {}, [
        'Die Spurenkarte zum Nachschlagen ist immer verfügbar.',
        'Nach einem Fehlversuch wird Hilfe 1 angeboten, nach zwei Fehlversuchen Hilfe 2, nach drei die Lösung.',
        'Die Lehrkraft kann einstellen, dass alle Hilfestufen sofort verfügbar sind.',
        '„Wechsel des Vorgehens“ (E6) heißt: Die Gruppe hat zwischen Fehlversuch und neuem Versuch nachgeschlagen oder eine Hilfe genutzt.',
      ].map((t) => h('li', { text: t }))),
      h('h2', { class: 'h3', text: 'Quellen der Sachinhalte' }),
      h('ul', {}, SOURCES.map((s) => h('li', {}, h('a', { href: s.url, text: s.label })))),
      h('p', { class: 'small muted', text: 'In der fertigen App liefern die Auftraggeberin und ihre Inhaltspartner die fachlichen Inhalte; wir befüllen damit die Formate.' }),
      h('h2', { class: 'h3', text: 'Offene Software' }),
      h('p', { text: 'Quellcode unter der Lizenz EUPL-1.2; Schrift Atkinson Hyperlegible (SIL Open Font License). Keine Abhängigkeiten zur Laufzeit, kein Framework, kein Backend.' }),
      h('h2', { class: 'h3', text: 'Installation' }),
      h('p', { text: 'Auf dem iPad: In Safari „Teilen“ → „Zum Home-Bildschirm“. Danach startet der Demonstrator wie eine App und bleibt offline verfügbar.' }),
    ),
  )
  return 'Über den Demonstrator'
}

/* ---------- Start ---------- */
function connectivity(online) {
  const pill = document.getElementById('net')
  if (!pill) return
  pill.hidden = online
  if (!online) announce('Ihr seid offline. Alles funktioniert weiter.')
}

applySettings()
store.initConnectivity(connectivity)
connectivity(navigator.onLine)
render()

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    const base = document.documentElement.getAttribute('data-base') || '/demo/klassesachsen/'
    const scope = base.replace(/\/$/, '')
    navigator.serviceWorker.register(`${base}sw.js`, { scope }).catch(() => navigator.serviceWorker.register(`${base}sw.js`).catch(() => {}))
  })
}
