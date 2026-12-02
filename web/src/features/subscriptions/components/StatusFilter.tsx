import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { SUBSCRIPTION_STATUS, SUBSCRIPTION_STATUSES } from '../labels'
import type { SubscriptionStatus } from '../types'

// O Radix Select não aceita valor vazio, então "todos" usa um valor sentinela.
const ALL = 'ALL'

type StatusFilterProps = {
  value?: SubscriptionStatus
  onChange: (status?: SubscriptionStatus) => void
}

export function StatusFilter({ value, onChange }: StatusFilterProps) {
  return (
    <Select
      value={value ?? ALL}
      onValueChange={(next) => onChange(next === ALL ? undefined : (next as SubscriptionStatus))}
    >
      <SelectTrigger className="w-48" aria-label="Filtrar por status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL}>Todos os status</SelectItem>
        {SUBSCRIPTION_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {SUBSCRIPTION_STATUS[status].label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
