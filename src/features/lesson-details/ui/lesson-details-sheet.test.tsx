import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { lessonResponse, UUID } from '@/test/fixtures'
import { LessonDetailsSheet } from './lesson-details-sheet'

function renderSheet() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(
    <LessonDetailsSheet
      lessonId={UUID.lesson}
      workspaceNames={new Map()}
      timezone="Europe/Warsaw"
      locale="en"
      onClose={vi.fn()}
      actions={(lesson) => <button type="button">Act on {lesson.title}</button>}
    />,
    { wrapper },
  )
}

describe('LessonDetailsSheet', () => {
  it('offers the actions for the loaded lesson', async () => {
    server.use(
      http.get('*/api/lessons/:lessonId', () =>
        HttpResponse.json(lessonResponse({ title: 'Past simple' })),
      ),
    )
    renderSheet()

    expect(await screen.findByRole('button', { name: 'Act on Past simple' })).toBeInTheDocument()
  })

  it('offers no actions for a lesson that is gone', async () => {
    server.use(http.get('*/api/lessons/:lessonId', () => new HttpResponse(null, { status: 404 })))
    renderSheet()

    expect(await screen.findByText('Lesson not found')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Act on/ })).not.toBeInTheDocument()
  })
})
