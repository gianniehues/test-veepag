import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { PaginationMeta } from '../types'

type PaginationControlsProps = {
  meta: PaginationMeta
  onPageChange: (page: number) => void
  disabled?: boolean
}

export function PaginationControls({ meta, onPageChange, disabled }: PaginationControlsProps) {
  const { page, totalPages, total } = meta

  return (
    <nav aria-label="Paginação" className="flex items-center justify-between gap-4 text-sm">
      <span className="text-muted-foreground">
        Página {page} de {Math.max(totalPages, 1)} · {total} assinaturas
      </span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={() => onPageChange(page - 1)} disabled={disabled || page <= 1}>
          <ChevronLeftIcon />
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => onPageChange(page + 1)}
          disabled={disabled || page >= totalPages}
        >
          Próxima
          <ChevronRightIcon />
        </Button>
      </div>
    </nav>
  )
}
