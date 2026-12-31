import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { delay, http, HttpResponse } from 'msw'
import { toWorkspace } from '@/entities/workspace'
import { queryKeys } from '@/shared/api'
import { UUID, workspaceResponse } from '@/test/fixtures'
import { dataResponse } from '@/test/mocks/responses'
import { server } from '@/test/mocks/server'
import { queryWrapper, testQueryClient } from '@/test/query-client'
import { WorkspaceArchiveActions } from './workspace-archive-actions'

type Answer = () => Response | Promise<Response>

function Actions() {
  const [open, setOpen] = useState(false)
  return (
    <WorkspaceArchiveActions
      workspace={toWorkspace(workspaceResponse())}
      confirmOpen={open}
      onConfirmOpenChange={setOpen}
    />
  )
}

/** Answers the count requests in turn; the last answer repeats. */
function renderActions(...answers: Answer[]) {
  const archived: unknown[] = []
  let asked = 0
  server.use(
    http.get('*/api/v1/workspaces/:id/upcoming-lessons', () =>
      answers[Math.min(asked++, answers.length - 1)](),
    ),
    http.patch('*/api/v1/workspaces/:id/archive', ({ params }) => {
      archived.push(params.id)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  const queryClient = testQueryClient()
  queryClient.setQueryData(queryKeys.lessons.series, [])
  render(<Actions />, { wrapper: queryWrapper(queryClient) })
  return { archived, queryClient }
}

const count = (value: number) => () => dataResponse({ count: value })

const openDialog = () => userEvent.click(screen.getByRole('button', { name: 'Archive' }))

describe('WorkspaceArchiveActions', () => {
  it.each([
    [0, 'It has no upcoming lessons to delete.'],
    [1, '1 upcoming lesson will be deleted. Activating the workspace does not bring it back.'],
    [5, '5 upcoming lessons will be deleted. Activating the workspace does not bring them back.'],
  ])('says what happens to %i upcoming lessons', async (value, text) => {
    renderActions(count(value))
    await openDialog()

    expect(await screen.findByText(text)).toBeInTheDocument()
  })

  it('archives on confirmation and refreshes the lessons', async () => {
    const { archived, queryClient } = renderActions(count(2))
    await openDialog()
    await screen.findByText(/^2 upcoming lessons/)

    await userEvent.click(screen.getByRole('button', { name: 'Archive workspace' }))

    await waitFor(() => expect(archived).toEqual([UUID.workspace]))
    await waitFor(() =>
      expect(queryClient.getQueryState(queryKeys.lessons.series)?.isInvalidated).toBe(true),
    )
  })

  it('waits for the number before it can be confirmed', async () => {
    renderActions(async () => {
      await delay('infinite')
      return new HttpResponse(null)
    })
    await openDialog()

    expect(await screen.findByRole('button', { name: 'Archive workspace' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeEnabled()
  })

  it('still warns and can be confirmed when the number does not load', async () => {
    const { archived } = renderActions(() => new HttpResponse(null, { status: 500 }))
    await openDialog()

    expect(
      await screen.findByText(
        'Its upcoming lessons will be deleted. Activating the workspace does not bring them back.',
      ),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Archive workspace' }))

    await waitFor(() => expect(archived).toHaveLength(1))
  })

  it('asks for the number again on every open', async () => {
    renderActions(count(2), count(3))
    await openDialog()
    await screen.findByText(/^2 upcoming lessons/)
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())

    await openDialog()

    expect(await screen.findByText(/^3 upcoming lessons/)).toBeInTheDocument()
  })
})
