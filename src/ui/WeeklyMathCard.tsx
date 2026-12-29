// Compact, one-at-a-time math brainstorming card for the current week, rendered directly on Today.
// Surfaces the week's core derivation, bonus equation, and shelf equations without leaving the page.
import { useEffect, useState } from 'preact/hooks'
import type { PageChunks, WeekChunk } from '../../shared/plan-types'
import { engine, findNote, toggleTask } from '../lib/app'
import { envelopeTabForWeek, weekMathItems } from '../lib/today'
import { BookmarkRibbon, Stamp } from './Doodles'
import { equationNoteRef } from './Equation'
import { Html } from './Html'
import { Icon } from './Icon'
import { NoteEditor } from './NoteEditor'
import { Peek } from './Peek'

export function WeeklyMathCard({
  week,
  chunk,
  study,
}: {
  week: number
  chunk: WeekChunk | null
  study: PageChunks['study'] | null
}) {
  const items = weekMathItems(week, chunk, study)
  const done = engine.doneSet.value
  const [manualIdx, setManualIdx] = useState<number | null>(null)
  const [padOpen, setPadOpen] = useState(false)
  const [reviewing, setReviewing] = useState(false)

  useEffect(() => {
    setManualIdx(null)
    setPadOpen(false)
    setReviewing(false)
  }, [week])

  if (!items.length) return null

  const doneCount = items.filter((item) => done.has(item.id)).length
  const allDone = doneCount === items.length
  const firstUndone = items.findIndex((item) => !done.has(item.id))
  const safeIdx = manualIdx !== null
    ? Math.max(0, Math.min(items.length - 1, manualIdx))
    : (firstUndone >= 0 ? firstUndone : 0)
  const active = items[safeIdx]
  const isDone = done.has(active.id)
  const hasNote = !!(findNote('free', equationNoteRef(active.id))?.body ?? '').trim()
  const lab = envelopeTabForWeek(week)

  const goTo = (nextIdx: number) => {
    const wrapped = (nextIdx + items.length) % items.length
    setManualIdx(wrapped)
    setPadOpen(false)
  }

  return (
    <section
      class="card guided-card guided-card--bookmarked stack math-today"
      data-testid="today-math-card"
      aria-label="This week’s math brainstorm"
    >
      <BookmarkRibbon />
      <div class="guided-card__head">
        <div class="guided-card__meta">
          <span class="eyebrow m0">
            Week {week} maths · <span class="mono">{doneCount}/{items.length}</span>
          </span>
          {items.length > 1 ? (
            <span class="guided-dots" role="group" aria-label="Choose math question">
              {items.map((item, i) => (
                <button
                  key={item.id}
                  type="button"
                  class="guided-dot math-today__dot"
                  data-state={i === safeIdx && !(allDone && !reviewing) ? 'now' : done.has(item.id) ? 'done' : 'next'}
                  aria-label={`${item.kindLabel}: ${item.title}${done.has(item.id) ? ' (done)' : ''}`}
                  aria-pressed={i === safeIdx && !(allDone && !reviewing)}
                  onClick={() => {
                    setReviewing(true)
                    goTo(i)
                  }}
                />
              ))}
            </span>
          ) : null}
        </div>
        <div class="row math-today__nav" style="gap:0.25rem">
          {items.length > 1 && !(allDone && !reviewing) ? (
            <>
              <button type="button" class="btn btn--small btn--ghost math-today__arrow" aria-label="Previous math question" onClick={() => goTo(safeIdx - 1)}>‹</button>
              <button type="button" class="btn btn--small btn--ghost math-today__arrow" aria-label="Next math question" onClick={() => goTo(safeIdx + 1)}>›</button>
            </>
          ) : null}
          {allDone && !reviewing ? (
            <button type="button" class="btn btn--small btn--ghost" onClick={() => { setReviewing(true); setManualIdx(0) }}>
              Review
            </button>
          ) : null}
        </div>
      </div>

      {allDone && !reviewing ? (
        <div class="guided-done guided-step-anim">
          <Stamp top="Maths" bottom="done" />
          <p class="m0 small dsa-card__solved">
            <Icon name="check" /> Derived all {items.length} math question{items.length === 1 ? '' : 's'} for week {week}.
          </p>
          <div class="row" style="gap:0.65rem;margin-top:0.45rem;flex-wrap:wrap">
            <a class="small" href={lab.href}>{lab.label} ↗</a>
            <a class="small muted" href="/study/formulas">All 48 →</a>
          </div>
        </div>
      ) : (
        <div key={active.id} class="stack guided-step-anim" style="gap:0.55rem">
          <div class="math-today__title-row">
            <span class={`chip math-today__kind math-today__kind--${active.kind}`}>{active.kindLabel}</span>
            <strong class="math-today__title">{active.title}</strong>
          </div>

          {active.formulaHtml ? (
            <div class="math-today__formula">
              <Html html={active.formulaHtml} />
            </div>
          ) : null}

          {active.bodyHtml ? (
            <div class="math-today__body small">
              <Html html={active.bodyHtml} class="prose small" />
            </div>
          ) : null}

          {active.checkHtml ? (
            <Peek label="Reveal check value" tried={isDone || hasNote}>
              <Html html={active.checkHtml} class="prose small" />
            </Peek>
          ) : null}

          {padOpen ? (
            <div class="math-today__pad">
              <NoteEditor
                kind="free"
                refId={equationNoteRef(active.id)}
                rows={3}
                placeholder="Write the shape you expect first, then your number…"
              />
            </div>
          ) : null}

          <div class="row math-today__actions" style="gap:0.45rem;flex-wrap:wrap;align-items:center">
            <button
              type="button"
              class={`btn btn--small${isDone ? '' : ' btn--primary'}`}
              aria-pressed={isDone}
              onClick={() => {
                toggleTask(active.id)
                if (!isDone) {
                  setManualIdx(null)
                  setPadOpen(false)
                  setReviewing(false)
                }
              }}
            >
              <Icon name={isDone ? 'check' : 'circle'} /> {isDone ? 'Derived' : 'Derived it →'}
            </button>
            <button
              type="button"
              class="btn btn--small btn--ghost"
              aria-expanded={padOpen}
              onClick={() => setPadOpen((v) => !v)}
            >
              {padOpen ? 'Hide scratchpad' : 'Scratchpad'}
            </button>
            <span class="math-today__links small">
              <a href={lab.href}>{lab.label}</a>
              <span class="muted">·</span>
              <a href="/study/formulas">All 48 →</a>
            </span>
          </div>
        </div>
      )}
    </section>
  )
}
