import { CalendarExport } from '../ui/CalendarExport'
import { HistoryCalendar } from '../ui/HistoryCalendar'
import { Restore } from '../ui/Restore'
import { useEffect, useState } from 'preact/hooks'
import type { AiStatus } from '../../shared/ask'
import { chimeOn, engine, LEETCODE_USER_REF, leetcodeUsername, openOverlay, saveNote, say, sync } from '../lib/app'
import { autoFocusOnTimer, setAutoFocus, setShowTodayDashboard, showTodayDashboard } from '../lib/focusMode'
import { leetcodeProfile, loadLeetCode } from '../lib/leetcode'
import { BRAND, DEFAULT_CUSTOM_NAME, focusSettings, setFocusSettings, soundNameOf, soundNotice, SOUNDS } from '../tools/focusSound'
import { parseStreamLink } from '../tools/sound/stream'
import { NOTIFY_KEY, notifyWanted } from '../tools/timer'
import { SoundCards } from '../ui/SoundPicker'
import { ThemePicker } from '../ui/ThemePicker'
import { useTitle } from '../ui/hooks'
import { plan } from '../lib/plan'

/** Cabin: what plays while a timer runs. Kept on this device; a sound that cannot play says why and falls back to Engine hum. */
function FocusSound() {
  const f = focusSettings.value
  const bad = f.source === 'custom' && f.custom.trim() !== '' && !parseStreamLink(f.custom)
  const chosen = SOUNDS.find((o) => o.id === f.source)
  return (
    <section class="card stack" id="focus-sound"><h2>{BRAND} sound</h2>
      <p class="small muted m0">The quiet of a cabin before launch. It plays while a timer runs, crossfades when you change it, and fades out when the timer stops. You can switch it from the timer itself, with <kbd>m</kbd> to mute, or from the search box.</p>
      <SoundCards />
      <p class="small m0" role="status"><strong>{soundNameOf(f.source, f.customName)}</strong>{chosen && f.source !== 'off' ? <span class="muted"> · {chosen.hint}</span> : null}</p>
      {f.source === 'custom' ? (
        <div class="stack" style="gap:0.6rem">
          <label>Name your sound
            <input type="text" value={f.customName} maxLength={40} placeholder={DEFAULT_CUSTOM_NAME} onInput={(e) => setFocusSettings({ customName: (e.target as HTMLInputElement).value })} />
          </label>
          <label>Link to a video or playlist
            <input type="url" value={f.custom} placeholder="Paste a link" maxLength={300} onChange={(e) => setFocusSettings({ custom: (e.target as HTMLInputElement).value })} aria-invalid={bad} />
          </label>
        </div>
      ) : null}
      {bad ? <p class="small m0" role="alert">That is not a video or playlist link.</p> : null}
      {f.source !== 'off' ? (
        <label class="row" style="align-items:center;gap:0.8rem">Volume
          <input type="range" min={0} max={100} step={1} value={f.volume} aria-label="Cabin sound volume" style="flex:1;max-width:18rem" onInput={(e) => setFocusSettings({ volume: Number((e.target as HTMLInputElement).value) })} />
          <span class="mono small" style="min-width:3ch">{f.volume}</span>
        </label>
      ) : null}
      {soundNotice.value ? <p class="small m0" role="status">{soundNotice.value}</p> : null}
      <p class="small muted m0">Saved on this device only. Start a timer from <a href="/study/timer">the timer page</a>, the top bar or the search box to hear it with your work.</p>
    </section>
  )
}

/** Tell me when a timer ends while this tab is hidden (a browser notification, asked for when you switch it on). */
function NotifyToggle() {
  const [on, setOn] = useState(() => notifyWanted())
  const [note, setNote] = useState('')
  const supported = typeof window !== 'undefined' && 'Notification' in window
  const change = async (want: boolean) => {
    setNote('')
    if (!want) { try { localStorage.setItem(NOTIFY_KEY, '0') } catch { /* nothing to do */ } setOn(false); return }
    const result = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission()
    if (result === 'granted') { try { localStorage.setItem(NOTIFY_KEY, '1') } catch { /* nothing to do */ } setOn(true) }
    else { setOn(false); setNote('The browser did not allow notifications. You can allow them for this site in its settings, then switch this on again.') }
  }
  if (!supported) return null
  return (
    <>
      <label class="check"><input type="checkbox" checked={on} onChange={(e) => void change((e.target as HTMLInputElement).checked)} /> <span>Tell me when a timer ends while this tab is hidden</span></label>
      {note ? <p class="small m0" role="status">{note}</p> : null}
    </>
  )
}

