import { ErrorBoundary, LocationProvider, Route, Router, lazy, useLocation } from 'preact-iso'
import { signal } from '@preact/signals'
import { useEffect } from 'preact/hooks'
import { BRAND, soundActive, soundState, toggleFocusSound } from './tools/focusSound'
import { closeOverlay, engine, needsOnboarding, openOverlay, overlay, say, setTheme, sync, toast, toastAction, toggleTask } from './lib/app'
import { focusId, focusList } from './lib/focus'
import { followHash, watchHash } from './lib/anchor'
import { navigate } from './lib/nav'
import { readSolvedOnOpen } from './lib/solved'
import Today from './pages/Today'
import { THEME_PREFS } from './theme/themes'
import { actionsFor } from './ui/Task'
import { Boundary } from './ui/Boundary'
import { lazyPage } from './ui/lazyPage'
import { Icon } from './ui/Icon'
import { Rocket } from './ui/Doodles'
import { TimerChip } from './tools/TimerChip'

const Overlays = lazy(() => import('./ui/Overlays'))
const Weeks = lazyPage(() => import('./pages/Weeks'))
const Study = lazyPage(() => import('./pages/Study'))
const Library = lazyPage(() => import('./pages/Library'))
const Progress = lazyPage(() => import('./pages/Progress'))
const Mindset = lazyPage(() => import('./pages/Mindset'))
const Sources = lazyPage(() => import('./pages/Sources'))
const Settings = lazyPage(() => import('./pages/Settings'))
const Guide = lazyPage(() => import('./pages/Guide'))
const Growth = lazyPage(() => import('./pages/Growth'))

const NAV: { href: string; label: string; match: (p: string) => boolean }[] = [
  { href: '/', label: 'Today', match: (p) => p === '/' },
  { href: '/weeks', label: 'Weeks', match: (p) => p.startsWith('/weeks') },
  { href: '/study', label: 'Study', match: (p) => p.startsWith('/study') },
  { href: '/library', label: 'Library', match: (p) => p.startsWith('/library') },
  { href: '/progress', label: 'Progress', match: (p) => p.startsWith('/progress') },
  { href: '/growth', label: 'Growth', match: (p) => p.startsWith('/growth') },
]

function SyncDot() {
  const s = sync.status.value
  const pending = engine.outbox.value.length
  const label = s === 'signed-out' ? 'Signed out' : s === 'offline' ? 'Offline: changes are saved here' : s === 'error' ? 'Sync problem: will retry' : pending ? 'Saving…' : 'All saved'
  return (
    <span class="iconbtn" style="border-color:transparent" title={label} role="status" aria-label={label}>
      <span class="dot" data-s={pending && s === 'idle' ? 'saving' : s} aria-hidden="true" />
      {s !== 'idle' || pending ? <span class="small">{s === 'signed-out' ? 'Signed out' : s === 'offline' ? 'Offline' : s === 'error' ? 'Retrying' : 'Saving…'}</span> : <span class="small sync-label">Saved</span>}
    </span>
  )
}

const FOCUS_KEY = 'ev:focus-desk'
function loadFocusDesk(): boolean {
  try { return localStorage.getItem(FOCUS_KEY) === '1' } catch { return false }
}
const focusDesk = signal<boolean>(loadFocusDesk())
function applyFocusDesk(on: boolean) {
  if (on) document.documentElement.setAttribute('data-focus-desk', '1')
  else document.documentElement.removeAttribute('data-focus-desk')
}
function toggleFocusDesk() {
  const next = !focusDesk.peek()
  focusDesk.value = next
  applyFocusDesk(next)
  try { if (next) localStorage.setItem(FOCUS_KEY, '1'); else localStorage.removeItem(FOCUS_KEY) } catch { /* ignore */ }
  say(next ? 'Focus desk on (press f to exit).' : 'Focus desk off.', 1800)
}

function TopBar() {
  const { path } = useLocation()
  return (
    <header class="topbar">
      <a class="brand" href="/" aria-label="Escape Velocity, Today"><Icon name="orbit" /><span>Escape Velocity</span></a>
      <nav class="nav" aria-label="Main">
        {NAV.map((n) => <a key={n.href} href={n.href} aria-current={n.match(path) ? 'page' : undefined}>{n.label}</a>)}
      </nav>
      <span class="spacer" />
      <SyncDot />
      <TimerChip />
      <button type="button" class="iconbtn" aria-pressed={focusDesk.value} aria-label="Focus desk mode (f)" title="Focus desk mode (f)" onClick={toggleFocusDesk}>
        <Icon name="book" /><span class="btn-label">{focusDesk.value ? 'Exit focus' : 'Focus'}</span>
      </button>
      <button type="button" class="iconbtn" aria-label="Command palette (⌘K)" title="Command palette (⌘K)" onClick={() => openOverlay({ kind: 'palette' })}>
        <Icon name="search" /><span class="btn-label">Search</span><kbd class="noprint">⌘K</kbd>
      </button>
      <a class="iconbtn" href="/settings" aria-label="Settings" aria-current={path === '/settings' ? 'page' : undefined}><Icon name="sliders" /><span class="btn-label">Settings</span></a>
    </header>
  )
}

