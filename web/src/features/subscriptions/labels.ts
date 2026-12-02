import type { ChargeStatus, MockScenario, SubscriptionStatus } from './types'

type BadgeVariant = 'default' | 'secondary' | 'destructive' | 'outline'

export const SUBSCRIPTION_STATUS: Record<SubscriptionStatus, { label: string; variant: BadgeVariant }> = {
  ACTIVE: { label: 'Ativa', variant: 'default' },
  PAST_DUE: { label: 'Inadimplente', variant: 'destructive' },
  CANCELED: { label: 'Cancelada', variant: 'outline' },
}

export const CHARGE_STATUS: Record<ChargeStatus, { label: string; variant: BadgeVariant }> = {
  APPROVED: { label: 'Aprovada', variant: 'default' },
  PENDING: { label: 'Pendente', variant: 'secondary' },
  DECLINED: { label: 'Recusada', variant: 'destructive' },
  FAILED: { label: 'Falhou', variant: 'destructive' },
}

export const MOCK_SCENARIO_LABEL: Record<MockScenario, string> = {
  approved: 'Aprovada',
  declined: 'Recusada',
  pending: 'Pendente',
  error: 'Erro de processamento',
}

export const SUBSCRIPTION_STATUSES = Object.keys(SUBSCRIPTION_STATUS) as SubscriptionStatus[]
export const MOCK_SCENARIOS = Object.keys(MOCK_SCENARIO_LABEL) as MockScenario[]
