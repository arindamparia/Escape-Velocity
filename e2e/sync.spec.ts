// Plan 19 "Sync", and the definition-of-done items about two devices and an expired Access session.
import { SCREENS, expect, openApp, plan, settle, tickButton, test, WED } from './support'

const [A, B] = plan.tasks.filter((t) => t.week === 1).map((t) => t.id)
/** Another device's changes arrive when the page is reloaded: nothing polls. */
const reload = async (page: import('@playwright/test').Page) => { await page.reload(); await settle(page) }

test.describe('two devices', () => {
  test('a tick on the MacBook shows on the BenQ after the next sync, and back', async ({ browser, baseURL, api }) => {
    await api.onboard()
    const mac = await browser.newContext({ baseURL, ...SCREENS.macbook, timezoneId: 'America/Los_Angeles' })
    const benq = await browser.newContext({ baseURL, ...SCREENS.benq, timezoneId: 'America/Los_Angeles' })
    const [m, b] = [await mac.newPage(), await benq.newPage()]
    await openApp(m, '/weeks/1')
    await openApp(b, '/weeks/1')

    await tickButton(m, A).click()
    await expect.poll(() => api.doneIds()).toEqual([A])
    await reload(b) // the BenQ is reloaded: it syncs
    await expect(tickButton(b, A)).toHaveAttribute('aria-pressed', 'true')

    await tickButton(b, A).click() // untick on the other device
    await expect.poll(() => api.doneIds()).toEqual([])
    await reload(m)
    await expect(tickButton(m, A)).toHaveAttribute('aria-pressed', 'false')
    await mac.close()
    await benq.close()
  })

  test('different ticks made while one device is offline are both kept', async ({ browser, baseURL, api }) => {
    await api.onboard()
    const c1 = await browser.newContext({ baseURL, ...SCREENS.macbook })
    const c2 = await browser.newContext({ baseURL, ...SCREENS.benq })
    const [p1, p2] = [await c1.newPage(), await c2.newPage()]
    await openApp(p1, '/weeks/1')
    await openApp(p2, '/weeks/1')

    await c1.setOffline(true)
    await p1.evaluate(() => window.dispatchEvent(new Event('offline')))
    await tickButton(p1, A).click()
    await tickButton(p2, B).click()
    await expect.poll(() => api.doneIds()).toEqual([B])

    await c1.setOffline(false)
    await p1.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect.poll(() => api.doneIds(), { timeout: 20_000 }).toEqual([A, B])
    await reload(p2)
    await expect(tickButton(p1, B)).toHaveAttribute('aria-pressed', 'true')
    await expect(tickButton(p2, A)).toHaveAttribute('aria-pressed', 'true')
    await c1.close()
    await c2.close()
  })
})

test.describe('an expired Access session', () => {
  for (const status of [302, 401, 403]) {
    test(`shows "Signed out", loses nothing, and syncs after signing in again (HTTP ${status})`, async ({ page, api }) => {
      await api.onboard()
      await openApp(page, '/weeks/1')
      // Access answers API calls with a redirect to its login page, or a 401/403, once the session has expired
      await page.route('**/api/**', (route) =>
        route.fulfill(status === 302 ? { status, headers: { location: 'https://team.cloudflareaccess.com/login' } } : { status, contentType: 'text/html', body: '<html>Sign in</html>' }),
      )
      await tickButton(page, A).click()
      await expect(page.getByRole('alert')).toContainText('Signed out')
      await expect(page.getByRole('button', { name: 'Sign in again' })).toBeVisible()
      expect(await api.doneIds()).toEqual([])

      // reloading while signed out keeps the tick, because it lives on this device
      await page.reload()
      await expect(tickButton(page, A)).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('alert')).toContainText('Signed out')

      // the session is renewed: "Sign in again" reloads through Access, and the outbox goes out
      await page.unroute('**/api/**')
      await page.getByRole('button', { name: 'Sign in again' }).click()
      await expect.poll(() => api.doneIds(), { timeout: 20_000 }).toEqual([A])
      await expect(page.getByRole('alert')).toHaveCount(0)
    })
  }

  test('when Cloudflare Access was never set up, the banner says so (and offers no sign-in button)', async ({ page, api }) => {
    await api.onboard()
    await openApp(page, '/weeks/1')
    await page.route('**/api/**', (route) => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ error: { code: 'access_not_configured', message: 'Cloudflare Access is not set up for this site yet' } }) }))
    await tickButton(page, A).click()
    await expect(page.getByRole('alert')).toContainText('Sign-in is not set up yet')
    await expect(page.getByRole('alert')).toContainText('Cloudflare Access')
    await expect(page.getByRole('button', { name: 'Sign in again' })).toHaveCount(0)
    await expect(tickButton(page, A)).toHaveAttribute('aria-pressed', 'true') // nothing is lost
  })

  test('a refused op (400) is dropped and reported, and does not block the ones behind it', async ({ page, api }) => {
    await api.onboard()
    await openApp(page, '/weeks/1')
    let first = true
    await page.route('**/api/ops', async (route) => {
      if (first) {
        first = false
        return route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: { code: 'invalid_op', message: 'ops.0: nope' } }) })
      }
      return route.continue()
    })
    await tickButton(page, A).click()
    await expect.poll(async () => (await page.evaluate(() => document.querySelector('[role="status"]')?.getAttribute('aria-label'))) ?? '').toMatch(/All saved|Saving/)
    await tickButton(page, B).click()
    await expect.poll(() => api.doneIds(), { timeout: 20_000 }).toEqual([B])
    // the list of refused changes lives in memory, so go to Settings inside the app, not with a fresh page load
    await page.locator('header.topbar').getByRole('link', { name: 'Settings' }).click()
    await expect(page.getByRole('alert')).toContainText('refused by the server')
  })
})

