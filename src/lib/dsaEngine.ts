// Pure DSA mastery, daily problem selection, and 14-day speed redo engine.
// Unifies manual problemLog + AlgoTracker Neon DB + live LeetCode recent AC submissions.
import { leetcodeUrl, slugFromProblemUrl, type ProblemSource } from '../../shared/constants'
import type { LeetCodeSubmission, ProblemLogRow, SolvedProblem } from '../../shared/state'
import { addDays, daysUntil, kolkataToday } from './dates'
import { DSA_PATTERNS, DSA_PROBLEMS, DSA_PROBLEM_BY_SLUG, PATTERN_PRIORITY, type DsaPattern, type DsaPatternId, type DsaProblem } from './dsaSheet'

export interface SolvedHit {
  solvedOn: string
  source: ProblemSource
  minutes: number | null
  noAi: boolean
}

export interface SolvedIndex {
  bySlug: Map<string, SolvedHit>
  byLc: Map<number, SolvedHit>
}

function recordHit(map: Map<string | number, SolvedHit>, key: string | number, hit: SolvedHit): void {
  const prev = map.get(key)
  if (!prev) { map.set(key, hit); return }
  // prefer most recent solve date; on tie keep the one with minutes recorded
  if (hit.solvedOn > prev.solvedOn || (hit.solvedOn === prev.solvedOn && hit.minutes !== null && prev.minutes === null)) {
    map.set(key, hit)
  }
}

export function buildSolvedIndex(
  problemLog: readonly ProblemLogRow[],
  algotrackerSolved: readonly SolvedProblem[],
  lcSubmissions: readonly LeetCodeSubmission[] = [],
): SolvedIndex {
  const bySlug = new Map<string, SolvedHit>()
  const byLc = new Map<number, SolvedHit>()
  for (const s of algotrackerSolved) {
    const hit: SolvedHit = { solvedOn: kolkataToday(Date.parse(s.solvedAt)), source: 'algotracker', minutes: null, noAi: true }
    recordHit(byLc, s.lcNumber, hit)
    const slug = slugFromProblemUrl(s.url)
    if (slug) recordHit(bySlug, slug, hit)
  }
  for (const s of lcSubmissions) {
    const slug = s.titleSlug.toLowerCase()
    const hit: SolvedHit = { solvedOn: kolkataToday(s.timestamp * 1000), source: 'leetcode', minutes: null, noAi: true }
    recordHit(bySlug, slug, hit)
  }
  for (const p of problemLog) {
    const hit: SolvedHit = { solvedOn: p.loggedOn, source: 'manual', minutes: p.minutes, noAi: p.noAi }
    const slug = slugFromProblemUrl(p.url)
    if (slug) recordHit(bySlug, slug, hit)
  }
  return { bySlug, byLc }
}

/** Build a solved index strictly from Escape Velocity's own problemLog (used for active run progression & redos). */
export function buildRunIndex(problemLog: readonly ProblemLogRow[]): SolvedIndex {
  return buildSolvedIndex(problemLog, [], [])
}

export function isProblemSolved(problem: Pick<DsaProblem, 'slug' | 'lcNumber'>, index: SolvedIndex): SolvedHit | undefined {
  return index.bySlug.get(problem.slug) ?? index.byLc.get(problem.lcNumber)
}

export type TriadRole = 'Anchor' | 'Core twist' | 'Stretch' | 'Speed redo' | 'Boss hard'

export interface DailyTriadItem {
  slot: 1 | 2 | 3
  role: TriadRole
  problem: DsaProblem
  redoInfo?: { loggedOn: string; minutes: number | null; reason: 'slow' | 'ai' }
}

export interface TodayDsaPick {
  scheduled: DsaProblem[]
  active: DsaProblem[]
  triad: DailyTriadItem[]
  alreadyCleared: DsaProblem[]
  /** true in Weeks 11–13: hide pattern tag until user reveals it */
  blind: boolean
}

export interface PatternHealth {
  pattern: DsaPattern
  solved: number
  total: number
  mustDoSolved: number
  mustDoTotal: number
  lastSolvedOn: string | null
  daysSinceLast: number | null
  struggledCount: number
  /** 0–100 health score combining mastery, recency decay, and struggle recovery */
  healthScore: number
}

export interface MustDoCoverage {
  solved: number
  total: number
  pct: number
}

