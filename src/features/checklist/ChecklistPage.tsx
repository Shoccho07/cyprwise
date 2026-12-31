import { Check, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { ProgressBar } from '../../components/charts/Charts'
import { ExternalLink } from '../../components/feedback/Feedback'
import { NextSteps } from '../../components/feedback/NextSteps'
import { DateInput, EligibilityQuestion } from '../../components/forms/ChoiceInputs'
import { CalendarButton, DeadlineList } from '../../components/feedback/Deadlines'
import { PrintButton, Report } from '../../components/layout/Report'
import { CATEGORIES, tasksFor, type Category, type Nationality, type Task, type WorkType } from '../../data/checklist'
import { deadlinesFor } from '../../data/deadlines'
import { isIsoDate } from '../salary/eligibility'
import { useSaved } from '../../hooks/useSaved'
import { mergeStored } from '../../utils/storage'

export interface ChecklistForm {
  nationality: Nationality
  work: WorkType
  children: boolean
  moveDate: string | null
  done: string[]
}

const DEFAULTS: ChecklistForm = { nationality: 'eu', work: 'employee', children: false, moveDate: null, done: [] }

function restore(stored: unknown): ChecklistForm {
  const { done: _done, ...simple } = DEFAULTS
  const saved = (stored as { done?: unknown } | null)?.done
  return {
    ...mergeStored(simple, stored),
    done: Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : [],
  }
}

export default function ChecklistPage() {
  const [form, update, reset] = useSaved<ChecklistForm>('checklist', DEFAULTS, restore)
  const [category, setCategory] = useState<Category | 'All'>('All')
  const [lastDone, setLastDone] = useState<Task | null>(null)
  const tasks = tasksFor(form)
  const done = new Set(form.done)
  const completed = tasks.filter((task) => done.has(task.id)).length
  const percent = Math.round((completed / tasks.length) * 100)
  const shown = CATEGORIES.filter((name) => category === 'All' || name === category)

  const deadlines = isIsoDate(form.moveDate) ? deadlinesFor({ ...form, moveDate: form.moveDate }) : null

  const toggle = (task: Task) => {
    const wasDone = done.has(task.id)
    setLastDone(wasDone ? null : task)
    update((current) => ({
      ...current,
      done: wasDone ? current.done.filter((id) => id !== task.id) : [...current.done, task.id],
    }))
  }

  return (
    <div className="wrap py-10 sm:py-14">
      <header className="max-w-3xl">
        <h1 className="text-4xl sm:text-5xl">Relocation checklist</h1>
        <p className="mt-4 text-lg text-muted">
          What to do before and after you move to Cyprus. Your progress is saved in this browser only.
        </p>
      </header>

      <div className="mt-9 grid items-start gap-8 lg:grid-cols-[20rem_1fr] lg:gap-12">
        <aside className="space-y-5 lg:sticky lg:top-24">
          <section className="panel space-y-6 p-5" aria-label="About you">
            <EligibilityQuestion
              label="Your citizenship"
              value={form.nationality}
              options={[
                { value: 'eu', label: 'EU' },
                { value: 'nonEu', label: 'Non-EU' },
              ]}
              onChange={(nationality) => update({ nationality })}
            />
            <EligibilityQuestion
              label="Your work"
              value={form.work}
              options={[
                { value: 'employee', label: 'Employee' },
                { value: 'founder', label: 'Company owner' },
                { value: 'other', label: 'Other' },
              ]}
              onChange={(work) => update({ work })}
            />
            <EligibilityQuestion
              label="Moving with children?"
              value={form.children ? 'yes' : 'no'}
              options={[
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ]}
              onChange={(answer) => update({ children: answer === 'yes' })}
            />
            <DateInput
              label="When do you move?"
              hint="Optional. Gives you real dates."
              min="2025-01-01"
              max="2035-12-31"
              value={form.moveDate}
              onChange={(moveDate) => update({ moveDate })}
            />
          </section>
          <section className="on-deep rounded-panel bg-deep p-6 text-white" aria-label="Your progress">
            <p className="num text-5xl font-bold tracking-tight">{percent}%</p>
            <div className="mt-3">
              <ProgressBar value={completed} goal={tasks.length} label="Tasks done" />
            </div>
            <div className="mt-6">
              <PrintButton label="Print my checklist" onDeep />
            </div>
            <button
              type="button"
              className="btn btn-ghost mt-4 w-full"
              onClick={() => {
                reset()
                setLastDone(null)
              }}
            >
              <RotateCcw size={16} aria-hidden />
              Start over
            </button>
          </section>
        </aside>

        <div>
          {deadlines && (
            <section aria-labelledby="dates-title" className="panel mb-10 p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 id="dates-title" className="text-2xl">
                  Your dates
                </h2>
                <CalendarButton deadlines={deadlines} />
              </div>
              <DeadlineList deadlines={deadlines} />
            </section>
          )}
          <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
            {(['All', ...CATEGORIES] as const).map((name) => (
              <button
                key={name}
                type="button"
                aria-pressed={category === name}
                onClick={() => setCategory(name)}
                className={`min-h-11 rounded-full border px-4 text-[0.95rem] ${
                  category === name ? 'border-navy bg-navy font-semibold text-white' : 'border-control bg-white hover:bg-mist'
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          <div role="status" className="mt-4 min-h-11">
            {lastDone && (
              <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span>Done: {lastDone.title}.</span>
                <button type="button" className="link min-h-11" onClick={() => toggle(lastDone)}>
                  Undo
                </button>
              </p>
            )}
          </div>

          <div className="space-y-10">
            {shown.map((name) => {
              const items = tasks.filter((task) => task.category === name)
              if (items.length === 0) return <p key={name}>Nothing to do here with your answers.</p>
              return (
                <section key={name} aria-label={name}>
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-2xl">{name}</h2>
                    <p className="num text-sm text-muted">
                      {items.filter((task) => done.has(task.id)).length} of {items.length} done
                    </p>
                  </div>
                  <ul className="mt-3">
                    {items.map((task) => (
                      <TaskItem key={task.id} task={task} done={done.has(task.id)} onToggle={() => toggle(task)} />
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
          <div className="mt-12 space-y-6">
            <p className="max-w-2xl text-sm text-muted">
              Fees, forms and deadlines change, and your case may differ. Check the official page before each appointment.
            </p>
            <NextSteps source="checklist" />
          </div>
        </div>
      </div>
      <Report
        title="Your Cyprus relocation checklist"
        subtitle={`${completed} of ${tasks.length} tasks done.`}
        sources={['eures-meu1', 'td-guide-2026', 'pwc-dtu']}
        sections={CATEGORIES.map((name) => ({
          title: name,
          rows: tasks
            .filter((task) => task.category === name)
            .map((task) => ({ label: `${done.has(task.id) ? '☑' : '☐'} ${task.title}`, value: task.when })),
        })).filter((section) => section.rows.length > 0)}
      />
    </div>
  )
}

function TaskItem({ task, done, onToggle }: { task: Task; done: boolean; onToggle: () => void }) {
  return (
    <li className="flex gap-4 border-t border-line py-5">
      <span className="relative mt-0.5 size-7 shrink-0">
        <input
          type="checkbox"
          id={`task-${task.id}`}
          checked={done}
          onChange={onToggle}
          className="size-7 cursor-pointer appearance-none rounded-md border-2 border-control bg-white checked:border-emerald-ink checked:bg-emerald-ink"
        />
        {done && <Check size={20} strokeWidth={3} aria-hidden className="pointer-events-none absolute top-1 left-1 text-white" />}
      </span>
      <div className="min-w-0">
        <label htmlFor={`task-${task.id}`} className={`text-lg leading-snug font-semibold ${done ? 'text-muted line-through' : ''}`}>
          {task.title}
        </label>
        <p className="mt-1 max-w-2xl">{task.detail}</p>
        <p className="mt-1.5 text-sm text-muted">
          <strong className="font-semibold text-ink">When:</strong> {task.when}
        </p>
        {task.link && (
          <p className="mt-1.5 text-[0.95rem]">
            <ExternalLink href={task.link.url}>{task.link.label}</ExternalLink>
          </p>
        )}
      </div>
    </li>
  )
}
