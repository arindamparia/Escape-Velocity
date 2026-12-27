import type { PageChunks, PaperRow } from '../../shared/plan-types'
import { engine, toggleTask } from '../lib/app'
import { today } from '../lib/clock'
import { getPasses, paperKey, paperSlug, togglePass, totalPassesCompleted, type PaperPassKey } from '../lib/paperHabit'
import { plan, taskLabel } from '../lib/plan'
import { dayInfo } from '../lib/today'
import { startTimer } from '../tools/timer'
import { DecisionCards } from '../ui/DecisionCards'
import { Html } from '../ui/Html'
import { Icon } from '../ui/Icon'
import { NoteEditor } from '../ui/NoteEditor'
import { Peek } from '../ui/Peek'
import { ResourceList } from '../ui/Resources'
import { Disclosure } from '../ui/Disclosure'

type Lib = PageChunks['library']

const FIVE_CS_TEMPLATE = `Category: 
Context: 
Correctness: 
Contributions: 
Clarity: 
Key trade-off & number: 
Manager lens (one-way door / operational blast radius): 
Executive 3-line summary: `

const PASSES: { key: PaperPassKey; label: string }[] = [
  { key: 'p1', label: 'Pass 1 · 10m Skim & 5-Cs' },
  { key: 'p2', label: 'Pass 2 · 15m Trade-off & Number' },
  { key: 'p3', label: 'Pass 3 · 10m Manager Critique' },
]

function paperNoteRef(p: PaperRow): string {
  if (p.taskId) return `paper:${p.taskId}`
  return `paper:shelf-${paperSlug(p.title)}`.slice(0, 80)
}

function paperAnchorId(p: PaperRow): string {
  return p.taskId || `paper-${paperSlug(p.title).slice(0, 48)}`
}

function PaperHabitBanner({ lib }: { lib: Lib }) {
  const wk = dayInfo(today.value).week
  const all = [...lib.papers.schedule, ...lib.papers.shelf]
  const pick =
    lib.papers.schedule.find((x) => x.week === wk) ??
    all.find((x) => x.title === 'How Complex Systems Fail') ??
    lib.papers.shelf.find((x) => x.week <= wk) ??
    all[0]
  const currentKey = pick ? paperKey(pick) : ''
  const cur = pick ? getPasses(currentKey) : { p1: false, p2: false, p3: false, count: 0 }
  const totals = totalPassesCompleted()
  return (
    <section class="card stack" aria-label="Paper reading habit" data-testid="paper-habit-card" style="gap:0.65rem">
      <div class="row row--between">
        <p class="eyebrow m0">Paper Reading Habit (10–15 min/day)</p>
        <span class="small muted mono">{totals.passesDone} pass{totals.passesDone === 1 ? '' : 'es'} · {totals.papersFinished} paper{totals.papersFinished === 1 ? '' : 's'} finished</span>
      </div>
      {pick ? (
        <>
          <p class="m0"><strong>This week’s paper:</strong> <a href={`#${paperAnchorId(pick)}`}>{pick.title}</a> <span class="small muted">({cur.count} of 3 passes done)</span></p>
          <div class="bar" role="progressbar" aria-label="This week's paper passes" aria-valuemin={0} aria-valuemax={3} aria-valuenow={cur.count}><i style={`width:${(cur.count / 3) * 100}%`} /></div>
          <div class="row">
            <button type="button" class="btn btn--primary btn--small" onClick={() => startTimer('paper', 10, { label: `Paper pass: ${pick.title.slice(0, 28)}` })}>
              <Icon name="play" /> Start 10-min paper pass
            </button>
            <a class="btn btn--small" href={`#${paperAnchorId(pick)}`}>Jump to paper</a>
          </div>
        </>
      ) : null}
    </section>
  )
}

