import { createFileRoute } from '@tanstack/react-router'
import { WorkspacesPage } from '@/pages/workspaces'

export const Route = createFileRoute('/_authenticated/_workspace/workspaces')({
  component: WorkspacesPage,
})
