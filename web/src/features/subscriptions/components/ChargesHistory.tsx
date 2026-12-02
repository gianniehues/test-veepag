import { EmptyState } from '@/components/feedback/EmptyState'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatCurrency, formatCycle, formatDateTime } from '@/lib/format'
import type { Charge } from '../types'
import { ChargeStatusBadge } from './StatusBadges'

export function ChargesHistory({ charges }: { charges: Charge[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Histórico de cobranças</CardTitle>
        <CardDescription>
          {charges.length === 1 ? '1 cobrança' : `${charges.length} cobranças`}, da mais recente para a mais antiga
        </CardDescription>
      </CardHeader>
      <CardContent>
        {charges.length === 0 ? (
          <EmptyState title="Nenhuma cobrança registrada" description="As cobranças solicitadas aparecem aqui." />
        ) : (
          <Table aria-label="Histórico de cobranças">
            <TableHeader>
              <TableRow>
                <TableHead>Ciclo</TableHead>
                <TableHead>Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Detalhe</TableHead>
                <TableHead>Solicitada em</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {charges.map((charge) => (
                <TableRow key={charge.id}>
                  <TableCell>{formatCycle(charge.cycle)}</TableCell>
                  <TableCell>{formatCurrency(charge.amountCents)}</TableCell>
                  <TableCell>
                    <ChargeStatusBadge status={charge.status} />
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground" title={charge.failureReason ?? undefined}>
                    {charge.failureReason ?? '—'}
                  </TableCell>
                  <TableCell>{formatDateTime(charge.createdAt)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