/** Is the AI search switched on, how much of today's allowance is used, and does Pinecone hold this build's content? */
function AiSearch() {
  const [st, setSt] = useState<AiStatus | null | 'off'>(null)
  const [busy, setBusy] = useState(false)
  const load = () => fetch('/api/ai/status', { redirect: 'manual' }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then((j: AiStatus) => setSt(j)).catch(() => setSt('off'))
  useEffect(() => { void load() }, [])
  const rebuild = async () => {
    setBusy(true)
    try {
      const r = await fetch('/api/ai/reindex', { method: 'POST', redirect: 'manual' })
      const j = (await r.json().catch(() => null)) as { indexed?: number; error?: { message?: string } } | null
      say(r.ok ? `Indexed ${j?.indexed ?? 0} chunks. It can take a few seconds to show.` : (j?.error?.message ?? 'Could not rebuild the index.'), 4200)
    } finally { setBusy(false); setTimeout(() => void load(), 2500) }
  }
  return (
    <section class="card stack" id="ai"><h2>AI search</h2>
      {st === null ? <p class="muted small m0">Checking…</p> : st === 'off' ? <p class="muted small m0">Could not read the status (offline or signed out).</p> : (
        <>
          <dl class="kv m0">
            <dt>Answers</dt><dd>{st.configured ? `On (${st.model})` : 'Off: add the OPENAI_API_KEY secret'}</dd>
            <dt>Today</dt><dd>{st.usedToday} of {st.limit} questions</dd>
            <dt>Search by meaning</dt><dd>{!st.semantic ? 'Off (keywords only): add PINECONE_API_KEY and PINECONE_INDEX_HOST' : st.fresh ? `Up to date (${st.indexed} chunks)` : st.indexed === null ? 'Could not reach Pinecone' : `Out of date (${st.indexed} of ${st.chunks} chunks): rebuild`}</dd>
          </dl>
          {st.semantic && !st.fresh ? <div><button type="button" class="btn" disabled={busy} onClick={() => void rebuild()}>{busy ? 'Rebuilding…' : 'Rebuild the index'}</button></div> : null}
          <p class="small muted m0">Type <kbd>?</kbd> and a question in the search box (⌘K). Only your question and snippets of the plan are sent; your notes, stats and why are never included. The keys live on the server.</p>
        </>
      )}
    </section>
  )
}

function LeetCodeSync() {
  const saved = leetcodeUsername.value
  const [name, setName] = useState(saved)
  useEffect(() => { setName(saved) }, [saved])
  const st = leetcodeProfile.value
  const busy = st.status === 'loading'
  const valid = /^[a-zA-Z0-9_-]{0,40}$/.test(name.trim())

  const saveAndSync = (e: Event) => {
    e.preventDefault()
    const clean = name.trim()
    if (!valid) { say('Use letters, numbers, - or _ only.'); return }
    saveNote('free', LEETCODE_USER_REF, clean)
    if (clean) {
      void loadLeetCode(true, clean)
      say(`Syncing @${clean} from LeetCode…`, 2400)
    } else {
      leetcodeProfile.value = { status: 'unconfigured', profile: null }
      say('LeetCode username cleared.', 2000)
    }
  }

  return (
    <section class="card stack" id="leetcode"><h2>LeetCode</h2>
      <form class="row" style="align-items:end;gap:0.6rem;flex-wrap:wrap" onSubmit={saveAndSync}>
        <label class="small" style="flex:1;min-width:12rem">Public LeetCode username
          <input type="text" value={name} maxLength={40} placeholder="arindam" aria-invalid={!valid} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        </label>
        <button type="submit" class="btn" disabled={busy || !valid}>{busy ? 'Syncing…' : 'Save & sync'}</button>
      </form>
      {st.status === 'ok' && st.profile ? (
        <dl class="kv m0">
          <dt>Connected</dt><dd><strong>@{st.profile.username}</strong></dd>
          <dt>Solved</dt><dd>{st.profile.easy + st.profile.medium + st.profile.hard} total ({st.profile.easy} easy · {st.profile.medium} med · {st.profile.hard} hard)</dd>
          <dt>Contests</dt><dd>{st.profile.rating ? `Rating ${st.profile.rating} · ${st.profile.attended} attended` : 'No rated contests yet'}</dd>
          <dt>Recent ACs</dt><dd>{st.profile.recentSubmissions.length} recent accepted submissions synced</dd>
        </dl>
      ) : st.status === 'error' ? (
        <p class="small m0" role="alert">{st.error}</p>
      ) : st.status === 'unconfigured' ? (
        <p class="small muted m0">Add your public username to auto-tick morning DSA tasks and track contest rating.</p>
      ) : null}
      <p class="small muted m0">Uses LeetCode’s public GraphQL API (read-only, no password or cookies). AlgoTracker stays read-only and merges automatically.</p>
    </section>
  )
}

export default function Settings() {
  useTitle('Settings')
  const s = sync.status.value
  const last = sync.lastSyncedAt.value
  const pending = engine.outbox.value.length
  const rejected = sync.rejected.value
  return (
    <div class="page">
      <div class="slot-main stack">
        <h1>Settings</h1>
        <HistoryCalendar />
        <section class="card stack" id="theme"><h2>Theme</h2>
          <ThemePicker />
          <p class="small muted m0">Match the monitor mode you’re in: Dark and Light for the BenQ’s coding modes, Paper for its Paper Color or ePaper modes. Paper has no motion, shadows or gradients, and it’s also the print style.</p>
        </section>
        <section class="card stack" id="focus-calm"><h2>Focus &amp; calm</h2>
          <label class="check">
            <input type="checkbox" checked={autoFocusOnTimer.value} onChange={(e) => setAutoFocus((e.target as HTMLInputElement).checked)} /> <span>Auto-focus when starting a task or paper timer</span>
          </label>
          <label class="check">
            <input type="checkbox" checked={showTodayDashboard.value} onChange={(e) => setShowTodayDashboard((e.target as HTMLInputElement).checked)} /> <span>Show full progress dashboard on Today</span>
          </label>
          <p class="small muted m0">Press <kbd>f</kbd> or <kbd>Esc</kbd> anytime to toggle Focus Desk. These choices stay on this device only.</p>
        </section>
        <FocusSound />
        <section class="card stack" id="sound"><h2>Sound</h2>
          <label class="check">
            <input type="checkbox" checked={chimeOn.value} onChange={(e) => engine.dispatch('setting.set', { key: 'chime', value: (e.target as HTMLInputElement).checked ? '1' : '0' })} /> <span>Soft chime when a timer ends</span>
          </label>
          <NotifyToggle />
        </section>
        <section class="card stack" id="sync"><h2>Sync and backup</h2>
          <dl class="kv m0">
            <dt>Status</dt><dd>{s === 'idle' ? 'All saved' : s === 'saving' ? 'Saving…' : s === 'offline' ? 'Offline: changes are saved on this device' : s === 'signed-out' ? 'Signed out' : 'Retrying'}</dd>
            <dt>Waiting to send</dt><dd>{pending} change{pending === 1 ? '' : 's'}</dd>
            <dt>Last synced</dt><dd>{last ? new Date(last).toLocaleTimeString() : 'not yet'}</dd>
          </dl>
          {rejected.length ? <p class="small" role="alert">{rejected.length} change{rejected.length === 1 ? ' was' : 's were'} refused by the server and dropped: {rejected[0].message}</p> : null}
          <div class="row"><button type="button" class="btn" onClick={() => void sync.run()}>Sync now</button><a class="btn" href="/api/export" download>Download backup (JSON)</a></div>
          <Restore />
          <p class="small muted m0">Every device keeps a full copy and syncs in the background. D1 also keeps 7 days of Time Travel backups.</p>
        </section>
        <CalendarExport />
        <LeetCodeSync />
        <AiSearch />
        <section class="card stack" id="keyboard"><h2>Keyboard</h2>
          <p class="small muted m0"><kbd>j</kbd> <kbd>k</kbd> move, <kbd>x</kbd> tick, <kbd>s</kbd> start, <kbd>t</kbd> Today, <kbd>m</kbd> mute sound, <kbd>⌘K</kbd> palette, <kbd>1</kbd> to <kbd>5</kbd> themes.</p>
          <div><button type="button" class="btn btn--small" onClick={() => openOverlay({ kind: 'shortcuts' })}>All shortcuts</button></div>
        </section>
        <section class="card stack"><h2>About</h2>
          <p class="small muted m0">Escape Velocity: {plan.config.tagline} Open it in any browser; it keeps a copy of your data on each device. <a href="/guide">How this works</a> · <a href="/library?tab=resources">Resources and sources</a> · <a href="/mindset">Mindset</a></p>
        </section>
      </div>
    </div>
  )
}
