import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { StudentsPage } from '@/pages/students'

const studentsSearchSchema = z.object({
  page: z.number().catch(0),
  status: z.enum(['ACTIVE', 'ARCHIVED']).optional(),
})

export const Route = createFileRoute('/_authenticated/_workspace/students')({
  validateSearch: studentsSearchSchema,
  component: StudentsRoute,
})

function StudentsRoute() {
  const { page, status } = Route.useSearch()
  return <StudentsPage page={page} status={status} />
}
