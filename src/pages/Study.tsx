import { useMemo } from 'preact/hooks'
import { useLocation } from 'preact-iso'
import { engine } from '../lib/app'
import { today } from '../lib/clock'
import { loopRun } from '../lib/loop'
import { refLabel } from '../lib/plan'
import { MAX_CARDS_PER_DAY } from '../lib/srs'
import { dueSummary } from '../lib/today'
import { CheatsheetTool } from '../tools/CheatsheetTool'
import { EnvelopeTool } from '../tools/EnvelopeTool'
import { FlashcardTool } from '../tools/FlashcardTool'
import { FormulaTool } from '../tools/FormulaTool'
import { LldReviewTool } from '../tools/LldReviewTool'
import { LoopTool } from '../tools/LoopTool'
import { MockTool } from '../tools/MockTool'
import { NotesTool } from '../tools/NotesTool'
import { RedrawTool } from '../tools/RedrawTool'
import { TimerTool } from '../tools/TimerTool'
import { TextBlock } from '../ui/Html'
import { useTitle } from '../ui/hooks'

const TOOLS = [
  { id: 'redraws', group: 'Practice & retention', label: 'Redraw queue', hint: 'Draw it again from memory, a week and three weeks later' },
  { id: 'envelope', group: 'Practice & retention', label: 'Envelope lab', hint: 'Live scale, Cloud FinOps, AI VRAM, queueing & hash-ring simulators' },
  { id: 'lld', group: 'Practice & retention', label: 'LLD & bug hunts', hint: '90m machine coding with minute-50 curveballs + 10m AI-era bug hunts' },
  { id: 'mock', group: 'Practice & retention', label: 'AI mock grader', hint: '45 minutes with two surprise follow-ups + AI Staff critique' },
  { id: 'loop', group: 'Practice & retention', label: 'Learning loop', hint: 'Derive a design in six steps (best for derive-only India & AI designs)' },
  { id: 'flashcards', group: 'Memory & reference', label: 'Flashcards', hint: 'Your own answers to why-questions, 10 a day at most' },
  { id: 'formulas', group: 'Memory & reference', label: 'Formula sheet', hint: 'The weekly maths derivations, printable' },
  { id: 'notes', group: 'Memory & reference', label: 'Notes', hint: 'Why-notes, design notes, STAR stories, free notes' },
  { id: 'cheatsheet', group: 'Utilities', label: 'Cheat sheet', hint: 'One printable page built from your notes' },
  { id: 'timer', group: 'Utilities', label: 'Focus timer', hint: 'DSA 25 min, hard 40, concept 45, machine coding 90' },
] as const
const GROUPS = ['Practice & retention', 'Memory & reference', 'Utilities'] as const

function noteHref(kind: string, refId?: string | null): string {
  if (kind === 'why') return '/study/notes?tab=why'
  if (kind === 'design') return '/study/notes?tab=design'
  if (kind === 'story') return '/study/notes?tab=stories'
  if (refId && (/^paper:/.test(refId) || /^grow:(deepstash|review):/.test(refId))) return '/study/notes?tab=papers'
  return '/study/notes?tab=free'
}

function Related() {
  const state = engine.state.value
  const date = today.value
  const { cards: dueNow, redraws } = useMemo(() => dueSummary(state, date), [state, date])
  const recent = state.notes
    .filter((n) => n.kind !== 'free' || !/^(pick|plan|eq|cfg|trigger):/.test(n.refId ?? ''))
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 3)
  return (
    <>
      <section class="card">
        <p class="eyebrow">Due now</p>
        <p class="m0"><a href="/study/flashcards"><strong>{dueNow}</strong> flashcard{dueNow === 1 ? '' : 's'}</a> (never more than {MAX_CARDS_PER_DAY} a day) · <a href="/study/redraws"><strong>{redraws}</strong> redraw{redraws === 1 ? '' : 's'}</a></p>
      </section>
      <section class="card">
        <p class="eyebrow">Recent notes</p>
        {recent.length ? recent.map((n) => (
          <div key={n.id} style="margin-bottom:0.6rem">
            <a href={noteHref(n.kind, n.refId)} class="small">
              <span class="chip">{n.refId?.startsWith('paper:') ? 'paper' : n.refId?.startsWith('grow:deepstash:') ? 'deepstash' : n.refId?.startsWith('grow:review:') ? 'review' : n.kind}</span>{' '}
              <span class="muted">{n.refId ? refLabel(n.refId) : ''}</span>
            </a>
            <div class="small" style="max-height:3.2em;overflow:hidden"><TextBlock text={n.body} /></div>
          </div>
        )) : <p class="small muted m0">Nothing yet.</p>}
        <a class="small" href="/study/notes">All notes</a>
      </section>
    </>
  )
}

export default function Study({ tool }: { tool?: string }) {
  const { query } = useLocation()
  const id = (TOOLS.find((t) => t.id === tool)?.id ?? 'loop') as (typeof TOOLS)[number]['id']
  const meta = TOOLS.find((t) => t.id === id)!
  const hideAside = id === 'mock' || (id === 'loop' && !!loopRun.value)
  useTitle(meta.label)
  const hint = meta.hint
  return (
    <div class="page page--rail-left">
      <nav class="slot-rail noprint" aria-label="Study tools">
        {GROUPS.map((g) => (
          <div key={g}>
            <p class="eyebrow">{g}</p>
            <ul class="toollist">
              {TOOLS.filter((t) => t.group === g).map((t) => <li key={t.id}><a href={`/study/${t.id}`} title={t.hint} aria-current={t.id === id ? 'page' : undefined}>{t.label}</a></li>)}
            </ul>
          </div>
        ))}
      </nav>
      <section class="slot-main" aria-label={meta.label}>
        <h1 class="noprint">{meta.label}</h1>
        <p class="muted noprint lede">{hint}</p>
        {id === 'loop' ? <LoopTool query={query} /> : null}
        {id === 'redraws' ? <RedrawTool /> : null}
        {id === 'flashcards' ? <FlashcardTool /> : null}
        {id === 'timer' ? <TimerTool /> : null}
        {id === 'mock' ? <MockTool /> : null}
        {id === 'lld' ? <LldReviewTool query={query} /> : null}
        {id === 'envelope' ? <EnvelopeTool /> : null}
        {id === 'formulas' ? <FormulaTool /> : null}
        {id === 'notes' ? <NotesTool query={query} /> : null}
        {id === 'cheatsheet' ? <CheatsheetTool /> : null}
      </section>
      {hideAside ? null : <div class="slot-aside noprint"><Related /></div>}
    </div>
  )
}
