export interface Guide {
  slug: string
  title: string
  description: string
  /** The short answer, shown first. */
  answer: string
  sections: { heading: string; paragraphs?: string[]; points?: string[] }[]
  faqs: { question: string; answer: string }[]
  /** Ids from the rule register. Their sources are listed under the guide. */
  rules: string[]
  tool: { path: string; label: string }
}

export const GUIDES: readonly Guide[] = [
  {
    slug: 'cyprus-income-tax',
    title: 'Cyprus income tax in 2026 and 2027',
    description: 'The income tax bands, what comes off your pay, and the deductions introduced by the 2026 reform.',
    answer:
      'The first €22,000 of taxable income is tax free. Above that, rates rise from 20% to 35%, and the top rate starts at €72,000. Social Insurance and GESY come off your gross pay as well.',
    sections: [
      {
        heading: 'How the bands work',
        paragraphs: [
          'Each rate applies only to the slice of income inside its band. Earning one euro more never lowers your take-home pay because of the bands.',
        ],
        points: [
          'Up to €22,000: 0%',
          '€22,001 to €32,000: 20%',
          '€32,001 to €42,000: 25%',
          '€42,001 to €72,000: 30%',
          'Above €72,000: 35%',
        ],
      },
      {
        heading: 'What comes off before income tax',
        paragraphs: [
          'Employees pay 8.8% Social Insurance up to a yearly ceiling, which is €68,904 in 2026 and €73,008 in 2027. GESY takes 2.65% of income up to €180,000.',
          'Both payments reduce your taxable income. Together with pension, medical fund and life insurance payments, they can reduce it by one fifth at most.',
        ],
      },
      {
        heading: 'Deductions for families and homes',
        paragraphs: [
          'Since 2026, parents can deduct an amount for each dependent child. People who rent or pay a mortgage on their main home can deduct up to €2,000 each. These deductions stop when gross family income passes a limit.',
        ],
        points: [
          'Single person: €40,000',
          'Family with up to two children: €100,000',
          'Family with three or four children: €150,000',
          'Family with five or more children: €200,000',
        ],
      },
    ],
    faqs: [
      {
        question: 'Are the bands different in 2027?',
        answer:
          'We found no enacted change for 2027 when we last checked. The Social Insurance ceiling does rise, so pay above €68,904 has slightly higher deductions.',
      },
      {
        question: 'Do I have to file a return if my employer deducts tax?',
        answer:
          'Usually yes. Tax residents aged 25 to 70 file a return even when no tax is due. The return for 2026 is due by 31 July 2027.',
      },
    ],
    rules: ['pit-bands', 'si-rate', 'si-ceiling-2026', 'si-ceiling-2027', 'gesy', 'family-children', 'family-income-limits', 'housing', 'contributions-cap', 'filing'],
    tool: { path: '/salary-optimizer', label: 'Calculate your net salary' },
  },
  {
    slug: 'cyprus-non-dom',
    title: 'Cyprus non-dom status explained',
    description: 'Who counts as non-domiciled, which taxes it removes, which it does not, and when it ends.',
    answer:
      'A Cyprus tax resident without a Cyprus domicile does not pay the Special Defence Contribution on dividends and interest. The 2.65% GESY contribution still applies.',
    sections: [
      {
        heading: 'Residence and domicile are different things',
        paragraphs: [
          'Tax residence depends mostly on where you spend your days. Domicile is a legal idea about where your permanent home and roots are. Most people receive a domicile of origin at birth, usually from their father.',
          'You can be tax resident in Cyprus and domiciled elsewhere. That combination is what people call non-dom.',
        ],
      },
      {
        heading: 'What it changes',
        points: [
          'Dividends: 0% Special Defence Contribution instead of 5%, or instead of 17% on profits earned before 2026',
          'Bank interest: 0% instead of 17%',
          'Government bond interest: 0% instead of 3%',
          'GESY: no change. You pay 2.65% on this income, up to the €180,000 yearly cap',
          'Salary and rent: no change. Normal income tax applies',
        ],
      },
      {
        heading: 'When it ends',
        paragraphs: [
          'You are treated as domiciled once you have been tax resident for 17 of the previous 20 tax years. Since 2026, people with a foreign domicile of origin can extend the status for five years at a time, twice at most, for €250,000 per period.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is non-dom status automatic?',
        answer: 'The status follows from the facts, but you declare it to the Tax Department so that companies and banks do not withhold the contribution.',
      },
      {
        question: 'Is non-dom still worth it now that the dividend rate is 5%?',
        answer:
          'The gap on dividends from new profits is smaller than it was. It is still wide for bank interest and for dividends from profits earned before 2026.',
      },
    ],
    rules: ['non-dom', 'sdc-dividends', 'sdc-interest', 'gesy', 'deemed-distribution'],
    tool: { path: '/non-dom-founder', label: 'Compare non-dom and domiciled' },
  },
  {
    slug: 'cyprus-60-day-rule',
    title: 'The Cyprus 60-day tax residency rule',
    description: 'The four conditions of the 60-day rule and what changed in 2026.',
    answer:
      'You can be a Cyprus tax resident with 60 days in the country if you also have work or a company office here, keep a permanent home here, and spend no more than 183 days in any other single country.',
    sections: [
      {
        heading: 'All four conditions, in the same year',
        points: [
          'At least 60 days in Cyprus',
          'No more than 183 days in any other single country',
          'A business, a job or a company office in Cyprus at some point in the year',
          'A permanent home in Cyprus that you own or rent',
        ],
        paragraphs: ['If the business, job or office ends during the year, you cannot use this rule for that year.'],
      },
      {
        heading: 'What changed in 2026',
        paragraphs: [
          'Until 2025, the rule was closed to anyone who was also tax resident in another country. That condition was removed from 1 January 2026.',
          'This does not switch off the other country’s rules. If two countries treat you as resident, the tax treaty between them usually decides which one comes first. Get advice before you rely on the 60-day rule in that situation.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Do the 60 days have to be consecutive?',
        answer: 'No. The total for the calendar year counts.',
      },
      {
        question: 'Does a holiday rental count as a permanent home?',
        answer: 'Probably not. The law asks for a permanent home, so a short stay in a hotel or holiday let is weak evidence. A long lease is much stronger.',
      },
    ],
    rules: ['residency-60', 'day-counting'],
    tool: { path: '/residency-counter', label: 'Count your days' },
  },
  {
    slug: 'cyprus-183-day-rule',
    title: 'The Cyprus 183-day tax residency rule',
    description: 'How the 183-day rule works and how arrival and departure days are counted.',
    answer:
      'If you spend more than 183 days in Cyprus in a calendar year, you are a tax resident for that year. In practice you need 184 days. No other condition applies.',
    sections: [
      {
        heading: 'How days are counted',
        points: [
          'The day you arrive counts as a day in Cyprus',
          'The day you leave counts as a day outside Cyprus',
          'Arriving and leaving on the same day counts as one day in Cyprus',
          'Leaving and returning on the same day counts as one day outside Cyprus',
        ],
      },
      {
        heading: 'The tax year is the calendar year',
        paragraphs: [
          'Days from 1 January to 31 December count together. A stay over New Year is split between two tax years, so someone who arrives in September cannot meet this rule until the next year.',
        ],
      },
      {
        heading: 'What residence means',
        paragraphs: [
          'Tax residents are taxed in Cyprus on worldwide income, with exemptions and treaty relief. Residence for tax says nothing about your right to live in Cyprus, which depends on immigration rules.',
        ],
      },
    ],
    faqs: [
      { question: 'Is exactly 183 days enough?', answer: 'No. The law says more than 183 days, so the first total that works is 184.' },
      {
        question: 'What proof should I keep?',
        answer: 'Keep a travel log with boarding passes, your lease, utility bills and card payments made in Cyprus.',
      },
    ],
    rules: ['residency-183', 'day-counting'],
    tool: { path: '/residency-counter', label: 'Count your days' },
  },
  {
    slug: 'expat-tax-exemptions',
    title: 'Tax exemptions for new arrivals',
    description: 'The 50%, 25% and 20% income tax exemptions for people who start work in Cyprus, and who qualifies.',
    answer:
      'People who move to Cyprus for work may have 50%, 25% or 20% of their pay exempt from income tax. Pay is only one condition. Your history of residence and work decides whether you qualify.',
    sections: [
      {
        heading: '50% for higher salaries',
        paragraphs: [
          'Half of your pay is exempt for up to 17 tax years. You need pay above €55,000 a year, at least 15 consecutive years without Cyprus tax residency before you start, and no job in Cyprus in that time. You can change employer and keep it.',
        ],
      },
      {
        heading: '25% for people coming back',
        paragraphs: [
          'Known as Minds in Cyprus, this one is for former Cyprus tax residents who have been away for at least seven years. It exempts 25% of pay, up to €25,000 a year, for seven years. Pay must be above €30,000 and work must have started after 1 January 2025. You also need a record of full-time work abroad, which is shorter if you hold a degree.',
        ],
      },
      {
        heading: '20% for other new arrivals',
        paragraphs: [
          'The exemption is 20% of pay, up to €8,550 a year, for seven years. You need three years of work abroad for a non-Cypriot employer just before you start. It begins in the tax year after the one in which you start work.',
        ],
      },
      {
        heading: 'What an exemption does not change',
        paragraphs: ['Social Insurance and GESY are still charged on your full pay.'],
      },
    ],
    faqs: [
      {
        question: 'Can I use two exemptions together?',
        answer: 'The 20% and 50% exemptions cannot be combined. Our sources do not say whether the 25% exemption can be, so we never add them together.',
      },
      {
        question: 'What happens if my pay drops below €55,000?',
        answer: 'You lose the 50% exemption for that year. You can use it again in a later year when your pay is back above the threshold.',
      },
    ],
    rules: ['exemption-50', 'exemption-25', 'exemption-20', 'exemption-combination'],
    tool: { path: '/salary-optimizer', label: 'Check your eligibility' },
  },
  {
    slug: 'cyprus-corporate-tax',
    title: 'Cyprus corporate tax and dividends',
    description: 'The 15% corporate tax rate, how dividends are taxed, and what happens to profits from before 2026.',
    answer:
      'Cyprus companies pay 15% tax on profits from 2026, up from 12.5%. Shareholders who are resident and domiciled then pay 5% on dividends from those profits. Non-domiciled residents pay 0%.',
    sections: [
      {
        heading: 'Two steps from profit to pocket',
        paragraphs: [
          'The company pays corporate tax first. What remains can stay in the company or be paid out as a dividend. Dividends are exempt from personal income tax, but the Special Defence Contribution and GESY may apply.',
        ],
      },
      {
        heading: 'Older profits follow older rules',
        points: [
          'Dividends from profits earned before 2026 are taxed at 17% for resident and domiciled shareholders until the end of 2031',
          'Undistributed profits of 2024 and 2025 can still be treated as paid out two years later',
          'That deemed distribution no longer exists for profits from 2026',
        ],
      },
      {
        heading: 'What this site leaves out',
        paragraphs: [
          'Taxable profit is often different from accounting profit. Losses, interest limits, notional interest and the intellectual property regime all need an accountant.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Is a company registered in Cyprus automatically tax resident here?',
        answer: 'Under the 2026 rules, a company incorporated in Cyprus is tax resident unless a tax treaty says otherwise.',
      },
      {
        question: 'Should I take a salary or a dividend?',
        answer: 'For most owners a dividend leaves more cash, because a salary carries Social Insurance on both sides. A salary builds pension and benefit rights. Our salary or dividend tool shows the difference for your profit.',
      },
    ],
    rules: ['corporate-tax', 'sdc-dividends', 'deemed-distribution', 'gesy'],
    tool: { path: '/non-dom-founder', label: 'Run your company numbers' },
  },
  {
    slug: 'moving-to-cyprus',
    title: 'Moving to Cyprus: what to do first',
    description: 'The order that works for residence, tax registration, banking and healthcare after you arrive.',
    answer:
      'Sort out your right to stay first, then your address, tax number, Social Insurance, bank account and GESY. Each step usually needs a document from the one before it.',
    sections: [
      {
        heading: 'EU citizens',
        paragraphs: [
          'You can arrive and start work. If you stay longer than three months, apply for a registration certificate (MEU1) within four months of entering Cyprus.',
        ],
      },
      {
        heading: 'Non-EU citizens',
        paragraphs: [
          'Find the right permit before you travel. Employment, company, study and visitor permits have different conditions, and some do not allow work.',
        ],
      },
      {
        heading: 'Tax comes separately',
        paragraphs: [
          'A residence permit does not make you a tax resident. Register for a Tax Identification Code, track your days, and declare non-dom status if it applies to you.',
        ],
      },
    ],
    faqs: [
      {
        question: 'Can I open a bank account before I have a residence certificate?',
        answer: 'Sometimes. Each bank sets its own requirements, so ask for the document list before you travel.',
      },
      {
        question: 'Does paying GESY contributions register me for healthcare?',
        answer: 'No. You also enrol as a beneficiary and choose a personal doctor.',
      },
    ],
    rules: ['residency-183', 'residency-60', 'non-dom', 'filing'],
    tool: { path: '/relocation-checklist', label: 'Open your checklist' },
  },
  {
    slug: 'cyprus-cost-of-living',
    title: 'What it costs to live in Cyprus',
    description: 'Asking rents and everyday costs in Limassol, Nicosia, Larnaca and Paphos, with sources and their limits.',
    answer:
      'Rent makes the biggest difference. Between January and August 2026, the average apartment on Bazaraki was listed at about €1,716 a month in Limassol and €734 in Nicosia.',
    sections: [
      {
        heading: 'Asking rent by city',
        paragraphs: ['Average monthly asking rent on Bazaraki, January to August 2026, for homes of all sizes.'],
        points: [
          'Limassol: €1,716 for an apartment, €2,134 for a house',
          'Paphos: €1,131 for an apartment, €2,367 for a house',
          'Larnaca: €905 for an apartment, €1,672 for a house',
          'Nicosia: €734 for an apartment, €1,291 for a house',
        ],
      },
      {
        heading: 'Everything except rent',
        paragraphs: [
          'The official Household Budget Survey puts average spending at €44,548 a year for an urban household in 2023. Housing took 27.5% of all household spending, which leaves roughly €2,690 a month for everything else. Food took 14.5% and transport 11.6%.',
          'Smaller households spend less. Our tool scales the average for one person and for a couple, and labels that as our own estimate.',
        ],
      },
      {
        heading: 'How far to trust these numbers',
        paragraphs: [
          'Asking rents describe homes on the market, so sitting tenants often pay less. A studio costs less than the average and a large new apartment costs more. Check current listings before you agree a salary.',
        ],
      },
    ],
    faqs: [
      {
        question: 'How much is international school?',
        answer: 'Published tuition for 2026/27 runs from about €4,000 to more than €20,000 a year, depending on the school and the child’s age.',
      },
      {
        question: 'Are there official averages by city?',
        answer: 'We did not find official averages for each city. The spending survey separates urban and rural areas only, so every city uses the same figure for costs other than rent.',
      },
    ],
    rules: [],
    tool: { path: '/cost-of-living', label: 'Compare cities with your salary' },
  },
]

export const findGuide = (slug: string | undefined) => GUIDES.find((guide) => guide.slug === slug)
