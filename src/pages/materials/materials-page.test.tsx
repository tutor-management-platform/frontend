import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'
import { materialResponse, materialSummaryResponse, materialsPageResponse } from '@/test/fixtures'
import { MaterialsPage } from './index'

function renderPage() {
  // A per-test client: retries off so an error state shows up immediately.
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return render(<MaterialsPage />, { wrapper: Wrapper })
}

describe('MaterialsPage', () => {
  it('lists the tutor materials with their type and size', async () => {
    server.use(
      http.get('*/api/materials', () =>
        HttpResponse.json(
          materialsPageResponse([
            materialSummaryResponse(),
            materialSummaryResponse({
              id: '13131313-1313-4131-8131-131313131313',
              title: 'Lesson recording',
              description: 'Week one, part two',
              fileName: 'lesson-01.mp4',
              mimeType: 'video/mp4',
              fileSizeBytes: 5_242_880,
            }),
          ]),
        ),
      ),
    )

    renderPage()

    expect(await screen.findByText('Present perfect')).toBeInTheDocument()
    expect(screen.getByText('present-perfect.pdf')).toBeInTheDocument()
    expect(screen.getByText('Bring the workbook')).toBeInTheDocument()
    expect(screen.getByText('PDF')).toBeInTheDocument()
    expect(screen.getByText('24 kB')).toBeInTheDocument()
    expect(screen.getByText('Lesson recording')).toBeInTheDocument()
    expect(screen.getByText('2 files')).toBeInTheDocument()
  })

  it('offers a tab for a previewable file and a download for the rest', async () => {
    server.use(
      http.get('*/api/materials', () =>
        HttpResponse.json(
          materialsPageResponse([
            materialSummaryResponse(),
            materialSummaryResponse({
              id: '13131313-1313-4131-8131-131313131313',
              title: 'Course plan',
              fileName: 'plan.docx',
              mimeType:
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            }),
          ]),
        ),
      ),
    )

    renderPage()

    expect(await screen.findByRole('button', { name: 'Open' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download' })).toBeInTheDocument()
  })

  it('switches to the list view and remembers the choice', async () => {
    server.use(
      http.get('*/api/materials', () =>
        HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
      ),
    )

    renderPage()
    expect(await screen.findByText('Present perfect')).toBeInTheDocument()

    expect(screen.getByText('Bring the workbook')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'List view' }))

    // A row is scannable: file name, type and size — the description belongs to
    // the card view.
    expect(screen.getByText('present-perfect.pdf')).toBeInTheDocument()
    expect(screen.queryByText('Bring the workbook')).not.toBeInTheDocument()
    expect(localStorage.getItem('materials.view')).toBe('list')

    localStorage.removeItem('materials.view')
  })

  it('invites an upload when the library is empty', async () => {
    server.use(http.get('*/api/materials', () => HttpResponse.json(materialsPageResponse([]))))

    renderPage()

    expect(await screen.findByText('No materials yet')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Upload file' })).not.toHaveLength(0)
  })

  it('leaves the description alone when only the title is renamed', async () => {
    let patched: unknown
    server.use(
      http.get('*/api/materials', () =>
        HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
      ),
      http.patch('*/api/materials/:id', async ({ request }) => {
        patched = await request.json()
        return HttpResponse.json(materialResponse({ title: 'Past simple' }))
      }),
    )

    renderPage()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Present perfect' }),
    )
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    const title = await screen.findByLabelText('Title')
    await userEvent.clear(title)
    await userEvent.type(title, 'Past simple')
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

    // Only the changed field travels: an untouched description is not sent as
    // null, which would clear it server-side.
    await vi.waitFor(() => expect(patched).toEqual({ title: 'Past simple' }))
  })

  it('explains a failed load and offers a retry', async () => {
    server.use(
      http.get('*/api/materials', () => new HttpResponse(null, { status: 500 })),
    )

    renderPage()

    expect(await screen.findByText('Materials did not load')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
