// Lehrkräfte-Ansicht (Demo-Modus) nach Anlage 2: nur Gruppenebene, beschreibend,
// keine Note, keine Punktzahl, kein Ranking, Prozess vor Ergebnis.

import { STATIONS, GAMES, THEMES, ROLES } from './content.js'
import { h, formatTime, formatDate, formatDuration, downloadBlob } from './ui.js'

const EVENT_NAMES = {
  E1: 'Beginn/Abschluss einer Station',
  E2: 'Abschlussstatus je Station',
  E3: 'Anzahl der Lösungsversuche je Aufgabe',
  E4: 'Abfolge gewählter Lösungswege',
  E5: 'Abruf von Hilfen, Hinweisen, Nachschlagen',
  E6: 'Wechsel des Vorgehens nach Fehlversuch',
  E7: 'Anzahl der Eingaben je Rollenposition',
  E8: 'Gruppenentscheidung/Abstimmung',
  E9: 'Aktive Bearbeitungszeit je Station',
  E10: 'Offline-Phasen und Synchronisation',
}
export { EVENT_NAMES }

const stationName = (id) => (STATIONS.find((s) => s.id === id) || {}).name || id
const gameTitle = (id) => (GAMES[id] ? `${GAMES[id].title} (${stationName(GAMES[id].station)})` : id)
const themeLabel = (id) => (THEMES.find((t) => t.id === id) || {}).label || '–'

export function summarize(rec) {
  const ev = rec.events
  const by = (code) => ev.filter((e) => e.code === code)
  const stations = STATIONS.map((s) => {
    const e1 = by('E1').filter((e) => e.data.station === s.id)
    const start = e1.find((e) => e.data.phase === 'Beginn')
    const end = [...e1].reverse().find((e) => e.data.phase === 'Abschluss')
    const e2 = [...by('E2')].reverse().find((e) => e.data.station === s.id)
    const e9 = [...by('E9')].reverse().find((e) => e.data.station === s.id)
    const e7 = [...by('E7')].reverse().find((e) => e.data.station === s.id)
    return {
      id: s.id,
      name: s.name,
      start: start && start.t,
      end: end && end.t,
      status: e2 ? e2.data.status : start ? 'offen' : 'nicht begonnen',
      activeSec: e9 ? e9.data.aktivSek : null,
      roles: e7 ? e7.data.eingaben : null,
    }
  })
  const tasks = Object.keys(GAMES)
    .map((id) => {
      const e3 = by('E3').find((e) => e.data.aufgabe === id)
      const e4 = by('E4').find((e) => e.data.aufgabe === id)
      const e5 = by('E5').filter((e) => e.data.aufgabe === id)
      const e6 = by('E6').filter((e) => e.data.aufgabe === id)
      if (!e3 && !e5.length && !e6.length) return null
      return { id, title: gameTitle(id), attempts: e3 ? e3.data.versuche : null, paths: e4 ? e4.data.loesungswege : [], helps: e5, switches: e6 }
    })
    .filter(Boolean)
  return { stations, tasks, votes: by('E8'), offline: by('E10') }
}