function PaperCard({ p, lib }: { p: PaperRow; lib: Lib }) {
  const done = p.taskId ? engine.doneSet.value.has(p.taskId) : false
  const hasCard = p.taskId ? engine.state.value.decisionCards.some((c) => c.designId === `paper-${p.taskId}`) : false
  const noteRef = paperNoteRef(p)
  const existingNote = engine.state.value.notes.find((n) => n.kind === 'free' && n.refId === noteRef)
  const videos = lib.resources.filter((r) => r.topic === `Paper: ${p.title}` && r.kind === 'video')
  const task = p.taskId ? plan.tasks.find((t) => t.id === p.taskId) : undefined
  const key = paperKey(p)
  const passes = getPasses(key)
  const fillTemplate = () => {
    if (existingNote?.body.trim()) return
    engine.dispatch('note.upsert', {
      id: existingNote?.id ?? crypto.randomUUID(),
      kind: 'free',
      refId: noteRef,
      body: FIVE_CS_TEMPLATE,
    })
  }
  return (
    <section class="card stack" id={paperAnchorId(p)} aria-label={p.title} style="gap:0.7rem">
      <div class="row row--between">
        <p class="eyebrow m0">{p.taskId ? <>Week {p.week} · {task?.day === 'Sun' ? 'Sunday' : 'Friday night'}</> : <>On the shelf · fits week {p.week}</>}{p.anchor ? <> · <span class="chip chip--accent" title="A starred paper gets the third pass: redraw it from memory and explain it out loud in 5 minutes">★ third pass</span></> : null}</p>
        {p.taskId ? <button type="button" class={`btn btn--small${done ? ' btn--primary' : ''}`} aria-pressed={done} onClick={() => toggleTask(p.taskId)}><Icon name={done ? 'check' : 'circle'} /> {done ? 'Read' : 'I read it'}</button> : null}
      </div>
      <h2 style="margin:0;font-size:1.15rem"><a href={p.url} target="_blank" rel="noopener noreferrer">{p.title}</a></h2>
      <p class="small muted m0">{p.length}{p.taskId ? <> · <a href={`/weeks/${p.week}#${p.taskId}`}>{taskLabel(p.taskId)}</a></> : null}</p>
      <Html html={p.whyHtml} class="prose small" />
      <div class="row" role="group" aria-label="Three-pass reading habit" style="gap:0.6rem 1.1rem;flex-wrap:wrap">
        {PASSES.map((ps) => (
          <label key={ps.key} class="check small" style="margin:0">
            <input type="checkbox" checked={passes[ps.key]} onChange={() => togglePass(key, ps.key, today.value)} />
            <span>{ps.label}</span>
          </label>
        ))}
      </div>
      {videos.length ? <div><p class="eyebrow" style="margin:0 0 0.2rem">Watch first, if you prefer</p><ResourceList items={videos} /></div> : null}
      <Peek label="Show the number to find" tried={hasCard || done} why="Look for it as you read. Finding it is the exercise.">
        <Html html={p.findHtml} class="prose" />
      </Peek>
      <Disclosure title={p.taskId ? 'Your Keshav 5-Cs sheet & decision card' : 'Your Keshav 5-Cs sheet & notes'} hint={hasCard ? '1 card written' : existingNote?.body.trim() ? 'Notes started' : undefined}>
        <div class="stack">
          {p.taskId ? <div><p class="eyebrow" style="margin:0 0 0.3rem">Your decision card</p><DecisionCards designId={`paper-${p.taskId}`} min={1} /></div> : null}
          <div class="stack" style="gap:0.35rem">
            <div class="row row--between">
              <span class="small muted"><strong>Keshav 5-Cs:</strong> Category · Context · Correctness · Contributions · Clarity + manager lens</span>
              {!existingNote?.body.trim() ? <button type="button" class="btn btn--small" onClick={fillTemplate}>Fill 5-Cs template</button> : null}
            </div>
            <label class="small">In your own words<NoteEditor kind="free" refId={noteRef} rows={8} placeholder="What the team chose, what forced it, what it cost, and how a manager would apply it." /></label>
          </div>
        </div>
      </Disclosure>
    </section>
  )
}

/** The paper track: 3-pass daily micro-habit, plus the curated systems and AI-era shelf. */
export function PapersTab({ lib }: { lib: Lib }) {
  const p = lib.papers
  return (
    <div class="stack">
      <PaperHabitBanner lib={lib} />
      <Html html={p.introHtml} class="prose" />
      <Disclosure class="card" open title="How to read one (3-pass daily habit)">
        <Html html={p.methodHtml} class="prose small" />
      </Disclosure>
      <section class="stack" aria-label="The schedule" id="schedule">
        <h2 class="m0">The schedule</h2>
        {p.schedule.map((x) => <PaperCard key={x.taskId} p={x} lib={lib} />)}
      </section>
      <section class="stack" aria-label="On the shelf" id="shelf">
        <h2 class="m0">On the shelf</h2>
        <p class="muted m0">For a light week, or a week you want a gentle start. No task, no points.</p>
        {p.shelf.map((x) => <PaperCard key={x.title} p={x} lib={lib} />)}
      </section>
      <section class="stack" aria-label="Alternates">
        <h2 class="m0">If one does not grip you</h2>
        <div class="tblwrap"><table class="tbl"><thead><tr><th>Instead of</th><th>Try</th><th>Because</th></tr></thead>
          <tbody>{p.alternates.map((a) => <tr key={a.instead}><td>{a.instead}</td><td>{a.paper}</td><td>{a.because}</td></tr>)}</tbody></table></div>
      </section>
      <Html html={p.noteHtml} class="prose" />
    </div>
  )
}
