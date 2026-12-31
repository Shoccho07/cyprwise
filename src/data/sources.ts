export type SourceKind = 'legislation' | 'government' | 'professional' | 'data' | 'press'

export interface Source {
  id: string
  title: string
  publisher: string
  url: string
  kind: SourceKind
  /** What we actually did with this source, stated plainly. */
  howRead: string
}

const list = [
  {
    id: 'cylaw-itl',
    title: 'Income Tax Law 118(I)/2002, consolidated text',
    publisher: 'CyLaw (Cyprus Bar Association)',
    url: 'https://www.cylaw.org/nomoi/enop/non-ind/2002_1_118/full.html',
    kind: 'legislation',
    howRead:
      'Read for the definitions of residence, day counting and the 20% exemption. The copy we read did not yet show the 2025 and 2026 amendments.',
  },
  {
    id: 'td-guide-2026',
    title: 'Tax reform guide for individuals (Greek)',
    publisher: 'Cyprus Tax Department',
    url: 'https://www.gov.cy/media/sites/29/2026/05/FAQs-110526.pdf',
    kind: 'government',
    howRead: 'Only published excerpts were read. The site refused our request for the full file.',
  },
  {
    id: 'td-59',
    title: 'Form T.F.59 for 2026, claim for personal deductions (Greek)',
    publisher: 'Cyprus Tax Department',
    url: 'https://www.gov.cy/media/sites/29/2026/01/%CE%A4%CE%A659_2026_%CE%95%CE%BB%CE%BB%CE%B7%CE%BD%CE%B9%CE%BA%CE%AC_.pdf',
    kind: 'government',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'td-rent',
    title: 'Income from rent (Greek)',
    publisher: 'Cyprus Tax Department',
    url: 'https://www.gov.cy/mof-tax/documents/eisodima-apo-enoikia/',
    kind: 'government',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'eures-meu1',
    title: 'Apply for a Registration Certificate (MEU1)',
    publisher: 'EURES Cyprus, Republic of Cyprus',
    url: 'https://www.gov.cy/mlsi-eurescy/documents/apply-for-a-registration-certificate-meu1/',
    kind: 'government',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'kpmg-reform',
    title: 'The Cyprus Tax Reform: analysis of the main provisions',
    publisher: 'KPMG Cyprus, February 2026',
    url: 'https://assets.kpmg.com/content/dam/kpmg/cy/pdf/2026/cyprus-tax-reform.pdf',
    kind: 'professional',
    howRead: 'Read for this project.',
  },
  {
    id: 'pwc-dtu',
    title: 'Direct Tax Update 1/2026: the Cyprus tax reform',
    publisher: 'PwC Cyprus, January 2026',
    url: 'https://www.pwc.com.cy/en/publications/direct-tax-updates-2026/dtu-n1-2026.pdf',
    kind: 'professional',
    howRead: 'Read for this project.',
  },
  {
    id: 'pwc-deductions',
    title: 'Cyprus: individual deductions',
    publisher: 'PwC Worldwide Tax Summaries, reviewed August 2026',
    url: 'https://taxsummaries.pwc.com/cyprus/individual/deductions',
    kind: 'professional',
    howRead: 'Read for this project.',
  },
  {
    id: 'pwc-other',
    title: 'Cyprus: other taxes on individuals',
    publisher: 'PwC Worldwide Tax Summaries, 2026',
    url: 'https://taxsummaries.pwc.com/cyprus/individual/other-taxes',
    kind: 'professional',
    howRead: 'Read for this project.',
  },
  {
    id: 'ey-reform',
    title: 'Cyprus enacts major tax reform legislation',
    publisher: 'EY Global Tax News, 7 January 2026',
    url: 'https://globaltaxnews.ey.com/news/2026-0140-cyprus-enacts-major-tax-reform-legislation',
    kind: 'professional',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'kpmg-50',
    title: 'Amending law on Article 8(23A), the 50% exemption',
    publisher: 'KPMG Cyprus',
    url: 'https://kpmg.com/cy/en/insights/tax-alerts/amending-law-on-article-8-23a.html',
    kind: 'professional',
    howRead: 'Read for this project.',
  },
  {
    id: 'kpmg-25',
    title: 'Income tax exemption for repatriation to Cyprus, Article 8(21B)',
    publisher: 'KPMG Cyprus, March 2026',
    url: 'https://kpmg.com/cy/en/insights/tax-alerts/income-tax-exemption-for-repatriation-to-cyprus.html',
    kind: 'professional',
    howRead: 'Read for this project.',
  },
  {
    id: 'deloitte-20',
    title: 'New exemptions for first employment, Articles 8(21A) and 8(23A)',
    publisher: 'Deloitte Cyprus, July 2022',
    url: 'https://www2.deloitte.com/content/dam/Deloitte/cy/Documents/tax/tax-alerts/CY_TaxAlerts_27_07_22_EN_NoExp.pdf',
    kind: 'professional',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'ccci-2027',
    title: 'Maximum insurable earnings from January 2027 (Greek)',
    publisher: 'Cyprus Chamber of Commerce and Industry',
    url: 'https://ccci.org.cy/maximum-amount-of-insurable-earnings-as-from-january-2027/',
    kind: 'professional',
    howRead: 'Published excerpts were read. It relays the Social Insurance Services notice.',
  },
  {
    id: 'andersen-2027',
    title: 'Increase in maximum insurable earnings from 1 January 2027',
    publisher: 'Andersen in Cyprus, December 2026',
    url: 'https://cy.andersen.com/news/cyprus-sic-update-increase-in-maximum-insurable-earnings-from-1-january-2027/',
    kind: 'professional',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'ucy-payroll',
    title: 'Deductions and contributions table from 1 January 2026',
    publisher: 'University of Cyprus, Human Resources',
    url: 'https://www.ucy.ac.cy/hr/wp-content/uploads/sites/253/2026/01/Deductions_Contributions_Table_1.1.26_Y0-Y6.pdf',
    kind: 'government',
    howRead: 'Published excerpts were read, for employer rates and ceilings.',
  },
  {
    id: 'andersen-2026',
    title: 'Social Insurance contributions for the year 2026',
    publisher: 'Andersen in Cyprus',
    url: 'https://cy.andersen.com/news/cyprus-news-cyprus-tax-reform-updates-effective-from-2026-2/',
    kind: 'professional',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'kpmg-si-2026',
    title: 'Amendment to the maximum amount of insurable earnings for 2026',
    publisher: 'KPMG Cyprus',
    url: 'https://kpmg.com/cy/en/home/insights/2026/1/amendment-to-the-maximum-amount-of-insurable-earnings-for-2026.html',
    kind: 'professional',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'bazaraki-rents',
    title: 'Average rental prices across Cyprus cities 2026',
    publisher: 'Bazaraki, 14 September 2026',
    url: 'https://blog.bazaraki.com/tpost/bazaraki-average-rental-prices-across-cyprus-en',
    kind: 'data',
    howRead: 'Read for this project. The figures are estimates from listings between January and August 2026.',
  },
  {
    id: 'cystat-hbs',
    title: 'Household Budget Survey 2023',
    publisher: 'Statistical Service of Cyprus, March 2025',
    url: 'https://pio.gov.cy/en/press-releases-article.html?id=47537',
    kind: 'government',
    howRead: 'Read for the average spending of urban households and the shares for housing, food and transport.',
  },
  {
    id: 'atlas-schools',
    title: 'Schools in Cyprus 2026/27: fees and admissions',
    publisher: 'Property Atlas Cyprus',
    url: 'https://propertyatlas.cy/en/insights/schools-in-cyprus',
    kind: 'data',
    howRead: 'Published excerpts were read.',
  },
  {
    id: 'smeu-schools',
    title: 'Private schools in Cyprus',
    publisher: 'School Match Europe',
    url: 'https://schoolmatcheurope.com/countries/cyprus/',
    kind: 'data',
    howRead: 'Published excerpts were read.',
  },
] as const satisfies readonly Source[]

export type SourceId = (typeof list)[number]['id']
export const SOURCES: readonly Source[] = list

export function getSource(id: SourceId): Source {
  return SOURCES.find((source) => source.id === id) as Source
}
