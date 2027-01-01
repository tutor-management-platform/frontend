import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import { delay, http, HttpResponse } from 'msw'
import type { HomeworkResponse, UpdateHomeworkRequest } from '@/shared/api'
import { routeTree } from '@/routeTree.gen'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import {
  UUID,
  homeworkResponse,
  homeworkSummaryResponse,
  pageResponse,
  userResponse,
  workspaceResponse,
  workspaceSummaryResponse,
} from '@/test/fixtures'
import { testQueryClient } from '@/test/query-client'

const TITLE = 'Grammar exercises'
const DESCRIPTION = /Exercises 1-5 on page 42\./

function renderApp(
  path: string,
  { role = 'TUTOR', failing = false }: { role?: 'TUTOR' | 'STUDENT'; failing?: boolean } = {},
) {
  const state = {
    homeworks: [homeworkResponse()] as HomeworkResponse[],
    failing,
    // The order in which the page asks for the homework and the student's work.
    log: [] as string[],
  }

  server.use(
    http.get('*/api/v1/users/me', () => dataResponse(userResponse({ role }))),
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
    http.get('*/api/v1/workspaces/:id', () => dataResponse(workspaceResponse())),
    http.get('*/api/v1/workspaces/:id/upcoming-lessons', () => dataResponse({ count: 0 })),
    http.get('*/api/v1/homeworks', () =>
      dataResponse(pageResponse(state.homeworks.map(homeworkSummaryResponse))),
    ),
    http.get('*/api/v1/homeworks/:id', async ({ params }) => {
      if (state.failing) return new HttpResponse(null, { status: 500 })
      await delay(50)
      state.log.push('homework answered')
      const homework = state.homeworks.find((candidate) => candidate.id === params.id)
      return homework
        ? dataResponse(homework)
        : HttpResponse.json({ message: 'Homework not found' }, { status: 404 })
    }),
    http.get('*/api/v1/homeworks/:id/attachments', () => dataResponse([])),
    http.get('*/api/v1/homeworks/:id/submission', () => {
      state.log.push('submission asked')
      return dataResponse(null)
    }),
    http.patch('*/api/v1/homeworks/:id', async ({ request, params }) => {
      const body = (await request.json()) as UpdateHomeworkRequest
      state.homeworks = state.homeworks.map((homework) =>
        homework.id === params.id ? ({ ...homework, ...body } as HomeworkResponse) : homework,
      )
      return new HttpResponse(null, { status: 204 })
    }),
    http.delete('*/api/v1/homeworks/:id', ({ params }) => {
      state.homeworks = state.homeworks.filter((homework) => homework.id !== params.id)
      return new HttpResponse(null, { status: 204 })
    }),
  )

  const queryClient = testQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return { state, router }
}

// jsdom applies no media queries, so the card list and the table both render:
// the card comes first in the DOM, the table row second.
async function rowLink() {
  const [, row] = await screen.findAllByRole('link', { name: TITLE })
  return row
}

const pageHeading = () => screen.findByRole('heading', { level: 1, name: TITLE })

