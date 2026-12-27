// Deepstash companion + Experienced Manager's 3-Question Decision Lens.
// Notes use the `grow:` ref prefix so they stay strictly inside the Growth track.
import { today } from '../lib/clock'
import { coachWeek } from '../lib/growth'
import { plan } from '../lib/plan'
import { chapterNow } from '../lib/rhythm'
import { Disclosure } from './Disclosure'
import { NoteEditor } from './NoteEditor'

const DEEPSTASH_BY_CHAPTER: Record<number, { title: string; items: string[] }> = {
  1: {
    title: 'Systems & Focus (Chapter 1 · Foundations)',
    items: ['Think in Systems (Donella Meadows)', 'Deep Work (Cal Newport)', '#ProblemSolving & #SystemsThinking'],
  },
  2: {
    title: 'Decision-Making & Biases (Chapter 2 · Depth)',
    items: ['The Art of Decision-Making (Kahneman: System 1 vs 2)', 'The Art of Thinking Clearly (Rolf Dobelli)', '#DecisionMaking'],
  },
  3: {
    title: 'Experienced Manager & Staff Leadership (Chapter 3 · Edge)',
    items: ['The Art of Leadership', 'Product Management Essentials', 'Crucial Conversations', 'Reinventing Your Leadership Team'],
  },
  4: {
    title: 'Executive Presence & Anti-Fragility (Chapter 4 · Ready)',
    items: ['Influence (Cialdini)', 'Never Split the Difference (Chris Voss)', '#Strategy & #Leadership'],
  },
}

export function DeepstashPanel() {
  const day = today.value
  const ch = chapterNow(day).chapter
  const w = coachWeek(day, plan.config.startDate)
  const col = DEEPSTASH_BY_CHAPTER[ch.n] ?? DEEPSTASH_BY_CHAPTER[1]
  const refId = `grow:deepstash:w${String(w).padStart(2, '0')}`
  return (
    <section class="card stack" id="deepstash" aria-label="Deepstash and Manager's Lens" data-testid="deepstash-panel" style="gap:0.7rem">
      <div class="row row--between">
        <p class="eyebrow m0">Deepstash &amp; Manager’s Lens</p>
        <span class="small muted">5 min active capture</span>
      </div>
      <p class="small m0"><strong>This chapter’s Deepstash collections — {col.title}:</strong></p>
      <ul class="small m0" style="padding-left:1.2rem;display:grid;gap:0.2rem">
        {col.items.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <label class="small">1 Stash → 1 Action (turn one idea you read into a real move this week)
        <NoteEditor kind="free" refId={refId} rows={3} placeholder="One Deepstash idea you read today → one concrete move you will test at work or in a design this week." />
      </label>
      <Disclosure class="grow-inline" title="Experienced Manager’s 3-Question Decision Lens">
        <ol class="small prose m0" style="padding-left:1.2rem;display:grid;gap:0.35rem;margin-top:0.4rem">
          <li><strong>Door check:</strong> Is this a one-way door (irreversible → write an RFC/ADR &amp; pre-mortem) or a two-way door (reversible → ship fast)?</li>
          <li><strong>Pre-mortem:</strong> Assume this fails in 6 months — what architectural, operational, or stakeholder failure killed it?</li>
          <li><strong>System over heroics:</strong> What policy, guardrail, or feedback loop prevents this class of problem without late-night firefighting?</li>
        </ol>
      </Disclosure>
      <p class="small muted m0">Pair with: <a href="/library?tab=papers">This week’s papers</a> · <a href="/mindset">Manager principles</a></p>
    </section>
  )
}
