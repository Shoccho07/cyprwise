import {
  AVERAGE_MONTHLY,
  EXPENSE_IDS,
  EXPENSE_SPLIT,
  HOUSEHOLD_SCALE,
  RENTS,
  SCHOOL_FEES,
  UTILITIES,
  type City,
  type ExpenseId,
  type HomeType,
  type HouseholdSize,
} from '../../data/costOfLiving'
import { atLeastZero, toCents } from '../../utils/money'

export interface LivingChoices {
  home: HomeType
  household: HouseholdSize
  schoolChildren: number
}

export interface LivingCosts {
  rent: number
  expenses: Record<ExpenseId, number>
  school: number
}

export function benchmarkCosts(city: City, choices: LivingChoices): LivingCosts {
  const spending = AVERAGE_MONTHLY * HOUSEHOLD_SCALE[choices.household]
  const fee = SCHOOL_FEES[city]
  return {
    rent: RENTS[city][choices.home],
    expenses: {
      groceries: Math.round(spending * EXPENSE_SPLIT.groceries),
      transport: Math.round(spending * EXPENSE_SPLIT.transport),
      utilities: UTILITIES[choices.household],
      other: Math.round(spending * EXPENSE_SPLIT.other),
    },
    school: Math.round(((fee.low + fee.high) / 2 / 12) * Math.floor(atLeastZero(choices.schoolChildren))),
  }
}

export interface Budget {
  income: number
  rent: number
  otherExpenses: number
  totalExpenses: number
  surplus: number
  annualSurplus: number
  /** Rent as a share of income, or null without income. */
  rentShare: number | null
}

export function calculateBudget(monthlyIncome: number, costs: LivingCosts): Budget {
  const income = atLeastZero(monthlyIncome)
  const rent = atLeastZero(costs.rent)
  const otherExpenses = toCents(
    EXPENSE_IDS.reduce((sum, id) => sum + atLeastZero(costs.expenses[id]), 0) + atLeastZero(costs.school),
  )
  const totalExpenses = toCents(rent + otherExpenses)
  const surplus = toCents(income - totalExpenses)
  return {
    income,
    rent,
    otherExpenses,
    totalExpenses,
    surplus,
    annualSurplus: toCents(surplus * 12),
    rentShare: income > 0 ? rent / income : null,
  }
}
