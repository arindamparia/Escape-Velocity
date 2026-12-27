import { engine } from '../lib/app'
import { addDays, calDow, DOW_NAMES, weekHasLightDay } from '../lib/dates'
import { showTodayDashboard } from '../lib/focusMode'
import { plan } from '../lib/plan'
import { weekPoints, weekTarget } from '../lib/points'
import { coreTasks, tasksOn } from '../lib/today'
import { Disclosure } from './Disclosure'
import { Html } from './Html'
import { Icon } from './Icon'
import { PencilStar } from './Doodles'
import { usePage } from './hooks'
import { EvidenceStrip } from './Evidence'
import type { WeekChunk } from '../../shared/plan-types'
import type { PlanDay } from '../../shared/plan-types'
import { lazy } from 'preact-iso'
import { ErrorBoundary } from 'preact-iso'
import { useEffect, useState } from 'preact/hooks'

const Constellation = lazy(() => import('./Constellation'))

// The secondary parts of Today. They load right after first paint, so the first screen carries only the next action.

function Skeleton({ h = '9rem' }: { h?: string }) {
  return <div class="skeleton" style={`min-height:${h}`} />
}

/** One rule at a time, after a missed day or a minimum day. */
export function RuleOfTheDay({ seed }: { seed: number }) {
  const page = usePage('today')
  if (!page) return null
  const r = page.rules[seed % page.rules.length]
  return <p class="small muted" style="margin-top:0.9rem"><strong>A rule for your head:</strong> <Html html={r.html} class="" inline /></p>
}

export function WeekDays({ week, todayName }: { week: number; todayName: string }) {
  const done = engine.doneSet.value
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const
  return (
    <nav aria-label="This week by day">
      <p class="eyebrow">Week {week} by day</p>
      <ul class="dayrail">
        {days.map((d, i) => {
          const list = coreTasks(tasksOn(week, d)).filter((t) => t.type !== 'rest')
          const n = list.filter((t) => done.has(t.id)).length
          const ymd = addDays(plan.weeks[week - 1].startDate, i)
          const light = plan.config.lightDays.some((l) => ymd >= l.from && ymd <= l.to)
          return (
            <li key={d}>
              <a href={`/weeks/${week}#day-${d}`} aria-current={d === todayName ? 'date' : undefined} data-light={light}>
                <span>{DOW_NAMES[calDow(ymd)]}</span>
                <span class="muted small">{light ? <><Icon name="moon" /> light day</> : list.length ? `${n} of ${list.length}` : '–'}</span>
                <span>{d === todayName ? 'Today' : list.length && n === list.length ? <Icon name="check" label="all done" /> : ''}</span>
              </a>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function Routine() {
  const page = usePage('today')
  return (
    <Disclosure id="routine" title="How my day works">
      {page ? <Html html={page.routineHtml} class="prose small" /> : <Skeleton h="4rem" />}
    </Disclosure>
  )
}

export function MiniTimeline({ week }: { week: number }) {
  const done = engine.doneSet.value
  return (
    <section class="card" aria-label="Plan timeline">
      <p class="eyebrow">13 weeks</p>
      <ol class="timeline" style="list-style:none">
        {plan.weeks.map((w) => {
          const pts = weekPoints(plan.tasks, done, w.n)
          const target = weekTarget(w.n, plan.config)
          const light = weekHasLightDay(w.n, plan.config.startDate, plan.config.lightDays)
          return (
            <li key={w.n}>
              <a href={`/weeks/${w.n}`} aria-current={w.n === week ? 'true' : undefined} data-light={light}>
                <span class="mono">{String(w.n).padStart(2, '0')}</span>
                <span class="tl__theme small">{w.theme}</span>
                <span class="mono small muted">{light ? <Icon name="moon" label="light week" /> : null} {pts}{target ? `/${target}` : ''}</span>
              </a>
            </li>
          )
        })}
      </ol>
    </section>
  )
}


/** The right-hand column of Today: how far you have come, and the week's star map. (The week's equation is a task in the list, and the bonus one is in the Optional fold: it is no longer shown a third time here.) */
export default function TodayAside({ week }: { week: number; chunk?: WeekChunk | null; during?: boolean }) {
  const [showSky, setShowSky] = useState(false)
  const fullDash = showTodayDashboard.value
  useEffect(() => {
    const idle = (cb: () => void) => ('requestIdleCallback' in window ? window.requestIdleCallback(cb) : setTimeout(cb, 120))
    idle(() => setShowSky(true))
  }, [])
  return (
    <>
      <section class="card" aria-label="Constellation">
        <p class="eyebrow"><PencilStar class="noprint" />This week’s constellation</p>
        <div style="aspect-ratio:16/10">{showSky ? <ErrorBoundary onError={(e) => console.error(e)}><Constellation week={week} /></ErrorBoundary> : <div class="sky" />}</div>
        <p class="small muted" style="margin-top:0.6rem">Every task you tick lights a star. <a href={`/weeks/${week}`}>See week {week}</a></p>
      </section>
      <Disclosure class="card" title="Progress & 13-week overview" open={fullDash}>
        <div class="stack" style="margin-top:0.7rem">
          <EvidenceStrip />
          <MiniTimeline week={week} />
        </div>
      </Disclosure>
      <div style="min-height:2.4rem"><Routine /></div>
    </>
  )
}

/** The left rail of Today (wide screens, and below the page on a phone): this week, day by day. */
export function TodayRail({ week, todayName }: { week: number; todayName: PlanDay }) {
  return <WeekDays week={week} todayName={todayName} />
}
