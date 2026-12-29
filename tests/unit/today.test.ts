import { describe, expect, it } from 'vitest'
import { EMPTY_STATE, type AppState } from '../../shared/state'
import { plan } from '../../src/lib/plan'
import { activityDates, constellationLit, dayInfo, envelopeTabForWeek, evidence, missedDays, pickNextUp, streakWeeks, weekMathItems } from '../../src/lib/today'

const kolkata = (ymd: string, hh: number, mm = 0) => new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(5, 7) - 1, +ymd.slice(8, 10), hh, mm) - 19_800_000)
const none = new Set<string>()
const START = plan.config.startDate
const LIGHT = plan.config.lightDays

describe('dayInfo', () => {
  it('Sunday 27 Dec, morning: week 1, Mon slot', () => {
    const d = dayInfo('2026-12-27', kolkata('2026-12-27', 7))
    expect(d).toMatchObject({ phase: 'during', week: 1, dow: 0, dayName: 'Mon', block: 'morning' })
    expect(d.light).toBeUndefined()
  })
  it('flags New Year\'s Day and Holi as light days, and nothing around them', () => {
    expect(dayInfo('2027-01-01').light?.label).toBe("New Year's Day")
    expect(dayInfo('2027-01-01')).toMatchObject({ week: 1, dow: 5, dayName: 'Sat' })
    expect(dayInfo('2026-12-31').light).toBeUndefined() // the day before is a normal day
    expect(dayInfo('2027-01-02').light).toBeUndefined()
    expect(dayInfo('2027-03-22').light?.label).toBe('Holi')
    expect(dayInfo('2026-12-26').phase).toBe('before') // the plan starts on Sun 27 Dec
  })
  it('clamps the week before the start and after the end', () => {
    expect(dayInfo('2026-12-20')).toMatchObject({ phase: 'before', week: 1 })
    expect(dayInfo('2027-03-28')).toMatchObject({ phase: 'after', week: 13 })
  })
})

describe('the one next action', () => {
  it('mornings lead with DSA', () => {
    // Mon of week 1: w01-01 (dsa) morning, w01-02 (mindset) + w01-03 (concept) at night
    expect(pickNextUp(1, 0, 'morning', none)?.id).toBe('w01-01')
  })
  it('nights lead with concepts, designs and infra, not DSA', () => {
    expect(pickNextUp(1, 0, 'night', none)?.id).toBe('w01-02')
    expect(pickNextUp(1, 0, 'night', new Set(['w01-02']))?.id).toBe('w01-03')
  })
  it('between noon and 6 pm it offers DSA while today\'s DSA is undone, then the night tasks', () => {
    expect(pickNextUp(1, 0, 'both', none)?.id).toBe('w01-01')
    expect(pickNextUp(1, 0, 'both', new Set(['w01-01']))?.id).toBe('w01-02')
  })
  it('a weekly DSA task leads weekday mornings (week 4: "Morning DSA, Mon to Fri")', () => {
    expect(pickNextUp(4, 1, 'morning', none)?.id).toBe('w04-01')
    expect(pickNextUp(4, 1, 'night', none)?.id).toBe('w04-03')
  })
  it('never surfaces yesterday: a missed Monday task does not come back on Tuesday', () => {
    const next = pickNextUp(1, 1, 'night', none)
    expect(next?.id).toBe('w01-05') // Tuesday's concept, not Monday's w01-02/03
  })
  it('on Saturday the weekly DSA task does not lead', () => {
    expect(pickNextUp(4, 5, 'morning', none)?.id).toBe('w04-07')
  })
  it('an extra (a paper, a bonus equation) is never the next action, even when it is all that is left', () => {
    // week 3 has the weekly DSA and a bonus equation as its any-day tasks: with the DSA done there is nothing to lead with
    expect(plan.tasks.find((t) => t.id === 'w03-12')!.optional).toBe(true)
    expect(pickNextUp(3, 0, 'night', new Set(['w03-02']))).toBeUndefined()
    // Friday night of week 4 has a paper: Today still lists it, but does not lead with it
    expect(pickNextUp(4, 4, 'night', new Set(['w04-01']))).toBeUndefined()
  })
  it('skips rest tasks, and returns nothing when the day is done', () => {
    // Fri of week 2 has the raw LLM SDK concept task (w02-09) and the weekly DSA task (w02-01)
    expect(pickNextUp(2, 4, 'night', none)?.id).toBe('w02-09')
    expect(pickNextUp(2, 4, 'night', new Set(['w02-09']))?.id).toBe('w02-01')
    expect(pickNextUp(2, 4, 'night', new Set(['w02-09', 'w02-01']))).toBeUndefined()
    const allMonday = new Set(['w01-01', 'w01-02', 'w01-03'])
    expect(pickNextUp(1, 0, 'night', allMonday)).toBeUndefined()
  })
})

