// Minigame-Engine: Quiz, Schätzfrage, Zeitstrahl, Zuordnen.
// Gestufte Hilfen nach festen Regeln (lokal, regelbasiert, kein KI-System):
//   Regel H1: Nach 1 Fehlversuch wird Hilfe 1 angeboten.
//   Regel H2: Nach 2 Fehlversuchen wird Hilfe 2 angeboten.
//   Regel H3: Nach 3 Fehlversuchen kann die Gruppe die Lösung ansehen.
//   Lehrkraft-Einstellung „sofort“: alle Stufen sind ohne Fehlversuch nacheinander abrufbar.
// Die Spurenkarte (Nachschlagen) ist immer verfügbar.

import { GAMES, ITEMS, FEEDBACK, THEMES } from './content.js'
import { game as gameState, saveState, logEvent, getSettings, addItem, getState } from './store.js'
import { h, announce, nextId } from './ui.js'
import { artSvg } from './art.js'

export function renderGame(gameId, ctx) {
  const def = GAMES[gameId]
  const g = gameState(def.station, gameId)
  const theme = ctx.theme
  const themeLabel = (THEMES.find((t) => t.id === theme) || {}).label || ''
  const root = h('section', { class: 'game card', 'aria-labelledby': `h-${gameId}` })

  const feedback = h('p', { class: 'feedback', hidden: true })
  const hintBox = h('div', { class: 'hint-box' })
  const clueId = nextId('clue')
  const clue = h('div', { class: 'clue', id: clueId, hidden: !g.clueOpened }, h('h4', { text: 'Spurenkarte' }), h('p', { text: def.clue }))
  const body = h('div', { class: 'game-body' })
  const checkBtn = h('button', { type: 'button', class: 'btn btn-primary', text: 'Antwort prüfen' })
  const solutionArea = h('div', { class: 'solution' })

  const clueBtn = h('button', {
    type: 'button',
    class: 'btn btn-secondary',
    'aria-expanded': g.clueOpened ? 'true' : 'false',
    'aria-controls': clueId,
    text: g.clueOpened ? 'Spurenkarte ausblenden' : 'Spurenkarte ansehen',
  })
  const hintBtn = h('button', { type: 'button', class: 'btn btn-secondary' })
  const hintNote = h('p', { class: 'small muted' })

  root.append(
    h(
      'header',
      { class: 'game-head' },
      h('p', { class: 'eyebrow', text: `${def.format} · Kompetenz: ${def.competence}` }),
      h('h3', { id: `h-${gameId}`, text: def.title }),
    ),
    h('p', { class: 'framing' }, h('span', { class: 'tag', text: themeLabel }), ' ', def.framing[theme]),
    h('p', { class: 'question', text: def.question }),
    body,
    h('div', { class: 'row actions' }, checkBtn),
    feedback,
    h('div', { class: 'tools' }, h('div', { class: 'row' }, clueBtn, hintBtn), hintNote, clue, hintBox),
    solutionArea,
  )

  /* ---------- Hilfen ---------- */
  const helpMode = getSettings().helpMode
  const maxLevel = def.hints.length + 1 // letzte Stufe = Lösung
  function availableLevel() {
    if (helpMode === 'sofort') return maxLevel
    return Math.min(g.wrong, maxLevel)
  }
  function renderHints() {
    hintBox.replaceChildren()
    for (let i = 0; i < Math.min(g.helpsUsed, def.hints.length); i++) {
      hintBox.append(h('p', { class: 'hint' }, h('strong', { text: `Hilfe ${i + 1}: ` }), def.hints[i]))
    }
    const next = g.helpsUsed + 1
    if (g.done || next > maxLevel) {
      hintBtn.hidden = true
      hintNote.textContent = ''
      return
    }
    hintBtn.hidden = false
    const isSolution = next === maxLevel
    hintBtn.textContent = isSolution ? 'Lösung ansehen' : `Hilfe ${next} ansehen`
    const ok = next <= availableLevel()
    hintBtn.disabled = !ok
    if (ok) hintNote.textContent = ''
    else {
      const need = next - g.wrong
      hintNote.textContent = isSolution
        ? `Die Lösung gibt es nach ${need} weiteren Fehlversuch${need === 1 ? '' : 'en'}.`
        : `${next === 1 ? 'Hilfe 1 gibt es' : `Hilfe ${next} gibt es`} nach ${need} weiteren Fehlversuch${need === 1 ? '' : 'en'}.`
    }
  }
  function markAction(kind) {
    if (g.lastFailed) g.actionSinceFail = true
    g.pendingPath = kind
  }
  clueBtn.addEventListener('click', () => {
    ctx.countInput()
    const open = clue.hidden
    clue.hidden = !open
    clueBtn.setAttribute('aria-expanded', open ? 'true' : 'false')
    clueBtn.textContent = open ? 'Spurenkarte ausblenden' : 'Spurenkarte ansehen'
    if (open) {
      g.clueOpened = true
      markAction('Spurenkarte')
      logEvent('E5', { aufgabe: gameId, art: 'Spurenkarte (Nachschlagen)' })
    }
    saveState()
  })
  hintBtn.addEventListener('click', () => {
    const next = g.helpsUsed + 1
    if (next > availableLevel()) return
    ctx.countInput()
    g.helpsUsed = next
    markAction('Hilfe')
    if (next === maxLevel) {
      logEvent('E5', { aufgabe: gameId, art: 'Lösung' })
      saveState()
      finish('Lösungshilfe')
      return
    }
    logEvent('E5', { aufgabe: gameId, art: `Hilfe ${next}` })
    saveState()
    api.applyHint(next)
    renderHints()
    announce(`Hilfe ${next}: ${def.hints[next - 1]}`)
    hintBox.lastElementChild && hintBox.lastElementChild.setAttribute('tabindex', '-1')
  })

  /* ---------- Prüfen ---------- */
  function attempt() {
    const check = api.check()
    if (check === null) {
      showFeedback(api.emptyMessage || 'Wählt zuerst eine Antwort aus.', 'info')
      return
    }
    ctx.countInput()
    g.attempts += 1
    g.paths.push(g.pendingPath || 'Direkt')
    g.pendingPath = null
    if (g.lastFailed) logEvent('E6', { aufgabe: gameId, wechsel: g.actionSinceFail ? 'ja' : 'nein' })
    if (check.ok) {
      finish('Gruppe')
      return
    }
    g.wrong += 1
    g.lastFailed = true
    g.actionSinceFail = false
    saveState()
    const list = FEEDBACK[theme].wrong
    const msg = `${list[(g.wrong - 1) % list.length]}${check.detail ? ' ' + check.detail : ''}`
    showFeedback(msg, 'wrong')
    renderHints()
  }
  checkBtn.addEventListener('click', attempt)

  function showFeedback(msg, kind) {
    feedback.hidden = false
    feedback.className = `feedback feedback-${kind}`
    feedback.textContent = msg
    announce(msg)
  }

  function finish(by) {
    g.done = true
    g.solvedBy = by
    g.lastFailed = false
    logEvent('E3', { aufgabe: gameId, versuche: g.attempts })
    logEvent('E4', { aufgabe: gameId, loesungswege: g.paths.slice() })
    addItem(def.item)
    saveState()
    api.reveal()
    renderSolved(true)
    ctx.onDone(gameId)
  }

  function renderSolved(focus) {
    checkBtn.hidden = true
    hintBtn.hidden = true
    hintNote.textContent = ''
    body.querySelectorAll('input, select, button').forEach((el) => (el.disabled = true))
    const item = ITEMS[def.item]
    const right = FEEDBACK[theme].right
    const headline = g.solvedBy === 'Lösungshilfe' ? 'Geschafft – mit der Lösungshilfe.' : right[(g.attempts - 1) % right.length]
    const titleId = nextId('solved')
    solutionArea.replaceChildren(
      h(
        'div',
        { class: 'solved', role: 'group', 'aria-labelledby': titleId },
        h('p', { class: 'solved-title', id: titleId, tabindex: '-1', text: headline }),
        h('p', { text: def.solved }),
        def.afterFraming ? h('p', { text: def.afterFraming[theme] }) : null,
        h(
          'div',
          { class: 'reward' },
          artSvg(def.item, { size: 64 }),
          h(
            'p',
            {},
            h('strong', { text: `Neues Item: ${item.label}. ` }),
            g.solvedBy === 'Lösungshilfe'
              ? 'Ihr bekommt es, weil ihr die Aufgabe abgeschlossen habt.'
              : 'Ihr bekommt es, weil ihr die Aufgabe gelöst habt.',
          ),
        ),
      ),
    )
    feedback.hidden = true
    if (focus) {
      announce(`${headline} Neues Item: ${item.label}.`)
      solutionArea.querySelector('.solved-title').focus()
    }
  }

  const api = TYPES[def.type](def, g, body, ctx)
  if (g.done) {
    api.reveal()
    renderSolved(false)
  } else {
    for (let i = 1; i <= Math.min(g.helpsUsed, def.hints.length); i++) api.applyHint(i, true)
    renderHints()
  }
  return root
}