/** Regelbasierte, beschreibende Beobachtungen in der Sprache von Kompetenzraster und Verbaleinschätzung. */
export function observations(sum) {
  const out = []
  const done = sum.stations.filter((s) => s.status === 'abgeschlossen').length
  const begun = sum.stations.filter((s) => s.status !== 'nicht begonnen').length
  if (begun) out.push(`Die Gruppe hat ${begun} ${begun === 1 ? 'Station' : 'Stationen'} begonnen und ${done} davon abgeschlossen.`)

  const sw = sum.tasks.flatMap((t) => t.switches)
  const swYes = sw.filter((e) => e.data.wechsel === 'ja').length
  if (sw.length) {
    if (swYes === sw.length) out.push('Nach Fehlversuchen wechselte die Gruppe jedes Mal das Vorgehen, etwa durch Nachschlagen oder eine Hilfe.')
    else if (swYes > 0) out.push(`Nach Fehlversuchen wechselte die Gruppe in ${swYes} von ${sw.length} Fällen das Vorgehen; sonst versuchte sie es mit demselben Vorgehen erneut.`)
    else out.push('Nach Fehlversuchen versuchte die Gruppe es meist direkt erneut, ohne das Vorgehen zu wechseln.')
  } else if (sum.tasks.length) {
    out.push('Die Gruppe löste die bearbeiteten Aufgaben ohne Fehlversuch.')
  }

  const lookups = sum.tasks.filter((t) => t.helps.some((e) => e.data.art.startsWith('Spurenkarte'))).length
  const hinted = sum.tasks.filter((t) => t.helps.some((e) => e.data.art.startsWith('Hilfe'))).length
  const solutions = sum.tasks.filter((t) => t.helps.some((e) => e.data.art === 'Lösung')).length
  if (lookups) out.push(`Bei ${lookups} ${lookups === 1 ? 'Aufgabe' : 'Aufgaben'} schlug die Gruppe selbstständig auf der Spurenkarte nach.`)
  if (hinted) out.push(`Gestufte Hilfen rief sie bei ${hinted} ${hinted === 1 ? 'Aufgabe' : 'Aufgaben'} ab${solutions ? `; bei ${solutions} nutzte sie die Lösungshilfe` : ''}.`)
  if (!hinted && sum.tasks.length) out.push('Gestufte Hilfen wurden nicht abgerufen.')

  const roleTotals = Object.fromEntries(ROLES.map((r) => [r, 0]))
  for (const s of sum.stations) if (s.roles) for (const r of ROLES) roleTotals[r] += s.roles[r] || 0
  const used = ROLES.filter((r) => roleTotals[r] > 0)
  if (used.length === ROLES.length) out.push('Eingaben kamen von allen drei Rollenpositionen (Navigation, Protokoll, Recherche).')
  else if (used.length) out.push(`Eingaben kamen von den Rollenpositionen ${used.join(' und ')}; die übrigen Positionen wurden nicht genutzt.`)

  if (sum.votes.length) out.push('Die Themenwelt hat die Gruppe gemeinsam per Abstimmung festgelegt.')
  return out
}

const QUESTIONS = [
  'Wie habt ihr entschieden, wer das Gerät bedient?',
  'Bei welcher Aufgabe habt ihr euer Vorgehen geändert – und warum?',
  'Welche Entdeckung würdet ihr einer anderen Klasse zuerst zeigen?',
]

export function reportText(rec) {
  const sum = summarize(rec)
  const lines = []
  lines.push(`Gruppenbericht – ${rec.label}`)
  lines.push('klasseSachsen · Demonstrator (Angebot Rüb Studio, Vergabe-Nr. 10/26)')
  lines.push('Kein Prüfungsinstrument: Der Bericht enthält Beobachtungen auf Gruppenebene, keine Note, keine Punktzahl, kein Ranking.')
  lines.push(`Erstellt am ${formatDate(new Date().toISOString())}. Der Bericht liegt ab jetzt in der Verantwortung der Lehrkraft.`)
  lines.push('')
  lines.push('Beobachtungen')
  for (const o of observations(sum)) lines.push(`- ${o}`)
  lines.push('')
  lines.push('Stationen')
  for (const s of sum.stations) {
    lines.push(`- ${s.name}: ${s.status}${s.activeSec != null ? `, aktive Bearbeitungszeit ${formatDuration(s.activeSec * 1000)}` : ''}`)
  }
  lines.push('')
  lines.push('Aufgaben (Vorgehen)')
  for (const t of sum.tasks) {
    lines.push(`- ${t.title}: ${t.attempts ?? 'offen'} Lösungsversuch(e); Lösungswege: ${t.paths.join(' → ') || '–'}; Hilfen: ${t.helps.map((e) => e.data.art).join(', ') || 'keine'}`)
  }
  lines.push('')
  lines.push('Anregungen für das Gespräch mit der Gruppe')
  for (const q of QUESTIONS) lines.push(`- ${q}`)
  return lines.join('\n')
}

