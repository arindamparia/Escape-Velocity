// App-wide singletons and small actions. The engine and sync are created once here.
import { computed, signal } from '@preact/signals'
import { createEngine } from './store'
import { createSync } from './sync'
import { applyTheme, type ThemePref } from '../theme/themes'
import { plan } from './plan'
import { weekPoints, weekTarget } from './points'
import { constellationLit } from './today'

export const engine = createEngine()
export const sync = createSync(engine)

/* ---- toast ---- */
export const toast = signal<string | null>(null)
/** An optional one-tap action beside the message (Undo). It lives exactly as long as the message does. */
export const toastAction = signal<{ label: string; run: () => void } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | undefined
export function say(message: string, ms = 2600, action?: { label: string; run: () => void }): void {
  toast.value = message
  toastAction.value = action ?? null
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toast.value = null; toastAction.value = null }, ms)
}

/* ---- overlays (dialogs and sheets that can open from anywhere) ---- */
export type Overlay =
  | { kind: 'palette' }
  | { kind: 'shortcuts' }
  | { kind: 'why'; taskId: string }
  | { kind: 'log'; difficulty?: 'easy' | 'medium' | 'hard'; minutes?: number; minimum?: boolean; title?: string; url?: string }
  | { kind: 'design'; id: string }
  | { kind: 'equation'; taskId: string }
  | { kind: 'onboarding' }
  | { kind: 'mywhy' }
  | { kind: 'flashcards' }
  | { kind: 'redraws' }
export const overlay = signal<Overlay | null>(null)
export const openOverlay = (o: Overlay) => { overlay.value = o }
export const closeOverlay = () => { overlay.value = null }

/** The design shown in the Library detail panel (wide screens) or sheet (narrower ones). */
export const selectedDesign = signal<string | null>(null)
export function showDesign(id: string): void {
  selectedDesign.value = id
  if (!matchMedia('(min-width: 1800px)').matches) openOverlay({ kind: 'design', id })
}

/* ---- settings ---- */
export const whyNote = computed(() => engine.settings.value.get('why_note') ?? '')
export const onboarded = computed(() => engine.settings.value.get('onboarded') === '1')
/** First run: shown once, after we know whether this account has already been through it (local copy or server). */
export const needsOnboarding = computed(
  () => engine.hydrated.value && !onboarded.value && (sync.lastSyncedAt.value !== null || sync.status.value === 'offline' || sync.status.value === 'error'),
)
export const chimeOn = computed(() => engine.settings.value.get('chime') === '1')
export const LEETCODE_USER_REF = 'cfg:leetcode_username'
export const triggerRef = (slug: string) => `trigger:${slug.toLowerCase()}`
export const leetcodeUsername = computed(
  () => engine.state.value.notes.find((n) => n.kind === 'free' && n.refId === LEETCODE_USER_REF)?.body.trim() ?? '',
)
/** Saved 1-line "When you see X → try Y" pattern triggers stored in the synced note table (no D1 migration). */
export const savedTriggers = computed(() =>
  engine.state.value.notes
    .filter((n) => n.kind === 'free' && n.refId?.startsWith('trigger:') && n.body.trim().length > 0)
    .map((n) => ({ slug: n.refId!.slice('trigger:'.length), body: n.body.trim(), updatedAt: n.updatedAt }))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
)
export function saveTrigger(slug: string, body: string): void {
  saveNote('free', triggerRef(slug), body.trim().slice(0, 300))
}

/** The look is this device's own (localStorage, applied before first paint): it is never sent to the server. */
export function setTheme(pref: ThemePref): void {
  applyTheme(pref)
}

/* ---- ticking ---- */
const lastTick = new Map<string, number>()

/**
 * Tick or untick a task. A second tap within 450 ms is ignored, so ticking twice quickly leaves the task ticked.
 * Ops carry the desired state ("done: true"), never a toggle.
 */
export function toggleTask(taskId: string): void {
  const now = Date.now()
  if (now - (lastTick.get(taskId) ?? 0) < 450) return
  lastTick.set(taskId, now)
  if (engine.autoDoneSet.peek().has(taskId)) { say('Done by your solved problems. It unlocks if one is un-solved.'); return }
  const task = plan.tasks.find((t) => t.id === taskId)
  const before = engine.doneSet.peek()
  const done = !before.has(taskId)
  const r = engine.dispatch('task.set', { taskId, done })
  if (!r.ok) { say(`Could not save: ${r.error}`); return }
  if (done && task) {
    if (task.type === 'boss') say('Boss defeated.')
    else if (task.week !== null) {
      const after = engine.doneSet.peek()
      if (!constellationLit(task.week, before) && constellationLit(task.week, after)) {
        const target = weekTarget(task.week, plan.config)
        say(target === null ? `Week ${task.week}: constellation lit.` : `Week ${task.week}: ${weekPoints(plan.tasks, after, task.week)} points. Constellation lit.`, 3600)
      }
    }
  }
}

/* ---- notes ---- */
export function findNote(kind: string, refId: string | undefined) {
  return engine.state.value.notes.find((n) => n.kind === kind && (n.refId ?? undefined) === refId)
}

/** Saves a note, reusing the existing note's ID so an edit never creates a duplicate. */
export function saveNote(kind: 'why' | 'design' | 'story' | 'free', refId: string | undefined, body: string): void {
  const existing = engine.state.peek().notes.find((n) => n.kind === kind && (n.refId ?? undefined) === refId)
  engine.dispatch('note.upsert', { id: existing?.id ?? crypto.randomUUID(), kind, ...(refId ? { refId } : {}), body })
}

/** Sets one Growth fact for today (learned, a scenario move, tried, a kept habit). null removes it. */
export function setGrowth(key: string, value: string | null, on: string): void {
  engine.dispatch('growth.set', { key, value, on })
}

/** Logs a problem and returns its id (or null if it could not be saved), so the caller can offer Undo. */
export function logProblem(difficulty: 'easy' | 'medium' | 'hard', minutes: number | undefined, noAi: boolean, title: string | undefined, loggedOn: string, url?: string): string | null {
  const id = crypto.randomUUID()
  const r = engine.dispatch('problem.add', {
    id, loggedOn, difficulty, noAi, ...(minutes ? { minutes } : {}), ...(title ? { title } : {}), ...(url ? { url } : {}),
  })
  if (!r.ok) say(`Could not save: ${r.error}`)
  return r.ok ? id : null
}

/** "Logged: medium, 22 min." with an Undo for a few seconds: a slip of the finger is one tap to take back. */
export function sayLogged(message: string, id: string): void {
  say(message, 6500, { label: 'Undo', run: () => { engine.dispatch('problem.delete', { id }); say('Removed.', 1800) } })
}