describe('HomeworkDetailPage', () => {
  it('opens from a direct link for a tutor with everything the view had', async () => {
    renderApp(`/homeworks/${UUID.homework}`)

    await pageHeading()
    expect(screen.getByText(DESCRIPTION)).toBeInTheDocument()
    expect(screen.getByText('To do')).toBeInTheDocument()
    expect(await screen.findByText('Math tutoring')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Attachments' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Edit ${TITLE}` })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: `Delete ${TITLE}` })).toBeInTheDocument()
    expect(screen.getByText('Created')).toBeInTheDocument()
    expect(screen.getByText('Updated')).toBeInTheDocument()
  })

  it('opens from a direct link for a student, asking for their work alongside the homework', async () => {
    const { state } = renderApp(`/homeworks/${UUID.homework}`, { role: 'STUDENT' })

    await pageHeading()
    expect(screen.getByText(DESCRIPTION)).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Your work' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Edit ${TITLE}` })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add' })).not.toBeInTheDocument()
    expect(state.log.indexOf('submission asked')).toBeLessThan(
      state.log.indexOf('homework answered'),
    )
  })

  it('returns to the same page and filter of the homework list', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/homeworks?page=1&status=TODO')

    await user.click(await rowLink())
    await pageHeading()
    expect(router.state.location.pathname).toBe(`/homeworks/${UUID.homework}`)
    await user.click(screen.getByRole('button', { name: 'Back' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/homeworks'))
    expect(router.state.location.search).toEqual({ page: 1, status: 'TODO' })
  })

  it('returns to the homework tab of the workspace with the same page and filter', async () => {
    const user = userEvent.setup()
    const { router } = renderApp(
      `/workspaces/${UUID.workspace}?tab=homework&homeworkPage=1&homeworkStatus=TODO`,
    )

    expect(await screen.findByRole('tab', { name: 'Homework' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
    await user.click(await rowLink())
    await pageHeading()
    await user.click(screen.getByRole('button', { name: 'Back' }))

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(`/workspaces/${UUID.workspace}`),
    )
    expect(router.state.location.search).toEqual({
      tab: 'homework',
      homeworkPage: 1,
      homeworkStatus: 'TODO',
    })
    expect(await screen.findByRole('tab', { name: 'Homework' })).toHaveAttribute(
      'aria-selected',
      'true',
    )
  })

  it('says that an unknown homework was not found and links to the list', async () => {
    const user = userEvent.setup()
    const { router } = renderApp(`/homeworks/${UUID.otherMaterial}`)

    expect(await screen.findByText('Homework not found')).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back to homework' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/homeworks'))
  })

  it('offers a retry when the homework fails to load', async () => {
    const user = userEvent.setup()
    const { state } = renderApp(`/homeworks/${UUID.homework}`, { failing: true })

    expect(await screen.findByText('The homework did not load')).toBeInTheDocument()
    state.failing = false
    await user.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await pageHeading()).toBeInTheDocument()
  })

  it('shows the new values on the page after an edit', async () => {
    const user = userEvent.setup()
    renderApp(`/homeworks/${UUID.homework}`)

    await pageHeading()
    await user.click(screen.getByRole('button', { name: `Edit ${TITLE}` }))
    const form = await screen.findByRole('dialog', { name: 'Edit homework' })
    const title = await within(form).findByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Irregular verbs')
    await user.click(within(form).getByRole('button', { name: 'Save changes' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Irregular verbs' }),
    ).toBeInTheDocument()
  })

  it('shows the new values in the list after an edit from a row, keeping the description', async () => {
    const user = userEvent.setup()
    const { state } = renderApp('/homeworks?page=0')

    const [, editRow] = await screen.findAllByRole('button', { name: `Edit ${TITLE}` })
    await user.click(editRow)
    const form = await screen.findByRole('dialog', { name: 'Edit homework' })
    const title = await within(form).findByLabelText('Title')
    await user.clear(title)
    await user.type(title, 'Irregular verbs')
    await user.click(within(form).getByRole('button', { name: 'Save changes' }))

    expect(await screen.findAllByRole('link', { name: 'Irregular verbs' })).toHaveLength(2)
    expect(state.homeworks[0].description).toBe(homeworkResponse().description)
  })

  it('lands on the list without the homework after a delete from the page', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/homeworks?page=0')

    await user.click(await rowLink())
    await pageHeading()
    await user.click(screen.getByRole('button', { name: `Delete ${TITLE}` }))
    const confirm = await screen.findByRole('dialog', { name: 'Delete homework' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/homeworks'))
    expect(await screen.findByText('No homework yet')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: TITLE })).not.toBeInTheDocument()
  })

  it('does not show a homework deleted from its page when Forward returns to it', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/homeworks?page=0')

    await user.click(await rowLink())
    await pageHeading()
    await user.click(screen.getByRole('button', { name: `Delete ${TITLE}` }))
    const confirm = await screen.findByRole('dialog', { name: 'Delete homework' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))
    await screen.findByText('No homework yet')
    router.history.forward()

    expect(await screen.findByText('Homework not found')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: `Edit ${TITLE}` })).not.toBeInTheDocument()
  })

  it('does not show a homework deleted from a row when history returns to its page', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/homeworks?page=0')

    await user.click(await rowLink())
    await pageHeading()
    await user.click(screen.getByRole('button', { name: 'Back' }))
    const [, deleteRow] = await screen.findAllByRole('button', { name: `Delete ${TITLE}` })
    await user.click(deleteRow)
    const confirm = await screen.findByRole('dialog', { name: 'Delete homework' })
    await user.click(within(confirm).getByRole('button', { name: 'Delete' }))
    await screen.findByText('No homework yet')
    router.history.forward()

    expect(await screen.findByText('Homework not found')).toBeInTheDocument()
  })
})
