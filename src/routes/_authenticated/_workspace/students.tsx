import { createFileRoute } from '@tanstack/react-router'
import { StudentsPage } from '@/pages/students'

export const Route = createFileRoute('/_authenticated/_workspace/students')({
  component: StudentsPage,
})
