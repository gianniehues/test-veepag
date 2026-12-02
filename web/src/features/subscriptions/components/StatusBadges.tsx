import { Badge } from '@/components/ui/badge'
import { CHARGE_STATUS, SUBSCRIPTION_STATUS } from '../labels'
import type { ChargeStatus, SubscriptionStatus } from '../types'

export function SubscriptionStatusBadge({ status }: { status: SubscriptionStatus }) {
  const { label, variant } = SUBSCRIPTION_STATUS[status]
  return <Badge variant={variant}>{label}</Badge>
}

export function ChargeStatusBadge({ status }: { status: ChargeStatus }) {
  const { label, variant } = CHARGE_STATUS[status]
  return <Badge variant={variant}>{label}</Badge>
}
