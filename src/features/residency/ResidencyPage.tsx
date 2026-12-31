import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import { CalculationSummary } from '../../components/cards/CalculationSummary'
import { ProgressBar, YearCalendar } from '../../components/charts/Charts'
import { ConditionItem, Notice, RulesUsed, uniqueSources } from '../../components/feedback/Feedback'
import { NextSteps } from '../../components/feedback/NextSteps'
import { NumberInput } from '../../components/forms/AmountInputs'
import { DateInput, EligibilityQuestion, SelectInput, ToggleInput } from '../../components/forms/ChoiceInputs'
import { FormSection } from '../../components/forms/FormSection'
import { formatDate } from '../../components/layout/Footer'
import { PrintButton, Report } from '../../components/layout/Report'
import { Block, ToolPage } from '../../components/layout/ToolPage'
import { RESIDENCY } from '../../data/taxParameters'
import { useSaved } from '../../hooks/useSaved'
import {
  assessResidency,
  countDays,
  validateStay,
  type ResidencyAssessment,
  type Stay,
  type StayError,
} from './engine'
import { RESIDENCY_DEFAULTS, RESIDENCY_KEY, restoreResidency, type ResidencyForm } from './model'

const RULES = ['residency-183', 'residency-60', 'day-counting']

const VERDICT: Record<ResidencyAssessment['route'], { title: string; text: string }> = {
  '183': {
    title: 'You appear to be a tax resident under the 183-day rule',
    text: 'Your days alone are enough. The other conditions do not matter.',
  },
  '60': {
    title: 'You appear to be a tax resident under the 60-day rule',
    text: 'All four conditions are met, as long as nothing changes before the year ends.',
  },
  none: {
    title: 'You do not appear to be a tax resident yet',
    text: 'The list below shows what is missing.',
  },
  incomplete: {
    title: 'A few answers are still missing',
    text: 'You have enough days for the 60-day rule. Answer the remaining questions to check it.',
  },
}

