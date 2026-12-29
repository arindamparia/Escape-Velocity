// The shape of GET /api/state and of the local snapshot. Types only.
import type { DESIGN_STATUSES, DIFFICULTIES, GRADES, NOTE_KINDS } from './constants'

export type Difficulty = (typeof DIFFICULTIES)[number]
export type DesignStatus = (typeof DESIGN_STATUSES)[number]
export type NoteKind = (typeof NOTE_KINDS)[number]
export type Grade = (typeof GRADES)[number]

export interface TaskProgressRow { taskId: string; done: boolean; doneAt: string | null; updatedAt: string }
export interface WeekLogRow {
  week: number
  avgMediumMin: number | null
  designScore: number | null
  redrawMisses: string | null
  lldResult: string | null
  mockScore: string | null
  fixNextWeek: string | null
  updatedAt: string
}
export interface ProblemLogRow {
  id: string
  loggedOn: string
  difficulty: Difficulty
  minutes: number | null
  noAi: boolean
  title: string | null
  /** where the problem is (LeetCode, GeeksforGeeks, …) */
  url: string | null
  createdAt: string
}
export interface DesignStatusRow {
  designId: string
  status: DesignStatus
  attemptedOn: string | null
  drawingUrl: string | null
  updatedAt: string
}
export interface DecisionCardRow {
  id: string
  designId: string
  decision: string
  forcedBy: string
  rejectedAlternative: string | null
  whatBreaks: string | null
  numbers: string | null
  createdAt: string
  updatedAt: string
}
export interface NoteRow { id: string; kind: NoteKind; refId: string | null; body: string; createdAt: string; updatedAt: string }
export interface FlashcardStateRow {
  cardId: string
  box: number
  dueOn: string
  reviews: number
  lastGrade: Grade | null
  updatedAt: string
}
export interface FocusSessionRow { id: string; kind: string; refId: string | null; startedAt: string; endedAt: string; plannedMin: number }
export interface SettingRow { key: string; value: string; updatedAt: string }

/** One Growth fact (see migrations/0005_growth.sql for the keys). */
export interface GrowthRow { key: string; value: string; onDay: string; updatedAt: string }

export interface AppState {
  taskProgress: TaskProgressRow[]
  weekLog: WeekLogRow[]
  problemLog: ProblemLogRow[]
  designStatus: DesignStatusRow[]
  decisionCards: DecisionCardRow[]
  notes: NoteRow[]
  flashcards: FlashcardStateRow[]
  sessions: FocusSessionRow[]
  settings: SettingRow[]
  growth: GrowthRow[]
}

export const EMPTY_STATE: AppState = {
  taskProgress: [], weekLog: [], problemLog: [], designStatus: [], decisionCards: [], notes: [], flashcards: [], sessions: [], settings: [], growth: [],
}

export interface ApiError { error: { code: string; message: string; opId?: string } }
export interface OpsResult { applied: number; skipped: number }

/** A problem solved in AlgoTracker, as the Worker's /api/solved returns it (newest first). */
export interface SolvedProblem { lcNumber: number; name: string; url: string; topic: string; difficulty: 'Easy' | 'Medium' | 'Hard'; solvedAt: string }

/** LeetCode public GraphQL payloads returned by /api/leetcode/*. */
export interface LeetCodeSubmission { title: string; titleSlug: string; timestamp: number }
export interface LeetCodeContest {
  title: string
  titleSlug: string
  /** Unix epoch seconds */
  startTime: number
  /** Seconds (5400 = 90 min) */
  duration: number
  kind: 'weekly' | 'biweekly'
}
export type LeetCodeContestMode = 'virtual' | 'upcoming' | 'live'
export interface LeetCodeContestSlot {
  contest: LeetCodeContest
  mode: LeetCodeContestMode
}
export interface LeetCodeDaily {
  date: string
  title: string
  titleSlug: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  frontendId: string
  /** Rounded acceptance rate percentage (e.g. 87) */
  acRate?: number
  /** Up to 3 topic tags (e.g. ['Math', 'String', 'Simulation']) */
  topicTags?: string[]
}
export interface LeetCodeRecentContest {
  title: string
  ranking: number
  rating: number
  solved: number
  total: number
  startTime: number
}
export interface LeetCodeProfile {
  username: string
  easy: number
  medium: number
  hard: number
  rating: number | null
  globalRanking: number | null
  attended: number
  topPercentage: number | null
  recentContests: LeetCodeRecentContest[]
  recentSubmissions: LeetCodeSubmission[]
}