export function renderGroup(rec, handlers) {
  const sum = summarize(rec)
  const id = `grp-${rec.id}`
  const sec = h('section', { class: 'card group-report', 'aria-labelledby': id })
  sec.append(
    h('h2', { id, text: `Gruppe „${rec.label}“${rec.sample ? ' (Beispieldaten)' : ''}` }),
    h(
      'p',
      { class: 'muted' },
      `Themenwelt: ${themeLabel(rec.theme)} · ${rec.current ? 'spielt gerade auf diesem Gerät' : 'Daten übertragen (simuliert)'} · automatische Löschung am ${formatDate(rec.deleteAfter)}`,
    ),
  )

  const obs = observations(sum)
  sec.append(
    h('h3', { text: 'Beobachtungen' }),
    obs.length ? h('ul', {}, obs.map((o) => h('li', { text: o }))) : h('p', { text: 'Noch keine Ereignisse erfasst.' }),
    h('h3', { text: 'Anregungen für das Gespräch' }),
    h('ul', {}, QUESTIONS.map((q) => h('li', { text: q }))),
  )

  // Stationen (E1, E2, E7, E9)
  sec.append(
    h('h3', { text: 'Stationen' }),
    h(
      'div',
      { class: 'table-wrap', role: 'region', 'aria-label': `Stationen der Gruppe ${rec.label}`, tabindex: '0' },
      h(
        'table',
        {},
        h('caption', { class: 'visually-hidden', text: 'Stationen mit Beginn, Abschluss, Status, Bearbeitungszeit und Eingaben je Rollenposition' }),
        h('thead', {}, h('tr', {}, ['Station', 'Beginn (E1)', 'Abschluss (E1)', 'Status (E2)', 'Aktive Zeit (E9)', 'Eingaben je Rolle (E7)'].map((t) => h('th', { scope: 'col', text: t })))),
        h(
          'tbody',
          {},
          sum.stations.map((s) =>
            h(
              'tr',
              {},
              h('th', { scope: 'row', text: s.name }),
              h('td', { text: formatTime(s.start) }),
              h('td', { text: formatTime(s.end) }),
              h('td', { text: s.status }),
              h('td', { text: s.activeSec != null ? formatDuration(s.activeSec * 1000) : '–' }),
              h('td', { text: s.roles ? ROLES.map((r) => `${r}: ${s.roles[r] || 0}`).join(' · ') : '–' }),
            ),
          ),
        ),
      ),
    ),
  )

  // Aufgaben (E3–E6)
  sec.append(
    h('h3', { text: 'Aufgaben: Vorgehen und Hilfen' }),
    sum.tasks.length
      ? h(
          'div',
          { class: 'table-wrap', role: 'region', 'aria-label': `Aufgaben der Gruppe ${rec.label}`, tabindex: '0' },
          h(
            'table',
            {},
            h('caption', { class: 'visually-hidden', text: 'Aufgaben mit Lösungsversuchen, Lösungswegen, Hilfen und Vorgehenswechseln' }),
            h('thead', {}, h('tr', {}, ['Aufgabe', 'Versuche (E3)', 'Lösungswege (E4)', 'Hilfen mit Zeitpunkt (E5)', 'Wechsel nach Fehlversuch (E6)'].map((t) => h('th', { scope: 'col', text: t })))),
            h(
              'tbody',
              {},
              sum.tasks.map((t) =>
                h(
                  'tr',
                  {},
                  h('th', { scope: 'row', text: t.title }),
                  h('td', { text: t.attempts != null ? String(t.attempts) : 'offen' }),
                  h('td', { text: t.paths.join(' → ') || '–' }),
                  h('td', { text: t.helps.map((e) => `${e.data.art} (${formatTime(e.t)})`).join('; ') || 'keine' }),
                  h('td', { text: t.switches.map((e) => e.data.wechsel).join(', ') || '–' }),
                ),
              ),
            ),
          ),
        )
      : h('p', { text: 'Noch keine Aufgabe bearbeitet.' }),
  )

  // Beteiligung & Technik (E8, E10)
  sec.append(
    h('h3', { text: 'Gruppenentscheidungen (E8)' }),
    sum.votes.length
      ? h(
          'ul',
          {},
          sum.votes.map((v) => h('li', { text: `${v.data.art}: ${v.data.ergebnis} (Stimmen: ${Object.entries(v.data.stimmen).map(([k, n]) => `${themeLabel(k)} ${n}`).join(', ')})` })),
        )
      : h('p', { text: 'Keine.' }),
    h('h3', { text: 'Offline-Phasen und Synchronisation (E10)' }),
    sum.offline.length
      ? h(
          'ul',
          {},
          sum.offline.map((e) =>
            h('li', { text: e.data.art === 'Offline-Phase' ? `Offline von ${formatTime(e.data.von)} bis ${formatTime(e.data.bis)}` : `Synchronisation um ${formatTime(e.t)} (${e.data.anzahl} Ereignisse, simuliert)` }),
          ),
        )
      : h('p', { text: 'Keine.' }),
  )

  // Bildbeitrag-Freigabe
  sec.append(h('h3', { text: 'Bildbeitrag: Freigabe für die Ausstellung' }))
  if (rec.contribution) {
    const c = rec.contribution
    const status = c.released === true ? 'freigegeben' : c.released === false ? 'Freigabe verweigert' : 'noch nicht entschieden'
    sec.append(
      h(
        'div',
        { class: 'release' },
        c.thumb ? h('img', { src: c.thumb, width: '128', height: '128', alt: c.description || 'Bildbeitrag der Gruppe' }) : null,
        h(
          'div',
          {},
          h('p', {}, h('strong', { text: 'Status: ' }), status),
          h('p', { class: 'small muted', text: 'Nur freigegebene Beiträge stellt die Schnittstelle bereit (hier simuliert). Das Bild enthält keine Gruppenbezeichnung.' }),
          h(
            'div',
            { class: 'row' },
            h('button', { type: 'button', class: 'btn btn-primary', 'aria-pressed': c.released === true ? 'true' : 'false', text: 'Freigeben', onclick: () => handlers.release(rec, true) }),
            h('button', { type: 'button', class: 'btn btn-secondary', 'aria-pressed': c.released === false ? 'true' : 'false', text: 'Freigabe verweigern', onclick: () => handlers.release(rec, false) }),
          ),
        ),
      ),
    )
  } else {
    sec.append(h('p', { text: 'Noch kein Bildbeitrag erstellt.' }))
  }

  // Aktionen
  sec.append(
    h(
      'div',
      { class: 'row actions' },
      h('button', {
        type: 'button',
        class: 'btn btn-secondary',
        text: 'Gruppenbericht speichern',
        onclick: () => downloadBlob(new Blob([reportText(rec)], { type: 'text/plain;charset=utf-8' }), `Gruppenbericht-${rec.label.replace(/[^\wäöüÄÖÜß-]+/g, '-')}.txt`),
      }),
      h('button', { type: 'button', class: 'btn btn-danger', text: 'Gruppendaten jetzt löschen', onclick: () => handlers.remove(rec) }),
    ),
  )

  // Rohdaten
  sec.append(
    h(
      'details',
      { class: 'raw' },
      h('summary', { text: `Alle erfassten Ereignisse ansehen (${rec.events.length})` }),
      h('p', { class: 'small', text: 'Erfasst werden ausschließlich die Ereignisse E1–E10 nach Anlage 2 – keine Namen, keine Standortkoordinaten, keine Geräte-Kennungen, keine Aufnahmen.' }),
      h(
        'div',
        { class: 'table-wrap', role: 'region', 'aria-label': `Ereignisprotokoll der Gruppe ${rec.label}`, tabindex: '0' },
        h(
          'table',
          {},
          h('caption', { class: 'visually-hidden', text: 'Ereignisprotokoll' }),
          h('thead', {}, h('tr', {}, ['Nr.', 'Zeit', 'Ereignis', 'Inhalt'].map((t) => h('th', { scope: 'col', text: t })))),
          h(
            'tbody',
            {},
            rec.events.map((e) =>
              h('tr', {}, h('td', { text: e.code }), h('td', { text: formatTime(e.t) }), h('td', { text: EVENT_NAMES[e.code] }), h('td', { class: 'mono', text: JSON.stringify(e.data) })),
            ),
          ),
        ),
      ),
    ),
  )
  return sec
}