test('nothing polls the server: no /api/state call while the page just sits there, or when the tab comes back', async ({ page, api }) => {
  await api.onboard()
  await openApp(page, '/', { at: WED, ticking: true })
  let calls = 0
  await page.route('**/api/state', (route) => { calls++; return route.continue() })
  await page.clock.fastForward(5 * 60_000) // five minutes pass
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForTimeout(500)
  expect(calls).toBe(0)
})

test.describe('how many server calls does each thing cost', () => {
  const watch = (page: import('@playwright/test').Page) => {
    const calls: string[] = []
    page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) calls.push(`${r.method()} ${u.pathname}`) })
    return { calls, count: (what: string) => calls.filter((c) => c === what).length, clear: () => { calls.length = 0 } }
  }

  test('opening the page: one state read, one AlgoTracker read, one LeetCode read, nothing else', async ({ page, api }) => {
    await api.onboard()
    const w = watch(page)
    await openApp(page, '/')
    await page.waitForTimeout(1500)
    expect(w.calls.sort()).toEqual(['GET /api/leetcode/contests', 'GET /api/leetcode/sync', 'GET /api/solved', 'GET /api/state'])
  })

  test('changing the theme costs no server call at all: it is a setting of this device', async ({ page, api }) => {
    await api.onboard()
    await openApp(page, '/')
    await page.waitForTimeout(500)
    const w = watch(page)
    for (const key of ['3', '2', '1', '4']) await page.keyboard.press(key)
    await page.waitForTimeout(2000)
    expect(w.calls).toEqual([])
  })

  test('ticking sends only the change (at most two requests for a quick burst) and never re-downloads the state', async ({ page, api }) => {
    await api.onboard()
    await openApp(page, '/weeks/1')
    await page.waitForTimeout(500)
    const w = watch(page)
    for (const id of [A, B]) await tickButton(page, id).click()
    await expect.poll(() => api.doneIds()).toEqual([A, B])
    await page.waitForTimeout(1500)
    expect(w.count('GET /api/state')).toBe(0)
    expect(w.count('POST /api/ops')).toBeLessThanOrEqual(2)
  })

  test('writing your plan for the week is one note: one request to save it, nothing read back', async ({ page, api }) => {
    await api.onboard()
    await api.activeOn('2027-01-10')
    await openApp(page, '/', { at: new Date('2027-01-11T04:30:00Z') }) // Monday of week 3
    await page.waitForTimeout(500)
    const w = watch(page)
    const box = page.getByTestId('week-start').locator('textarea')
    await box.fill('If it is 7 pm on Tuesday, then I open the Kafka task.')
    await box.blur()
    await expect.poll(async () => (await api.state()).notes.find((n) => n.refId === 'plan:w03')?.body).toContain('Kafka')
    await page.waitForTimeout(1000)
    expect(w.count('POST /api/ops')).toBe(1)
    expect(w.count('GET /api/state')).toBe(0)
    expect(w.count('GET /api/solved')).toBe(0)
  })
})
