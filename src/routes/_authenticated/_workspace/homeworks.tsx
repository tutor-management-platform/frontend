import { createFileRoute } from '@tanstack/react-router'
import { HomeworksPage } from '@/pages/homeworks'
import { z } from 'zod'

const searchSchema = z.object({
  page: z.number().catch(0),
  status: z.enum(['ALL', 'TODO', 'IN_PROGRESS', 'COMPLETED']).catch('ALL').optional(),
})

import type { HomeworkStatus } from '@/entities/homework'

function HomeworksRouteComponent() {
  const search = Route.useSearch()
  return <HomeworksPage page={search.page} status={search.status === 'ALL' ? undefined : (search.status as HomeworkStatus)} />
}

export const Route = createFileRoute('/_authenticated/_workspace/homeworks')({
  validateSearch: searchSchema,
  component: HomeworksRouteComponent,
})
