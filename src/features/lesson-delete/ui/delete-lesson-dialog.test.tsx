import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toLessonDetails } from '@/entities/lesson'
import { server } from '@/test/mocks/server'
import { lessonResponse } from '@/test/fixtures'
import { DeleteLessonDialog } from './delete-lesson-dialog'

function renderDialog(title: string | null = 'Past simple') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const onDeleted = vi.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(
    <DeleteLessonDialog
      lesson={toLessonDetails(lessonResponse({ title }))}
      timezone="Europe/Warsaw"
      locale="en"
      onDeleted={onDeleted}
    />,
    { wrapper },
  )
  return { onDeleted }
}

async function confirmDelete() {
  await userEvent.click(screen.getByRole('button', { name: 'Delete' }))
  await userEvent.click(await screen.findByRole('button', { name: 'Delete lesson' }))
}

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
    let deleted = false
    server.use(
      http.delete('*/api/lessons/:lessonId', () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { onDeleted } = renderDialog()

    await confirmDelete()

    await waitFor(() => expect(onDeleted).toHaveBeenCalledOnce())
    expect(deleted).toBe(true)
  })

  it('keeps the confirmation open when the delete fails', async () => {
    server.use(http.delete('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 500 })))
    const { onDeleted } = renderDialog()

    await confirmDelete()

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Delete lesson' })).toBeEnabled(),
    )
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(onDeleted).not.toHaveBeenCalled()
  })

  it('closes the confirmation for a lesson that is already gone', async () => {
    server.use(http.delete('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 404 })))
    const { onDeleted } = renderDialog()

    await confirmDelete()

    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(onDeleted).not.toHaveBeenCalled()
  })
})
