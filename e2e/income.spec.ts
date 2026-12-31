import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { signPlan } from '../functions/_lib/planKey'
import { TEST_PRIVATE_KEY } from './testKeys'

// Needs the sample build: npm run test:income
test.skip(!process.env['DEMO'])

const open = async (page: Page, path: string) => {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}

for (const path of ['/', '/adviser', '/plan', '/checkout', '/for-advisers', '/terms', '/request-sent', '/privacy', '/about', '/non-dom-founder']) {
  test(`${path} with income features fits, is accessible and logs no errors`, async ({ page }) => {
    const problems: string[] = []
    page.on('console', (message) => ['error', 'warning'].includes(message.type()) && problems.push(message.text()))
    page.on('pageerror', (error) => problems.push(error.message))
    await open(page, path)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
    expect(scan.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([])
    expect(problems).toEqual([])
  })
}

test('a request goes from a result to the database with only the ticked figures', async ({ page, request }, info) => {
  const email = `maria-${info.project.name}@example.com`
  await open(page, '/non-dom-founder')
  await page.getByLabel('Company profit before tax', { exact: true }).fill('200000')
  await page.getByLabel('Company profit before tax', { exact: true }).blur()
  await page.getByRole('main').getByRole('link', { name: 'Ask an adviser' }).click()
  await expect(page).toHaveURL(/\/adviser\?from=founder$/)
  await expect(page.getByRole('radio', { name: 'Company and dividends' })).toBeChecked()

  await page.getByLabel('Your name').fill('Maria Example')
  await page.getByLabel('Your email').fill(email)
  await page.getByLabel('What do you want to know?').fill('How do I pay myself?')
  await page.getByLabel(/I agree that Cyprwise passes/).check()
  await page.getByRole('button', { name: 'Send my request' }).click()
  await expect(page.getByText('Tick at least one adviser.')).toBeVisible()

  await page.getByRole('checkbox', { name: /Sample Tax Firm/ }).check()
  const profit = page.getByRole('checkbox', { name: 'Company profit: €200,000 a year' })
  await expect(profit).not.toBeChecked()
  await profit.check()
  await page.getByRole('button', { name: 'Send my request' }).click()
  await expect(page).toHaveURL(/\/request-sent\?ref=[A-F0-9]{8}$/)
  await expect(page.getByText(/Your reference is/)).toBeVisible()

  const stored = await (await request.get('/__test/enquiries')).json()
  const row = stored.enquiries.find((entry: { email: string }) => entry.email === email)
  expect(row).toMatchObject({ adviser: 'sample-tax', source: 'founder', figures: 'Company profit: €200,000 a year' })
  expect(stored.clicks.some((entry: { target: string; source: string }) => entry.target === 'adviser' && entry.source === 'founder')).toBe(true)
})

test('going back to a calculator brings back the strict policy', async ({ page }) => {
  await open(page, '/adviser')
  await page.getByRole('contentinfo').getByRole('link', { name: 'Net salary' }).click()
  await expect(page).toHaveURL(/\/salary-optimizer$/)
  await page.waitForLoadState('networkidle')
  const directive = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        document.addEventListener('securitypolicyviolation', (event) => resolve(event.effectiveDirective))
        window.setTimeout(() => resolve('not blocked'), 3_000)
        const form = document.createElement('form')
        form.method = 'post'
        form.action = '/api/enquiry'
        document.body.append(form)
        form.submit()
      }),
  )
  expect(directive).toBe('form-action')
})

test('the plan shows a free part, and opens in full only with a real key', async ({ page }) => {
  await open(page, '/plan')
  await expect(page.getByText('A few answers to go')).toBeVisible()
  await page.getByLabel('When do you move?').fill('2027-03-01')
  await expect(page.getByRole('heading', { name: 'What you could keep, 2027' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The rest of your plan' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Your dates' })).toHaveCount(0)

  await open(page, '/')
  await open(page, '/plan#key=bWFkZS11cA.bWFkZS11cA')
  await expect(page.getByText('This link does not open a plan.')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'The rest of your plan' })).toBeVisible()

  await open(page, '/')
  await open(page, `/plan#key=${await signPlan('txn_test', TEST_PRIVATE_KEY)}`)
  await expect(page.getByRole('heading', { name: 'Your dates' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Questions to ask your adviser' })).toBeVisible()
  await open(page, '/plan')
  await expect(page.getByRole('heading', { name: 'Your dates' })).toBeVisible()
})

test('an unknown order number gets a clear answer', async ({ page }) => {
  await open(page, '/api/unlock?order=nonsense')
  await expect(page).toHaveURL(/\/checkout\?status=unknown/)
  await expect(page.getByText(/could not find a paid plan/)).toBeVisible()
})