/** NeetCode 150 ∩ Striver A2Z must-do intersection coverage across your real solved history. */
export function mustDoCoverage(index: SolvedIndex): MustDoCoverage {
  const mustDo = DSA_PROBLEMS.filter((p) => p.source === 'both')
  const solved = mustDo.filter((p) => !!isProblemSolved(p, index)).length
  const total = mustDo.length
  return { solved, total, pct: total ? Math.round((solved / total) * 100) : 100 }
}

/**
 * Computes per-pattern health with recency decay (untouched patterns decay after 14 days)
 * and struggle recovery (recent slow/AI solves lift urgency so you re-solidify cleanly).
 */
export function computePatternHealth(
  index: SolvedIndex,
  problemLog: readonly ProblemLogRow[] = [],
  todayYmd?: string,
): Map<DsaPatternId, PatternHealth> {
  const map = new Map<DsaPatternId, PatternHealth>()
  const refDay = todayYmd ?? kolkataToday()
  for (const pattern of DSA_PATTERNS) {
    const allInPat = DSA_PROBLEMS.filter((p) => p.pattern === pattern.id)
    const coreInPat = allInPat.filter((p) => p.tier === 'core')
    const mustDoInPat = allInPat.filter((p) => p.source === 'both')
    let lastSolvedOn: string | null = null
    for (const p of allInPat) {
      const hit = isProblemSolved(p, index)
      if (hit && (!lastSolvedOn || hit.solvedOn > lastSolvedOn)) lastSolvedOn = hit.solvedOn
    }
    const struggledCount = problemLog.filter((row) => {
      const slug = slugFromProblemUrl(row.url)
      const p = slug ? DSA_PROBLEM_BY_SLUG.get(slug) : undefined
      return p?.pattern === pattern.id && ((row.minutes !== null && row.minutes > 30) || !row.noAi)
    }).length
    const solved = coreInPat.filter((p) => !!isProblemSolved(p, index)).length
    const total = coreInPat.length
    const mustDoSolved = mustDoInPat.filter((p) => !!isProblemSolved(p, index)).length
    const daysSinceLast = lastSolvedOn ? Math.max(0, daysUntil(lastSolvedOn, refDay)) : null
    const masteryPct = total ? (solved / total) * 100 : 100
    const decayPenalty = daysSinceLast === null ? 20 : Math.min(35, Math.max(0, daysSinceLast - 7) * 2)
    const strugglePenalty = Math.min(20, struggledCount * 5)
    const healthScore = Math.max(0, Math.min(100, Math.round(masteryPct - decayPenalty - strugglePenalty)))
    map.set(pattern.id, {
      pattern,
      solved,
      total,
      mustDoSolved,
      mustDoTotal: mustDoInPat.length,
      lastSolvedOn,
      daysSinceLast,
      struggledCount,
      healthScore,
    })
  }
  return map
}

interface ScoreContext {
  week: number
  dow: number
  slot: 1 | 2 | 3
  index: SolvedIndex
  health: Map<DsaPatternId, PatternHealth>
  avoidedPatterns: Set<string>
  skippedSlugs: ReadonlySet<string>
  hasUnsolvedAdvanced: boolean
}

/**
 * Multi-factor candidate scoring function:
 *   +50  NeetCode ∩ Striver must-do intersection (`both`)
 *   +25  Core curriculum problem
 *   +0..28 Pattern coldness / recency decay (never practiced = +28)
 *   +18  Struggled pattern reinforcement
 *   +15  Spiral curriculum alignment (week within [current − 2, current + 1])
 *   +10  Slight daily tie-break rotation so swaps stay varied
 *   -120 Hard anti-regression penalty on foundational patterns in Slot 3 while ANY advanced problem remains
 *   -40  Already solved cleanly
 *   -200 Skipped this session
 */
export function scoreCandidate(p: DsaProblem, ctx: ScoreContext): number {
  let score = 0
  if (p.source === 'both') score += 50
  else if (p.source === 'neetcode') score += 18
  if (p.tier === 'core') score += 25
  const h = ctx.health.get(p.pattern)
  if (h) {
    if (h.daysSinceLast === null) score += 28
    else score += Math.min(26, h.daysSinceLast * 1.4)
    if (h.struggledCount > 0) score += 18
    // boost patterns with lowest health slightly so weak advanced topics surface sooner
    score += Math.round((100 - h.healthScore) * 0.12)
  }
  if (p.week >= ctx.week - 2 && p.week <= ctx.week + 1) score += 15
  // Gentle default preference for advanced patterns in Slot 3 (never blocks manual swaps).
  if (ctx.slot === 3 && p.isAdvanced) score += 25
  if (ctx.slot === 3 && ctx.avoidedPatterns.has(p.pattern)) score -= 60
  if (isProblemSolved(p, ctx.index)) score -= 40
  if (ctx.skippedSlugs.has(p.slug)) score -= 200
  // deterministic rotation bonus for variety without randomness
  const rank = PATTERN_PRIORITY.indexOf(p.pattern)
  const rot = (ctx.week * 7 + ctx.dow) % PATTERN_PRIORITY.length
  const dist = (rank - rot + PATTERN_PRIORITY.length) % PATTERN_PRIORITY.length
  score += Math.max(0, 10 - dist)
  return score
}

