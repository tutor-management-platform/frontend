import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import type { LessonResponse } from '@/shared/api'
import { toLessonDetails } from '@/entities/lesson'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { DeleteLessonDialog } from './delete-lesson-dialog'
import { queryWrapper, testQueryClient } from '@/test/query-client'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderDialog(
  title: string | null = 'Past simple',
  overrides: Partial<LessonResponse> = {},
) {
  const queryClient = testQueryClient()
  const onDeleted = vi.fn()
  const wrapper = queryWrapper(queryClient)
  render(
    <DeleteLessonDialog
      lesson={toLessonDetails(lessonResponse({ title, ...overrides }))}
      timezone="Europe/Warsaw"
      locale="en"
      onDeleted={onDeleted}
    />,
    { wrapper },
  )
  return { onDeleted }
}

function captureDeletes() {
  const queries: string[] = []
  server.use(
    http.delete('*/api/v1/lessons/:lessonId', ({ request }) => {
      queries.push(new URL(request.url).search)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return queries
}

async function confirmDelete() {
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Delete lesson' }))
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('DeleteLessonDialog', () => {
  it('names the lesson and its time in the confirmation', async () => {
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('“Past simple”')
    // 17:00Z is 19:00 in Warsaw (CEST) on Tuesday, Sep 1 2026.
    expect(dialog).toHaveTextContent(/Tuesday, September 1.*7:00/)
  })

  it('names an untitled lesson generically', async () => {
    renderDialog(null)

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    expect(await screen.findByRole('alertdialog')).toHaveTextContent('“Lesson”')
  })

  it('deletes the lesson and closes the details once the API answers', async () => {
    const queries = captureDeletes()
    const { onDeleted } = renderDialog()

    await confirmDelete()

    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce())
    expect(queries).toEqual([''])
    expect(toast.success).toHaveBeenCalledWith('Lesson deleted')
  })

  it('keeps the confirmation open when the delete fails', async () => {
    server.use(
      http.delete('*/api/v1/lessons/:lessonId', () => new HttpResponse(null, { status: 500 })),
    )
    const { onDeleted } = renderDialog()

    await confirmDelete()

    await waitFor(() => expect(screen.getByRole('button', { name: 'Delete lesson' })).toBeEnabled())
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('closes the confirmation for a lesson that is already gone', async () => {
    server.use(
      http.delete('*/api/v1/lessons/:lessonId', () => new HttpResponse(null, { status: 404 })),
    )
    const { onDeleted } = renderDialog()

    await confirmDelete()

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(onDeleted).not.toHaveBeenCalled()
  })
})

describe('DeleteLessonDialog — a lesson of a series', () => {
  async function openQuestion() {
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
    return within(await screen.findByRole('alertdialog'))
  }

  it('deletes only this lesson by default', async () => {
    const queries = captureDeletes()
    const { onDeleted } = renderDialog('Past simple', { seriesId: UUID.series })

    const question = await openQuestion()
    expect(question.getByText('Which lessons do you want to delete?')).toBeInTheDocument()
    expect(question.getByRole('radio', { name: /^Only this lesson/ })).toBeChecked()
    expect(question.getByText(/Tuesday, September 1.*7:00/)).toBeInTheDocument()
    await userEvent.click(question.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce())
    expect(queries).toEqual(['?scope=this'])
    expect(toast.success).toHaveBeenCalledWith('Lesson deleted')
  })

  it('deletes the following lessons too, picked with the keyboard', async () => {
    const queries = captureDeletes()
    const { onDeleted } = renderDialog('Past simple', { seriesId: UUID.series })

    const question = await openQuestion()
    await waitFor(() =>
      expect(question.getByRole('radio', { name: /^Only this lesson/ })).toHaveFocus(),
    )
    await userEvent.keyboard('{ArrowDown}')
    await userEvent.click(question.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce())
    expect(queries).toEqual(['?scope=following'])
    expect(toast.success).toHaveBeenCalledWith('Lessons deleted')
  })

  it('starts from this lesson again when reopened', async () => {
    renderDialog('Past simple', { seriesId: UUID.series })

    const question = await openQuestion()
    await userEvent.click(question.getByRole('radio', { name: /^This and following/ }))
    await userEvent.click(question.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    const reopened = await openQuestion()
    expect(reopened.getByRole('radio', { name: /^Only this lesson/ })).toBeChecked()
  })
})
