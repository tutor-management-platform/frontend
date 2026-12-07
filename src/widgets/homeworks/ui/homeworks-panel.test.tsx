import { useState } from 'react'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { http, HttpResponse } from 'msw'
import type {
  HomeworkResponse,
  HomeworkSubmissionResponse,
  UpdateHomeworkRequest,
} from '@/shared/api'
import type { HomeworkStatus } from '@/entities/homework'
import { server } from '@/test/mocks/server'
import {
  homeworkResponse,
  pageResponse,
  userResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { HomeworksPanel } from './homeworks-panel'

const TITLE = 'Grammar exercises'

function renderPanel({ role = 'TUTOR' }: { role?: 'TUTOR' | 'STUDENT' } = {}) {
  const state = {
    homeworks: [homeworkResponse()] as HomeworkResponse[],
    patches: [] as unknown[],
    submission: null as HomeworkSubmissionResponse | null,
  }

  server.use(
    http.get('*/api/users/me', () => HttpResponse.json(userResponse({ role }))),
    http.get('*/api/workspaces', () => HttpResponse.json(pageResponse([workspaceSummaryResponse()]))),
    http.get('*/api/homeworks', () => HttpResponse.json(pageResponse(state.homeworks))),
    http.get('*/api/homeworks/:id/attachments', () => HttpResponse.json([])),
    http.get('*/api/homeworks/:id/submission', () => HttpResponse.json(state.submission)),
    http.patch('*/api/homeworks/:id', async ({ request, params }) => {
      const body = (await request.json()) as UpdateHomeworkRequest
      state.patches.push(body)
      state.homeworks = state.homeworks.map((homework) =>
        homework.id === params.id ? { ...homework, ...body } as HomeworkResponse : homework,
      )
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete('*/api/homeworks/:id', ({ params }) => {
      state.homeworks = state.homeworks.filter((homework) => homework.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
  )

  const rootRoute = createRootRoute({ component: Outlet })
  const homeworksRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/homeworks',
    component: function Homeworks() {
      const [page, setPage] = useState(0)
      const [status, setStatus] = useState<HomeworkStatus>()
      return (
        <HomeworksPanel
          page={page}
          status={status}
          onPageChange={setPage}
          onStatusChange={setStatus}
        />
      )
    },
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([homeworksRoute]),
    history: createMemoryHistory({ initialEntries: ['/homeworks'] }),
  })
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )

  return { state, router }
}

// jsdom applies no media queries, so the card list and the table both render:
// the card comes first in the DOM, the table row second.
async function openers() {
  const [card, row] = await screen.findAllByRole('button', { name: TITLE })
  return { card, row }
}

describe('HomeworksPanel full-screen view', () => {
  it('does not load workspaces until a homework is opened', async () => {
    const user = userEvent.setup()
    const requested: string[] = []
    server.events.on('request:start', ({ request }) => {
      const url = new URL(request.url)
      // The create dialog asks for ACTIVE workspaces on its own; the view asks for all.
      if (url.pathname === '/api/workspaces' && !url.searchParams.has('status')) {
        requested.push(request.url)
      }
    })
    renderPanel()

    const { row } = await openers()
    expect(requested).toHaveLength(0)

    await user.click(row)
    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(requested).toHaveLength(1)
    server.events.removeAllListeners()
  })

  it('opens a homework from its table row with the whole description', async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click((await openers()).row)

    const view = await screen.findByRole('dialog', { name: TITLE })
    expect(within(view).getByText(/Exercises 1-5 on page 42\./)).toBeInTheDocument()
    expect(within(view).getByText(/Write the answers in the notebook\./)).toBeInTheDocument()
    expect(within(view).getByText('To do')).toBeInTheDocument()
    expect(await within(view).findByText('Math tutoring')).toBeInTheDocument()
    expect(within(view).getByText('Created')).toBeInTheDocument()
    expect(within(view).getByText('Updated')).toBeInTheDocument()
    expect(within(view).getByRole('heading', { name: 'Attachments' })).toBeInTheDocument()
  })

  it('opens a homework from its card on a narrow screen', async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click((await openers()).card)

    expect(await screen.findByRole('dialog', { name: TITLE })).toBeInTheDocument()
  })

  it('opens from the keyboard and returns focus to the row on close', async () => {
    const user = userEvent.setup()
    renderPanel()
    const { row } = await openers()

    row.focus()
    await user.keyboard('{Enter}')
    await screen.findByRole('dialog', { name: TITLE })
    await user.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await waitFor(() => expect(row).toHaveFocus())
  })

  it('closes on the back button and keeps the list', async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click((await openers()).row)
    await user.click(await screen.findByRole('button', { name: 'Back' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(screen.getAllByRole('button', { name: TITLE })).toHaveLength(2)
  })

  it('closes on the browser back gesture', async () => {
    const user = userEvent.setup()
    const { router } = renderPanel()

    await user.click((await openers()).row)
    await screen.findByRole('dialog', { name: TITLE })
    router.history.back()

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/homeworks')
  })

  it('shows a student the homework to hand in, without the tutor actions', async () => {
    const user = userEvent.setup()
    renderPanel({ role: 'STUDENT' })

    await user.click((await openers()).row)

    const view = await screen.findByRole('dialog', { name: TITLE })
    expect(within(view).getByText(/Exercises 1-5 on page 42\./)).toBeInTheDocument()
    expect(within(view).queryByRole('button', { name: `Edit ${TITLE}` })).not.toBeInTheDocument()
    expect(within(view).queryByRole('button', { name: `Delete ${TITLE}` })).not.toBeInTheDocument()
    expect(within(view).getByRole('heading', { name: 'Attachments' })).toBeInTheDocument()
    expect(within(view).queryByRole('button', { name: 'Add' })).not.toBeInTheDocument()
    expect(await within(view).findByRole('heading', { name: 'Your work' })).toBeInTheDocument()
  })

  it('shows a student their progress instead of the homework status', async () => {
    renderPanel({ role: 'STUDENT' })

    expect(await screen.findAllByText('Overdue')).not.toHaveLength(0)
    expect(screen.queryByRole('group', { name: 'Filter homework by status' })).not.toBeInTheDocument()
  })

  it('shows the new values after an edit from the view', async () => {
    const user = userEvent.setup()
    const { state } = renderPanel()

    await user.click((await openers()).row)
    const view = await screen.findByRole('dialog', { name: TITLE })
    await user.click(within(view).getByRole('button', { name: `Edit ${TITLE}` }))

    const form = await screen.findByRole('dialog', { name: 'Edit homework' })
    const title = within(form).getByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Reading log')
    await user.click(within(form).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findByRole('dialog', { name: 'Reading log' })).toBeInTheDocument()
    expect(state.patches).toHaveLength(1)
  })

  it('closes after a delete and refreshes the list', async () => {
    const user = userEvent.setup()
    renderPanel()

    await user.click((await openers()).row)
    const view = await screen.findByRole('dialog', { name: TITLE })
    await user.click(within(view).getByRole('button', { name: `Delete ${TITLE}` }))
    const confirm = await screen.findByRole('dialog', { name: 'Delete homework' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByText('No homework yet')).toBeInTheDocument()
  })
})
