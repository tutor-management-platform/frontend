import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { CreateLessonRequest } from '@/shared/api'
import { server } from '@/test/mocks/server'
import { lessonResponse, pageResponse } from '@/test/fixtures'
import { CreateLessonDialog } from './create-lesson-dialog'

function renderDialog(props: Partial<Parameters<typeof CreateLessonDialog>[0]> = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const onOpenChange = vi.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(
    <CreateLessonDialog
      open
      onOpenChange={onOpenChange}
      timezone="Europe/Warsaw"
      initialDate="2026-09-01"
      initialTime="19:00"
      {...props}
    />,
    { wrapper },
  )
  return { onOpenChange, queryClient }
}

beforeEach(() => {
  server.use(
    http.get('/api/workspaces', () => HttpResponse.json(pageResponse([]))),
  )
})

describe('CreateLessonDialog', () => {
  it('sends the wall-clock time as a UTC instant', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    const { onOpenChange } = renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    // 19:00 in Warsaw (CEST, UTC+2) on Sep 1 2026 = 17:00Z.
    await waitFor(() => expect(body?.scheduledStart).toBe('2026-09-01T17:00:00.000Z'))
    expect(body?.durationMinutes).toBe(60)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it('omits currency when no price is entered', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body).toBeDefined())
    expect(body?.price).toBeUndefined()
    expect(body?.currency).toBeUndefined()
  })

  it('sends price and currency together when a price is entered', async () => {
    let body: CreateLessonRequest | undefined
    server.use(
      http.post('/api/lessons', async ({ request }) => {
        body = (await request.json()) as CreateLessonRequest
        return HttpResponse.json(lessonResponse(), { status: 201 })
      }),
    )
    renderDialog()

    await userEvent.type(screen.getByLabelText('Price'), '150')
    await userEvent.click(screen.getByRole('button', { name: 'Create lesson' }))

    await waitFor(() => expect(body?.price).toBe('150'))
    expect(body?.currency).toBe('EUR')
  })

  it('rejects a nonexistent local time (DST spring-forward gap)', async () => {
    renderDialog({ initialDate: '2026-03-29', initialTime: '02:30' })

    const submit = screen.getByRole('button', { name: 'Create lesson' })
    await waitFor(() => expect(submit).toBeDisabled())
  })
})
