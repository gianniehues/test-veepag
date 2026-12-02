import { useSearchParams } from 'react-router'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { PaginationControls } from '../components/PaginationControls'
import { StatusFilter } from '../components/StatusFilter'
import { SubscriptionsTable, SubscriptionsTableSkeleton } from '../components/SubscriptionsTable'
import { useSubscriptions } from '../hooks'
import { SUBSCRIPTION_STATUS, SUBSCRIPTION_STATUSES } from '../labels'
import type { SubscriptionStatus } from '../types'

// Filtro e página vivem na URL: recarregar ou voltar do detalhe mantém a listagem igual.
function parseStatus(value: string | null) {
  return SUBSCRIPTION_STATUSES.find((status) => status === value)
}

function parsePage(value: string | null) {
  const page = Number(value)
  return Number.isInteger(page) && page >= 1 ? page : 1
}

export function SubscriptionsListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  const page = parsePage(searchParams.get('page'))
  const query = useSubscriptions({ page, status })

  function updateSearch(next: { status?: SubscriptionStatus; page?: number }) {
    const params = new URLSearchParams()
    if (next.status) params.set('status', next.status)
    if (next.page && next.page > 1) params.set('page', String(next.page))
    setSearchParams(params)
  }

  function renderContent() {
    if (query.isPending) return <SubscriptionsTableSkeleton />

    if (query.isError) {
      return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
    }

    const { data: subscriptions, meta } = query.data

    if (subscriptions.length === 0) {
      if (page > 1) {
        return (
          <EmptyState
            title="Esta página não existe"
            action={<Button variant="outline" onClick={() => updateSearch({ status })}>Ir para a primeira página</Button>}
          />
        )
      }
      return status ? (
        <EmptyState
          title="Nenhuma assinatura encontrada"
          description={`Não há assinaturas com o status "${SUBSCRIPTION_STATUS[status].label}".`}
          action={<Button variant="outline" onClick={() => updateSearch({})}>Limpar filtro</Button>}
        />
      ) : (
        <EmptyState title="Nenhuma assinatura encontrada" description="Ainda não há assinaturas cadastradas." />
      )
    }

    return (
      <div className="space-y-4">
        <SubscriptionsTable subscriptions={subscriptions} />
        <PaginationControls
          meta={meta}
          onPageChange={(next) => updateSearch({ status, page: next })}
          disabled={query.isPlaceholderData}
        />
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Assinaturas</h1>
          <p className="text-sm text-muted-foreground">Consulte assinaturas e o histórico de cobranças.</p>
        </div>
        <StatusFilter value={status} onChange={(next) => updateSearch({ status: next })} />
      </div>
      <Card>
        <CardContent>{renderContent()}</CardContent>
      </Card>
    </div>
  )
}