/**
 * Builds the **Daily 3 Triad** for every single day (Mon–Sun, Weeks 1–13):
 *   1. Anchor      — today's primary scheduled Core problem (NEVER auto-skips past AlgoTracker/LeetCode
 *                    solves so you can redo core patterns cleanly; only skips what you logged in THIS run!)
 *   2. Core twist  — a second distinct problem reinforcing this week's pattern family
 *   3. Boss hard (Sunday), Speed redo (if a 14-day redo from THIS run is due), or Advanced Stretch
 *      scored across health decay + NeetCode∩Striver must-do priority (free to swap manually).
 */
export function pickTodayDsa(
  week: number,
  dow: number,
  isBoss: boolean,
  index: SolvedIndex,
  skippedSlugs: ReadonlySet<string> = new Set(),
  todayYmd?: string,
  problemLog: readonly ProblemLogRow[] = [],
): TodayDsaPick {
  const core = DSA_PROBLEMS.filter((p) => p.tier === 'core')
  const extra = DSA_PROBLEMS.filter((p) => p.tier === 'extra')
  const blind = week >= 11
  const scheduled = isBoss
    ? core.filter((p) => p.week === week && p.boss)
    : core.filter((p) => p.week === week && !p.boss && p.daySlot === dow)

  const used = new Set<string>()
  const alreadyCleared: DsaProblem[] = []
  // Active progression uses Escape Velocity's OWN problemLog only — past AlgoTracker/LeetCode
  // solves remain redoable and show as quiet reference badges instead of auto-skipping.
  const runIndex = buildRunIndex(problemLog)
  const health = computePatternHealth(index, problemLog, todayYmd)

  const isSolvedInRunToday = (p: DsaProblem) => {
    const hit = isProblemSolved(p, runIndex)
    return !!(hit && todayYmd && hit.solvedOn === todayYmd)
  }
  const canPickUnsolved = (p: DsaProblem) =>
    !used.has(p.slug) && !skippedSlugs.has(p.slug) && !isProblemSolved(p, runIndex)
  const canPickAvailable = (p: DsaProblem) =>
    !used.has(p.slug) && !skippedSlugs.has(p.slug) && (!isProblemSolved(p, runIndex) || isSolvedInRunToday(p))
  const fallbackUnused = (p: DsaProblem) => !used.has(p.slug) && !skippedSlugs.has(p.slug)
  const anyUnused = (p: DsaProblem) => !used.has(p.slug)

  const hasUnsolvedAdvanced = DSA_PROBLEMS.some(
    (p) => p.isAdvanced && !used.has(p.slug) && !skippedSlugs.has(p.slug) && !isProblemSolved(p, runIndex),
  )

  const pickBestScored = (
    pools: DsaProblem[][],
    pred: (p: DsaProblem) => boolean,
    slot: 1 | 2 | 3,
    avoidedPatterns: Set<string>,
  ): DsaProblem | undefined => {
    const ctx: ScoreContext = { week, dow, slot, index: runIndex, health, avoidedPatterns, skippedSlugs, hasUnsolvedAdvanced }
    for (const pool of pools) {
      const candidates = pool.filter(pred)
      if (!candidates.length) continue
      candidates.sort((a, b) => scoreCandidate(b, ctx) - scoreCandidate(a, ctx) || a.lcNumber - b.lcNumber)
      const best = candidates[0]
      used.add(best.slug)
      return best
    }
    return undefined
  }

  const weekCore = core.filter((p) => !p.boss && p.week === week)
  const futureCore = core.filter((p) => !p.boss && p.week > week)
  const pastCore = core.filter((p) => !p.boss && p.week < week)
  const weekExtra = extra.filter((p) => p.week === week)
  const allBoss = [...core.filter((p) => p.boss && p.week >= week), ...core.filter((p) => p.boss && p.week < week)]
  const allHard = [...core.filter((p) => p.difficulty === 'hard'), ...extra.filter((p) => p.difficulty === 'hard')]
  const emptySet = new Set<string>()

  // ---- Slot 1: Anchor
  const primarySeed = (isBoss ? core.find((p) => !p.boss && p.week === week) : scheduled[0]) ?? weekCore[0]
  let slot1: DsaProblem | undefined
  if (primarySeed) {
    const hit = isProblemSolved(primarySeed, runIndex)
    if (canPickAvailable(primarySeed)) {
      slot1 = primarySeed
      used.add(primarySeed.slug)
    } else if (hit) {
      alreadyCleared.push(primarySeed)
    }
  }
  if (!slot1) {
    const samePat = primarySeed ? [...weekCore, ...futureCore, ...weekExtra].filter((p) => p.pattern === primarySeed.pattern) : []
    slot1 =
      pickBestScored([samePat, weekCore, futureCore, pastCore, extra], canPickUnsolved, 1, emptySet) ??
      pickBestScored([weekCore, core, extra], fallbackUnused, 1, emptySet) ??
      pickBestScored([core, extra], anyUnused, 1, emptySet)
  }

  // ---- Slot 2: Core twist (same week's pattern family)
  const slot1Pattern = slot1?.pattern
  const sameWeekPat = slot1Pattern ? [...weekCore, ...weekExtra].filter((p) => p.pattern === slot1Pattern) : []
  const scheduledSecond = scheduled.slice(1)
  const slot2 =
    pickBestScored([scheduledSecond], canPickAvailable, 2, emptySet) ??
    pickBestScored([weekCore, sameWeekPat, futureCore, pastCore, extra], canPickUnsolved, 2, emptySet) ??
    pickBestScored([weekCore, core, extra], fallbackUnused, 2, emptySet) ??
    pickBestScored([core, extra], anyUnused, 2, emptySet)

  // ---- Slot 3: Boss hard (calendar Sunday), Speed redo (if due), or Advanced Stretch (default advanced, swap allowed)
  let slot3: DsaProblem | undefined
  let slot3Role: TriadRole = 'Stretch'
  let redoInfo: DailyTriadItem['redoInfo']

  if (isBoss) {
    slot3Role = 'Boss hard'
    const bossSeed = core.find((p) => p.boss && p.week === week)
    if (bossSeed && canPickAvailable(bossSeed)) {
      slot3 = bossSeed
      used.add(bossSeed.slug)
    } else {
      if (bossSeed && isProblemSolved(bossSeed, runIndex)) alreadyCleared.push(bossSeed)
      slot3 =
        pickBestScored([allBoss, allHard, core, extra], canPickUnsolved, 3, emptySet) ??
        pickBestScored([allBoss, allHard, core, extra], fallbackUnused, 3, emptySet) ??
        pickBestScored([core, extra], anyUnused, 3, emptySet)
    }
  } else {
    if (todayYmd && problemLog.length > 0) {
      const due = dsaRedosDue(problemLog, todayYmd)
      for (const r of due) {
        if (!r.slug) continue
        const found = DSA_PROBLEM_BY_SLUG.get(r.slug)
        if (found && !used.has(found.slug) && !skippedSlugs.has(found.slug)) {
          slot3 = found
          used.add(found.slug)
          slot3Role = 'Speed redo'
          redoInfo = { loggedOn: r.loggedOn, minutes: r.minutes, reason: r.reason }
          break
        }
      }
    }
    if (!slot3) {
      const avoided = new Set<string>([slot1?.pattern ?? '', slot2?.pattern ?? ''])
      const advCore = core.filter((p) => !p.boss && p.isAdvanced && !avoided.has(p.pattern))
      const advExtra = extra.filter((p) => p.isAdvanced && !avoided.has(p.pattern))
      const otherCore = core.filter((p) => !p.boss && !avoided.has(p.pattern))
      slot3 =
        pickBestScored([advCore, advExtra, otherCore, extra], canPickUnsolved, 3, avoided) ??
        pickBestScored([core, extra], fallbackUnused, 3, avoided) ??
        pickBestScored([core, extra], anyUnused, 3, avoided)
    }
  }

  const triad: DailyTriadItem[] = []
  if (slot1) triad.push({ slot: 1, role: 'Anchor', problem: slot1 })
  if (slot2) triad.push({ slot: 2, role: 'Core twist', problem: slot2 })
  if (slot3) triad.push({ slot: 3, role: slot3Role, problem: slot3, ...(redoInfo ? { redoInfo } : {}) })

  return { scheduled, active: triad.map((t) => t.problem), triad, alreadyCleared, blind }
}