export default function ResidencyPage() {
  const [form, update, reset] = useSaved<ResidencyForm>(RESIDENCY_KEY, RESIDENCY_DEFAULTS, restoreResidency)
  const count = countDays(form.stays, form.year)
  const assessment = assessResidency(count.total, form)
  const verdict = VERDICT[assessment.route]
  const started = form.stays.length > 0

  return (
    <ToolPage
      title="Tax residency day counter"
      lede="Add your trips and see if you could be a Cyprus tax resident under the 183-day or the 60-day rule."
      onReset={reset}
      mobileResult={started ? { label: `Days in Cyprus, ${form.year}`, value: String(count.total) } : null}
      form={
        <>
          <FormSection title="Your time in Cyprus" description="Add each stay once. We apply the official counting rules for you.">
            <EligibilityQuestion
              label="Tax year"
              hint="The tax year is the calendar year."
              value={form.year}
              options={[
                { value: 2026, label: '2026' },
                { value: 2027, label: '2027' },
              ]}
              onChange={(year) => update({ year })}
            />
            <StayEditor
              stays={form.stays}
              year={form.year}
              overlapping={count.overlapping}
              onChange={(stays) => update({ stays })}
            />
          </FormSection>
          <FormSection
            title="Your ties to Cyprus"
            description={
              assessment.by183
                ? 'You already meet the 183-day rule, so these answers are optional.'
                : 'Needed for the 60-day rule only.'
            }
          >
            <NumberInput
              label="Most days you spend in any one other country"
              hint="Count each country on its own and enter the highest total for the year."
              value={form.otherCountryDays}
              onChange={(otherCountryDays) => update({ otherCountryDays })}
              max={366}
            />
            <SelectInput
              label="Your work in Cyprus"
              why="The 60-day rule asks for a business, a job or an office such as director in a Cyprus tax resident company at some point in the year."
              value={form.cyprusTie}
              options={[
                { value: 'employment', label: 'I have a job in Cyprus' },
                { value: 'business', label: 'I run a business in Cyprus' },
                { value: 'office', label: 'I am a director or office holder of a Cyprus company' },
                { value: 'none', label: 'None of these' },
              ]}
              onChange={(cyprusTie) => update({ cyprusTie })}
            />
            {form.cyprusTie && form.cyprusTie !== 'none' && (
              <EligibilityQuestion
                label={`Did it end, or will it end, during ${form.year}?`}
                value={form.tieEnded === null ? null : form.tieEnded ? 'yes' : 'no'}
                options={[
                  { value: 'no', label: 'No' },
                  { value: 'yes', label: 'Yes' },
                ]}
                onChange={(answer) => update({ tieEnded: answer === 'yes' })}
              />
            )}
            <EligibilityQuestion
              label="Do you keep a permanent home in Cyprus?"
              value={form.home}
              options={[
                { value: 'rented', label: 'Yes, I rent' },
                { value: 'owned', label: 'Yes, I own' },
                { value: 'none', label: 'No' },
              ]}
              onChange={(home) => update({ home })}
            />
          </FormSection>
        </>
      }
      result={
        <CalculationSummary
          title={`Days in Cyprus, ${form.year}`}
          headline={started ? String(count.total) : null}
          emptyMessage="Add your first stay to start counting."
          caption={
            <>
              <p className="text-xl leading-snug font-bold text-white">{verdict.title}</p>
              <p className="mt-1">{verdict.text}</p>
            </>
          }
          chart={
            <div className="space-y-5">
              <ProgressBar value={count.total} goal={RESIDENCY.shortStayDays} label="60-day rule, days only" />
              <ProgressBar value={count.total} goal={RESIDENCY.fullYearDays} label="183-day rule, needs 184 days" />
            </div>
          }
          rows={[]}
        >
          {started && (
            <div className="space-y-5">
              <PrintButton onDeep />
              <p className="text-sm text-on-deep">
                This is an estimate and not a formal decision. Only the Tax Department can confirm your tax residency.
              </p>
            </div>
          )}
        </CalculationSummary>
      }
    >
      <div className="grid gap-12 lg:grid-cols-2">
        <Block title={`Your ${form.year} calendar`} intro={`${count.total} days in Cyprus, ${count.daysInYear - count.total} outside.`}>
          <div className="panel p-5 sm:p-7">
            <YearCalendar year={form.year} days={count.days} months={count.months} />
          </div>
        </Block>
        <Block title="The four conditions of the 60-day rule" intro="All four must be met in the same year.">
          <div className="panel p-5 sm:p-7">
            <ul className="divide-y divide-line">
              {assessment.conditions.map((condition) => (
                <ConditionItem key={condition.id} met={condition.met} label={condition.label} help={condition.help} />
              ))}
            </ul>
            <div className="mt-5">
              <Notice>
                <p>
                  Since 2026, being tax resident somewhere else no longer rules you out in Cyprus. If two countries claim you, a tax
                  treaty usually decides which one comes first.
                </p>
              </Notice>
            </div>
          </div>
        </Block>
      </div>
      <NextSteps source="residency" reason="Tax residency is decided on proof, not on a day count alone." />
      {started && (
        <Report
          title="Your Cyprus tax residency summary"
          subtitle={`Tax year ${form.year}. ${verdict.title}.`}
          sources={uniqueSources(RULES)}
          sections={[
            {
              title: 'Days',
              rows: [
                { label: 'Days in Cyprus', value: String(count.total), strong: true },
                { label: 'Days outside Cyprus', value: String(count.daysInYear - count.total) },
                { label: 'Days needed for the 60-day rule', value: '60' },
                { label: 'Days needed for the 183-day rule', value: '184' },
              ],
            },
            {
              title: 'Travel history',
              rows: sortStays(form.stays).map((stay) => ({
                label: `Arrived ${formatDate(stay.arrival)}`,
                value: stay.departure ? `Left ${formatDate(stay.departure)}` : 'No departure entered',
              })),
            },
            {
              title: '60-day rule conditions',
              rows: assessment.conditions.map((condition) => ({
                label: condition.label,
                value: condition.met === null ? 'Not answered' : condition.met ? 'Met' : 'Not met',
              })),
              notes: ['This is an estimate. Only the Tax Department can confirm tax residency.'],
            },
          ]}
        />
      )}
      <RulesUsed ids={RULES} />
    </ToolPage>
  )
}

const sortStays = (stays: Stay[]) => [...stays].sort((a, b) => a.arrival.localeCompare(b.arrival))

