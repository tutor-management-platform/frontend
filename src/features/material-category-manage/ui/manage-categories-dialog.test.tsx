import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'
import { materialCategoryResponse } from '@/test/fixtures'
import { ManageCategoriesDialog } from './manage-categories-dialog'

const CATEGORY_ID = '14141414-1414-4141-8141-141414141414'

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  return render(<ManageCategoriesDialog />, { wrapper: Wrapper })
}

async function openDialog() {
  renderDialog()
  await userEvent.click(screen.getByRole('button', { name: 'Categories' }))
}

describe('ManageCategoriesDialog', () => {
  it('lists the tutor categories', async () => {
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
    )

    await openDialog()

    expect(await screen.findByText('Grammar')).toBeInTheDocument()
    expect(screen.getByText('Vocabulary')).toBeInTheDocument()
  })

  it('invites the first category when there are none', async () => {
    server.use(http.get('*/api/material-categories', () => HttpResponse.json([])))

    await openDialog()

    expect(
      await screen.findByText('No categories yet. Add the first one below.'),
    ).toBeInTheDocument()
  })

  it('adds a category and clears the field', async () => {
    let created: unknown
    server.use(
      http.get('*/api/material-categories', () => HttpResponse.json([])),
      http.post('*/api/material-categories', async ({ request }) => {
        created = await request.json()
        return HttpResponse.json(materialCategoryResponse(), { status: 201 })
      }),
    )

    await openDialog()
    const field = await screen.findByLabelText('New category')
    await userEvent.type(field, 'Grammar')
    await userEvent.click(screen.getByRole('button', { name: 'Add category' }))

    await waitFor(() => expect(created).toEqual({ name: 'Grammar', color: 'SLATE' }))
    await waitFor(() => expect(field).toHaveValue(''))
  })

  it('renames a category in place', async () => {
    let renamed: unknown
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.patch(`*/api/material-categories/${CATEGORY_ID}`, async ({ request }) => {
        renamed = await request.json()
        return HttpResponse.json(materialCategoryResponse({ name: 'Vocabulary' }))
      }),
    )

    await openDialog()
    await userEvent.click(await screen.findByRole('button', { name: 'Rename Grammar' }))

    const field = screen.getByLabelText('Category name')
    await userEvent.clear(field)
    await userEvent.type(field, 'Vocabulary')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(renamed).toEqual({ name: 'Vocabulary', color: 'SLATE' }))
  })

  it('paints every swatch with its own colour token', async () => {
    server.use(http.get('*/api/material-categories', () => HttpResponse.json([])))

    await openDialog()
    const palette = await screen.findByRole('radiogroup', {
      name: 'Colour of the new category',
    })

    const swatches = within(palette).getAllByRole('radio')
    expect(swatches).toHaveLength(8)
    expect(within(palette).getByRole('radio', { name: 'Teal' })).toHaveStyle({
      backgroundColor: 'var(--category-teal)',
    })
    expect(within(palette).getByRole('radio', { name: 'Pink' })).toHaveStyle({
      backgroundColor: 'var(--category-pink)',
    })
  })

  it('adds a category in the picked colour', async () => {
    let created: unknown
    server.use(
      http.get('*/api/material-categories', () => HttpResponse.json([])),
      http.post('*/api/material-categories', async ({ request }) => {
        created = await request.json()
        return HttpResponse.json(materialCategoryResponse({ color: 'TEAL' }), { status: 201 })
      }),
    )

    await openDialog()
    await userEvent.type(await screen.findByLabelText('New category'), 'Grammar')
    const palette = screen.getByRole('radiogroup', { name: 'Colour of the new category' })
    await userEvent.click(within(palette).getByRole('radio', { name: 'Teal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add category' }))

    await waitFor(() => expect(created).toEqual({ name: 'Grammar', color: 'TEAL' }))
  })

  it('opens the rename form on the category current colour', async () => {
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse({ color: 'VIOLET' })]),
      ),
    )

    await openDialog()
    await userEvent.click(await screen.findByRole('button', { name: 'Rename Grammar' }))

    const palette = screen.getByRole('radiogroup', { name: 'Colour of Grammar' })
    expect(within(palette).getByRole('radio', { name: 'Violet' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('asks before deleting and says what happens to the materials', async () => {
    let deleted = false
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.delete(`*/api/material-categories/${CATEGORY_ID}`, () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await openDialog()
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Grammar' }))

    expect(
      screen.getByText('Delete Grammar? Its materials keep their files and lose the category.'),
    ).toBeInTheDocument()
    expect(deleted).toBe(false)

    await userEvent.click(screen.getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(deleted).toBe(true))
  })

  it('leaves the category alone when the deletion is called off', async () => {
    let deleted = false
    server.use(
      http.get('*/api/material-categories', () =>
        HttpResponse.json([materialCategoryResponse()]),
      ),
      http.delete(`*/api/material-categories/${CATEGORY_ID}`, () => {
        deleted = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await openDialog()
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Grammar' }))
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(deleted).toBe(false)
    expect(screen.getByText('Grammar')).toBeInTheDocument()
  })
})
