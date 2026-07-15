import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { WorkspacesPage } from '@/pages/workspaces'

const workspacesSearchSchema = z.object({
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/workspaces')({
  validateSearch: workspacesSearchSchema,
  component: WorkspacesRoute,
})

function WorkspacesRoute() {
  const { status } = Route.useSearch()
  return <WorkspacesPage status={status} />
}
