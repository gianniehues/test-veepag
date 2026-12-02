import { Link, useNavigate } from 'react-router'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCurrency, formatDate, shortId } from '@/lib/format'
import type { Subscription } from '../types'
import { SubscriptionStatusBadge } from './StatusBadges'

const COLUMNS = ['Identificador', 'Cliente', 'Plano', 'Status', 'Criada em']

function TableHeaderRow() {
  return (
    <TableHeader>
      <TableRow>
        {COLUMNS.map((column) => (
          <TableHead key={column}>{column}</TableHead>
        ))}
      </TableRow>
    </TableHeader>
  )
}

export function SubscriptionsTable({ subscriptions }: { subscriptions: Subscription[] }) {
  const navigate = useNavigate()

  return (
    <Table>
      <TableHeaderRow />
      <TableBody>
        {subscriptions.map((subscription) => (
          <TableRow
            key={subscription.id}
            className="cursor-pointer"
            onClick={() => navigate(`/subscriptions/${subscription.id}`)}
          >
            <TableCell>
              <Link
                to={`/subscriptions/${subscription.id}`}
                title={subscription.id}
                className="font-mono text-xs underline-offset-4 hover:underline"
              >
                #{shortId(subscription.id)}
              </Link>
            </TableCell>
            <TableCell>
              <div className="font-medium">{subscription.customer.name}</div>
              <div className="text-xs text-muted-foreground">{subscription.customer.email}</div>
            </TableCell>
            <TableCell>
              {subscription.planName}
              <span className="text-muted-foreground"> · {formatCurrency(subscription.amountCents)}</span>
            </TableCell>
            <TableCell>
              <SubscriptionStatusBadge status={subscription.status} />
            </TableCell>
            <TableCell>{formatDate(subscription.createdAt)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}

export function SubscriptionsTableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <Table aria-busy="true" aria-label="Carregando assinaturas">
      <TableHeaderRow />
      <TableBody>
        {Array.from({ length: rows }, (_, row) => (
          <TableRow key={row}>
            {COLUMNS.map((column) => (
              <TableCell key={column}>
                <Skeleton className="h-4 w-24" />
              </TableCell>
            ))}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
