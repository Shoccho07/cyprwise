import { expect, test, type Page } from '@playwright/test'

const open = async (page: Page, path: string) => {
  await page.goto(path)
  await page.waitForLoadState('networkidle')
}
const choose = (page: Page, question: string | RegExp, answer: string) =>
  page.getByRole('group', { name: question }).getByText(answer, { exact: true }).click()
const result = (page: Page) => page.locator('#result')

test.describe('salary', () => {
  test('calculates, checks an exemption, remembers and resets', async ({ page }) => {
    await open(page, '/salary-optimizer')
    const pay = page.getByLabel('Gross pay for a full year', { exact: true })
    await choose(page, 'Tax year', '2026')
    await pay.fill('60000')
    await pay.blur()
    await expect(pay).toHaveValue('60,000')
    await expect(result(page)).toContainText('€3,774')
    await expect(result(page)).toContainText('€45,291 a year')

    await page.getByRole('switch', { name: 'I moved to Cyprus for work, or plan to' }).click()
    await expect(page.getByText('More answers needed').first()).toBeVisible()
    await page.getByLabel('First day of your job in Cyprus', { exact: true }).fill('2026-01-01')
    await choose(page, /How long were you not/, '15 or more, or never resident')
    await choose(page, /Did you work in Cyprus before/, 'Never')
    await expect(result(page)).toContainText('€52,730 a year')
    await expect(page.getByText('€7,439 more a year')).toBeVisible()
    await page.getByRole('button', { name: 'Show without the exemption' }).click()
    await expect(result(page)).toContainText('€45,291 a year')

    await page.reload()
    await page.waitForLoadState('networkidle')
    await expect(pay).toHaveValue('60,000')
    await expect(result(page)).toContainText('€45,291 a year')

    await page.getByRole('button', { name: 'Start over' }).click()
    await expect(pay).toHaveValue('48,000')
    await page.reload()
    await expect(pay).toHaveValue('48,000')
  })

  test('explains empty and invalid entries, and accepts very large ones', async ({ page }) => {
    await open(page, '/salary-optimizer')
    const pay = page.getByLabel('Gross pay for a full year', { exact: true })
    await pay.fill('')
    await pay.blur()
    await expect(page.getByText('Enter an amount, such as 45,000.')).toBeVisible()
    await expect(result(page)).toContainText('Enter your gross pay to see your result.')
    await pay.fill('abc')
    await pay.blur()
    await expect(page.getByText('Use numbers only, such as 45,000.')).toBeVisible()
    await expect(pay).toHaveAttribute('aria-invalid', 'true')
    await pay.fill('-5')
    await pay.blur()
    await expect(page.getByText('Enter €0 or more.')).toBeVisible()
    await pay.fill('10.000.000')
    await pay.blur()
    await expect(page.getByText('Enter €0 or more.')).toBeHidden()
    await expect(result(page)).toContainText('€10,000,000')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('answers can be changed with the keyboard', async ({ page }) => {
    await open(page, '/salary-optimizer')
    const slider = page.getByRole('slider')
    await slider.focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByLabel('Gross pay for a full year', { exact: true })).toHaveValue('48,500')
    await page.getByRole('radio', { name: '2027' }).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(page.getByRole('radio', { name: '2026' })).toBeChecked()
  })
})

test('founder: compares domicile, limits dividends and compares a country', async ({ page }) => {
  await open(page, '/non-dom-founder')
  await expect(result(page)).toContainText('€82,748')
  await expect(page.getByText('non-dom status is worth about €4,250 a year')).toBeVisible()
  await page.getByLabel('Years you were tax resident in Cyprus').fill('12')
  await expect(page.getByText(/From 2032 you reach 17 resident years/)).toBeVisible()
  await choose(page, /Where is your domicile/, 'Cyprus')
  await expect(result(page)).toContainText('€78,498')

  await page.getByRole('switch', { name: 'Pay out all profit as a dividend' }).click()
  await page.getByLabel('Dividend to pay out').fill('90000')
  await expect(page.getByText('That is more than the profit after tax. We use €85,000.')).toBeVisible()

  await page.getByRole('switch', { name: 'Add a comparison' }).click()
  await page.getByLabel('Country name').fill('Testland')
  await page.getByLabel('Corporate tax', { exact: true }).fill('25')
  await page.getByLabel('Tax on dividends', { exact: true }).fill('20')
  await expect(page.getByRole('table', { name: /Testland/ })).toContainText('€60,000')

  await choose(page, /Are you a Cyprus tax resident/, 'No')
  await expect(result(page)).toContainText('Company profit after Cyprus tax')
  await expect(result(page)).toContainText('€85,000')
})

test('residency: add, edit, overlap, delete and qualify', async ({ page }) => {
  await open(page, '/residency-counter')
  await choose(page, 'Tax year', '2026')
  await page.getByRole('button', { name: 'Add stay' }).click()
  await expect(page.getByText('Enter the day you arrived.')).toBeVisible()

  const add = async (from: string, to: string) => {
    await page.getByLabel('Arrived in Cyprus').fill(from)
    await page.getByLabel('Left Cyprus').fill(to)
    await page.getByRole('button', { name: 'Add stay' }).click()
  }
  await add('2026-03-10', '2026-03-01')
  await expect(page.getByText('The departure is before the arrival. Check both dates.')).toBeVisible()
  await add('2026-03-01', '2026-03-31')
  await add('2026-03-20', '2026-04-30')
  await expect(page.getByText(/Overlaps another stay, counted once/)).toHaveCount(2)
  await expect(result(page).locator('p').first()).toHaveText('60')

  await page.getByLabel('Most days you spend in any one other country').fill('100')
  await page.getByLabel('Your work in Cyprus', { exact: true }).selectOption('employment')
  await choose(page, /Did it end/, 'No')
  await choose(page, /permanent home/, 'Yes, I rent')
  await expect(result(page)).toContainText('under the 60-day rule')

  await page.getByRole('button', { name: /Edit stay 20 March/ }).click()
  await page.getByLabel('Left Cyprus').fill('2026-04-29')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(result(page)).toContainText('You do not appear to be a tax resident yet')
  await expect(page.getByText('You need 1 more day.')).toBeVisible()

  await page.getByRole('button', { name: /Delete stay 20 March/ }).click()
  await expect(result(page).locator('p').first()).toHaveText('30')

  await page.getByRole('switch', { name: 'No departure yet' }).click()
  await page.getByLabel('Arrived in Cyprus').fill('2026-07-01')
  await page.getByRole('button', { name: 'Add stay' }).click()
  await expect(result(page)).toContainText('under the 183-day rule')
})

test('cost of living uses the saved salary and own prices', async ({ page }) => {
  await open(page, '/salary-optimizer')
  await choose(page, 'Tax year', '2026')
  await page.getByLabel('Gross pay for a full year', { exact: true }).fill('60000')
  await open(page, '/cost-of-living')
  await expect(page.getByText('Your salary calculation gives €3,774 a month')).toBeVisible()
  await expect(result(page)).toContainText('Left each month in Limassol')
  await choose(page, 'City', 'Nicosia')
  await expect(result(page)).toContainText('€734')
  await page.getByText('Change the prices').click()
  await page.getByLabel('Rent a month').fill('5000')
  await expect(result(page)).toContainText('Short each month in Nicosia')
  await page.getByRole('button', { name: 'Use the estimates again' }).click()
  await expect(result(page)).toContainText('Left each month in Nicosia')
})

test('checklist: tick, undo, filter, adapt and remember', async ({ page }) => {
  await open(page, '/relocation-checklist')
  const task = page.getByRole('checkbox', { name: /registration certificate/ })
  await task.check()
  await expect(page.getByText(/^Done: Apply for your registration/)).toBeVisible()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(task).not.toBeChecked()
  await task.check()
  await page.reload()
  await expect(task).toBeChecked()
  await page.getByRole('button', { name: 'Banking', exact: true }).click()
  await expect(page.getByRole('heading', { level: 2, name: 'Immigration' })).toHaveCount(0)
  await page.getByRole('button', { name: 'All', exact: true }).click()
  await choose(page, 'Your citizenship', 'Non-EU')
  await expect(page.getByRole('checkbox', { name: 'Confirm which residence and work permit you need' })).toBeVisible()
  await expect(task).toHaveCount(0)
})

test('erasing saved answers clears every tool', async ({ page }) => {
  await open(page, '/salary-optimizer')
  await page.getByLabel('Gross pay for a full year', { exact: true }).fill('91000')
  await open(page, '/privacy')
  await page.getByRole('button', { name: 'Erase my saved answers' }).click()
  await expect(page.getByText('Your saved answers are erased.')).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).length)).toBe(0)
  await open(page, '/salary-optimizer')
  await expect(page.getByLabel('Gross pay for a full year', { exact: true })).toHaveValue('48,000')
})

