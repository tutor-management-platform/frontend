import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { toast } from 'sonner'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { UUID, homeworkResponse, pageResponse, workspaceSummaryResponse } from '@/test/fixtures'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { CreateHomeworkDialog } from './create-homework-dialog'

function renderDialog() {
  const created: unknown[] = []
  server.use(
    http.get('*/api/v1/workspaces', () => dataResponse(pageResponse([workspaceSummaryResponse()]))),
    http.post('*/api/v1/homeworks', async ({ request }) => {
      created.push(await request.json())
      return dataResponse(homeworkResponse({ title: 'Past simple' }), { status: 201 })
    }),
  )
  render(<CreateHomeworkDialog workspaceId={UUID.workspace} />, {
    wrapper: queryWrapper(testQueryClient()),
  })
  return created
}

beforeEach(() => {
  vi.spyOn(toast, 'success').mockImplementation(() => 'id')
})

describe('CreateHomeworkDialog', () => {
  it('assigns homework to the workspace with its due date and closes', async () => {
    const user = userEvent.setup()
    const created = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Assign homework' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Title'), 'Past simple')
    await user.type(within(dialog).getByLabelText('Description'), 'Exercises 1-5')
    await user.type(within(dialog).getByLabelText('Due date'), '2026-11-20')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    await waitFor(() =>
      expect(created).toEqual([
        {
          title: 'Past simple',
          description: 'Exercises 1-5',
          workspaceId: UUID.workspace,
          status: 'TODO',
          dueDate: '2026-11-20T00:00:00Z',
        },
      ]),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(toast.success).toHaveBeenCalledWith('Past simple assigned')
  })

  it('asks for a title before assigning', async () => {
    const user = userEvent.setup()
    const created = renderDialog()

    await user.click(screen.getByRole('button', { name: 'Assign homework' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Assign' }))

    expect(await within(dialog).findByText('Give the homework a title')).toBeInTheDocument()
    expect(created).toEqual([])
  })
})
