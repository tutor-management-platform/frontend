import { QueryObserver } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { toWorkspace } from '@/entities/workspace'
import type { WorkspaceDeletionResponse, WorkspaceResponse } from '@/shared/api'
import { queryKeys } from '@/shared/api'
import { UUID, workspaceResponse } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { DeleteWorkspaceDialog } from './delete-workspace-dialog'

const router = vi.hoisted(() => ({
  navigate: vi.fn(),
  state: { location: { pathname: '' } },
}))
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-router')>()),
  useRouter: () => router,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

type Answer = () => Response | Promise<Response>

const numbers =
  (overrides: Partial<WorkspaceDeletionResponse> = {}) =>
  () =>
    dataResponse({
      blockingLessons: 0,
      upcomingLessons: 0,
      homeworks: 0,
      submissions: 0,
      ...overrides,
    } satisfies WorkspaceDeletionResponse)

/** Answers the requests for the numbers in turn; the last answer repeats. */
async function openDialog(
  answers: Answer[],
  {
    status = 204,
    workspace = {},
    answerDelay = 0,
  }: {
    status?: number
    workspace?: Partial<WorkspaceResponse>
    answerDelay?: number | 'infinite'
  } = {},
) {
  const deleted: unknown[] = []
  const onArchive = vi.fn()
  let asked = 0
  server.use(
    http.get('*/api/v1/workspaces/:id/deletion', () =>
      answers[Math.min(asked++, answers.length - 1)](),
    ),
    http.delete('*/api/v1/workspaces/:id', async ({ params }) => {
      deleted.push(params.id)
      await delay(answerDelay)
      return new HttpResponse(null, { status })
    }),
  )
  const queryClient = testQueryClient()
  queryClient.setQueryData(queryKeys.lessons.series, [])
  queryClient.setQueryData(queryKeys.homework.list(), [])
  queryClient.setQueryData(queryKeys.workspaces.list(undefined, 0), [])
  render(
    <DeleteWorkspaceDialog
      workspace={toWorkspace(workspaceResponse(workspace))}
      onArchive={onArchive}
    />,
    { wrapper: queryWrapper(queryClient) },
  )
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Delete workspace' }))
  const dialog = await screen.findByRole('alertdialog')
  return { user, dialog, deleted, onArchive, queryClient }
}

const submit = () => screen.getByRole('button', { name: 'Delete workspace' })

beforeEach(() => {
  vi.clearAllMocks()
  router.state.location.pathname = `/workspaces/${UUID.workspace}`
})

