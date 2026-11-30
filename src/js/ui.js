// Kleine DOM-Helfer ohne Framework. Texte werden immer als textContent gesetzt (kein innerHTML).

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue
    if (k === 'class') el.className = v
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v)
    else if (k === 'text') el.textContent = v
    else if (v === true) el.setAttribute(k, '')
    else el.setAttribute(k, String(v))
  }
  append(el, children)
  return el
}

function append(el, children) {
  for (const c of children) {
    if (c == null || c === false) continue
    if (Array.isArray(c)) append(el, c)
    else if (c instanceof Node) el.appendChild(c)
    else el.appendChild(document.createTextNode(String(c)))
  }
}

/** Rückmeldung für Screenreader (aria-live) und sichtbar im Element `target`, falls übergeben. */
export function announce(message) {
  const live = document.getElementById('live')
  if (!live) return
  live.textContent = ''
  window.setTimeout(() => {
    live.textContent = message
  }, 50)
}

let uidCounter = 0
export function nextId(prefix = 'id') {
  uidCounter += 1
  return `${prefix}-${uidCounter}`
}

/** Modaler Bestätigungsdialog mit nativem <dialog>; liefert Promise<boolean>. */
export function confirmDialog({ title, body, confirm = 'Bestätigen', cancel = 'Abbrechen' }) {
  return new Promise((resolve) => {
    const titleId = nextId('dlg-title')
    const bodyId = nextId('dlg-body')
    const dlg = h(
      'dialog',
      { class: 'dialog', 'aria-labelledby': titleId, 'aria-describedby': bodyId },
      h('h2', { id: titleId, text: title }),
      h('p', { id: bodyId, text: body }),
      h(
        'div',
        { class: 'row' },
        h('button', { type: 'button', class: 'btn btn-secondary', 'data-act': 'cancel', text: cancel }),
        h('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'ok', text: confirm }),
      ),
    )
    const opener = document.activeElement
    const close = (val) => {
      dlg.close()
      dlg.remove()
      if (opener && opener.focus) opener.focus()
      resolve(val)
    }
    dlg.addEventListener('click', (e) => {
      const act = e.target && e.target.getAttribute && e.target.getAttribute('data-act')
      if (act) close(act === 'ok')
    })
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault()
      close(false)
    })
    document.body.appendChild(dlg)
    dlg.showModal()
    dlg.querySelector('[data-act="cancel"]').focus()
  })
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = h('a', { href: url, download: filename, class: 'visually-hidden', text: filename })
  document.body.appendChild(a)
  a.click()
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
    a.remove()
  }, 1000)
}

export function formatTime(iso) {
  if (!iso) return '–'
  return new Date(iso).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
export function formatDate(iso) {
  if (!iso) return '–'
  return new Date(iso).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })
}
export function formatDuration(ms) {
  const s = Math.round(ms / 1000)
  const m = Math.floor(s / 60)
  const r = s % 60
  if (m === 0) return `${r} Sekunden`
  return `${m} Min. ${r} Sek.`
}
