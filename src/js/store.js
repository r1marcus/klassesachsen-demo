// Lokaler Datenkern: Spielstand, Ereignisse E1–E10 (Anlage 2) und Geräteeinstellungen.
// Alles bleibt im localStorage dieses Geräts. Es gibt keine Netzwerkanfragen.

const KEY_STATE = 'ks-demo-state-v1'
const KEY_EVENTS = 'ks-demo-events-v1'
const KEY_ARCHIVE = 'ks-demo-archive-v1'
const KEY_SETTINGS = 'ks-demo-settings-v1'

const memory = new Map()
function read(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key)
    if (raw == null) return memory.has(key) ? memory.get(key) : fallback
    return JSON.parse(raw)
  } catch {
    return memory.has(key) ? memory.get(key) : fallback
  }
}
function write(key, value) {
  memory.set(key, value)
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* privater Modus o. Ä.: Spiel läuft im Arbeitsspeicher weiter */
  }
}
function remove(key) {
  memory.delete(key)
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* ignorieren */
  }
}

export function uid() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID()
  const b = new Uint8Array(16)
  window.crypto.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

const nowIso = () => new Date().toISOString()

/* ---------- Spielstand ---------- */

export function emptyState() {
  return { group: null, stations: {}, items: [], contribution: null }
}

let state = read(KEY_STATE, null) || emptyState()

export function getState() {
  return state
}
export function saveState() {
  write(KEY_STATE, state)
}
export function setGroup(group) {
  state = emptyState()
  state.group = group
  saveState()
}

export function station(id) {
  if (!state.stations[id]) {
    state.stations[id] = { status: 'neu', verified: null, startedAt: null, finishedAt: null, activeMs: 0, roleIndex: 0, roleInputs: {}, games: {} }
  }
  return state.stations[id]
}
export function game(stationId, gameId) {
  const s = station(stationId)
  if (!s.games[gameId]) {
    s.games[gameId] = { done: false, attempts: 0, wrong: 0, helpsUsed: 0, clueOpened: false, paths: [], lastFailed: false, actionSinceFail: false, solvedBy: null, ui: {} }
  }
  return s.games[gameId]
}

export function addItem(key) {
  if (!state.items.includes(key)) state.items.push(key)
  saveState()
}

/* ---------- Ereignisse (nur Kernzielgruppe) ---------- */

let events = read(KEY_EVENTS, [])

/** Erfasst nur im Modus „Schule“. Im Familienmodus entsteht kein Datensatz (Anlage 2, Ziffer 2). */
export function logEvent(code, data = {}) {
  if (!state.group || state.group.mode !== 'schule') return
  events.push({ id: uid(), code, t: nowIso(), data, synced: false })
  write(KEY_EVENTS, events)
  scheduleSync()
}
export function getEvents() {
  return events
}

/* E10: Offline-Phasen und (simulierte) Synchronisation. Es wird nichts gesendet. */
let syncTimer = null
const KEY_OFFLINE = 'ks-demo-offline-since'
function scheduleSync() {
  if (!navigator.onLine) return
  clearTimeout(syncTimer)
  syncTimer = setTimeout(syncNow, 1500)
}
function syncNow() {
  const pending = events.filter((e) => !e.synced)
  if (!pending.length || !navigator.onLine) return
  const t = nowIso()
  for (const e of pending) e.synced = t
  write(KEY_EVENTS, events)
  if (state.group && state.group.mode === 'schule') {
    events.push({ id: uid(), code: 'E10', t, data: { art: 'Synchronisation', anzahl: pending.length }, synced: t })
    write(KEY_EVENTS, events)
  }
  document.dispatchEvent(new CustomEvent('ks-sync'))
}
function markOffline() {
  if (!read(KEY_OFFLINE, null)) write(KEY_OFFLINE, nowIso())
}
function markOnline() {
  const since = read(KEY_OFFLINE, null)
  if (since) logEvent('E10', { art: 'Offline-Phase', von: since, bis: nowIso() })
  remove(KEY_OFFLINE)
}
export function initConnectivity(onChange) {
  window.addEventListener('offline', () => {
    markOffline()
    onChange(false)
  })
  window.addEventListener('online', () => {
    markOnline()
    onChange(true)
    scheduleSync()
  })
  if (navigator.onLine) markOnline()
  else markOffline()
  scheduleSync()
}

/* ---------- Archiv („übertragene“ Gruppendaten für die Lehrkräfte-Ansicht) ---------- */

const TWELVE_WEEKS = 12 * 7 * 24 * 3600 * 1000

export function getArchive() {
  const now = Date.now()
  const list = read(KEY_ARCHIVE, [])
  const kept = list.filter((g) => new Date(g.deleteAfter).getTime() > now)
  if (kept.length !== list.length) write(KEY_ARCHIVE, kept)
  return kept
}
export function saveArchive(list) {
  write(KEY_ARCHIVE, list)
}
export function deleteArchived(id) {
  saveArchive(getArchive().filter((g) => g.id !== id))
}

/** Aktuelle Gruppe als Datensatz (wie ihn das Dashboard sähe). */
export function currentGroupRecord() {
  if (!state.group || state.group.mode !== 'schule') return null
  const ends = events.filter((e) => e.code === 'E1' && e.data.phase === 'Abschluss').map((e) => e.t)
  const last = ends.length ? ends[ends.length - 1] : state.group.createdAt
  return {
    id: state.group.id,
    label: state.group.label,
    theme: state.group.theme,
    events,
    contribution: state.contribution ? { ...state.contribution } : null,
    deleteAfter: new Date(new Date(last).getTime() + TWELVE_WEEKS).toISOString(),
    current: true,
  }
}

/** „Gerät für nächste Gruppe freigeben“: Ereignisse gelten als übertragen, lokaler Spielstand und Hilfeverlauf werden gelöscht. */
export function releaseDevice() {
  const rec = currentGroupRecord()
  if (rec) {
    rec.current = false
    saveArchive([...getArchive().filter((g) => g.id !== rec.id), rec])
  }
  state = emptyState()
  events = []
  remove(KEY_STATE)
  remove(KEY_EVENTS)
}

/** Lehrkraft löscht die Daten der aktuellen Gruppe vorzeitig (Anlage 2, Ziffer 4.4 Abs. 3). */
export function deleteCurrentGroupEvents() {
  events = []
  remove(KEY_EVENTS)
}

export function setContributionRelease(groupId, released) {
  if (state.group && state.group.id === groupId && state.contribution) {
    state.contribution.released = released
    saveState()
    return
  }
  const list = getArchive()
  const g = list.find((x) => x.id === groupId)
  if (g && g.contribution) {
    g.contribution.released = released
    saveArchive(list)
  }
}

/* ---------- Geräteeinstellungen (Darstellung, Hilfen) ---------- */

const DEFAULT_SETTINGS = { fontScale: 1, contrast: false, reduceMotion: false, helpMode: 'gestuft' }
let settings = { ...DEFAULT_SETTINGS, ...read(KEY_SETTINGS, {}) }
export function getSettings() {
  return settings
}
export function setSettings(patch) {
  settings = { ...settings, ...patch }
  write(KEY_SETTINGS, settings)
}
