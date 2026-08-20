import { createFileRoute } from '@tanstack/react-router'
import {
  ensureStudent,
  StudentDetailPage,
  StudentDetailSkeleton,
  StudentLoadError,
  StudentNotFound,
} from '@/pages/student-detail'

export const Route = createFileRoute('/_authenticated/_workspace/students_/$studentId')({
  loader: ({ context, params }) => ensureStudent(context.queryClient, params.studentId),
  pendingComponent: StudentDetailSkeleton,
  notFoundComponent: StudentNotFound,
  errorComponent: StudentLoadError,
  component: StudentDetailRoute,
})

function StudentDetailRoute() {
  const { studentId } = Route.useParams()
  return <StudentDetailPage studentId={studentId} />
}
