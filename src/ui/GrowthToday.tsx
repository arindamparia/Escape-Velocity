// Growth on Today, kept calm: one folded row like Waiting and Optional, a quiet cue and a two-minute start inside the
// next-up card, last night's line for today, and Close the day in the evening. The index chunk is fetched with Today
// (plan.ts prefetchFor), so these read it synchronously and nothing shifts.
import type { GrowthIdeaRef } from '../../shared/growth-types'
import type { TaskType } from '../../shared/plan-types'
import { engine, setGrowth } from '../lib/app'
import { today } from '../lib/clock'
import { addDays, type DayBlock } from '../lib/dates'
import { anchorFor, blockFor, coachWeek, lastNight, sessionFor, tomorrowRef, votesBetween } from '../lib/growth'
import { plan } from '../lib/plan'
import { algotracker } from '../lib/solved'
import { Disclosure } from './Disclosure'
import { Habits } from './GrowthParts'
import { Html } from './Html'
import { Icon } from './Icon'
import { NoteEditor } from './NoteEditor'
import { usePage } from './hooks'

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

/** Under the next-up card: your cue for this block, and the two-minute start for this kind of task. */
export function CueLines({ type, block }: { type: TaskType; block: DayBlock }) {
  const index = usePage('growth')
  const day = today.value
  if (!index) return null
  const anchor = anchorFor(index, engine.state.value.notes, blockFor(day, plan.config.startDate, block !== 'night'))
  const start = index.programme.starts[type]
  const night = lastNight(engine.state.value.notes, day)
  // one folded line (Today's height budget): last night's line stays open, because it is the start of today
  return (
    <div class="small muted hero__cue" data-testid="cue-lines">
      {night ? <p class="m0" data-testid="last-night"><strong>Last night you wrote:</strong> {night}</p> : null}
      {start || anchor.cue ? (
        <Disclosure class="hero__cue-more" title="Can’t face it? Start with two minutes">
          {start ? <p class="m0" data-testid="two-minute"><strong>Two-minute start:</strong> {start}</p> : null}
          {anchor.cue ? <p class="m0"><strong>Your cue:</strong> {anchor.cue} <a href="/growth/habits#anchors">{anchor.mine ? 'Edit' : 'Make it yours'}</a></p> : null}
        </Disclosure>
      ) : null}
    </div>
  )
}

/** One idea at a time inline on Today: loads only the current idea's book chunk. */
function InlineGrowthIdea({ idea, bookTitle, day }: { idea: GrowthIdeaRef; bookTitle?: string; day: string }) {
  const chunk = usePage(`growth-${idea.book}` as 'growth-ah')
  const full = chunk?.ideas.find((x) => x.id === idea.id)
  return (
    <div class="stack" style="gap:0.55rem">
      <div class="row row--between" style="gap:0.5rem;align-items:baseline;flex-wrap:wrap">
        <strong>{idea.title}</strong>
        {bookTitle ? <span class="small muted">{bookTitle}</span> : null}
      </div>
      {full ? (
        <>
          <Html html={full.lessonHtml} class="prose small" />
          <div class="small muted"><strong>Try today:</strong> <Html html={full.tryHtml} class="prose small" inline /></div>
        </>
      ) : <div class="skeleton" style="min-height:4rem" />}
      <div class="row" style="gap:0.45rem;flex-wrap:wrap">
        <button type="button" class="btn btn--small btn--primary" onClick={() => setGrowth(`learned:${idea.id}`, 'new', day)}>
          <Icon name="check" /> Got it, next →
        </button>
        <button type="button" class="btn btn--small btn--ghost" onClick={() => setGrowth(`learned:${idea.id}`, 'had', day)}>
          Already knew this
        </button>
        <a class="small muted" href="/growth">Browse all books →</a>
      </div>
    </div>
  )
}

/** The folded Growth row: shows ONLY the current idea inline when opened (no forced jump to /growth). */
export function GrowthFold({ small, open = false }: { small: boolean; open?: boolean }) {
  const index = usePage('growth')
  const state = engine.state.value
  const day = today.value
  if (!index) return <div style="min-height:2.6rem" />
  const s = sessionFor(index, state, day, small)
  const w = coachWeek(day, plan.config.startDate)
  const from = addDays(plan.config.startDate, (w - 1) * 7)
  const votes = votesBetween(state, algotracker.value.solved, from, addDays(from, 6))
  const fresh = s.ideas.filter((i) => !state.growth?.some((r) => r.key === `learned:${i.id}`))
  const current = fresh[0]
  const parts = [fresh.length ? plural(fresh.length, 'idea') : '', s.cards.length ? plural(s.cards.length, 'card') : '', s.scenario && !state.growth?.some((r) => r.key === `scenario:${s.scenario!.id}`) ? '1 scenario' : ''].filter(Boolean)
  return (
    <section class="card waiting" aria-label="Growth today" data-testid="growth-fold">
      <Disclosure
        open={open}
        title={<>Growth today {parts.length ? `(${parts.join(', ')})` : '(done)'} <span class="small muted">· {s.minutes ? `about ${s.minutes} min · ` : ''}{plural(votes, 'vote')} this week</span></>}
      >
        <div class="stack" style="gap:0.7rem;margin-top:0.6rem">
          {current ? (
            <InlineGrowthIdea
              idea={current}
              bookTitle={index.books.find((b) => b.id === current.book)?.title}
              day={day}
            />
          ) : (
            <p class="small muted m0">
              <Icon name="check" /> {s.pathDone ? 'Every idea is learned; your cards keep it sharp.' : 'Today’s ideas are done.'}{' '}
              <a href="/growth">Browse all books →</a>
            </p>
          )}
          <Habits compact />
        </div>
      </Disclosure>
    </section>
  )
}

/** Close the day (a shutdown ritual): what is done is done, one line for tomorrow, and stop. Folded, evenings only. */
export function CloseDay({ open = false }: { open?: boolean }) {
  const day = today.value
  return (
    <section class="card waiting closeday" aria-label="Close the day" data-testid="close-day">
      <Disclosure
        open={open}
        title={<>Close the day <span class="small muted">· one line for tomorrow, then stop</span></>}
      >
        <div style="margin-top:0.6rem">
          <label class="small">Tick what you finished above. Then: what is the first thing tomorrow?
            <NoteEditor kind="free" refId={tomorrowRef(day)} rows={2} placeholder="Tomorrow morning I start with…" />
          </label>
          <p class="small muted m0">Then say it: shutdown complete. Tomorrow’s next-up card shows this line.</p>
        </div>
      </Disclosure>
    </section>
  )
}

/** The coach's line for the week, for the Monday card. */
export function CoachLine({ date }: { date: string }) {
  const index = usePage('growth')
  const note = index?.programme.coach[String(coachWeek(date, plan.config.startDate))]
  return note ? <p class="small" style="margin:0 0 0.7rem" data-testid="coach-line"><strong>Coach:</strong> <span dangerouslySetInnerHTML={{ __html: note }} /></p> : null
}