function TabBar() {
  const { path } = useLocation()
  const icons = ['star', 'orbit', 'book', 'link', 'check', 'sprout'] as const
  return (
    <nav class="tabbar" aria-label="Main">
      {NAV.map((n, i) => (
        <a key={n.href} href={n.href} aria-current={n.match(path) ? 'page' : undefined}><Icon name={icons[i]} />{n.label}</a>
      ))}
    </nav>
  )
}

function Banners() {
  const s = sync.status.value
  return (
    <>
      {s === 'signed-out' && sync.signInNotSetUp.value ? (
        <div class="banner banner--warn" role="alert">
          <span><Icon name="warn" /> Sign-in is not set up yet: Cloudflare Access has to be turned on for this site. Your changes are saved on this device and will sync once it is.</span>
        </div>
      ) : s === 'signed-out' ? (
        <div class="banner banner--warn" role="alert">
          <span><Icon name="warn" /> Signed out. Your changes are saved on this device and will sync after you sign in.</span>
          <button type="button" class="btn btn--small btn--primary" onClick={() => location.reload()}>Sign in again</button>
        </div>
      ) : null}
    </>
  )
}

function Toast() {
  const act = toastAction.value
  return toast.value ? <div class="toast" role="status"><span>{toast.value}</span>{act ? <button type="button" class="toast__action" onClick={() => { act.run() }}>{act.label}</button> : null}</div> : null
}

/** Keyboard: j/k move, x ticks, s starts the task's tool, t jumps to Today, ⌘K palette, 1-5 themes, ? shortcuts. */
function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null
      const typing = !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (overlay.peek()?.kind === 'palette') closeOverlay()
        else openOverlay({ kind: 'palette' })
        return
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey || overlay.peek()) return
      const { tasks, chunk } = focusList.peek()
      const idx = tasks.findIndex((t) => t.id === focusId.peek())
      switch (e.key) {
        case 'j':
        case 'k': {
          if (!tasks.length) return
          const next = e.key === 'j' ? Math.min(tasks.length - 1, idx + 1) : Math.max(0, idx === -1 ? 0 : idx - 1)
          focusId.value = tasks[next].id
          document.querySelector(`[data-task="${tasks[next].id}"]`)?.scrollIntoView({ block: 'nearest' })
          break
        }
        case 'x': if (idx !== -1) toggleTask(tasks[idx].id); break
        case 's': {
          if (idx === -1) return
          const a = actionsFor(tasks[idx], chunk)
          ;(a.find((x) => x.primary) ?? a[0])?.run()
          break
        }
        case 't': navigate('/'); break
        case 'f': toggleFocusDesk(); break
        case 'm': {
          if (!soundActive()) return
          toggleFocusSound()
          say(soundState.peek() === 'muted' ? `${BRAND} muted.` : `${BRAND} on.`, 1600)
          break
        }
        case '?': openOverlay({ kind: 'shortcuts' }); break
        case '1': case '2': case '3': case '4': case '5': {
          const p = THEME_PREFS[Number(e.key) - 1]
          setTheme(p)
          say(`Theme: ${p}`)
          break
        }
        default: return
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [])
}

function Shell() {
  useShortcuts()
  useEffect(() => { applyFocusDesk(focusDesk.peek()) }, [])
  useEffect(readSolvedOnOpen, [])
  useEffect(() => watchHash(), [])
  const { path, url } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [path.split('/')[1]])
  // a link the app handles itself (a task tag, a link in a page) changes the route without a popstate: follow its #section too
  useEffect(() => { requestAnimationFrame(() => followHash()) }, [url])
  return (
    <>
      <Banners />
      <TopBar />
      <main id="main">
        <Boundary key={path.split('/')[1] || 'today'}>
          <ErrorBoundary onError={(e) => console.error(e)}>
            <Router>
              <Route path="/" component={Today} />
              <Route path="/weeks/:sel?" component={Weeks} />
              <Route path="/study/:tool?" component={Study} />
              <Route path="/library" component={Library} />
              <Route path="/progress/:view?" component={Progress} />
              <Route path="/mindset" component={Mindset} />
              <Route path="/sources" component={Sources} />
              <Route path="/settings" component={Settings} />
              <Route path="/guide" component={Guide} />
              <Route path="/growth/:view?" component={Growth} />
              <Route default component={NotFound} />
            </Router>
          </ErrorBoundary>
        </Boundary>
      </main>
      <footer class="sitefoot noprint">
        <a href="/progress/problems">Solved problems</a><a href="/guide">How this works</a><a href="/library?tab=resources">Resources and sources</a><a href="/settings">Settings</a>
        <button type="button" class="btn btn--link" onClick={() => openOverlay({ kind: 'shortcuts' })}>Keyboard shortcuts</button>
        <span class="sitefoot__colophon muted small">Set in Fraunces & Literata · Made for one person.</span>
      </footer>
      <TabBar />
      {overlay.value || needsOnboarding.value ? <ErrorBoundary onError={(e) => console.error(e)}><Overlays /></ErrorBoundary> : null}
      <Toast />
    </>
  )
}

function NotFound() {
  return (
    <div class="page"><div class="slot-main stack"><h1>Page not found</h1><div class="empty"><Rocket class="empty__rocket" /><p>That page doesn’t exist. <a href="/">Back to Today</a></p></div></div></div>
  )
}

export function App() {
  return (
    <LocationProvider>
      <Shell />
    </LocationProvider>
  )
}