/** Fiktive Beispielgruppe, damit die Ansicht auch ohne eigenen Spieldurchlauf befüllt ist. */
export function sampleGroup() {
  const base = Date.now() - 2 * 3600 * 1000
  let t = base
  const ev = []
  const at = (code, data, plusSec = 30) => {
    t += plusSec * 1000
    ev.push({ id: `s${ev.length}`, code, t: new Date(t).toISOString(), data, synced: true })
  }
  at('E8', { art: 'Themenwelt', stimmen: { fussball: 3, weltall: 1, ritter: 1, tiere: 0 }, ergebnis: 'Fußball' }, 0)
  at('E1', { station: 'koenigstein', phase: 'Beginn' })
  at('E10', { art: 'Offline-Phase', von: new Date(t).toISOString(), bis: new Date(t + 9 * 60000).toISOString() }, 10)
  at('E6', { aufgabe: 'k-brunnen', wechsel: 'ja' }, 120)
  at('E5', { aufgabe: 'k-brunnen', art: 'Hilfe 1' }, 20)
  at('E3', { aufgabe: 'k-brunnen', versuche: 2 }, 60)
  at('E4', { aufgabe: 'k-brunnen', loesungswege: ['Direkt', 'Hilfe'] }, 0)
  at('E5', { aufgabe: 'k-festung', art: 'Spurenkarte (Nachschlagen)' }, 40)
  at('E3', { aufgabe: 'k-festung', versuche: 1 }, 60)
  at('E4', { aufgabe: 'k-festung', loesungswege: ['Spurenkarte'] }, 0)
  at('E7', { station: 'koenigstein', eingaben: { Navigation: 6, Protokoll: 9, Recherche: 5 } }, 5)
  at('E9', { station: 'koenigstein', aktivSek: 512 }, 0)
  at('E2', { station: 'koenigstein', status: 'abgeschlossen' }, 0)
  at('E1', { station: 'koenigstein', phase: 'Abschluss' }, 0)
  at('E10', { art: 'Synchronisation', anzahl: 12 }, 30)
  at('E1', { station: 'albrechtsburg', phase: 'Beginn' }, 1800)
  at('E6', { aufgabe: 'a-zeitstrahl', wechsel: 'nein' }, 90)
  at('E6', { aufgabe: 'a-zeitstrahl', wechsel: 'ja' }, 40)
  at('E5', { aufgabe: 'a-zeitstrahl', art: 'Hilfe 1' }, 10)
  at('E3', { aufgabe: 'a-zeitstrahl', versuche: 3 }, 50)
  at('E4', { aufgabe: 'a-zeitstrahl', loesungswege: ['Direkt', 'Direkt', 'Hilfe'] }, 0)
  at('E7', { station: 'albrechtsburg', eingaben: { Navigation: 4, Protokoll: 3, Recherche: 8 } }, 5)
  at('E9', { station: 'albrechtsburg', aktivSek: 390 }, 0)
  at('E2', { station: 'albrechtsburg', status: 'offen' }, 0)
  return {
    id: 'beispiel',
    label: 'Grüne Füchse',
    theme: 'fussball',
    sample: true,
    events: ev,
    contribution: null,
    deleteAfter: new Date(t + 12 * 7 * 24 * 3600 * 1000).toISOString(),
  }
}
