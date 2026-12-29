import { expect, kolkata, openApp, test } from './support'

const DAY1 = kolkata('2026-12-27T10:00:00')
const NIGHT1 = kolkata('2026-12-27T20:00:00')

async function mockLeetCode(request: import('@playwright/test').APIRequestContext, data: Record<string, unknown>) {
  const res = await request.post('/api/dev/leetcode', { data })
  expect(res.ok()).toBeTruthy()
}

test.describe('LeetCode + Striver Daily 3 DSA integration', () => {
  test('Today shows one coding question at a time with All 3, hint, bonus daily challenge, and no Sync clutter', async ({ page, api, request }) => {
    await api.onboard()
    await mockLeetCode(request, {
      profile: null,
      contests: {
        ok: true,
        live: true,
        contests: [
          { title: 'Biweekly Contest 199', titleSlug: 'biweekly-contest-199', startTime: 1798900200, duration: 5400, kind: 'biweekly' },
          { title: 'Weekly Contest 535', titleSlug: 'weekly-contest-535', startTime: 1798943400, duration: 5400, kind: 'weekly' },
        ],
        pastContests: [
          { title: 'Weekly Contest 534', titleSlug: 'weekly-contest-534', startTime: 1798338600, duration: 5400, kind: 'weekly' },
        ],
        daily: {
          date: '2026-12-27',
          frontendId: '3894',
          title: 'Traffic Signal Color',
          titleSlug: 'traffic-signal-color',
          difficulty: 'Easy',
          acRate: 87,
          topicTags: ['Math', 'String', 'Simulation'],
        },
        fetchedAt: '2026-12-27T04:30:00.000Z',
      },
    })
    await openApp(page, '/', { at: DAY1 })

    const card = page.getByTestId('dsa-today-card')
    await expect(card).toContainText('Question 1 of 3')
    await expect(card.getByTestId('daily3-count')).toHaveText('0 of 3 solved today')
    await expect(card.getByRole('button', { name: 'Sync' })).toHaveCount(0)
    await expect(card.locator('[data-slot]')).toHaveCount(1)

    // Bonus LeetCode Daily strip renders cleanly with AC% and topic tags
    const dailyBar = card.getByTestId('lc-daily-bar')
    await expect(dailyBar).toContainText('#3894 Traffic Signal Color')
    await expect(dailyBar).toContainText('87% AC')
    await expect(dailyBar).toContainText('Math')

    // Daily Anchor strip at top of Today
    await expect(page.getByTestId('daily-anchors')).toContainText('DSA 0/3')

    // Sunday after Weekly Contest 534 ends -> shows Virtual badge
    await expect(page.getByTestId('contest-strip')).toContainText('Virtual · 90m')

    const slot1 = card.locator('[data-slot="1"]')
    await expect(slot1).toContainText('Subarray Sum Equals K')
    await expect(slot1.getByRole('link', { name: 'AlgoTracker #560' })).toHaveAttribute('href', /algotracker\.xyz\/\?q=560/)
    // Progressive 3-step hint ladder: Pattern → Approach → Complexity & time-box → Hide
    await slot1.getByRole('button', { name: 'Hint' }).click()
    await expect(slot1.getByTestId('hint-ladder')).toContainText('1/3 Pattern:')
    await expect(slot1.getByTestId('hint-ladder')).not.toContainText('prefix sums')
    await slot1.getByRole('button', { name: 'Hint 2/3' }).click()
    await expect(slot1.getByTestId('hint-ladder')).toContainText('prefix sums')
    await slot1.getByRole('button', { name: 'Hint 3/3' }).click()
    await expect(slot1.getByTestId('hint-ladder')).toContainText('3/3 Target:')
    await slot1.getByRole('button', { name: 'Hide hints' }).click()
    await expect(slot1.getByTestId('hint-ladder')).toHaveCount(0)

    await slot1.getByRole('button', { name: 'I solved it' }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.locator('input[type="url"]')).toHaveValue('https://leetcode.com/problems/subarray-sum-equals-k/')
    await dialog.getByLabel(/1-line trigger rule/).fill('Contiguous sum + negatives → prefix-sum frequency map')
    await dialog.getByRole('button', { name: 'Log it' }).click()
    await expect(dialog).toHaveCount(0)
    await expect.poll(async () =>
      (await api.state()).notes.find((n: { kind: string; refId: string | null; body: string }) => n.kind === 'free' && n.refId === 'trigger:subarray-sum-equals-k')?.body
    ).toContain('prefix-sum frequency map')
    await openApp(page, '/weeks/dsa', { at: DAY1 })
    await expect(page.getByTestId('pattern-triggers')).toContainText('prefix-sum frequency map')
    await openApp(page, '/', { at: DAY1 })
    await expect(card.locator('[data-slot="2"]')).toBeVisible()

    await card.getByRole('button', { name: 'All 3' }).click()
    await expect(card.locator('[data-slot]')).toHaveCount(3)
    // DAY1 is real calendar Sunday 27 Dec 2026 → Slot 3 is the Boss hard!
    await expect(card.locator('[data-slot="3"]')).toContainText('Median of Two Sorted Arrays')
  })

  test('Today at night still surfaces standalone Daily coding card', async ({ page, api, request }) => {
    await api.onboard()
    await mockLeetCode(request, { profile: null })
    await openApp(page, '/', { at: NIGHT1 })
    const cards = page.getByTestId('dsa-today-card')
    await expect(cards).toHaveCount(1)
    await expect(cards.locator('[data-slot]')).toHaveCount(1)
    await expect(cards).toContainText('Question 1 of 3')
  })

  test('Weeks -> DSA track renders live contests, rating, 14-pattern grid, and extra toggle', async ({ page, api, request }) => {
    await api.onboard()
    await mockLeetCode(request, {
      profile: {
        username: 'arindam',
        easy: 100,
        medium: 250,
        hard: 40,
        rating: 1742,
        globalRanking: 19000,
        attended: 12,
        topPercentage: 11.4,
        recentContests: [{ title: 'Weekly Contest 534', ranking: 1200, rating: 1742, solved: 3, total: 4, startTime: 1798338600 }],
        recentSubmissions: [
          { title: 'Subarray Sum Equals K', titleSlug: 'subarray-sum-equals-k', timestamp: Math.floor(DAY1.getTime() / 1000) },
          { title: 'Rotting Oranges', titleSlug: 'rotting-oranges', timestamp: Math.floor(DAY1.getTime() / 1000) },
        ],
      },
    })
    await openApp(page, '/weeks/dsa', { at: DAY1 })
    await expect(page.getByTestId('contest-strip')).toContainText('Weekly')
    await expect(page.getByTestId('lc-rating')).toContainText('1742')
    const mastery = page.getByTestId('dsa-mastery')
    await expect(mastery.getByRole('button', { name: 'Refresh' })).toHaveCount(0)
    await expect(mastery).toContainText('2 of')
    await mastery.locator('[data-pattern="graphs-traversal"]').click()
    await expect(page.getByTestId('pattern-detail')).toContainText('Rotting Oranges')
    await expect(page.getByTestId('pattern-detail')).toContainText('LeetCode')
    await mastery.getByLabel('Show extra Striver Medium/Hards').check()
    await expect(mastery).toContainText('patterns + extras')
  })

  test('Settings saves leetcode username (no D1 migration) and Progress shows coldest patterns radar', async ({ page, api, request }) => {
    await api.onboard()
    await mockLeetCode(request, {
      profile: {
        username: 'arindam_99',
        easy: 80,
        medium: 200,
        hard: 25,
        rating: 1680,
        globalRanking: 24000,
        attended: 8,
        topPercentage: 15.2,
        recentContests: [],
        recentSubmissions: [],
      },
    })
    await openApp(page, '/settings', { at: DAY1 })
    const section = page.locator('#leetcode')
    await section.locator('input[type="text"]').fill('arindam_99')
    await section.getByRole('button', { name: 'Save & sync' }).click()
    await expect.poll(async () =>
      (await api.state()).notes.find((n: { kind: string; refId: string | null; body: string }) => n.kind === 'free' && n.refId === 'cfg:leetcode_username')?.body
    ).toBe('arindam_99')

    await openApp(page, '/progress', { at: DAY1 })
    const radar = page.getByTestId('dsa-radar')
    await expect(radar).toContainText('DSA pattern radar')
    await expect(radar).toContainText('DP I (Knapsack)')
    await expect(radar).toContainText('Rating 1680')
  })
})
