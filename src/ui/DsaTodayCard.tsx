// Calm **one-question-at-a-time** Daily 3 coding card and IST LeetCode contest strip.
// By default hides the other 2 questions so you focus completely on the current one;
// once solved, it automatically moves you to Question 2, then Question 3, then Done.
import { useMemo, useState } from 'preact/hooks'
import { engine, openOverlay } from '../lib/app'
import { buildRunIndex, buildSolvedIndex, dailyTriadProgress, pickTodayDsa, type DailyTriadItem } from '../lib/dsaEngine'
import { DSA_PATTERN_BY_ID, problemUrl, type DsaProblem } from '../lib/dsaSheet'
import { formatContestIst, leetcodeContests, leetcodeProfile, loadLeetCode } from '../lib/leetcode'
import { algotracker, algoTrackerProblemUrl, algotrackerSyncMap, loadSolved } from '../lib/solved'
import { startTimer } from '../tools/timer'
import { Icon } from './Icon'

function sourceLabel(src: 'manual' | 'algotracker' | 'leetcode'): string {
  return src === 'algotracker' ? 'Solved earlier on AlgoTracker · redo for speed' : src === 'leetcode' ? 'Solved earlier on LeetCode · redo for speed' : 'Logged today'
}

function guideText(item: DailyTriadItem): string {
  if (item.slot === 1) return 'Warm up on this week’s pattern — give it 25 minutes before peeking at the hint.'
  if (item.slot === 2) return 'Good momentum. Lock the pattern in with a slightly deeper twist.'
  if (item.role === 'Boss hard') return 'Sunday boss problem — spend 40 minutes thinking before taking any hint.'
  if (item.role === 'Speed redo') return 'Quick redo from two weeks ago — aim to solve it cleanly in under 25 minutes.'
  return 'Last one today — a different pattern to keep your range sharp.'
}

