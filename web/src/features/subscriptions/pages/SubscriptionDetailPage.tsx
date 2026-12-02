import { ArrowLeftIcon } from 'lucide-react'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button } from '@/components/ui/button'
import { ApiError } from '@/lib/api-client'
import { ChargesHistory } from '../components/ChargesHistory'
import { RequestChargeDialog } from '../components/RequestChargeDialog'
import { SubscriptionSummary, SubscriptionSummarySkeleton } from '../components/SubscriptionSummary'
import { useSubscription } from '../hooks'

function BackButton() {
  const navigate = useNavigate()
  const location = useLocation()
  // Volta no histórico para manter filtro e página; se o detalhe foi aberto direto, vai para a lista.
  const goBack = () => (location.key === 'default' ? navigate('/subscriptions') : navigate(-1))

  return (
    <Button variant="ghost" size="sm" onClick={goBack}>
      <ArrowLeftIcon />
      Voltar para assinaturas
    </Button>
  )
}

function isNotFound(error: Error) {
  return error instanceof ApiError && (error.status === 404 || error.code === 'VALIDATION_ERROR')
}

export function SubscriptionDetailPage() {
  const { id = '' } = useParams()
  const query = useSubscription(id)

  function renderContent() {
    if (query.isPending) return <SubscriptionSummarySkeleton />

    if (query.isError) {
      if (isNotFound(query.error)) {
        return (
          <EmptyState
            title="Assinatura não encontrada"
            description="Confira o identificador ou volte para a listagem."
            action={
              <Button variant="outline" asChild>
                <Link to="/subscriptions">Ver assinaturas</Link>
              </Button>
            }
          />
        )
      }
      return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
    }

    const subscription = query.data
    return (
      <>
        <SubscriptionSummary
          subscription={subscription}
          action={<RequestChargeDialog subscription={subscription} />}
        />
        <ChargesHistory charges={subscription.charges} />
      </>
    )
  }

  return (
    <div className="space-y-4">
      <BackButton />
      {renderContent()}
    </div>
  )
}