export function dailyTriadProgress(
  todayYmd: string,
  allProblems: readonly ProblemLogRow[],
  triad: readonly DailyTriadItem[],
  index: SolvedIndex,
): { done: number; solvedTodayTotal: number; target: 3 } {
  const solvedTodayTotal = allProblems.filter((p) => p.loggedOn === todayYmd).length
  const triadSolvedToday = triad.filter((item) => {
    const hit = isProblemSolved(item.problem, index)
    return hit?.source === 'manual' && hit.solvedOn === todayYmd
  }).length
  return { done: Math.min(3, Math.max(triadSolvedToday, solvedTodayTotal)), solvedTodayTotal, target: 3 }
}

export interface RedoDue {
  title: string
  url: string | null
  slug: string | null
  difficulty: 'easy' | 'medium' | 'hard'
  loggedOn: string
  dueOn: string
  minutes: number | null
  reason: 'slow' | 'ai'
}

/**
 * 14-day speed redo queue: any problem logged manually as > 30 min or with AI help
 * returns 14 days later until re-logged cleanly (≤ 25 min, no AI) on a later day.
 */
export function dsaRedosDue(problemLog: readonly ProblemLogRow[], todayYmd: string): RedoDue[] {
  const byKey = new Map<string, ProblemLogRow[]>()
  for (const p of problemLog) {
    const slug = slugFromProblemUrl(p.url)
    const key = slug ?? (p.title ? p.title.trim().toLowerCase() : '')
    if (!key) continue
    byKey.set(key, [...(byKey.get(key) ?? []), p])
  }
  const out: RedoDue[] = []
  for (const rows of byKey.values()) {
    const sorted = rows.slice().sort((a, b) => a.loggedOn.localeCompare(b.loggedOn))
    const trigger = [...sorted].reverse().find((r) => (r.minutes !== null && r.minutes > 30) || !r.noAi)
    if (!trigger) continue
    const dueOn = addDays(trigger.loggedOn, 14)
    if (dueOn > todayYmd) continue
    const cleared = sorted.some((r) => r.loggedOn > trigger.loggedOn && r.noAi && r.minutes !== null && r.minutes <= 25)
    if (cleared) continue
    const slug = slugFromProblemUrl(trigger.url)
    out.push({
      title: trigger.title ?? (slug ? slug.replace(/-/g, ' ') : 'Problem'),
      url: trigger.url ?? (slug ? leetcodeUrl(slug) : null),
      slug,
      difficulty: trigger.difficulty,
      loggedOn: trigger.loggedOn,
      dueOn,
      minutes: trigger.minutes,
      reason: !trigger.noAi ? 'ai' : 'slow',
    })
  }
  return out.sort((a, b) => a.dueOn.localeCompare(b.dueOn))
}

