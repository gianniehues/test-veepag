import { toast } from 'sonner'
import { ApiError } from '@/lib/api-client'
import { formatCurrency, formatCycle } from '@/lib/format'
import type { Charge } from './types'

// Resposta 2xx: a cobrança existe, mas o resultado de negócio pode ser positivo ou negativo.
export function notifyChargeResult(charge: Charge) {
  const description = `${formatCurrency(charge.amountCents)} · ciclo ${formatCycle(charge.cycle)}`

  switch (charge.status) {
    case 'APPROVED':
      toast.success('Cobrança aprovada', { description })
      break
    case 'PENDING':
      toast.warning('Cobrança pendente', { description: 'O provedor ainda não confirmou o pagamento.' })
      break
    case 'DECLINED':
      toast.error('Cobrança recusada', { description: charge.failureReason ?? description })
      break
    case 'FAILED':
      toast.error('Falha no processamento', { description: charge.failureReason ?? description })
      break
  }
}

const ERROR_TITLES: Record<string, string> = {
  CHARGE_ALREADY_EXISTS: 'Cobrança duplicada bloqueada',
  PAYMENT_PROVIDER_ERROR: 'Erro no provedor de pagamento',
  SUBSCRIPTION_NOT_CHARGEABLE: 'Assinatura não pode ser cobrada',
  NETWORK_ERROR: 'Falha de comunicação',
}

export function notifyChargeError(error: unknown) {
  const apiError = error instanceof ApiError ? error : undefined
  const title = (apiError && ERROR_TITLES[apiError.code]) ?? 'Não foi possível solicitar a cobrança'
  toast.error(title, { description: apiError?.message ?? 'Erro inesperado.' })
}
