import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { StudentsPage } from '@/pages/students'


const studentsSearchSchema = z.object({
  page: z.number().catch(0),
  status: z.enum(['ACTIVE', 'ARCHIVED', 'ALL']).catch('ACTIVE'),
})

export const Route = createFileRoute('/_authenticated/_workspace/students')({
  validateSearch: studentsSearchSchema,
  component: StudentsRoute,
})

function StudentsRoute() {
  const { page = 0, status = 'ACTIVE' } = Route.useSearch()
  const queryStatus = status === 'ALL' ? undefined : status
  
  return <StudentsPage page={page} status={queryStatus} />
}
