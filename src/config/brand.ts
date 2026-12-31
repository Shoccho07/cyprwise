/** Change the name, tagline, domain or logo files here. Colours live in src/styles/index.css. */
export const BRAND = {
  name: 'Cyprwise',
  tagline: 'Make smarter financial decisions in Cyprus.',
  description:
    'See what you keep as a founder, employee or new resident of Cyprus. Free tax and relocation tools that show every rule and source.',
  /** Set VITE_SITE_URL when you build. Used for canonical links, the sitemap and sharing. */
  siteUrl: (import.meta.env.VITE_SITE_URL || 'https://cyprwise.workers.dev').replace(/\/+$/, ''),
  themeColor: '#0F4C81',
  assets: {
    logo: 'brand/cyprwise-logo.svg',
    logoOnDark: 'brand/cyprwise-logo-dark.svg',
    social: 'brand/cyprwise-social.png',
  },
} as const

export const PRIVACY_CLAIM = 'Your calculations stay in your browser. You need no account, and we never see what you type into a calculator.'

export const DISCLAIMER =
  'Cyprwise gives estimates for general information. It is not tax, legal or financial advice, and it is not connected to the Republic of Cyprus or the Tax Department. Rules change and personal facts matter, so confirm important decisions with a licensed adviser.'

/** Resolves a file in /public for any base path. */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`
