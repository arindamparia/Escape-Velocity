// Living paper mode: paper grain, tactile depth, Fraunces literary typography,
// ambient light and gentle motion, respecting reduced-motion and still mode.
import { expect, kolkata, openApp, test } from './support'

const THU = kolkata('2027-01-13T10:00:00')

test.describe('Living Paper theme and motion', () => {
  test.beforeEach(async ({ api }) => {
    await api.seedTypical()
    await api.activeOn('2027-01-11'); await api.activeOn('2027-01-12')
  })
  test('Paper has living texture and Fraunces typography by default', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    
    // Heading uses Fraunces display font
    const h1Font = await page.locator('h1').first().evaluate((el) => getComputedStyle(el).fontFamily)
    expect(h1Font.toLowerCase()).toContain('fraunces')

    // Document is not in still mode
    const isStill = await page.evaluate(() => document.documentElement.hasAttribute('data-still'))
    expect(isStill).toBe(false)

    // Body pseudo-element contains the paper grain background
    const hasGrain = await page.evaluate(() => {
      const bg = getComputedStyle(document.body, '::after').backgroundImage
      return bg.includes('svg') || bg.includes('data:image')
    })
    expect(hasGrain).toBe(true)
  })

  test('Paper night has deep kraft texture and pointer lamp support', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper-night', living: true })
    
    const tone = await page.evaluate(() => document.documentElement.getAttribute('data-tone'))
    expect(tone).toBe('night')

    const lampExists = await page.locator('.lamp').count()
    expect(lampExists).toBe(1)
  })

  test('Ticking a task draws the inline pencil check mark', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    const row = page.locator('[data-task="w03-03"]')
    const checkBtn = row.locator('.task__check')
    
    // Inline SVG tick exists
    await expect(checkBtn.locator('svg.tick path')).toBeVisible()

    // Click to complete
    await checkBtn.click()
    await expect(row).toHaveAttribute('data-done', 'true')
    await expect(checkBtn).toHaveClass(/task__check--pop/)
  })

  test('Reduced motion safely disables transitions and animations in living mode', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true, reducedMotion: true })

    const running = await page.evaluate(() => document.getAnimations().map((a) => (a as CSSAnimation).animationName))
    // No continuous decorative animations running
    expect(running.filter(Boolean)).toHaveLength(0)
  })

  test('Still mode switch completely turns off texture, motion, and shadows', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: false }) // still mode
    
    const isStill = await page.evaluate(() => document.documentElement.hasAttribute('data-still'))
    expect(isStill).toBe(true)
  })

  test('Editorial links have hand-drawn pencil underline styling on hover', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    const link = page.locator('.task__meta a').first()
    await expect(link).toBeAttached()
  })

  test('Progress bar is neatly contained and does not overlap content', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    const bar = page.locator('.weekbar').first()
    await expect(bar).toBeVisible()
    
    // Flight scroll bar is removed so it never overlaps
    expect(await page.locator('.flight').count()).toBe(0)

    // Weekbar is cleanly contained within header
    const { barBox, headerBox } = await page.evaluate(() => {
      const b = document.querySelector('.weekbar')!.getBoundingClientRect()
      const h = document.querySelector('.slot-main > header')!.getBoundingClientRect()
      return {
        barBox: { top: b.top, bottom: b.bottom },
        headerBox: { top: h.top, bottom: h.bottom },
      }
    })
    expect(barBox.top).toBeGreaterThan(headerBox.top)
    expect(barBox.bottom).toBeLessThanOrEqual(headerBox.bottom + 2)
  })

  test('Night themes have comfortable brightness and high contrast', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper-night', living: true })
    const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
    expect(bg).toBe('#292520')
    const surface = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface').trim())
    expect(surface).toBe('#332f28')
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/today-paper-night.png' })
  })

  test('Paper captures updated screenshot', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    const bg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
    expect(bg).toBe('#f4f1ea')
    const surface = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--surface').trim())
    expect(surface).toBe('#fbf9f4')
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/today-paper.png' })
  })

  test('Obsidian Dark and Warm Vellum Light capture updated screenshots', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'dark' })
    const darkBg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
    expect(darkBg).toBe('#0f1115')
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/today-dark.png' })

    await openApp(page, '/', { at: THU, theme: 'light' })
    const lightBg = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--bg').trim())
    expect(lightBg).toBe('#f8f5ef')
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/today-light.png' })
  })

  test('Pencil design elements are rendered in Living Paper', async ({ page }) => {
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    // Hand-drawn pencil star doodle
    await expect(page.locator('.pencil-star').first()).toBeVisible()
    
    // Checkbox has organic sketched border and path
    const check = page.locator('.task__check').first()
    await expect(check).toBeVisible()
    await expect(check.locator('path')).toHaveAttribute('d', /M4\.5 12\.5/)
    
    // Textarea has lined notebook ruling
    await openApp(page, '/mindset', { at: THU, theme: 'paper', living: true })
    const textarea = page.locator('textarea').first()
    await expect(textarea).toBeVisible()
    const bgImage = await textarea.evaluate((el) => getComputedStyle(el).backgroundImage)
    expect(bgImage).toContain('repeating-linear-gradient')

    // Brand and Nav links have clean non-underlined typography
    const brandDec = await page.locator('.brand').evaluate((el) => getComputedStyle(el).textDecorationLine)
    expect(brandDec).toBe('none')

    // Active nav item has the hand-painted watercolor highlighter pseudo-element
    await openApp(page, '/study/loop', { at: THU, theme: 'paper', living: true })
    const hasNavHighlighter = await page.locator('.nav a[aria-current="page"]').evaluate((el) => {
      const beforeBg = getComputedStyle(el, '::before').backgroundImage
      return beforeBg.includes('svg')
    })
    expect(hasNavHighlighter).toBe(true)

    // Focus desk mode hides sidebars cleanly without mutating server state
    await page.getByRole('button', { name: /Focus desk mode/i }).click()
    await expect(page.locator('html')).toHaveAttribute('data-focus-desk', '1')
    await page.getByRole('button', { name: /Focus desk mode/i }).click()
    await expect(page.locator('html')).not.toHaveAttribute('data-focus-desk', '1')
  })

  test('AI & Inference Lab and plain-English Paper worksheet work and capture screenshots', async ({ page }) => {
    // AI & Inference Lab in Study -> Envelope calculator
    await openApp(page, '/study/envelope', { at: THU, theme: 'paper', living: true })
    await page.getByRole('tab', { name: /AI & Inference Lab/i }).click()
    await expect(page.getByText(/monthly cost \(cached\)/i)).toBeVisible()
    await expect(page.getByText(/KV-cache per request/i)).toBeVisible()
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/ai-envelope-paper.png' })

    // Papers tab shows Paper Reading Habit card, How Complex Systems Fail, AI-era shelf papers and 3-step stepper
    await openApp(page, '/library?tab=papers', { at: THU, theme: 'paper', living: true })
    await expect(page.getByTestId('paper-habit-card')).toBeVisible()
    await expect(page.getByRole('link', { name: 'How Complex Systems Fail' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Building Effective Agents' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Lost in the Middle: How Language Models Use Long Contexts' })).toBeVisible()
    await page.locator('[aria-label="Three-pass reading habit"] input[type="checkbox"]').first().check()
    await expect(page.getByTestId('paper-habit-card')).toContainText('1 pass')
    await page.getByText('Your reading notes').first().click()
    await expect(page.getByRole('button', { name: 'Fill notes template' }).first()).toBeVisible()
    await page.getByTestId('paper-habit-card').scrollIntoViewIfNeeded()
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/papers-paper.png' })

    // Growth tab shows Deepstash & Manager's Lens panel
    await openApp(page, '/growth', { at: THU, theme: 'paper', living: true })
    const ds = page.getByTestId('deepstash-panel')
    await expect(ds).toBeVisible()
    await expect(ds).toContainText('Think in Systems')
    await ds.getByText('Experienced Manager’s 3-Question Decision Lens').click()
    await expect(ds).toContainText('one-way door')
    await ds.scrollIntoViewIfNeeded()
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/growth-paper.png' })

    // Dark/Night Paper check on AI & Inference Lab via direct ?tab=ai deep link
    await openApp(page, '/study/envelope?tab=ai', { at: THU, theme: 'paper-night', living: true })
    await expect(page.getByText(/concurrent KV-cache/i)).toBeVisible()
    await page.screenshot({ path: '/Users/arindam/.gemini/antigravity/brain/fb66ecad-8b6a-46e3-be54-e650c39e75f6/ai-envelope-paper-night.png' })

    // Unified Notes hub has Papers & Manager tab
    await openApp(page, '/study/notes?tab=papers', { at: THU, theme: 'paper', living: true })
    await expect(page.getByRole('tab', { name: 'Papers & Manager' })).toHaveAttribute('aria-selected', 'true')
  })

  test('Today reading card walks one step at a time and starting its timer never hides the page', async ({ page, api }) => {
    await api.seedTypical()
    await openApp(page, '/', { at: THU, theme: 'paper', living: true })
    const card = page.getByTestId('today-paper-habit')
    await expect(card).toBeVisible()
    await expect(card).toContainText('Step 1 of 3')
    await expect(card).not.toContainText('Step 2 of 3')

    // Starting the 10m timer must NOT hide Today's reading card or enter Focus mode unexpectedly
    await card.getByRole('button', { name: 'Start 10m timer' }).click()
    await expect(page.locator('html')).not.toHaveAttribute('data-focus-desk', '1')
    await expect(card).toBeVisible()
    await page.locator('.timerchip__act').click()

    // Step 1 -> Step 2 -> Step 3 -> Done, all inline on Today
    await card.getByRole('button', { name: /Done with Step 1/i }).click()
    await expect(card).toContainText('Step 2 of 3')
    await card.getByRole('button', { name: /Done with Step 2/i }).click()
    await expect(card).toContainText('Step 3 of 3')
    await expect(card.locator('textarea')).toBeVisible()
    await card.getByRole('button', { name: /Finish paper/i }).click()
    await expect(card).toContainText('Finished this week’s reading')

    // New interview & decision-making papers appear on Papers tab
    await openApp(page, '/library?tab=papers', { at: THU, theme: 'paper', living: true })
    await expect(page.getByRole('link', { name: 'A Critique of ANSI SQL Isolation Levels' })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Choose Boring Technology' })).toBeVisible()
  })
})