const STAY_ERRORS: Record<StayError, { field: 'arrival' | 'departure'; text: string }> = {
  arrivalMissing: { field: 'arrival', text: 'Enter the day you arrived.' },
  departureInvalid: { field: 'departure', text: 'Enter the day you left, or switch on “no departure yet”.' },
  departureBeforeArrival: { field: 'departure', text: 'The departure is before the arrival. Check both dates.' },
}

function StayEditor({
  stays,
  year,
  overlapping,
  onChange,
}: {
  stays: Stay[]
  year: number
  overlapping: string[]
  onChange: (stays: Stay[]) => void
}) {
  const empty = { arrival: '', departure: '' as string | null }
  const [draft, setDraft] = useState(empty)
  const [editing, setEditing] = useState<string | null>(null)
  const [error, setError] = useState<StayError | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => setError(null), [draft])

  const save = () => {
    const issue = validateStay(draft)
    if (issue) {
      setError(issue)
      return
    }
    const stay: Stay = { id: editing ?? `${Date.now()}-${stays.length}`, ...draft }
    onChange(editing ? stays.map((entry) => (entry.id === editing ? stay : entry)) : [...stays, stay])
    setMessage(editing ? 'Stay updated.' : 'Stay added.')
    setDraft(empty)
    setEditing(null)
  }
  const problem = error ? STAY_ERRORS[error] : null

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-control bg-canvas p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <DateInput
            label="Arrived in Cyprus"
            value={draft.arrival}
            error={problem?.field === 'arrival' ? problem.text : null}
            onChange={(arrival) => setDraft({ ...draft, arrival: arrival ?? '' })}
          />
          <DateInput
            label="Left Cyprus"
            value={draft.departure}
            min={draft.arrival || undefined}
            disabled={draft.departure === null}
            error={problem?.field === 'departure' ? problem.text : null}
            onChange={(departure) => setDraft({ ...draft, departure: departure ?? '' })}
          />
        </div>
        <ToggleInput
          label="No departure yet"
          hint={`We count to the end of ${year}.`}
          checked={draft.departure === null}
          onChange={(open) => setDraft({ ...draft, departure: open ? null : '' })}
        />
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={save}>
            {editing ? null : <Plus size={18} aria-hidden />}
            {editing ? 'Save changes' : 'Add stay'}
          </button>
          {editing && (
            <button
              type="button"
              className="btn btn-quiet"
              onClick={() => {
                setEditing(null)
                setDraft(empty)
              }}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
      <p role="status" className="sr-only">
        {message}
      </p>
      {stays.length > 0 && (
        <div>
          <h3 className="text-base">Your stays</h3>
          <ul className="mt-1 divide-y divide-line">
            {sortStays(stays).map((stay) => {
              const days = countDays([stay], year).total
              const name = `${formatDate(stay.arrival)} to ${stay.departure ? formatDate(stay.departure) : 'now'}`
              return (
                <li key={stay.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div>
                    <p className="num font-medium">
                      {formatDate(stay.arrival)} to {stay.departure ? formatDate(stay.departure) : 'no departure yet'}
                    </p>
                    <p className="text-sm text-muted">
                      {days} {days === 1 ? 'day' : 'days'} in {year}
                      {overlapping.includes(stay.id) && (
                        <span className="font-semibold text-copper-ink">. Overlaps another stay, counted once</span>
                      )}
                    </p>
                  </div>
                  <div className="flex shrink-0">
                    <button
                      type="button"
                      aria-label={`Edit stay ${name}`}
                      className="inline-flex size-11 items-center justify-center rounded-control text-navy hover:bg-mist"
                      onClick={() => {
                        setEditing(stay.id)
                        setDraft({ arrival: stay.arrival, departure: stay.departure })
                      }}
                    >
                      <Pencil size={18} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete stay ${name}`}
                      className="inline-flex size-11 items-center justify-center rounded-control text-danger hover:bg-[#fbe6e3]"
                      onClick={() => {
                        onChange(stays.filter((entry) => entry.id !== stay.id))
                        setMessage('Stay deleted.')
                        if (editing === stay.id) {
                          setEditing(null)
                          setDraft(empty)
                        }
                      }}
                    >
                      <Trash2 size={18} aria-hidden />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
