import { createFileRoute } from '@tanstack/react-router'
import { FinancesPage } from '@/pages/finances'

export const Route = createFileRoute('/_authenticated/_workspace/finances')({
  component: FinancesPage,
})
