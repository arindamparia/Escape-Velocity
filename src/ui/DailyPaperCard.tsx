// Plain-English, one-step-at-a-time reading card rendered directly on Today.
// Hides the other steps from view so you only focus on what to do right now.
import { useState } from 'preact/hooks'
import type { PageChunks } from '../../shared/plan-types'
import { getPasses, paperKey, togglePass } from '../lib/paperHabit'
import { paperNoteRef, weekPaper } from '../lib/relations'
import { startTimer } from '../tools/timer'
import { BookmarkRibbon, Stamp } from './Doodles'
import { Html } from './Html'
import { Icon } from './Icon'
import { NoteEditor } from './NoteEditor'
import { Peek } from './Peek'

export function DailyPaperCard({
  week,
  lib,
  todayYmd,
}: {
  week: number
  lib: PageChunks['library'] | null
  todayYmd: string
}) {
  const [reviewOpen, setReviewOpen] = useState(false)
  const pick = weekPaper(week, lib)
  if (!pick) return null

  const key = paperKey(pick)
  const passes = getPasses(key)
  const step: 1 | 2 | 3 | 'done' = !passes.p1 ? 1 : !passes.p2 ? 2 : !passes.p3 ? 3 : 'done'
  const noteRef = paperNoteRef(pick)
  const stepIndex = step === 'done' ? 3 : step - 1

  return (
    <section class="card guided-card guided-card--bookmarked stack" data-testid="today-paper-habit" aria-label="Today’s reading">
      <BookmarkRibbon />
      <div class="guided-card__head">
        <div class="guided-card__meta">
          <span class="eyebrow m0">
            Today’s reading · {step === 'done' ? 'Done' : `Step ${step} of 3`}
          </span>
          <span class="guided-dots" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                class="guided-dot"
                data-state={i < stepIndex ? 'done' : i === stepIndex ? 'now' : 'next'}
              />
            ))}
          </span>
        </div>
        {step === 'done' ? (
          <div class="row" style="gap:0.35rem">
            <button type="button" class="btn btn--small btn--ghost" onClick={() => setReviewOpen((v) => !v)}>
              {reviewOpen ? 'Hide notes' : 'Review notes'}
            </button>
            <button type="button" class="btn btn--small btn--ghost" onClick={() => togglePass(key, 'p3', todayYmd)}>
              Reopen Step 3
            </button>
          </div>
        ) : null}
      </div>

      {step === 'done' ? (
        <div class="guided-done guided-step-anim">
          <Stamp top="Paper" bottom="done" />
          <p class="m0 small dsa-card__solved">
            <Icon name="check" /> Finished this week’s reading: <a href={pick.url} target="_blank" rel="noopener noreferrer">{pick.title}</a>
          </p>
          {reviewOpen ? (
            <NoteEditor
              kind="free"
              refId={noteRef}
              rows={4}
              placeholder="1. What it solves…&#10;2. Biggest trade-off…&#10;3. Where I’d use or avoid it…"
            />
          ) : null}
        </div>
      ) : (
        <div key={step} class="stack guided-step-anim" style="gap:0.65rem">
          <div class="row row--between" style="gap:0.5rem;align-items:baseline;flex-wrap:wrap">
            <strong style="font-size:1.05rem">{pick.title}</strong>
            <span class="small muted">{pick.length}</span>
          </div>

          {step === 1 ? (
            <>
              <p class="guided-step__prompt m0">
                Open the paper and skim only the title, intro, headings, and conclusion for 10 minutes. Just understand what problem it solves.
              </p>
              <div class="row" style="gap:0.45rem;flex-wrap:wrap">
                <a class="btn btn--small btn--primary" href={pick.url} target="_blank" rel="noopener noreferrer">
                  Read paper ↗
                </a>
                <button
                  type="button"
                  class="btn btn--small"
                  onClick={() => startTimer('paper', 10, { label: `Reading: ${pick.title.slice(0, 28)}` })}
                >
                  <Icon name="play" /> Start 10m timer
                </button>
                <button
                  type="button"
                  class="btn btn--small btn--ghost"
                  onClick={() => togglePass(key, 'p1', todayYmd)}
                >
                  Done with Step 1 →
                </button>
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <p class="guided-step__prompt m0">
                Read the main sections and look for the key trade-off and number below.
              </p>
              <div class="small muted"><Html html={pick.whyHtml} class="prose small" /></div>
              <Peek label="Peek at the number to find" tried={false} why="Look for it while you read.">
                <Html html={pick.findHtml} class="prose small" />
              </Peek>
              <div class="row" style="gap:0.45rem;flex-wrap:wrap">
                <a class="btn btn--small btn--primary" href={pick.url} target="_blank" rel="noopener noreferrer">
                  Read paper ↗
                </a>
                <button
                  type="button"
                  class="btn btn--small"
                  onClick={() => startTimer('paper', 15, { label: `Reading: ${pick.title.slice(0, 28)}` })}
                >
                  <Icon name="play" /> Start 15m timer
                </button>
                <button
                  type="button"
                  class="btn btn--small btn--ghost"
                  onClick={() => togglePass(key, 'p2', todayYmd)}
                >
                  Done with Step 2 →
                </button>
                <button
                  type="button"
                  class="btn btn--small btn--link"
                  onClick={() => togglePass(key, 'p1', todayYmd)}
                >
                  ← Back
                </button>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <p class="guided-step__prompt m0">
                Write 3 short lines in your own words: what problem it solves, its biggest trade-off, and where you would use or avoid it at work.
              </p>
              <NoteEditor
                kind="free"
                refId={noteRef}
                rows={4}
                placeholder="1. What it solves…&#10;2. Biggest trade-off…&#10;3. Where I’d use or avoid it…"
              />
              <div class="row" style="gap:0.45rem;flex-wrap:wrap">
                <button
                  type="button"
                  class="btn btn--small btn--primary"
                  onClick={() => togglePass(key, 'p3', todayYmd)}
                >
                  <Icon name="check" /> Finish paper
                </button>
                <button
                  type="button"
                  class="btn btn--small btn--link"
                  onClick={() => togglePass(key, 'p2', todayYmd)}
                >
                  ← Back
                </button>
              </div>
            </>
          ) : null}
        </div>
      )}
    </section>
  )
}
