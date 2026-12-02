import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchSubscription, fetchSubscriptions, requestCharge, type ListParams } from './api'

export const subscriptionKeys = {
  all: ['subscriptions'] as const,
  list: (params: ListParams) => [...subscriptionKeys.all, 'list', params] as const,
  detail: (id: string) => [...subscriptionKeys.all, 'detail', id] as const,
}

export function useSubscriptions(params: ListParams) {
  return useQuery({
    queryKey: subscriptionKeys.list(params),
    queryFn: () => fetchSubscriptions(params),
    // Mantém a página anterior na tela enquanto a próxima carrega.
    placeholderData: keepPreviousData,
  })
}

export function useSubscription(id: string) {
  return useQuery({
    queryKey: subscriptionKeys.detail(id),
    queryFn: () => fetchSubscription(id),
  })
}

export function useRequestCharge(subscriptionId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: requestCharge,
    // Sucesso ou erro, o histórico pode ter mudado (ex.: cobrança gravada como FAILED).
    onSettled: () => queryClient.invalidateQueries({ queryKey: subscriptionKeys.detail(subscriptionId) }),
  })
}
