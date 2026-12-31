export type Category =
  | 'Immigration'
  | 'Tax registration'
  | 'Employment'
  | 'Banking'
  | 'Healthcare'
  | 'Housing'
  | 'Family'
  | 'Annual compliance'

export const CATEGORIES: readonly Category[] = [
  'Immigration',
  'Tax registration',
  'Employment',
  'Banking',
  'Healthcare',
  'Housing',
  'Family',
  'Annual compliance',
]

export type Nationality = 'eu' | 'nonEu'
export type WorkType = 'employee' | 'founder' | 'other'

export interface Task {
  id: string
  category: Category
  title: string
  detail: string
  when: string
  /** Leave out to show the task to everyone. */
  nationality?: Nationality
  work?: WorkType[]
  withChildren?: true
  link?: { label: string; url: string }
}

const TAX_PORTAL = { label: 'Tax For All portal', url: 'https://taxforall.mof.gov.cy/' }
const GOV = { label: 'Government services on gov.cy', url: 'https://www.gov.cy/en/' }
const GESY = { label: 'GESY website', url: 'https://www.gesy.org.cy/' }

export const CHECKLIST: readonly Task[] = [
  {
    id: 'eu-meu1',
    category: 'Immigration',
    title: 'Apply for your registration certificate (MEU1)',
    detail:
      'EU citizens who stay longer than three months apply with form MEU1B. People often call the certificate the “yellow slip”. Bring your passport or ID, proof of work or income, and proof of address.',
    when: 'Within four months of arriving',
    nationality: 'eu',
    link: {
      label: 'MEU1 on gov.cy',
      url: 'https://www.gov.cy/mlsi-eurescy/documents/apply-for-a-registration-certificate-meu1/',
    },
  },
  {
    id: 'eu-family',
    category: 'Immigration',
    title: 'Apply for residence cards for non-EU family members (MEU2)',
    detail: 'Spouses, partners and children who are not EU citizens use a separate application.',
    when: 'Within four months of arriving',
    nationality: 'eu',
    link: GOV,
  },
  {
    id: 'non-eu-permit',
    category: 'Immigration',
    title: 'Confirm which residence and work permit you need',
    detail:
      'Most non-EU citizens need permission before they travel or start work. The route depends on your job, employer, company or means. Your employer usually files an employment application.',
    when: 'Before you travel',
    nationality: 'nonEu',
    link: GOV,
  },
  {
    id: 'non-eu-register',
    category: 'Immigration',
    title: 'Register and give biometrics after arrival',
    detail: 'Book the appointment early and carry your entry permit, passport, contract, health cover and proof of address.',
    when: 'As soon as you arrive. Check the deadline on your entry permit',
    nationality: 'nonEu',
    link: GOV,
  },
  {
    id: 'status-difference',
    category: 'Immigration',
    title: 'Keep immigration and tax residency separate',
    detail:
      'A residence permit does not make you a tax resident, and tax residency does not give you the right to live in Cyprus. You need to meet each set of rules on its own.',
    when: 'Before you plan your year',
  },
  {
    id: 'travel-log',
    category: 'Tax registration',
    title: 'Start a travel log',
    detail: 'Record each arrival and departure and keep boarding passes. The Tax Department can ask for proof of your days.',
    when: 'From day one',
  },
  {
    id: 'tic',
    category: 'Tax registration',
    title: 'Get a Tax Identification Code (TIC)',
    detail:
      'Register with the Tax Department through Tax For All. You need the TIC for payroll, tax returns and most deductions.',
    when: 'In your first weeks',
    link: TAX_PORTAL,
  },
  {
    id: 'tax-residency-cert',
    category: 'Tax registration',
    title: 'Request a tax residency certificate if you need one',
    detail: 'Foreign tax offices and banks may ask for it. The questionnaire depends on whether you use the 183-day or 60-day rule.',
    when: 'Once you meet the conditions',
    link: TAX_PORTAL,
  },
  {
    id: 'non-dom',
    category: 'Tax registration',
    title: 'Declare your non-domiciled status',
    detail:
      'If your domicile of origin is outside Cyprus, file the non-domicile declaration with the Tax Department. Without it, banks and companies may withhold the Special Defence Contribution.',
    when: 'After you become tax resident, before your first dividend or interest payment',
    link: TAX_PORTAL,
  },
  {
    id: 'leave-old-country',
    category: 'Tax registration',
    title: 'Close your tax position in your previous country',
    detail: 'Ask about departure returns, exit taxes and split-year rules. Your old country decides when you stop being resident there.',
    when: 'Before you move',
  },
  {
    id: 'contract',
    category: 'Employment',
    title: 'Check your employment contract',
    detail: 'Confirm gross pay, a 13th salary, notice, provident fund and medical plan. Net pay depends on all of them.',
    when: 'Before you sign',
    work: ['employee'],
  },
  {
    id: 'social-insurance',
    category: 'Employment',
    title: 'Get your Social Insurance number',
    detail: 'Your employer registers you with the Social Insurance Services. Ask for your number and check your first payslip.',
    when: 'Before your first payday',
    work: ['employee', 'founder'],
    link: GOV,
  },
  {
    id: 'deductions-form',
    category: 'Employment',
    title: 'Give your employer the personal deductions form (T.F.59)',
    detail:
      'It tells payroll about children, rent or mortgage interest, insurance and new-arrival exemptions, so you pay the right tax each month.',
    when: 'With your first payroll, then every January',
    work: ['employee', 'founder'],
  },
  {
    id: 'exemption-evidence',
    category: 'Employment',
    title: 'Collect proof for a new-arrival exemption',
    detail:
      'Keep foreign tax residency certificates, old contracts and payslips, and your degree. You may need to show where you lived and worked for up to 15 years.',
    when: 'Before your first payroll',
    work: ['employee', 'founder'],
  },
  {
    id: 'company-setup',
    category: 'Employment',
    title: 'Register your company for tax and as an employer',
    detail: 'Incorporation is separate from registration for corporate tax, VAT, Social Insurance and GESY. Appoint an accountant and auditor.',
    when: 'Right after incorporation',
    work: ['founder'],
    link: { label: 'Business in Cyprus portal', url: 'https://www.businessincyprus.gov.cy/' },
  },
  {
    id: 'bank-account',
    category: 'Banking',
    title: 'Open a bank account',
    detail: 'Banks usually ask for ID, proof of address, your TIC and evidence of income. Checks on new clients can take weeks.',
    when: 'In your first month',
  },
  {
    id: 'bank-status',
    category: 'Banking',
    title: 'Tell your bank about your tax residency and domicile',
    detail: 'This affects what is withheld from interest. Give the bank your non-dom confirmation if you have one.',
    when: 'When you open the account',
  },
  {
    id: 'bank-company',
    category: 'Banking',
    title: 'Prepare documents for a company account',
    detail: 'Expect questions about shareholders, contracts, source of funds and where the business is really run.',
    when: 'Before incorporation',
    work: ['founder'],
  },
  {
    id: 'gesy-register',
    category: 'Healthcare',
    title: 'Register with GESY',
    detail: 'You contribute from your pay, but you must also enrol as a beneficiary to use the system.',
    when: 'After you have residence and Social Insurance records',
    link: GESY,
  },
  {
    id: 'personal-doctor',
    category: 'Healthcare',
    title: 'Choose a personal doctor',
    detail: 'Your personal doctor refers you to specialists. Adults and children have separate lists.',
    when: 'Right after GESY enrolment',
    link: GESY,
  },
  {
    id: 'private-cover',
    category: 'Healthcare',
    title: 'Arrange cover for the first months',
    detail: 'Private or travel insurance fills the gap before GESY starts, and some permits require it.',
    when: 'Before you travel',
  },
  {
    id: 'lease',
    category: 'Housing',
    title: 'Sign a written lease',
    detail: 'You need it for residence applications, for the 60-day rule and to claim the rent deduction.',
    when: 'Before your residence appointment',
  },
  {
    id: 'rent-electronic',
    category: 'Housing',
    title: 'Pay rent electronically',
    detail: 'The rent deduction depends on electronic payment. Keep bank confirmations with your lease.',
    when: 'From your first payment',
  },
  {
    id: 'utilities',
    category: 'Housing',
    title: 'Move utilities into your name',
    detail: 'Electricity, water and internet bills also serve as proof of address.',
    when: 'On moving in',
  },
  {
    id: 'schools',
    category: 'Family',
    title: 'Apply for school places',
    detail: 'Private schools often fill popular years early. Ask for the full fee schedule, including registration and extras.',
    when: 'Up to a year ahead',
    withChildren: true,
  },
  {
    id: 'family-documents',
    category: 'Family',
    title: 'Have family documents certified',
    detail: 'Marriage and birth certificates may need an apostille and an official translation.',
    when: 'Before you leave your current country',
  },
  {
    id: 'child-deduction',
    category: 'Family',
    title: 'Agree how you will claim child deductions',
    detail: 'Each parent claims separately, and both must consent to share tax information.',
    when: 'Before the first payroll',
    withChildren: true,
  },
  {
    id: 'personal-return',
    category: 'Annual compliance',
    title: 'File your personal tax return',
    detail: 'Residents aged 25 to 70 file even with no tax to pay. The return for 2026 is due by 31 July 2027.',
    when: '31 July each year',
    link: TAX_PORTAL,
  },
  {
    id: 'count-days',
    category: 'Annual compliance',
    title: 'Check your day count before the year ends',
    detail: 'Compare your days with the 60-day and 183-day rules while you can still change your plans.',
    when: 'October each year',
  },
  {
    id: 'company-returns',
    category: 'Annual compliance',
    title: 'Plan company accounts, audit and returns',
    detail: 'The company tax return for 2026 is due by 31 January 2028. Provisional tax is paid during the year itself.',
    when: 'Agree a calendar with your accountant each January',
    work: ['founder'],
  },
  {
    id: 'permit-renewal',
    category: 'Annual compliance',
    title: 'Renew your residence permit',
    detail: 'Temporary permits expire. Set a reminder a few months ahead, because appointments fill up.',
    when: 'Before the date on your permit',
    nationality: 'nonEu',
  },
]

export interface Profile {
  nationality: Nationality
  work: WorkType
  children: boolean
}

export function tasksFor(profile: Profile): Task[] {
  return CHECKLIST.filter(
    (task) =>
      (!task.nationality || task.nationality === profile.nationality) &&
      (!task.work || task.work.includes(profile.work)) &&
      (!task.withChildren || profile.children),
  )
}