test('calculator pages cannot send data by script or form', async ({ page }) => {
  await open(page, '/salary-optimizer')
  const blocked = await page.evaluate(() => fetch('/robots.txt').then(() => false, () => true))
  expect(blocked).toBe(true)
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

test('salary or dividend: compares, limits and remembers', async ({ page }) => {
  await open(page, '/salary-or-dividend')
  await expect(result(page)).toContainText('€122,456')
  await page.getByLabel('Yearly profit before paying yourself', { exact: true }).fill('20000')
  await expect(page.getByText(/The profit covers a salary of €17,331 at most/)).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Yearly profit before paying yourself', { exact: true })).toHaveValue('20,000')
  await choose(page, 'Your domicile', 'Domiciled')
  await expect(result(page)).toContainText('Tax and GESY on the dividend')
})

test('checklist turns a moving day into dates and a calendar file', async ({ page }) => {
  await open(page, '/relocation-checklist')
  await page.getByLabel('When do you move?').fill('2027-03-01')
  await expect(page.getByText('1 July 2027', { exact: true })).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Add to my calendar' }).click()
  expect((await download).suggestedFilename()).toBe('cyprus-deadlines.ics')
})

test('home: switches between company and job', async ({ page }) => {
  await open(page, '/')
  await expect(page.getByText('€124,121').first()).toBeVisible()
  await page.getByText('I have a job', { exact: true }).click()
  await expect(page.getByText('€3,774').first()).toBeVisible()
  await expect(page.getByRole('link', { name: 'Work out my salary' })).toBeVisible()
})

test('printing shows the report and hides the page', async ({ page }) => {
  await open(page, '/salary-optimizer')
  await page.evaluate(() => {
    window.print = () => document.body.setAttribute('data-printed', 'yes')
  })
  await page.getByRole('button', { name: 'Download / Print My Financial Summary' }).click()
  await expect(page.locator('body')).toHaveAttribute('data-printed', 'yes')
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('#root')).toBeHidden()
  const report = page.locator('#report')
  await expect(report).toBeVisible()
  for (const text of ['Your Cyprus salary summary', 'Tax year 2027', 'Your assumptions', 'Sources', 'not tax, legal or financial advice'])
    await expect(report).toContainText(text)
})
