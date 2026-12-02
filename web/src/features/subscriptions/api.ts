import { apiRequest } from '@/lib/api-client'
import type { Charge, MockScenario, Paginated, Subscription, SubscriptionDetail, SubscriptionStatus } from './types'

export const PAGE_SIZE = 10

export type ListParams = { page: number; status?: SubscriptionStatus }

export function fetchSubscriptions({ page, status }: ListParams) {
  const search = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
  if (status) search.set('status', status)
  return apiRequest<Paginated<Subscription>>(`/subscriptions?${search}`)
}

export async function fetchSubscription(id: string) {
  const { data } = await apiRequest<{ data: SubscriptionDetail }>(`/subscriptions/${id}`)
  return data
}

export type RequestChargeInput = {
  subscriptionId: string
  idempotencyKey: string
  simulate: MockScenario
}

export async function requestCharge({ subscriptionId, idempotencyKey, simulate }: RequestChargeInput) {
  const { data } = await apiRequest<{ data: Charge }>(`/subscriptions/${subscriptionId}/charges`, {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: JSON.stringify({ simulate }),
  })
  return data
}
