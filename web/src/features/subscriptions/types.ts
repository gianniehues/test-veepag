// Espelho do contrato da API (sem pacote compartilhado no MVP).

export type SubscriptionStatus = 'ACTIVE' | 'PAST_DUE' | 'CANCELED'
export type ChargeStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'FAILED'
export type MockScenario = 'approved' | 'declined' | 'pending' | 'error'

export type Customer = {
  id: string
  name: string
  email: string
}

export type Subscription = {
  id: string
  planName: string
  amountCents: number
  status: SubscriptionStatus
  createdAt: string
  customer: Customer
}

export type Charge = {
  id: string
  subscriptionId: string
  cycle: string
  amountCents: number
  status: ChargeStatus
  idempotencyKey: string
  providerReference: string | null
  failureReason: string | null
  createdAt: string
  updatedAt: string
}

export type SubscriptionDetail = Subscription & {
  charges: Charge[]
  currentCycle: string
  canRequestCharge: boolean
}

export type PaginationMeta = {
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export type Paginated<T> = { data: T[]; meta: PaginationMeta }
