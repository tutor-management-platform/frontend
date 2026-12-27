import { QueryClient } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'

import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { materialCategoryResponse } from '@/test/fixtures'
import { ManageCategoriesDialog } from './manage-categories-dialog'
import { queryWrapper } from '@/test/query-client'

const CATEGORY_ID = '14141414-1414-4141-8141-141414141414'

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  })

  const Wrapper = queryWrapper(queryClient)

  return render(<ManageCategoriesDialog />, { wrapper: Wrapper })
}

async function openDialog() {
  renderDialog()
  await userEvent.click(screen.getByRole('button', { name: 'Categories' }))
}

describe('ManageCategoriesDialog', () => {
  it('lists the tutor categories', async () => {
    server.use(
      http.get('*/api/v1/material-categories', () =>
        dataResponse([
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

  it('starts from an empty list and adds a category in the picked colour, then clears the field', async () => {
    let created: unknown
    server.use(
      http.get('*/api/v1/material-categories', () => dataResponse([])),
      http.post('*/api/v1/material-categories', async ({ request }) => {
        created = await request.json()
        return dataResponse(materialCategoryResponse({ color: 'TEAL' }), { status: 201 })
      }),
    )

    await openDialog()

    expect(
      await screen.findByText('No categories yet. Add the first one below.'),
    ).toBeInTheDocument()
    const palette = screen.getByRole('radiogroup', { name: 'Colour of the new category' })
    expect(within(palette).getAllByRole('radio')).toHaveLength(8)
    expect(within(palette).getByRole('radio', { name: 'Slate' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    const field = screen.getByLabelText('New category')
    await userEvent.type(field, 'Grammar')
    await userEvent.click(within(palette).getByRole('radio', { name: 'Teal' }))
    await userEvent.click(screen.getByRole('button', { name: 'Add category' }))

    await waitFor(() => expect(created).toEqual({ name: 'Grammar', color: 'TEAL' }))
    await waitFor(() => expect(field).toHaveValue(''))
  })

  it('opens the rename form on the current colour and saves the new name in place', async () => {
    let renamed: unknown
    server.use(
      http.get('*/api/v1/material-categories', () =>
        dataResponse([materialCategoryResponse({ color: 'VIOLET' })]),
      ),
      http.patch(`*/api/v1/material-categories/${CATEGORY_ID}`, async ({ request }) => {
        renamed = await request.json()
        return dataResponse(materialCategoryResponse({ name: 'Vocabulary' }))
      }),
    )

    await openDialog()
    await userEvent.click(await screen.findByRole('button', { name: 'Rename Grammar' }))

    const palette = screen.getByRole('radiogroup', { name: 'Colour of Grammar' })
    expect(within(palette).getByRole('radio', { name: 'Violet' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    const field = screen.getByLabelText('Category name')
    await userEvent.clear(field)
    await userEvent.type(field, 'Vocabulary')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() => expect(renamed).toEqual({ name: 'Vocabulary', color: 'VIOLET' }))
  })

  it('asks before deleting and says what happens to the materials', async () => {
    let deleted = false
    server.use(
      http.get('*/api/v1/material-categories', () => dataResponse([materialCategoryResponse()])),
      http.delete(`*/api/v1/material-categories/${CATEGORY_ID}`, () => {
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
      http.get('*/api/v1/material-categories', () => dataResponse([materialCategoryResponse()])),
      http.delete(`*/api/v1/material-categories/${CATEGORY_ID}`, () => {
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
