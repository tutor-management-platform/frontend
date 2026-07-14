import { createFileRoute } from '@tanstack/react-router'
import { WorkspacePage } from '@/pages/workspace'

export const Route = createFileRoute('/_authenticated/_workspace')({
  component: WorkspacePage,
})
