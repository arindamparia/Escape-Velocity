// Device-local focus and calm preferences. Never synced to the server (zero extra /api/ops calls).
import { signal } from '@preact/signals'
import { say } from './app'

export const FOCUS_KEY = 'ev:focus-desk'
export const AUTO_FOCUS_KEY = 'ev:auto-focus'
export const TODAY_DASHBOARD_KEY = 'ev:today-dashboard'

function readBool(key: string, fallback: boolean): boolean {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return fallback
    return raw === '1'
  } catch {
    return fallback
  }
}

function writeBool(key: string, value: boolean): void {
  try {
    localStorage.setItem(key, value ? '1' : '0')
  } catch { /* ignore storage errors */ }
}

export const focusDesk = signal<boolean>(readBool(FOCUS_KEY, false))
export const autoFocusOnTimer = signal<boolean>(readBool(AUTO_FOCUS_KEY, true))
export const showTodayDashboard = signal<boolean>(readBool(TODAY_DASHBOARD_KEY, false))

export function applyFocusDesk(on: boolean): void {
  if (typeof document === 'undefined') return
  if (on) document.documentElement.setAttribute('data-focus-desk', '1')
  else document.documentElement.removeAttribute('data-focus-desk')
}

export function setFocusDesk(on: boolean, announce = true): void {
  focusDesk.value = on
  applyFocusDesk(on)
  try {
    if (on) localStorage.setItem(FOCUS_KEY, '1')
    else localStorage.removeItem(FOCUS_KEY)
  } catch { /* ignore */ }
  if (announce) say(on ? 'Focus desk on (press f or Esc to exit).' : 'Focus desk off.', 1800)
}

export function toggleFocusDesk(): void {
  setFocusDesk(!focusDesk.peek(), true)
}

export function setAutoFocus(on: boolean): void {
  autoFocusOnTimer.value = on
  writeBool(AUTO_FOCUS_KEY, on)
}

export function setShowTodayDashboard(on: boolean): void {
  showTodayDashboard.value = on
  writeBool(TODAY_DASHBOARD_KEY, on)
}

export function setTimerActiveAttr(running: boolean): void {
  if (typeof document === 'undefined') return
  if (running) document.documentElement.setAttribute('data-timer-running', '1')
  else document.documentElement.removeAttribute('data-timer-running')
}