export interface PatternMastery {
  pattern: DsaPattern
  solved: number
  total: number
  ratio: number
  problems: DsaProblem[]
  nextUnsolved: DsaProblem | null
}

export function patternMastery(index: SolvedIndex, includeExtra = false): PatternMastery[] {
  const pool = includeExtra ? DSA_PROBLEMS : DSA_PROBLEMS.filter((p) => p.tier === 'core')
  return DSA_PATTERNS.map((pattern) => {
    const problems = pool.filter((p) => p.pattern === pattern.id)
    const solved = problems.filter((p) => !!isProblemSolved(p, index)).length
    const total = problems.length
    const nextUnsolved = problems.find((p) => !isProblemSolved(p, index)) ?? null
    return { pattern, solved, total, ratio: total ? solved / total : 1, problems, nextUnsolved }
  })
}

/**
 * The 3 coldest patterns from the user's real history.
 * Breaks ties by advanced pattern priority so we push forward (DP, Graphs, BS on Answer, Mono Stack)
 * rather than telling the user to restart Arrays.
 */
export function coldestPatterns(index: SolvedIndex, count = 3): PatternMastery[] {
  const all = patternMastery(index, false).filter((m) => m.solved < m.total)
  const rank = (id: string) => {
    const i = PATTERN_PRIORITY.indexOf(id as (typeof PATTERN_PRIORITY)[number])
    return i === -1 ? 99 : i
  }
  return all.sort((a, b) => a.ratio - b.ratio || rank(a.pattern.id) - rank(b.pattern.id)).slice(0, count)
}