/* ================= Spieltypen ================= */

const TYPES = {
  quiz(def, g, body, ctx) {
    const name = nextId('quiz')
    if (!g.ui.eliminated) g.ui.eliminated = []
    const fs = h('fieldset', { class: 'choices' }, h('legend', { class: 'visually-hidden', text: def.question }))
    const inputs = def.options.map((opt, i) => {
      const id = `${name}-${i}`
      const input = h('input', { type: 'radio', name, id, value: String(i) })
      if (g.ui.choice === i) input.checked = true
      input.addEventListener('change', () => {
        g.ui.choice = i
        ctx.countInput()
        saveState()
      })
      const label = h('label', { for: id, class: 'choice' }, input, h('span', { text: opt }))
      fs.append(label)
      return { input, label }
    })
    body.append(fs)
    const eliminate = () => {
      for (const i of g.ui.eliminated) {
        inputs[i].input.disabled = true
        inputs[i].input.checked = false
        inputs[i].label.classList.add('eliminated')
        inputs[i].label.append(h('span', { class: 'visually-hidden', text: ' (ausgeschlossen)' }))
      }
    }
    eliminate()
    return {
      check() {
        if (g.ui.choice == null || g.ui.eliminated.includes(g.ui.choice)) return null
        return { ok: g.ui.choice === def.answer }
      },
      applyHint(level, restoring) {
        // Hilfe 2 bei Quizfragen: zwei falsche Antworten ausgrauen (feste Regel: die ersten zwei falschen).
        if (level === 2 && !restoring && !g.ui.eliminated.length) {
          g.ui.eliminated = def.options.map((_, i) => i).filter((i) => i !== def.answer).slice(0, 2)
          if (g.ui.eliminated.includes(g.ui.choice)) g.ui.choice = null
          saveState()
        }
        eliminate()
      },
      reveal() {
        inputs.forEach(({ input, label }, i) => {
          input.disabled = true
          input.checked = i === def.answer
          if (i === def.answer) {
            label.classList.add('correct')
            label.append(h('span', { class: 'badge', text: 'richtig' }))
          }
        })
      },
    }
  },

  estimate(def, g, body, ctx) {
    const idNum = nextId('est')
    const idRange = nextId('est-range')
    const idHelp = nextId('est-help')
    if (g.ui.value == null) g.ui.value = 50
    const range = h('input', { type: 'range', id: idRange, min: def.min, max: def.max, step: '1', value: g.ui.value, 'aria-describedby': idHelp })
    const num = h('input', { type: 'number', id: idNum, min: def.min, max: def.max, step: '0.5', inputmode: 'decimal', value: g.ui.value, class: 'num' })
    const visual = h('div', { class: 'well-visual', 'aria-hidden': 'true' }, h('div', { class: 'well-rope' }), h('div', { class: 'well-bucket' }))
    const updateVisual = () => {
      const pct = Math.max(0, Math.min(100, (Number(g.ui.value) / def.max) * 100))
      visual.style.setProperty('--depth', `${pct}%`)
    }
    const set = (v, src) => {
      const n = Math.max(def.min, Math.min(def.max, Number(String(v).replace(',', '.'))))
      if (Number.isNaN(n)) return
      g.ui.value = n
      if (src !== 'range') range.value = String(Math.round(n))
      if (src !== 'num') num.value = String(n)
      updateVisual()
      saveState()
    }
    range.addEventListener('input', () => set(range.value, 'range'))
    range.addEventListener('change', () => ctx.countInput())
    num.addEventListener('change', () => {
      ctx.countInput()
      set(num.value, 'num')
    })
    body.append(
      h(
        'div',
        { class: 'estimate' },
        h(
          'div',
          { class: 'estimate-controls' },
          h('label', { for: idRange, text: `Schieberegler: Tiefe in ${def.unit}` }),
          range,
          h('div', { class: 'range-scale', 'aria-hidden': 'true' }, h('span', { text: `${def.min} m` }), h('span', { text: `${def.max} m` })),
          h('label', { for: idNum, text: `Oder genau eintippen (${def.unit})` }),
          num,
          h('p', { id: idHelp, class: 'small muted', text: `Ein Treffer zählt, wenn ihr höchstens ${def.tolerance} Meter danebenliegt.` }),
        ),
        visual,
      ),
    )
    updateVisual()
    return {
      check() {
        const v = Number(g.ui.value)
        const diff = v - def.answer
        if (Math.abs(diff) <= def.tolerance) return { ok: true }
        return { ok: false, detail: diff < 0 ? 'Der Brunnen ist tiefer.' : 'Der Brunnen ist nicht so tief.' }
      },
      applyHint() {},
      reveal() {
        set(def.answer)
        range.disabled = true
        num.disabled = true
      },
    }
  },

  order(def, g, body, ctx) {
    if (!g.ui.order) g.ui.order = def.startOrder.slice()
    if (!g.ui.showYears) g.ui.showYears = []
    const list = h('ol', { class: 'order-list' })
    body.append(list)
    const byId = Object.fromEntries(def.events.map((e) => [e.id, e]))
    let disabled = false
    function move(id, dir) {
      const o = g.ui.order
      const i = o.indexOf(id)
      const j = i + dir
      if (j < 0 || j >= o.length) return
      ;[o[i], o[j]] = [o[j], o[i]]
      ctx.countInput()
      saveState()
      render()
      const btn = list.querySelector(`[data-id="${id}"][data-dir="${dir}"]`) || list.querySelector(`[data-id="${id}"]:not([disabled])`)
      if (btn) btn.focus()
      announce(`„${short(byId[id].text)}“ steht jetzt an Position ${j + 1} von ${o.length}.`)
    }
    const short = (t) => (t.length > 48 ? t.slice(0, 46) + '…' : t)
    function render() {
      list.replaceChildren(
        ...g.ui.order.map((id, i) => {
          const ev = byId[id]
          const showYear = g.ui.showYears.includes(id)
          return h(
            'li',
            { class: 'order-item' },
            h('span', { class: 'order-pos', 'aria-hidden': 'true', text: String(i + 1) }),
            h('span', { class: 'order-text' }, ev.text, showYear ? h('span', { class: 'year', text: ` (${ev.year})` }) : null),
            h(
              'span',
              { class: 'order-btns' },
              h('button', {
                type: 'button',
                class: 'btn btn-icon',
                'data-id': id,
                'data-dir': '-1',
                disabled: disabled || i === 0,
                'aria-label': `Nach oben: ${ev.text}`,
                text: '▲',
                onclick: () => move(id, -1),
              }),
              h('button', {
                type: 'button',
                class: 'btn btn-icon',
                'data-id': id,
                'data-dir': '1',
                disabled: disabled || i === g.ui.order.length - 1,
                'aria-label': `Nach unten: ${ev.text}`,
                text: '▼',
                onclick: () => move(id, 1),
              }),
            ),
          )
        }),
      )
    }
    render()
    const correct = def.events.map((e) => e.id)
    return {
      check() {
        const ok = g.ui.order.every((id, i) => id === correct[i])
        if (ok) return { ok: true }
        const right = g.ui.order.filter((id, i) => id === correct[i]).length
        return { ok: false, detail: `${right} von ${correct.length} Ereignissen stehen schon an der richtigen Stelle.` }
      },
      applyHint(level) {
        if (level === 2) {
          g.ui.showYears = [correct[0], correct[correct.length - 1]]
          saveState()
          render()
        }
      },
      reveal() {
        g.ui.order = correct.slice()
        g.ui.showYears = correct.slice()
        disabled = true
        render()
      },
    }
  },

  match(def, g, body, ctx) {
    if (!g.ui.sel) g.ui.sel = {}
    if (!g.ui.locked) g.ui.locked = []
    const wrap = h('div', { class: 'match' })
    const selects = {}
    for (const p of def.pairs) {
      const id = nextId('match')
      const sel = h(
        'select',
        { id },
        h('option', { value: '', text: 'Ort wählen …' }),
        def.places.map((pl) => h('option', { value: pl.id, text: pl.label })),
      )
      sel.value = g.ui.sel[p.id] || ''
      sel.addEventListener('change', () => {
        g.ui.sel[p.id] = sel.value
        ctx.countInput()
        saveState()
      })
      selects[p.id] = sel
      wrap.append(h('div', { class: 'match-row' }, h('label', { for: id, text: p.text }), sel))
    }
    body.append(wrap)
    const lock = () => {
      for (const pid of g.ui.locked) {
        selects[pid].disabled = true
        selects[pid].closest('.match-row').classList.add('locked')
      }
    }
    lock()
    return {
      emptyMessage: 'Wählt für jede Entdeckung einen Ort aus.',
      check() {
        if (def.pairs.some((p) => !g.ui.sel[p.id])) return null
        const wrong = def.pairs.filter((p) => g.ui.sel[p.id] !== p.place).length
        if (!wrong) return { ok: true }
        return { ok: false, detail: `${def.pairs.length - wrong} von ${def.pairs.length} Zuordnungen stimmen.` }
      },
      applyHint(level, restoring) {
        if (level === 2 && !restoring) {
          for (const p of def.pairs) {
            if (g.ui.sel[p.id] === p.place) {
              if (!g.ui.locked.includes(p.id)) g.ui.locked.push(p.id)
            } else {
              g.ui.sel[p.id] = ''
              selects[p.id].value = ''
            }
          }
          saveState()
        }
        lock()
      },
      reveal() {
        for (const p of def.pairs) {
          g.ui.sel[p.id] = p.place
          selects[p.id].value = p.place
          selects[p.id].disabled = true
        }
      },
    }
  },
}

export function stationProgress(stationId, gameIds) {
  const st = getState().stations[stationId]
  if (!st) return 0
  return gameIds.filter((id) => st.games[id] && st.games[id].done).length
}