describe('DeleteWorkspaceDialog', () => {
  it('says what is lost with the workspace', async () => {
    const { dialog } = await openDialog([
      numbers({ upcomingLessons: 5, homeworks: 1, submissions: 3 }),
    ])

    expect(await screen.findByText('5 upcoming lessons')).toBeInTheDocument()
    expect(screen.getByText('1 homework assignment')).toBeInTheDocument()
    expect(screen.getByText('3 submissions of students')).toBeInTheDocument()
    expect(dialog).toHaveTextContent('“Math tutoring” will be deleted for good.')
  })

  it('leaves out what the workspace does not have', async () => {
    await openDialog([numbers({ homeworks: 2 })])

    expect(await screen.findByText('2 homework assignments')).toBeInTheDocument()
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })

  it('says that an empty workspace loses nothing', async () => {
    await openDialog([numbers()])

    expect(
      await screen.findByText('It has no upcoming lessons and no homework.'),
    ).toBeInTheDocument()
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument()
  })

  it.each([204, 404])('leaves for the list when the API answers %i', async (status) => {
    const { user, deleted, queryClient } = await openDialog([numbers()], { status })
    await waitFor(() => expect(submit()).toBeEnabled())

    await user.click(submit())

    await waitFor(() =>
      expect(router.navigate).toHaveBeenCalledExactlyOnceWith({
        to: '/workspaces',
        search: { page: 0 },
      }),
    )
    expect(deleted).toEqual([UUID.workspace])
    expect(toast.success).toHaveBeenCalledTimes(status === 204 ? 1 : 0)
    expect(toast.error).not.toHaveBeenCalled()
    expect(queryClient.getQueryData(queryKeys.workspaces.list(undefined, 0))).toBeUndefined()
    for (const key of [queryKeys.lessons.series, queryKeys.homework.list()]) {
      expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true)
    }
  })

  it('stays open until the workspace is deleted', async () => {
    const { user, dialog } = await openDialog([numbers()], { answerDelay: 'infinite' })
    await waitFor(() => expect(submit()).toBeEnabled())

    await user.click(submit())

    await waitFor(() => expect(screen.getByRole('button', { name: 'Cancel' })).toBeDisabled())
    await user.keyboard('{Escape}')
    expect(dialog).toBeInTheDocument()
    expect(dialog).not.toHaveAttribute('data-closed')
  })

  it('loads the open list again and moves nobody when the tutor has left the page', async () => {
    const { user, queryClient } = await openDialog([numbers()], { answerDelay: 50 })
    await waitFor(() => expect(submit()).toBeEnabled())
    const loadList = vi.fn(() => Promise.resolve(['without the deleted one']))
    const list = queryKeys.workspaces.list(undefined, 0)
    const close = new QueryObserver(queryClient, {
      queryKey: list,
      queryFn: loadList,
      staleTime: Infinity,
    }).subscribe(() => {})
    expect(loadList).not.toHaveBeenCalled()

    await user.click(submit())
    router.state.location.pathname = '/workspaces'

    await waitFor(() => expect(queryClient.getQueryData(list)).toEqual(['without the deleted one']))
    expect(loadList).toHaveBeenCalledOnce()
    expect(router.navigate).not.toHaveBeenCalled()
    close()
  })

  it('explains why the workspace stays and offers to archive it', async () => {
    const { user, dialog, onArchive } = await openDialog([
      numbers({ blockingLessons: 3, upcomingLessons: 1 }),
    ])

    expect(await screen.findByText(/^3 lessons have already started/)).toBeInTheDocument()
    expect(dialog).toHaveAccessibleName('This workspace cannot be deleted')
    expect(screen.queryByRole('button', { name: 'Delete workspace' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Archive instead' }))

    expect(onArchive).toHaveBeenCalledOnce()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
  })

  it('only explains it for an archived workspace', async () => {
    await openDialog([numbers({ blockingLessons: 1 })], { workspace: { status: 'ARCHIVED' } })

    expect(await screen.findByText(/^1 lesson has already started/)).toBeInTheDocument()
    expect(screen.getAllByRole('button')).toEqual([screen.getByRole('button', { name: 'Close' })])
  })

  it('shows the new reason when a lesson blocks the deletion meanwhile', async () => {
    const { user } = await openDialog([numbers(), numbers({ blockingLessons: 1 })], { status: 409 })
    await waitFor(() => expect(submit()).toBeEnabled())

    await user.click(submit())

    expect(await screen.findByText(/^1 lesson has already started/)).toBeInTheDocument()
    expect(toast.error).toHaveBeenCalledExactlyOnceWith('Could not delete the workspace')
    expect(router.navigate).not.toHaveBeenCalled()
  })

  it('cannot be confirmed before the numbers arrive', async () => {
    await openDialog([
      async () => {
        await delay('infinite')
        return new HttpResponse(null)
      },
    ])

    expect(submit()).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
  })

  it('cannot be confirmed when the numbers do not load, and asks again when reopened', async () => {
    const { user } = await openDialog([
      () => new HttpResponse(null, { status: 500 }),
      numbers({ homeworks: 2 }),
    ])

    expect(await screen.findByText(/^Could not check what will be deleted/)).toBeInTheDocument()
    expect(submit()).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    await user.click(submit())

    expect(await screen.findByText('2 homework assignments')).toBeInTheDocument()
    expect(submit()).toBeEnabled()
  })
})
