// Device-local 3-pass daily paper reading habit tracker.
// Stored in localStorage only (zero server ops, zero sync impact).
import { signal } from '@preact/signals'
import type { PaperRow } from '../../shared/plan-types'

export type PaperPassKey = 'p1' | 'p2' | 'p3'
export interface PaperPassEntry { p1?: boolean; p2?: boolean; p3?: boolean; lastOn?: string }
export type PaperPassStore = Record<string, PaperPassEntry>

const KEY = 'ev:paper-passes'

function load(): PaperPassStore {
  try {
    const raw = localStorage.getItem(KEY)
    const parsed = raw ? JSON.parse(raw) : {}
    return parsed && typeof parsed === 'object' ? (parsed as PaperPassStore) : {}
  } catch {
    return {}
  }
}

export const paperPasses = signal<PaperPassStore>(load())

function persist(next: PaperPassStore): void {
  paperPasses.value = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch { /* storage blocked: keep in memory */ }
}

export function paperSlug(title: string): string {
  return title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
}

export function paperKey(p: Pick<PaperRow, 'taskId' | 'title'>): string {
  return p.taskId || `shelf-${paperSlug(p.title)}`
}

export function getPasses(key: string, store: PaperPassStore = paperPasses.value): { p1: boolean; p2: boolean; p3: boolean; count: number } {
  const e = store[key] ?? {}
  const p1 = !!e.p1
  const p2 = !!e.p2
  const p3 = !!e.p3
  return { p1, p2, p3, count: (p1 ? 1 : 0) + (p2 ? 1 : 0) + (p3 ? 1 : 0) }
}

export function togglePass(key: string, pass: PaperPassKey, onDate: string): void {
  const cur = paperPasses.peek()
  const prev = cur[key] ?? {}
  const nextVal = !prev[pass]
  persist({
    ...cur,
    [key]: { ...prev, [pass]: nextVal, lastOn: nextVal ? onDate : prev.lastOn },
  })
}

export function totalPassesCompleted(store: PaperPassStore = paperPasses.value): { papersFinished: number; passesDone: number } {
  let papersFinished = 0
  let passesDone = 0
  for (const entry of Object.values(store)) {
    const c = (entry.p1 ? 1 : 0) + (entry.p2 ? 1 : 0) + (entry.p3 ? 1 : 0)
    passesDone += c
    if (c === 3) papersFinished++
  }
  return { papersFinished, passesDone }
}
