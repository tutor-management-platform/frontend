import { createFileRoute } from '@tanstack/react-router'
import { HomeworksPage } from '@/pages/homeworks'
import { z } from 'zod'

const searchSchema = z.object({
  page: z.number().catch(0),
  status: z.enum(['ALL', 'TODO', 'IN_PROGRESS', 'COMPLETED']).catch('ALL').optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/homeworks')({
  validateSearch: searchSchema,
  component: () => {
    const search = Route.useSearch()
    return <HomeworksPage page={search.page} status={search.status as any} />
  },
})
