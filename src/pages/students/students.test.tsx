import { render, screen, waitFor } from '@testing-library/react'
import { createMemoryHistory, createRouter, RouterProvider } from '@tanstack/react-router'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { routeTree } from '@/routeTree.gen'
import { pageResponse, studentResponse, UUID } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryWrapper, testQueryClient } from '@/test/query-client'

function renderStudents(path = '/students') {
  const requested: URL[] = []
  server.use(
    http.get('*/api/v1/students', ({ request }) => {
      const url = new URL(request.url)
      requested.push(url)
      const archived = url.searchParams.get('status') === 'ARCHIVED'
      return dataResponse(
        pageResponse([
          archived
            ? studentResponse({ fullName: 'Olga Archived', status: 'ARCHIVED' })
            : studentResponse(),
        ]),
      )
    }),
    http.get('*/api/v1/students/:studentId', () =>
      dataResponse(studentResponse({ notes: 'Prefers evening lessons' })),
    ),
  )
  const queryClient = testQueryClient()
  const router = createRouter({
    routeTree,
    context: { queryClient },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  const Wrapper = queryWrapper(queryClient)
  render(
    <Wrapper>
      <RouterProvider router={router} />
    </Wrapper>,
  )
  return { requested, router }
}

describe('students', () => {
  it('lists the roster and narrows it to archived students', async () => {
    const user = userEvent.setup()
    const { requested, router } = renderStudents()

    expect(await screen.findByRole('link', { name: 'Ivan Student' })).toBeInTheDocument()
    expect(screen.getByText('ivan@example.com')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Archived' }))

    expect(await screen.findByRole('link', { name: 'Olga Archived' })).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ page: 0, status: 'ARCHIVED' })
    await waitFor(() => expect(requested.at(-1)?.searchParams.get('status')).toBe('ARCHIVED'))
  })

  it('opens a student with their note and leads back to the roster', async () => {
    const user = userEvent.setup()
    const { router } = renderStudents()

    await user.click(await screen.findByRole('link', { name: 'Ivan Student' }))

    expect(await screen.findByText('Prefers evening lessons')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe(`/students/${UUID.rosterEntry}`)
    expect(screen.getByRole('link', { name: 'Back to students' })).toHaveAttribute(
      'href',
      '/students?page=0',
    )
  })
})
