import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router'
import { EmptyState } from '@/components/feedback/EmptyState'
import { AppLayout } from '@/components/layout/AppLayout'
import { Button } from '@/components/ui/button'
import { Toaster } from '@/components/ui/sonner'
import { SubscriptionDetailPage } from '@/features/subscriptions/pages/SubscriptionDetailPage'
import { SubscriptionsListPage } from '@/features/subscriptions/pages/SubscriptionsListPage'
import { ApiError } from '@/lib/api-client'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Erro 4xx não melhora tentando de novo; falha de rede/5xx tenta mais uma vez.
      retry: (failureCount, error) =>
        !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failureCount < 1,
      refetchOnWindowFocus: false,
    },
  },
})

function NotFoundPage() {
  return (
    <EmptyState
      title="Página não encontrada"
      action={
        <Button variant="outline" asChild>
          <Link to="/subscriptions">Ver assinaturas</Link>
        </Button>
      }
    />
  )
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/subscriptions" replace />} />
            <Route path="subscriptions" element={<SubscriptionsListPage />} />
            <Route path="subscriptions/:id" element={<SubscriptionDetailPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" richColors />
    </QueryClientProvider>
  )
}
