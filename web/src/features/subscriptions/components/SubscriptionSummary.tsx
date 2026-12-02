import type { ReactNode } from 'react'
import { cn } from 'cn'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCurrency, formatDateTime } from '@/lib/format'
import type { SubscriptionDetail } from '../types'
import { SubscriptionStatusBadge } from './StatusBadges'

function Field({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid gap-1', className)}>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children}</dd>
    </div>
  )
}

type SubscriptionSummaryProps = {
  subscription: SubscriptionDetail
  action?: ReactNode
}

export function SubscriptionSummary({ subscription, action }: SubscriptionSummaryProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{subscription.customer.name}</CardTitle>
        <CardDescription>{subscription.customer.email}</CardDescription>
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>
        <dl className="grid gap-4 sm:grid-cols-5">
          <Field label="Identificador" className="sm:col-span-2">
            <span className="font-mono text-xs break-all">{subscription.id}</span>
          </Field>
          <Field label="Plano">
            {subscription.planName} · {formatCurrency(subscription.amountCents)}/mês
          </Field>
          <Field label="Status">
            <SubscriptionStatusBadge status={subscription.status} />
          </Field>
          <Field label="Criada em">{formatDateTime(subscription.createdAt)}</Field>
        </dl>
      </CardContent>
    </Card>
  )
}

export function SubscriptionSummarySkeleton() {
  return (
    <Card aria-busy="true" aria-label="Carregando assinatura">
      <CardHeader>
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-64" />
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-5">
        {Array.from({ length: 4 }, (_, index) => (
          <Skeleton key={index} className="h-10" />
        ))}
      </CardContent>
    </Card>
  )
}