const stateWith = (over: Partial<AppState>): AppState => ({ ...EMPTY_STATE, ...over })
const problem = (loggedOn: string, difficulty: 'easy' | 'medium' | 'hard' = 'medium', noAi = true) => ({
  id: crypto.randomUUID(), loggedOn, difficulty, minutes: 20, noAi, title: null, url: null, createdAt: '',
})

describe('missed days and the welcome-back restart', () => {
  it('no history on day 1 or 2 is not "missed"', () => {
    expect(missedDays(none, '2026-12-27', START, LIGHT)).toBe(0)
    expect(missedDays(none, '2026-12-28', START, LIGHT)).toBe(0)
  })
  it('one missed day is not a backlog; two or more triggers the restart', () => {
    const act = new Set(['2026-12-29'])
    expect(missedDays(act, '2026-12-30', START, LIGHT)).toBe(0)
    expect(missedDays(act, '2026-12-31', START, LIGHT)).toBe(1)
    expect(missedDays(act, '2027-01-01', START, LIGHT)).toBe(2)
    expect(missedDays(new Set(['2026-12-29']), '2027-01-02', START, LIGHT)).toBe(2) // the 30th and 31st; New Year's (1 Jan) is skipped
  })
  it('work done on a light day ends the run of missed days (a light day is kept light, not skipped)', () => {
    expect(missedDays(new Set(['2027-01-01']), '2027-01-02', START, LIGHT)).toBe(0)
  })
  it('light days never count as missed', () => {
    const act = new Set(['2026-12-31'])
    expect(missedDays(act, '2027-01-02', START, LIGHT)).toBe(0) // yesterday was New Year's Day: skipped
    expect(missedDays(act, '2027-01-03', START, LIGHT)).toBe(1)
  })
  it('a minimum day (one problem) counts as active', () => {
    const act = activityDates(stateWith({ problemLog: [problem('2026-12-30')] }))
    expect(missedDays(act, '2026-12-31', START, LIGHT)).toBe(0)
  })
  it('counts ticks by their plan day: after midnight is still the day before, from 04:00 it is the next', () => {
    const late = activityDates(stateWith({ taskProgress: [{ taskId: 'w01-01', done: true, doneAt: '2026-12-28T19:00:00.000Z', updatedAt: '' }] }))
    expect(late.has('2026-12-28')).toBe(true) // 00:30 on the 29th in Kolkata: the 28th's late night
    expect(late.has('2026-12-29')).toBe(false)
    const morning = activityDates(stateWith({ taskProgress: [{ taskId: 'w01-01', done: true, doneAt: '2026-12-28T22:30:00.000Z', updatedAt: '' }] }))
    expect(morning.has('2026-12-29')).toBe(true) // 04:00 on the 29th
  })
})

describe('kind streaks', () => {
  it('counts weeks with at least 3 active days, and the week in progress never breaks it', () => {
    const w1 = ['2026-12-27', '2026-12-29', '2026-12-31']
    const w2 = ['2027-01-03', '2027-01-05', '2027-01-06']
    expect(streakWeeks(new Set([...w1, ...w2]), '2027-01-10', START)).toBe(2) // week 3 only just started
    expect(streakWeeks(new Set([...w1, ...w2, '2027-01-10', '2027-01-11', '2027-01-12']), '2027-01-13', START)).toBe(3)
  })
  it('a week with fewer than 3 active days ends the streak', () => {
    const w1 = ['2026-12-27', '2026-12-29', '2026-12-31']
    const w2 = ['2027-01-03', '2027-01-05']
    const w3 = ['2027-01-10', '2027-01-11', '2027-01-12']
    expect(streakWeeks(new Set([...w1, ...w2, ...w3]), '2027-01-14', START)).toBe(1)
  })
})

