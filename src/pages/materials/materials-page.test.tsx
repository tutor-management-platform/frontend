import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'
import {
  materialCategoryResponse,
  materialResponse,
  materialSummaryResponse,
  materialsPageResponse,
} from '@/test/fixtures'
import { MaterialsPage } from './index'

const navigate = vi.fn()

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigate,
}))

beforeEach(() => {
  navigate.mockClear()
  server.use(http.get('*/api/material-categories', () => HttpResponse.json([])))
})

function renderPage(props: { page?: number; categoryId?: string } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return render(<MaterialsPage page={props.page ?? 0} categoryId={props.categoryId} />, {
    wrapper: Wrapper,
  })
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

  it('shows the category by name in the edit dialog, not by id', async () => {
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.get('*/api/materials', () =>
        HttpResponse.json(
          materialsPageResponse([
            materialSummaryResponse({
              categoryId: '14141414-1414-4141-8141-141414141414',
            }),
          ]),
        ),
      ),
    )

    renderPage()
    await userEvent.click(
      await screen.findByRole('button', { name: 'Actions for Present perfect' }),
    )
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Edit' }))

    const dialog = await screen.findByRole('dialog')
    const trigger = within(dialog).getByLabelText('Category')
    expect(trigger).toHaveTextContent('Grammar')
    expect(trigger).not.toHaveTextContent('14141414')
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

    await vi.waitFor(() => expect(patched).toEqual({ title: 'Past simple' }))
  })

  it('tags a material with its category', async () => {
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse({ color: 'TEAL' })]),
      ),
      http.get('*/api/materials', () =>
        HttpResponse.json(
          materialsPageResponse([
            materialSummaryResponse({
              categoryId: '14141414-1414-4141-8141-141414141414',
            }),
          ]),
        ),
      ),
    )

    renderPage()

    await screen.findByText('Present perfect')
    const badge = screen
      .getAllByText('Grammar')
      .map((element) => element.closest('[data-slot="badge"]'))
      .find((element) => element !== null)

    expect(badge?.className).toContain('text-category-teal')
  })

  it('moves a material to a category straight from the card', async () => {
    let patched: unknown
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.get('*/api/materials', () =>
        HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
      ),
      http.patch('*/api/materials/:id', async ({ request }) => {
        patched = await request.json()
        return HttpResponse.json(materialResponse())
      }),
    )

    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Set category' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'Grammar' }))

    await waitFor(() =>
      expect(patched).toEqual({ categoryId: '14141414-1414-4141-8141-141414141414' }),
    )
  })

  it('tells the tutor there are no categories yet when picking one from the card', async () => {
    server.use(
      http.get('*/api/materials', () =>
        HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
      ),
    )

    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Set category' }))

    expect(await screen.findByText('No categories yet')).toBeInTheDocument()
  })

  it('takes a material out of its category from the card', async () => {
    let patched: unknown
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.get('*/api/materials', () =>
        HttpResponse.json(
          materialsPageResponse([
            materialSummaryResponse({
              categoryId: '14141414-1414-4141-8141-141414141414',
            }),
          ]),
        ),
      ),
      http.patch('*/api/materials/:id', async ({ request }) => {
        patched = await request.json()
        return HttpResponse.json(materialResponse({ categoryId: null }))
      }),
    )

    renderPage()

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Change the category of Present perfect',
      }),
    )
    await userEvent.click(await screen.findByRole('menuitemradio', { name: 'No category' }))

    await waitFor(() => expect(patched).toEqual({ categoryId: null }))
  })

  it('offers a chip per category next to an all-materials chip', async () => {
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([
          materialCategoryResponse(),
          materialCategoryResponse({
            id: '15151515-1515-4151-8151-151515151515',
            name: 'Vocabulary',
          }),
        ]),
      ),
      http.get('*/api/materials', () =>
        HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
      ),
    )

    renderPage()

    expect(await screen.findByRole('button', { name: 'Grammar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Vocabulary' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument()
  })

  it('puts the picked category in the URL and returns to the first page', async () => {
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.get('*/api/materials', () =>
        HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
      ),
    )

    renderPage({ page: 3 })
    await userEvent.click(await screen.findByRole('button', { name: 'Grammar' }))

    expect(navigate).toHaveBeenCalledWith({
      to: '/materials',
      search: { categoryId: '14141414-1414-4141-8141-141414141414', page: 0 },
    })
  })

  it('narrows the request to the category from the URL', async () => {
    let requestedCategory: string | null = null
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.get('*/api/materials', ({ request }) => {
        requestedCategory = new URL(request.url).searchParams.get('categoryId')
        return HttpResponse.json(materialsPageResponse([materialSummaryResponse()]))
      }),
    )

    renderPage({ categoryId: '14141414-1414-4141-8141-141414141414' })

    await screen.findByText('Present perfect')
    expect(requestedCategory).toBe('14141414-1414-4141-8141-141414141414')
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
