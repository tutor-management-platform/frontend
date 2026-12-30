import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { WorkspacesPage } from '@/pages/workspaces'

const workspacesSearchSchema = z.object({
  page: z.number().int().nonnegative().catch(0),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/workspaces')({
  validateSearch: workspacesSearchSchema,
  component: WorkspacesRoute,
})

function WorkspacesRoute() {
  const { page, status } = Route.useSearch()
  return <WorkspacesPage page={page} status={status} />
}
