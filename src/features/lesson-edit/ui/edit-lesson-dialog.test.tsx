import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import type { UpdateLessonRequest } from '@/shared/api'
import { toLessonDetails } from '@/entities/lesson'
import { server } from '@/test/mocks/server'
import { lessonResponse, pageResponse, workspaceSummaryResponse } from '@/test/fixtures'
import { EditLessonDialog } from './edit-lesson-dialog'

const lesson = toLessonDetails(
  lessonResponse({
    title: 'Past simple',
    description: 'Bring the workbook',
    meetingUrl: 'https://meet.example.com/abc',
    price: '150.00',
    currency: 'PLN',
  }),
)

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<EditLessonDialog lesson={lesson} timezone="Europe/Warsaw" />, { wrapper })
}

function capturePatch(status = 200) {
  const sent: { body?: UpdateLessonRequest; calls: number } = { calls: 0 }
  server.use(
    http.patch('*/api/lessons/:lessonId', async ({ request }) => {
      sent.calls += 1
      sent.body = (await request.json()) as UpdateLessonRequest
      return status === 200
        ? HttpResponse.json(lessonResponse())
        : new HttpResponse(null, { status })
    }),
  )
  return sent
}

async function openDialog() {
  await userEvent.click(screen.getByRole('button', { name: 'Edit' }))
  return screen.findByRole('dialog')
}

beforeEach(() => {
  server.use(
    http.get('*/api/workspaces', () => HttpResponse.json(pageResponse([workspaceSummaryResponse()]))),
  )
})

describe('EditLessonDialog', () => {
  it('opens pre-filled with the lesson in the tutor timezone', async () => {
    renderDialog()

    await openDialog()

    expect(screen.getByLabelText('Date')).toHaveValue('2026-09-01')
    expect(screen.getByLabelText('Start time')).toHaveValue('19:00')
    expect(screen.getByLabelText('Title')).toHaveValue('Past simple')
    expect(screen.getByLabelText('Description')).toHaveValue('Bring the workbook')
    expect(screen.getByLabelText('Meeting link')).toHaveValue('https://meet.example.com/abc')
    expect(screen.getByLabelText('Price')).toHaveValue(150)
  })

  it('sends only the fields the tutor changed and closes', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.clear(screen.getByLabelText('Title'))
    await userEvent.type(screen.getByLabelText('Title'), 'Past perfect')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent.body).toEqual({ title: 'Past perfect' })
  })

  it('clears an emptied field with null', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.clear(screen.getByLabelText('Description'))
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.body).toEqual({ description: null }))
  })

  it('closes without a request when nothing changed', async () => {
    const sent = capturePatch()
    renderDialog()
    await openDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(sent.calls).toBe(0)
  })

  it('stays open when the save fails', async () => {
    const sent = capturePatch(500)
    renderDialog()
    await openDialog()

    await userEvent.type(screen.getByLabelText('Title'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(sent.calls).toBe(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' })).toBeEnabled())
    expect(screen.getByRole('dialog')).toBeInTheDocument()
  })

  it('closes for a lesson that is already gone', async () => {
    capturePatch(404)
    renderDialog()
    await openDialog()

    await userEvent.type(screen.getByLabelText('Title'), '!')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
