import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'

import { HomeworksPage } from '@/pages/homeworks'

const homeworksSearchSchema = z.object({
  page: z.number().catch(0),
  status: z.enum(['TODO', 'IN_PROGRESS', 'COMPLETED']).optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/homeworks')({
  validateSearch: homeworksSearchSchema,
  component: HomeworksRoute,
})

function HomeworksRoute() {
  const { page, status } = Route.useSearch()
  return <HomeworksPage page={page} status={status} />
}
