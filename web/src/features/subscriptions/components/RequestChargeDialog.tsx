import { useState, type MouseEvent } from 'react'
import { Loader2Icon } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError } from '@/lib/api-client'
import { formatCurrency, formatCycle } from '@/lib/format'
import { notifyChargeError, notifyChargeResult } from '../charge-feedback'
import { useRequestCharge } from '../hooks'
import { MOCK_SCENARIO_LABEL, MOCK_SCENARIOS } from '../labels'
import type { MockScenario, SubscriptionDetail } from '../types'

function disabledReason(subscription: SubscriptionDetail) {
  if (subscription.status === 'CANCELED') return 'Assinaturas canceladas não podem ser cobradas.'
  if (!subscription.canRequestCharge) return `Ciclo ${formatCycle(subscription.currentCycle)} já cobrado.`
  return null
}

export function RequestChargeDialog({ subscription }: { subscription: SubscriptionDetail }) {
  const [open, setOpen] = useState(false)
  const [scenario, setScenario] = useState<MockScenario>('approved')
  const [idempotencyKey, setIdempotencyKey] = useState('')
  const mutation = useRequestCharge(subscription.id)
  const reason = disabledReason(subscription)

  function handleOpenChange(next: boolean) {
    if (mutation.isPending) return // não fecha no meio do processamento
    if (next) {
      // Uma key por intenção de cobrança: um novo clique em "Confirmar" depois de uma
      // falha de rede reenvia a mesma key e o backend devolve a cobrança já criada.
      setIdempotencyKey(crypto.randomUUID())
      setScenario('approved')
    }
    setOpen(next)
  }

  function handleConfirm(event: MouseEvent) {
    event.preventDefault() // o AlertDialogAction fecharia o diálogo antes da resposta
    mutation.mutate(
      { subscriptionId: subscription.id, idempotencyKey, simulate: scenario },
      {
        onSuccess: (charge) => {
          notifyChargeResult(charge)
          setOpen(false)
        },
        onError: (error) => {
          notifyChargeError(error)
          // Em falha de rede o diálogo fica aberto para tentar de novo com a mesma key.
          if (!(error instanceof ApiError && error.code === 'NETWORK_ERROR')) setOpen(false)
        },
      },
    )
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <AlertDialog open={open} onOpenChange={handleOpenChange}>
        <AlertDialogTrigger asChild>
          <Button disabled={!!reason}>Solicitar cobrança</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar cobrança</AlertDialogTitle>
            <AlertDialogDescription>
              Será cobrado {formatCurrency(subscription.amountCents)} de {subscription.customer.name} referente ao
              ciclo {formatCycle(subscription.currentCycle)}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="grid gap-2">
            <Label htmlFor="mock-scenario">Cenário simulado (provedor mock)</Label>
            <Select
              value={scenario}
              onValueChange={(value) => setScenario(value as MockScenario)}
              disabled={mutation.isPending}
            >
              <SelectTrigger id="mock-scenario" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOCK_SCENARIOS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {MOCK_SCENARIO_LABEL[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirm} disabled={mutation.isPending}>
              {mutation.isPending && <Loader2Icon className="animate-spin" />}
              {mutation.isPending ? 'Processando…' : 'Confirmar cobrança'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {reason && <p className="text-xs text-muted-foreground">{reason}</p>}
    </div>
  )
}
