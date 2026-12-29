// Calm **one-question-at-a-time** Daily 3 coding card, LeetCode Daily bonus strip, and day-aware IST contest strip.
// By default hides the other 2 questions so you focus completely on the current one;
// once solved, it automatically moves you to Question 2, then Question 3, then Done.
import { useMemo, useState } from 'preact/hooks'
import { leetcodeUrl, slugFromProblemUrl } from '../../shared/constants'
import type { LeetCodeDaily } from '../../shared/state'
import { engine, openOverlay } from '../lib/app'
import { formatShort, kolkataToday } from '../lib/dates'
import { buildRunIndex, buildSolvedIndex, dailyTriadProgress, pickTodayDsa, type DailyTriadItem } from '../lib/dsaEngine'
import { DSA_PATTERN_BY_ID, problemUrl, type DsaProblem } from '../lib/dsaSheet'
import { formatContestIst, leetcodeContests, leetcodeProfile, selectContestsForDay } from '../lib/leetcode'
import { algotracker, algoTrackerProblemUrl, algotrackerSyncMap } from '../lib/solved'
import { startTimer } from '../tools/timer'
import { Stamp } from './Doodles'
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

function dailyTimerMin(diff: LeetCodeDaily['difficulty']): number {
  return diff === 'Easy' ? 15 : diff === 'Hard' ? 40 : 25
}

export function isDailySolvedToday(daily: LeetCodeDaily | null, todayYmd: string): boolean {
  if (!daily) return false
  const slug = daily.titleSlug.toLowerCase()
  const inLog = engine.state.value.problemLog.some((p) => p.loggedOn === todayYmd && slugFromProblemUrl(p.url) === slug)
  if (inLog) return true
  const inLc = (leetcodeProfile.value.profile?.recentSubmissions ?? []).some(
    (s) => s.titleSlug.toLowerCase() === slug && kolkataToday(s.timestamp * 1000) === todayYmd,
  )
  return inLc
}