describe('evidence and constellations', () => {
  it('counts only no-AI mediums and hards, and owned designs', () => {
    const s = stateWith({
      problemLog: [problem('2026-11-02'), problem('2026-11-02', 'medium', false), problem('2026-11-03', 'hard'), problem('2026-11-03', 'easy')],
      designStatus: [
        { designId: 'bitly', status: 'redrawn-2', attemptedOn: '2026-11-07', drawingUrl: null, updatedAt: '' },
        { designId: 'dropbox', status: 'redrawn-1', attemptedOn: '2026-11-07', drawingUrl: null, updatedAt: '' },
      ],
      flashcards: [
        { cardId: 'w01-05', box: 4, dueOn: '', reviews: 4, lastGrade: 'good', updatedAt: '' },
        { cardId: 'w01-07', box: 2, dueOn: '', reviews: 1, lastGrade: 'good', updatedAt: '' },
      ],
    })
    expect(evidence(s, none)).toEqual({ mediums: 1, hards: 1, designsOwned: 1, cardsMastered: 1, constellations: 0 })
  })
  it('a normal week lights at 50 points; a light week lights when everything is ticked', () => {
    const w4 = plan.tasks.filter((t) => t.week === 4)
    const fifty = new Set<string>()
    let sum = 0
    for (const t of w4) { if (sum >= 50) break; fifty.add(t.id); sum += t.points }
    expect(constellationLit(4, fifty)).toBe(true)
    expect(constellationLit(4, new Set([w4[0].id]))).toBe(false)
    // week 1 contains Diwali: no target, so every core task with points must be ticked
    const w1 = new Set(plan.tasks.filter((t) => t.week === 1).map((t) => t.id))
    expect(constellationLit(1, w1)).toBe(true)
    w1.delete('w01-11')
    expect(constellationLit(1, w1)).toBe(false)
  })
})

describe('weekly math brainstorm items', () => {
  const shelfSample = [
    { id: 'eq-25', kind: 'shelf' as const, week: 1, name: 'Shelf W1', formulaHtml: '<math><mi>x</mi></math>', setupHtml: 'Setup 1', checkHtml: '1', tiedTo: 'W1' },
    { id: 'eq-26', kind: 'shelf' as const, week: 3, name: 'Shelf W3', formulaHtml: '<math><mi>y</mi></math>', setupHtml: 'Setup 3', checkHtml: '3', tiedTo: 'W3' },
    { id: 'eq-36', kind: 'shelf' as const, week: 13, name: 'Shelf W13', formulaHtml: '<math><mi>z</mi></math>', setupHtml: 'Setup 13', checkHtml: '13', tiedTo: 'W13' },
  ]

  it('orders weekly core derivation, bonus equation, then shelf equations for the given week', () => {
    const study = { formulas: [], shelf: shelfSample }
    const w1 = weekMathItems(1, null, study)
    expect(w1.some((x) => x.kind === 'weekly')).toBe(true)
    expect(w1.some((x) => x.kind === 'shelf' && x.id === 'eq-25')).toBe(true)
    expect(w1[0].kind).toBe('weekly')
    expect(w1[w1.length - 1].kind).toBe('shelf')

    const w3 = weekMathItems(3, null, study)
    expect(w3.some((x) => x.kind === 'weekly')).toBe(true)
    expect(w3.some((x) => x.kind === 'bonus')).toBe(true)
    expect(w3.some((x) => x.kind === 'shelf' && x.id === 'eq-26')).toBe(true)
    const kinds = w3.map((x) => x.kind)
    expect(kinds.indexOf('weekly')).toBeLessThan(kinds.indexOf('bonus'))
    expect(kinds.indexOf('bonus')).toBeLessThan(kinds.indexOf('shelf'))

    const w13 = weekMathItems(13, null, study)
    expect(w13.some((x) => x.kind === 'shelf' && x.id === 'eq-36')).toBe(true)
    expect(w13.every((x) => x.id !== 'eq-25' && x.id !== 'eq-26')).toBe(true)
  })

  it('maps weeks to their contextual Envelope Studio lab tab', () => {
    expect(envelopeTabForWeek(9).href).toBe('/study/envelope?tab=ai')
    expect(envelopeTabForWeek(4).href).toBe('/study/envelope?tab=queue')
    expect(envelopeTabForWeek(6).href).toBe('/study/envelope?tab=queue')
    expect(envelopeTabForWeek(10).href).toBe('/study/envelope?tab=queue')
    expect(envelopeTabForWeek(2).href).toBe('/study/envelope?tab=storage')
    expect(envelopeTabForWeek(12).href).toBe('/study/envelope?tab=storage')
    expect(envelopeTabForWeek(1).href).toBe('/study/envelope')
    expect(envelopeTabForWeek(5).href).toBe('/study/envelope')
  })
})
