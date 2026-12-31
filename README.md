# Cyprwise 2

Tax, residency and relocation tools for Cyprus. The site is free to run on Cloudflare Pages. It can earn money in two ways: advisers pay for requests, and visitors can buy a relocation plan.

Both are **switched off** until you fill in your details, so you can publish the free site today.

## Your order of work

1. **Publish the free site** (10 minutes, below).
2. **Add your email** in `src/config/business.ts`. The page `/for-advisers` appears. Send it to advisers.
3. **Sign the first adviser.** Then turn on adviser requests.
4. **Turn on the plan** when Paddle has approved you.

Run `npm run ready` at any time. It lists what each feature still needs.

> Have a Cyprus accountant check the tax content before you promote the site. Ask the same person how your fees are taxed, and ask each firm whether its professional rules allow it to pay for client requests. Some professions restrict this.

## 1. Publish the free site

**Fast, without income features:** in [dash.cloudflare.com](https://dash.cloudflare.com), open **Workers & Pages**, create a **Pages** project and upload the contents of `dist/`.

**Recommended, and required for income features:** connect GitHub. Cloudflare does not run the `functions/` folder from a dashboard upload, and a project that starts with an upload cannot switch to GitHub later.

1. Create a GitHub repository and push this folder. `node_modules` and `dist` are ignored.
2. In Cloudflare, create a **Pages** project and connect the repository.
3. Use these settings:

| Setting | Value |
| --- | --- |
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Variable `NODE_VERSION` | `22` |
| Variable `VITE_SITE_URL` | your address, for example `https://cyprwise.com` |

4. Under **Custom domains**, add your domain. Use a real domain from the start, because links and the sitemap contain it.
5. Add the site to Google Search Console and submit `/sitemap.xml`.

## 2. Adviser requests

**In `src/config/business.ts`:** your email, your name or company, your address, and one entry under `advisers` for each firm you signed:

```ts
advisers: [
  {
    id: 'smith-tax',
    name: 'Smith Tax Ltd',
    licence: 'Licensed by …, number …',
    description: 'Tax returns and advice for companies and new residents.',
    url: 'https://smith.example',
    topics: ['company', 'personal'],
  },
],
```

**The database that keeps requests** (free D1):

```bash
npx wrangler login
npx wrangler d1 create cyprwise
npm run db:setup
```

In your Pages project, open **Settings**, then **Bindings**, and add a D1 database with the name `DB`. Deploy again.

**Automatic delivery to the adviser** (optional, recommended). Create an account at an email service called Resend, verify your domain, and add these under **Settings > Variables and Secrets**:

| Name | Value |
| --- | --- |
| `RESEND_API_KEY` (secret) | your key |
| `MAIL_FROM` | `Cyprwise <enquiries@your-domain>` |
| `ADVISER_EMAILS` (secret) | `{"smith-tax":"clients@smith.example"}` |

Without this, requests are only stored. Read them with `npm run enquiries` and forward them yourself.

**Every month:**

| Command | What it does |
| --- | --- |
| `npm run stats` | Requests per adviser, for your invoices, and button clicks per page |
| `npm run purge` | Erases requests older than 12 months, as the privacy page promises |

**Against spam:** the form has a hidden trap and refuses other websites. If spam still arrives, add a rate limiting rule for `/api/enquiry` in Cloudflare.

Before you list a firm, check its licence yourself and sign a short agreement on price, use of personal data and reply time.

## 3. Relocation plan

1. Open a Paddle account and confirm that Paddle accepts your business and country.
2. Create a one-time product and price. Use the same price as `plan.price`.
3. Add your site as an approved domain and set the default payment link to `https://your-domain/checkout`.
4. Run `npm run keys`. Put the public key in `business.ts` and keep the private one for step 6.
5. Put the client-side token and the price ID in `business.ts`.
6. Add these under **Settings > Variables and Secrets**:

| Name | Value |
| --- | --- |
| `PADDLE_API_KEY` (secret) | a server key that can read transactions |
| `PADDLE_PRICE_ID` | the same `pri_…` as above |
| `PLAN_SIGNING_KEY` (secret) | the private key from step 4 |
| `PADDLE_ENV` | `sandbox` while you test. Remove it when you go live |

**Test one purchase in Paddle's sandbox before you go live.** The payment check is tested against simulated Paddle answers only, and the security policy for `/checkout` in `public/_headers` was written from Paddle's documentation. If the payment window stays empty, the browser console names the address to add there.

A buyer gets a personal link that opens the plan on any device. If someone loses it, find the transaction number in Paddle and send them to `/checkout`.

The plan is unlocked in the browser. A skilled developer could bypass it. That is the price of never receiving anyone's figures.

## 4. Rule change emails (optional)

Create a sign-up page at any newsletter service and paste its link in `newsletterUrl`. A link appears in the footer.

## Work on the site

Node.js 22.18 or newer.

```bash
npm install
npm run dev           # development
npm run build         # writes dist/
npm run preview       # serves dist/ and the functions, at http://localhost:4173
npm run build:sample  # the site with sample advisers and the plan switched on
npm test              # calculations, functions and plan
npm run check         # everything, including browser tests on four screen sizes
```

Browser tests need `npx playwright install chromium` once, or `CHROME_PATH` for a browser you already have. On Windows, run `build:sample` and `check` in Git Bash or WSL.

| Path | What it holds |
| --- | --- |
| `src/config/business.ts` | **Everything about income** |
| `src/data/taxParameters.ts` | Every number used in a calculation |
| `src/data/taxRules.ts`, `sources.ts` | The rule register and its sources |
| `src/data/costOfLiving.ts` | Rent and spending, with source and limits |
| `src/data/examples.ts` | Worked examples. Add an amount to get a new page |
| `src/data/deadlines.ts` | Dates for the checklist, the plan and the calendar file |
| `src/features/*/engine.ts` | Calculations without interface code |
| `functions/` | Adviser requests, click counts and the payment check |
| `public/_headers` | Security policy for each page |

## Yearly update

1. Check new rates and ceilings, starting with official sources.
2. Change `taxParameters.ts` and `LAST_VERIFIED`. For a new year, extend `TaxYear`, `TAX_YEARS` and `TAX_PARAMETERS`, the year buttons in the tools, and `YEAR` in `ExamplePage.tsx`.
3. Update `taxRules.ts`, `sources.ts` and `guides.ts`. Set each status honestly.
4. Run `npm run check`. Work out new amounts by hand before you change a test.

## Known limits (31 December 2026)

- Tax rules were not compared line by line with the Greek text in the Official Gazette. KPMG, PwC, EY and published excerpts were used.
- Employer rates are for 2026. No announced change for 2027 was found, so they are used for both years.
- The €1,000 energy deduction is marked "Needs checking", because KPMG and PwC describe it differently.
- The one-fifth limit on contributions is measured after a new-arrival exemption. That is an interpretation.
- Our sources do not settle how the €55,000 test works in a part year.
- Rents are average asking prices from Bazaraki for January to August 2026. Ask Bazaraki for permission if you want to use more than these headline figures. The earlier Numbeo figures were removed, because Numbeo asks for a paid licence for commercial use.
- Spending comes from the official 2023 survey, without later price rises. The split for one person and for couples is our estimate.
- The terms and privacy pages are drafts. Have a lawyer read them before you take money.

## Security and privacy

Calculator pages carry a policy that blocks network requests by script and blocks forms. Only `/adviser` may send a form, and only `/checkout` may load Paddle. Links to and from those two pages always load a fresh page, so a loose policy never carries over to a calculator.

Lighthouse cannot read `robots.txt` from inside a page with this policy, so it reports a lower SEO score. Search engines are not affected.

## Licences

Plus Jakarta Sans: SIL Open Font License (`src/assets/fonts/LICENSE.txt`). Icons: Lucide (ISC).
