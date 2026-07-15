import { createFileRoute } from '@tanstack/react-router'
import {
  ensureWorkspace,
  WorkspaceDetailPage,
  WorkspaceDetailSkeleton,
  WorkspaceLoadError,
  WorkspaceNotFound,
} from '@/pages/workspace-detail'

export const Route = createFileRoute('/_authenticated/_workspace/workspaces_/$workspaceId')({
  loader: ({ context, params }) => ensureWorkspace(context.queryClient, params.workspaceId),
  pendingComponent: WorkspaceDetailSkeleton,
  notFoundComponent: WorkspaceNotFound,
  errorComponent: WorkspaceLoadError,
  component: WorkspaceDetailRoute,
})

function WorkspaceDetailRoute() {
  const { workspaceId } = Route.useParams()
  return <WorkspaceDetailPage workspaceId={workspaceId} />
}
