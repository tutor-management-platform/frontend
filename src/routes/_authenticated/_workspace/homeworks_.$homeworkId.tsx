import { createFileRoute } from '@tanstack/react-router'
import {
  ensureHomework,
  HomeworkDetailPage,
  HomeworkDetailSkeleton,
  HomeworkLoadError,
  HomeworkNotFound,
} from '@/pages/homework-detail'

export const Route = createFileRoute('/_authenticated/_workspace/homeworks_/$homeworkId')({
  loader: ({ context, params }) => ensureHomework(context.queryClient, params.homeworkId),
  pendingComponent: HomeworkDetailSkeleton,
  notFoundComponent: HomeworkNotFound,
  errorComponent: HomeworkLoadError,
  component: HomeworkDetailRoute,
})

function HomeworkDetailRoute() {
  const { homeworkId } = Route.useParams()
  return <HomeworkDetailPage homeworkId={homeworkId} />
}
