import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const PATHS = [
  '/',
  '/salary-or-dividend',
  '/salary-optimizer',
  '/examples',
  '/examples/cyprus-salary-80000-after-tax',
  '/examples/cyprus-company-150000-profit',
  '/examples/cyprus-50-percent-exemption-55000-threshold',
  '/non-dom-founder',
  '/residency-counter',
  '/cost-of-living',
  '/relocation-checklist',
  '/guides',
  '/guides/cyprus-income-tax',
  '/guides/cyprus-cost-of-living',
  '/methodology',
  '/about',
  '/privacy',
]

function watch(page: Page) {
  const problems: string[] = []
  const requests: string[] = []
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(message.text())
  })
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('request', (request) => requests.push(`${request.method()} ${request.url()}`))
  return { problems, requests }
}

for (const path of PATHS) {
  test(`${path} loads cleanly, fits the screen and is accessible`, async ({ page, baseURL }) => {
    const { problems, requests } = watch(page)
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, 'page is wider than the screen').toBeLessThanOrEqual(0)

    // Opens every section, so hidden content is checked as well.
    await page.evaluate(() => document.querySelectorAll('details').forEach((node) => (node.open = true)))
    const opened = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(opened, 'opened sections are wider than the screen').toBeLessThanOrEqual(0)

    const scan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'])
      .analyze()
    expect(scan.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])

    expect(problems).toEqual([])
    for (const request of requests) expect(request.startsWith(`GET ${baseURL}/`)).toBe(true)
  })
}

test('each page has its own title, description and canonical link', async ({ request }) => {
  const seen = new Set<string>()
  for (const path of PATHS) {
    const html = await (await request.get(path)).text()
    const title = /<title>(.*?)<\/title>/.exec(html)?.[1] ?? ''
    expect(html).toContain('<meta name="description"')
    expect(html).toContain(`${path === '/' ? '/' : path}" />`)
    expect(seen.has(title), title).toBe(false)
    seen.add(title)
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) JSON.parse(json ?? '')
  }
})

test('FAQ data matches the visible questions and answers', async ({ page }) => {
  await page.goto('/guides/cyprus-non-dom')
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents()
  const faq = blocks.map((text) => JSON.parse(text)).find((data) => data['@type'] === 'FAQPage')
  for (const item of faq.mainEntity) {
    await expect(page.getByText(item.name, { exact: true })).toBeVisible()
    await expect(page.getByText(item.acceptedAnswer.text, { exact: true })).toBeVisible()
  }
})

test('income features stay hidden until they are set up', async ({ page }) => {
  test.skip(Boolean(process.env['DEMO']))
  for (const path of ['/adviser', '/plan', '/checkout', '/for-advisers', '/terms', '/request-sent']) {
    expect((await page.goto(path))?.status(), path).toBe(404)
  }
  await page.goto('/non-dom-founder')
  await expect(page.getByRole('link', { name: /adviser|relocation plan/i })).toHaveCount(0)
})

test('unknown addresses return 404 with a helpful page', async ({ page }) => {
  const response = await page.goto('/nothing-here')
  expect(response?.status()).toBe(404)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page does not exist')
})

test('short addresses redirect', async ({ page }) => {
  await page.goto('/salary')
  await expect(page).toHaveURL(/\/salary-optimizer$/)
})

test('navigation works and updates the title', async ({ page }, info) => {
  await page.goto('/')
  await page.waitForLoadState('networkidle')
  if (info.project.name !== 'desktop') await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Tax Residency' }).click()
  await expect(page).toHaveURL(/\/residency-counter$/)
  await expect(page).toHaveTitle(/day counter/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tax residency day counter')
})

test('keyboard users can skip to the content', async ({ page }) => {
  await page.goto('/salary-optimizer')
  await page.waitForLoadState('networkidle')
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('#main')).toBeFocused()
})
