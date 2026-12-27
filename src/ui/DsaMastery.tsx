// 14-Pattern Striver Mastery Grid on /weeks/dsa, auto-filled from AlgoTracker + LeetCode + manual logs.
import { useMemo, useState } from 'preact/hooks'
import { engine, openOverlay, savedTriggers } from '../lib/app'
import { buildSolvedIndex, isProblemSolved, mustDoCoverage, patternMastery } from '../lib/dsaEngine'
import { DSA_PATTERN_BY_ID, DSA_PROBLEM_BY_SLUG, problemUrl } from '../lib/dsaSheet'
import { leetcodeProfile, loadContests, loadLeetCode } from '../lib/leetcode'
import { algotracker, algoTrackerProblemUrl, loadSolved } from '../lib/solved'
import { PRESETS, startTimer } from '../tools/timer'
import { Icon } from './Icon'

export function DsaMastery() {
  const [includeExtra, setIncludeExtra] = useState(false)
  const [openPattern, setOpenPattern] = useState<string | null>(null)
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({})

  const index = useMemo(
    () => buildSolvedIndex(engine.state.value.problemLog, algotracker.value.solved, leetcodeProfile.value.profile?.recentSubmissions ?? []),
    [engine.state.value.problemLog, algotracker.value.solved, leetcodeProfile.value.profile?.recentSubmissions],
  )
  const groups = useMemo(() => patternMastery(index, includeExtra), [index, includeExtra])
  const mustDo = useMemo(() => mustDoCoverage(index), [index])
  const triggers = savedTriggers.value
  const totalSolved = groups.reduce((n, g) => n + g.solved, 0)
  const totalCount = groups.reduce((n, g) => n + g.total, 0)
  const selected = groups.find((g) => g.pattern.id === openPattern) ?? null

  const refresh = () => {
    void loadSolved(true)
    void loadLeetCode(true)
    void loadContests(true)
  }

  return (
    <section class="card stack" data-testid="dsa-mastery" aria-label="Striver pattern mastery map">
      <div class="row row--between" style="gap:0.75rem;flex-wrap:wrap">
        <div>
          <p class="eyebrow m0">NeetCode 150 + Striver A2Z · Medium/Hard mastery</p>
          <h2 class="m0" style="font-size:1.15rem">{totalSolved} of {totalCount} {includeExtra ? 'patterns + extras' : 'core problems'} solved</h2>
          <p class="small muted m0">Must-do intersection (NeetCode ∩ Striver): <strong>{mustDo.solved}/{mustDo.total}</strong> ({mustDo.pct}%). Easy boilerplate skipped; Slot 3 never regresses to Arrays while advanced patterns stay open.</p>
        </div>
        <div class="row" style="gap:0.5rem;flex-wrap:wrap">
          <label class="check small" style="margin:0">
            <input type="checkbox" checked={includeExtra} onChange={(e) => setIncludeExtra((e.target as HTMLInputElement).checked)} />
            <span>Show extra Striver Medium/Hards</span>
          </label>
          <button type="button" class="btn btn--small" onClick={refresh}>Refresh</button>
        </div>
      </div>

      <div class="pattern-grid">
        {groups.map(({ pattern, solved, total, nextUnsolved }) => {
          const pct = total ? Math.round((solved / total) * 100) : 0
          const active = openPattern === pattern.id
          return (
            <button
              key={pattern.id}
              type="button"
              class={`pattern-tile${active ? ' pattern-tile--active' : ''}`}
              aria-expanded={active}
              data-pattern={pattern.id}
              onClick={() => setOpenPattern(active ? null : pattern.id)}
            >
              <div class="row row--between" style="gap:0.4rem;width:100%">
                <strong class="small" style="text-align:left">{pattern.shortName}</strong>
                <span class="mono small muted">{solved}/{total}</span>
              </div>
              <div class="bar" style="height:5px;width:100%;margin:0.35rem 0"><i style={{ width: `${pct}%` }} /></div>
              <div class="small muted" style="text-align:left;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
                {nextUnsolved ? `Next: ${nextUnsolved.title}` : 'Cleared ✓'}
              </div>
            </button>
          )
        })}
      </div>

      {selected ? (
        <div class="pattern-detail stack" data-testid="pattern-detail">
          <div class="row row--between" style="gap:0.5rem;flex-wrap:wrap">
            <div>
              <h3 class="m0">{selected.pattern.name}</h3>
              <p class="small muted m0">{selected.pattern.summary} · Weeks {selected.pattern.weeks.join(', ')}</p>
            </div>
            <button type="button" class="btn btn--small btn--ghost" onClick={() => setOpenPattern(null)}>Close</button>
          </div>
          <ul class="plist">
            {selected.problems.map((p) => {
              const hit = isProblemSolved(p, index)
              const hintOn = !!hintsOpen[p.slug]
              return (
                <li key={p.slug} class="prow prow--dsa" data-solved={hit ? '1' : '0'}>
                  <div class="prow__main">
                    <span class={`chip chip--${p.difficulty}`}>{p.difficulty}</span>
                    {p.source === 'both' ? <span class="chip chip--accent">must-do</span> : null}
                    {p.tier === 'extra' ? <span class="chip">extra</span> : null}
                    {p.boss ? <span class="chip chip--accent">boss</span> : null}
                    <a class="prow__title" href={problemUrl(p)} target="_blank" rel="noopener noreferrer">{p.title}</a>
                    <a class="small muted mono" href={algoTrackerProblemUrl(p.lcNumber)} target="_blank" rel="noopener noreferrer" title="Open on AlgoTracker">#{p.lcNumber}</a>
                    <span class="small muted mono">W{p.week}</span>
                    {hit ? (
                      <span class="small dsa-card__solved"><Icon name="check" /> {hit.source === 'algotracker' ? 'AlgoTracker' : hit.source === 'leetcode' ? 'LeetCode' : 'Logged'}</span>
                    ) : null}
                  </div>
                  <div class="row" style="gap:0.3rem;flex-wrap:wrap">
                    <button
                      type="button"
                      class="btn btn--small btn--ghost"
                      onClick={() => startTimer(p.boss ? 'boss' : 'dsa', p.boss ? PRESETS.boss : PRESETS.dsa, { label: p.title, openEnded: !!p.boss, autoFocus: true })}
                    >{p.boss ? '40m timer' : '25m timer'}</button>
                    <button
                      type="button"
                      class="btn btn--small btn--ghost"
                      onClick={() => openOverlay({ kind: 'log', difficulty: p.difficulty, title: p.title, url: problemUrl(p) })}
                    >Log</button>
                    <button
                      type="button"
                      class="btn btn--small btn--ghost"
                      onClick={() => setHintsOpen((prev) => ({ ...prev, [p.slug]: !prev[p.slug] }))}
                    >{hintOn ? 'Hide hint' : 'Hint'}</button>
                  </div>
                  {hintOn ? <p class="small muted m0" style="grid-column:1 / -1">{p.approachHint}</p> : null}
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}

      {triggers.length > 0 ? (
        <div class="pattern-detail stack" data-testid="pattern-triggers">
          <div class="row row--between" style="gap:0.5rem;flex-wrap:wrap">
            <h3 class="m0" style="font-size:1.05rem">My pattern triggers ({triggers.length})</h3>
            <span class="small muted">Saved from “I solved it” → When you see X → try Y</span>
          </div>
          <ul class="plist">
            {triggers.map((t) => {
              const p = DSA_PROBLEM_BY_SLUG.get(t.slug)
              const pat = p ? DSA_PATTERN_BY_ID.get(p.pattern) : undefined
              return (
                <li key={t.slug} class="prow" style="grid-template-columns:minmax(0,1fr)">
                  <div class="row" style="gap:0.4rem;flex-wrap:wrap;align-items:baseline">
                    <strong>{p ? p.title : t.slug.replace(/-/g, ' ')}</strong>
                    {pat ? <span class="chip">{pat.shortName}</span> : null}
                  </div>
                  <p class="small m0">{t.body}</p>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </section>
  )
}