function DailyChallengeBar({ daily, todayYmd, compact = true }: { daily: LeetCodeDaily; todayYmd: string; compact?: boolean }) {
  const done = isDailySolvedToday(daily, todayYmd)
  const diffLower = daily.difficulty.toLowerCase() as 'easy' | 'medium' | 'hard'
  const timerMin = dailyTimerMin(daily.difficulty)
  const numId = /^\d+$/.test(daily.frontendId) ? Number(daily.frontendId) : null
  const url = leetcodeUrl(daily.titleSlug)
  const tags = (daily.topicTags ?? []).slice(0, compact ? 2 : 3)
  const dateLabel = /^\d{4}-\d{2}-\d{2}$/.test(daily.date) ? formatShort(daily.date) : daily.date

  return (
    <div class={compact ? 'lc-daily-bar' : 'contest-strip__item lc-daily-bar--standalone'} data-testid="lc-daily-bar">
      <div class="lc-daily-bar__main">
        <div class="row" style="gap:0.45rem;align-items:baseline;flex-wrap:wrap">
          <span class="lc-daily-bar__kicker">{compact ? `Bonus · LeetCode Daily (${dateLabel})` : `LeetCode Daily · ${dateLabel}`}</span>
          {done ? (
            <span class="small dsa-card__solved"><Icon name="check" /> Done today</span>
          ) : null}
        </div>
        <div class="row" style="gap:0.4rem;align-items:baseline;flex-wrap:wrap">
          <a href={url} target="_blank" rel="noopener noreferrer" class="lc-daily-bar__title">
            <strong>{daily.frontendId ? `#${daily.frontendId} ` : ''}{daily.title}</strong>
          </a>
          <span class={`chip chip--${diffLower}`}>{diffLower}</span>
          {tags.map((tag) => <span key={tag} class="chip">{tag}</span>)}
          {typeof daily.acRate === 'number' ? <span class="small muted mono">{daily.acRate}% AC</span> : null}
        </div>
      </div>
      <div class="row lc-daily-bar__actions" style="gap:0.45rem;flex-wrap:wrap;align-items:center">
        <a class="btn btn--small" href={url} target="_blank" rel="noopener noreferrer">Solve ↗</a>
        <button
          type="button"
          class="btn btn--small btn--ghost"
          onClick={() => startTimer('dsa', timerMin, { label: daily.title })}
        >{timerMin}m</button>
        <button
          type="button"
          class="btn btn--small btn--ghost"
          onClick={() => openOverlay({ kind: 'log', difficulty: diffLower, title: daily.title, url })}
        >Log</button>
        {numId !== null ? (
          <a class="small muted" href={algoTrackerProblemUrl(numId)} target="_blank" rel="noopener noreferrer">AlgoTracker #{numId}</a>
        ) : null}
      </div>
    </div>
  )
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
  const daily = leetcodeContests.value.daily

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
        <button type="button" class="btn btn--link small muted" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Focus on current' : 'All 3'}
        </button>
      </div>

      {allDone && !showAll ? (
        <div class="guided-done guided-step-anim">
          <Stamp top="Daily 3" bottom="done" />
          <p class="m0 small dsa-card__solved">
            <Icon name="check" /> All 3 coding questions done today. Rest or open “All 3” to review.
          </p>
        </div>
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
                class={`guided-problem guided-step-anim${solvedToday ? ' guided-problem--done' : ''}`}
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
                </div>
                <div class="dsa-card__utils small muted">
                  <button type="button" class="btn btn--link small muted" aria-expanded={lvl > 0} onClick={() => cycleHint(p.slug, item.slot)}>
                    {hintLabel(lvl)}
                  </button>
                  <span aria-hidden="true">·</span>
                  <button type="button" class="btn btn--link small muted" onClick={() => swap(p)}>Different question</button>
                  <span aria-hidden="true">·</span>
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

      {daily ? <DailyChallengeBar daily={daily} todayYmd={todayYmd} compact /> : null}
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

export function ContestStrip({ compact = false, nowMs }: { compact?: boolean; nowMs?: number }) {
  const cState = leetcodeContests.value
  const pState = leetcodeProfile.value
  const profile = pState.profile
  const refNow = nowMs ?? Date.now()
  const todayYmd = kolkataToday(refNow)
  const slots = useMemo(
    () => selectContestsForDay(cState.contests, cState.pastContests, refNow),
    [cState.contests, cState.pastContests, refNow],
  )
  const daily = cState.daily

  if (!slots.length && (!daily || compact)) return null

  return (
    <section class="card contest-strip stack" data-testid="contest-strip" aria-label="LeetCode contests">
      <div class="row row--between" style="gap:0.6rem;flex-wrap:wrap">
        <div>
          <p class="eyebrow m0">LeetCode contests · IST</p>
          <p class="small muted m0">Weekly Sun 8:00 AM · Biweekly alt-Sat 8:00 PM IST</p>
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
        {slots.map(({ contest: c, mode }) => {
          const t = formatContestIst(c.startTime, refNow)
          const href = `https://leetcode.com/contest/${c.titleSlug}/`
          return (
            <div key={`${mode}-${c.titleSlug}`} class="contest-strip__item" data-mode={mode}>
              <div>
                <div class="row" style="gap:0.4rem;align-items:center;flex-wrap:wrap">
                  <a href={href} target="_blank" rel="noopener noreferrer">
                    <strong>{c.title}</strong>
                  </a>
                  <span class={`chip${mode === 'live' ? ' chip--accent' : ''}`}>
                    {mode === 'virtual' ? 'Virtual · 90m' : mode === 'live' ? 'Live now' : 'Upcoming'}
                  </span>
                </div>
                <div class="small muted">
                  {mode === 'virtual' ? `Ended ${t.label}` : <>{t.label} · <span class="mono">{t.countdown}</span></>}
                </div>
              </div>
              <div class="row" style="gap:0.35rem;flex-wrap:wrap">
                {mode === 'virtual' ? (
                  <>
                    <button
                      type="button"
                      class="btn btn--small btn--primary"
                      onClick={() => startTimer('contest', 90, { label: `Virtual: ${c.title}` })}
                    >Start 90m virtual</button>
                    <a class="btn btn--small btn--ghost" href={href} target="_blank" rel="noopener noreferrer">Open ↗</a>
                  </>
                ) : mode === 'live' ? (
                  <a class="btn btn--small btn--primary" href={href} target="_blank" rel="noopener noreferrer">Join contest ↗</a>
                ) : (
                  <a class="btn btn--small" href={href} target="_blank" rel="noopener noreferrer">Open ↗</a>
                )}
              </div>
            </div>
          )
        })}
      </div>
      {!compact && daily ? <DailyChallengeBar daily={daily} todayYmd={todayYmd} compact={false} /> : null}
      {!compact && profile && profile.recentContests.length > 0 ? (
        <div class="small muted">
          Recent: {profile.recentContests.slice(0, 3).map((r) => `${r.title} (${r.solved}/${r.total}, #${r.ranking})`).join(' · ')}
        </div>
      ) : null}
    </section>
  )
}
