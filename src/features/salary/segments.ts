import type { Segment } from '../../components/charts/Charts'
import type { SalaryResult } from './engine'

export function salarySegments(result: SalaryResult): Segment[] {
  return [
    { label: 'Take-home pay', value: result.net, color: 'var(--chart-net)' },
    { label: 'Income tax', value: result.incomeTax, color: 'var(--chart-tax)' },
    { label: 'Social Insurance', value: result.socialInsurance, color: 'var(--chart-si)' },
    { label: 'GESY', value: result.gesy, color: 'var(--chart-gesy)' },
  ]
}