export function DsaTodayCard({
  week,
  dow,
  isBoss,
  todayYmd,
  standalone = false,
}: {
  week: number
  dow: number
  isBoss: boolean
  todayYmd: string
  standalone?: boolean
}) {
  const [skipped, setSkipped] = useState<string[]>([])
  const [hintLevel, setHintLevel] = useState<Record<string, number>>({})
  const [revealedSlots, setRevealedSlots] = useState<Record<number, boolean>>({})
  const [showAll, setShowAll] = useState(false)

  const state = engine.state.value
  const index = useMemo(
    () => buildSolvedIndex(state.problemLog, algotracker.value.solved, leetcodeProfile.value.profile?.recentSubmissions ?? []),
    [state.problemLog, algotracker.value.solved, leetcodeProfile.value.profile?.recentSubmissions],
  )
  const runIndex = useMemo(() => buildRunIndex(state.problemLog), [state.problemLog])
  const pick = useMemo(
    () => pickTodayDsa(week, dow, isBoss, index, new Set(skipped), todayYmd, state.problemLog),
    [week, dow, isBoss, index, skipped, todayYmd, state.problemLog],
  )
  const progress = useMemo(
    () => dailyTriadProgress(todayYmd, state.problemLog, pick.triad, runIndex),
    [todayYmd, state.problemLog, pick.triad, runIndex],
  )
  const syncMap = algotrackerSyncMap.value

  if (!pick.triad.length) return null

  const isSolvedInRunToday = (p: DsaProblem) =>
    runIndex.bySlug.get(p.slug)?.solvedOn === todayYmd || runIndex.byLc.get(p.lcNumber)?.solvedOn === todayYmd
  const currentItem = pick.triad.find((item) => !isSolvedInRunToday(item.problem)) ?? null
  const allDone = progress.done >= 3 || currentItem === null
  const shownItems = showAll ? pick.triad : currentItem ? [currentItem] : []
  const dotDoneCount = progress.done

  const cycleHint = (slug: string, slot: number) => {
    setHintLevel((prev) => {
      const next = ((prev[slug] ?? 0) + 1) % 4
      if (next >= 1) setRevealedSlots((r) => ({ ...r, [slot]: true }))
      return { ...prev, [slug]: next }
    })
  }
  const hintLabel = (lvl: number) =>
    lvl === 0 ? 'Hint' : lvl === 1 ? 'Hint 2/3' : lvl === 2 ? 'Hint 3/3' : 'Hide hints'
  const swap = (p: DsaProblem) => setSkipped((prev) => (prev.includes(p.slug) ? prev : [...prev, p.slug]))
  const syncAll = () => {
    void loadSolved(true)
    void loadLeetCode(true)
  }

  const content = (
    <>
      <div class="guided-card__head">
        <div class="guided-card__meta">
          <span class="eyebrow m0">
            Daily coding · {allDone ? 'All 3 done' : `Question ${currentItem.slot} of 3`}{pick.blind ? ' · Blind' : ''}
          </span>
          <span class="guided-dots" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                class="guided-dot"
                data-state={i < dotDoneCount ? 'done' : !allDone && i === dotDoneCount ? 'now' : 'next'}
              />
            ))}
          </span>
          <span class="small muted" data-testid="daily3-count">{progress.done} of 3 solved today</span>
        </div>
        <div class="row" style="gap:0.35rem;flex-wrap:wrap">
          <button type="button" class="btn btn--small btn--ghost" onClick={() => setShowAll((v) => !v)}>
            {showAll ? 'Focus on current' : 'Show all 3'}
          </button>
          <button type="button" class="btn btn--small btn--ghost" onClick={syncAll}>Sync</button>
        </div>
      </div>

      {allDone && !showAll ? (
        <p class="m0 small dsa-card__solved">
          <Icon name="check" /> All 3 coding questions done today. Rest or click “Show all 3” to review.
        </p>
      ) : (
        <div class="stack" style="gap:0.75rem">
          {pick.alreadyCleared.length > 0 ? (
            <p class="small muted m0">
              Skipped {pick.alreadyCleared.map((p) => p.title).join(', ')} (already solved) and picked a fresh one.
            </p>
          ) : null}

          {shownItems.map((item) => {
            const p = item.problem
            const runHit = runIndex.bySlug.get(p.slug) ?? runIndex.byLc.get(p.lcNumber)
            const priorHit = !runHit ? (index.bySlug.get(p.slug) ?? index.byLc.get(p.lcNumber)) : undefined
            const solvedToday = runHit?.solvedOn === todayYmd
            const syncStatus = syncMap[p.lcNumber]
            const pattern = DSA_PATTERN_BY_ID.get(p.pattern)
            const lvl = hintLevel[p.slug] ?? 0
            const showPattern = !pick.blind || !!revealedSlots[item.slot] || lvl >= 1
            const timerMin = p.targetMin

            return (
              <div
                key={`${item.slot}-${p.slug}`}
                class={`guided-problem${solvedToday ? ' guided-problem--done' : ''}`}
                data-slot={String(item.slot)}
                data-problem={p.slug}
              >
                <p class="guided-step__prompt m0">{showAll ? `Question ${item.slot} · ` : ''}{guideText(item)}</p>
                <div class="row row--between" style="gap:0.5rem;align-items:baseline;flex-wrap:wrap">
                  <div class="row" style="gap:0.45rem;align-items:baseline;flex-wrap:wrap">
                    <strong style="font-size:1.05rem">{p.title}</strong>
                    <span class="small muted mono">#{p.lcNumber}</span>
                  </div>
                  <div class="row" style="gap:0.35rem;flex-wrap:wrap">
                    <span class={`chip chip--${p.difficulty}`}>{p.difficulty}</span>
                    {showPattern && pattern ? (
                      <span class="chip">{pattern.shortName}</span>
                    ) : (
                      <button type="button" class="chip" onClick={() => setRevealedSlots((prev) => ({ ...prev, [item.slot]: true }))}>Reveal pattern</button>
                    )}
                    {p.source === 'both' ? <span class="chip chip--accent">Must-do</span> : null}
                    {p.company ? <span class="chip chip--accent">{p.company}</span> : null}
                  </div>
                </div>
                {item.redoInfo ? (
                  <p class="small muted m0">From {item.redoInfo.loggedOn} ({item.redoInfo.reason === 'ai' ? 'used AI' : `${item.redoInfo.minutes ?? '>30'}m`}).</p>
                ) : null}
                {runHit ? (
                  <p class="small m0 dsa-card__solved">
                    <Icon name="check" /> {solvedToday ? 'Logged today' : `Solved in this run (${runHit.solvedOn})`}{runHit.minutes ? ` · ${runHit.minutes} min` : ''}
                    {syncStatus === 'marked' ? ' · Synced to AlgoTracker' : syncStatus === 'already-done' ? ' · Already ticked on AlgoTracker' : syncStatus === 'readonly' ? ' · AlgoTracker read-only' : ''}
                  </p>
                ) : priorHit ? (
                  <p class="small muted m0">{sourceLabel(priorHit.source)}</p>
                ) : null}
                <div class="row dsa-card__actions">
                  <a class="btn btn--small btn--primary" href={problemUrl(p)} target="_blank" rel="noopener noreferrer">Open on LeetCode ↗</a>
                  <button
                    type="button"
                    class="btn btn--small"
                    onClick={() => startTimer(p.boss ? 'boss' : 'dsa', timerMin, { label: p.title, openEnded: !!p.boss })}
                  >Start {timerMin}m timer</button>
                  <button
                    type="button"
                    class="btn btn--small btn--ghost"
                    onClick={() => openOverlay({ kind: 'log', difficulty: p.difficulty, title: p.title, url: problemUrl(p) })}
                  >I solved it</button>
                  <button type="button" class="btn btn--small btn--ghost" aria-expanded={lvl > 0} onClick={() => cycleHint(p.slug, item.slot)}>
                    {hintLabel(lvl)}
                  </button>
                  <button type="button" class="btn btn--small btn--ghost" onClick={() => swap(p)}>Different question</button>
                  <a class="small muted" href={algoTrackerProblemUrl(p.lcNumber)} target="_blank" rel="noopener noreferrer">AlgoTracker #{p.lcNumber}</a>
                </div>
                {lvl > 0 ? (
                  <div class="small muted dsa-card__hint stack" style="gap:0.25rem" data-testid="hint-ladder">
                    {lvl >= 1 && pattern ? (
                      <p class="m0"><strong>1/3 Pattern:</strong> {pattern.name}</p>
                    ) : null}
                    {lvl >= 2 ? (
                      <p class="m0"><strong>2/3 Approach:</strong> {p.approachHint}</p>
                    ) : null}
                    {lvl >= 3 ? (
                      <p class="m0"><strong>3/3 Target:</strong> <span class="mono">{p.complexity}</span> · time-box {p.targetMin} min, then review idea &amp; queue 14-day redo.</p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      )}
    </>
  )

  return standalone ? (
    <section class="card guided-card stack" data-testid="dsa-today-card" aria-label="Daily 3 coding questions">
      {content}
    </section>
  ) : (
    <div class="guided-card guided-card--inline stack" data-testid="dsa-today-card" aria-label={isBoss ? 'Daily coding with boss problem' : 'Daily 3 coding questions'}>
      {content}
    </div>
  )
}

export function ContestStrip({ compact = false }: { compact?: boolean }) {
  const cState = leetcodeContests.value
  const pState = leetcodeProfile.value
  const profile = pState.profile
  const shown = compact ? cState.contests.slice(0, 1) : cState.contests.slice(0, 2)
  const daily = cState.daily

  return (
    <section class="card contest-strip stack" data-testid="contest-strip" aria-label="LeetCode contests">
      <div class="row row--between" style="gap:0.6rem;flex-wrap:wrap">
        <div>
          <p class="eyebrow m0">LeetCode contests · IST</p>
          <p class="small muted m0">Weekly every Sun 8:00 AM IST · Biweekly alt-Sat 8:00 PM IST</p>
        </div>
        {profile?.rating ? (
          <span class="chip chip--accent mono" data-testid="lc-rating">
            Rating {profile.rating}{profile.attended ? ` · ${profile.attended} attended` : ''}
          </span>
        ) : !compact ? (
          <a class="small" href="/settings#leetcode">Connect LeetCode username →</a>
        ) : null}
      </div>
      <div class="contest-strip__grid">
        {shown.map((c) => {
          const t = formatContestIst(c.startTime)
          return (
            <div key={c.titleSlug} class="contest-strip__item">
              <div>
                <a href={`https://leetcode.com/contest/${c.titleSlug}/`} target="_blank" rel="noopener noreferrer">
                  <strong>{c.title}</strong>
                </a>
                <div class="small muted">{t.label} · <span class="mono">{t.countdown}</span></div>
              </div>
              <div class="row" style="gap:0.35rem;flex-wrap:wrap">
                <a class="btn btn--small" href={`https://leetcode.com/contest/${c.titleSlug}/`} target="_blank" rel="noopener noreferrer">Open</a>
                <button
                  type="button"
                  class="btn btn--small btn--ghost"
                  onClick={() => startTimer('contest', 90, { label: c.title })}
                >90m virtual</button>
              </div>
            </div>
          )
        })}
      </div>
      {!compact && daily ? (
        <p class="small muted m0">
          Optional daily challenge: <a href={`https://leetcode.com/problems/${daily.titleSlug}/`} target="_blank" rel="noopener noreferrer">{daily.frontendId ? `${daily.frontendId}. ` : ''}{daily.title}</a> ({daily.difficulty})
        </p>
      ) : null}
      {!compact && profile && profile.recentContests.length > 0 ? (
        <div class="small muted">
          Recent: {profile.recentContests.slice(0, 3).map((r) => `${r.title} (${r.solved}/${r.total}, #${r.ranking})`).join(' · ')}
        </div>
      ) : null}
    </section>
  )
}
