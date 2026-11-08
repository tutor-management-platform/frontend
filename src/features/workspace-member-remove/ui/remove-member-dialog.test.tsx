import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toWorkspaceMember } from '@/entities/workspace'
import { server } from '@/test/mocks/server'
import { UUID, workspaceMemberResponse } from '@/test/fixtures'
import { RemoveMemberDialog } from './remove-member-dialog'

function renderDialog() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(
    <RemoveMemberDialog
      workspaceId={UUID.workspace}
      member={toWorkspaceMember(workspaceMemberResponse())}
    />,
    { wrapper },
  )
}

function captureRemovals() {
  const removed: unknown[] = []
  server.use(
    http.delete('*/api/workspaces/:workspaceId/students/:tutorStudentId', ({ params }) => {
      removed.push(params.tutorStudentId)
      return new HttpResponse(null, { status: 204 })
    }),
  )
  return removed
}

describe('RemoveMemberDialog', () => {
  it('says the student loses access, not their data', async () => {
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Remove Ivan Student' }))

    const dialog = await screen.findByRole('alertdialog')
    expect(dialog).toHaveTextContent('Ivan Student loses access to this workspace')
    expect(dialog).not.toHaveTextContent(/delete/i)
  })

  it('removes the student once confirmed', async () => {
    const removed = captureRemovals()
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Remove Ivan Student' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(removed).toEqual([UUID.rosterEntry]))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  })

  it('keeps the student when the tutor cancels', async () => {
    const removed = captureRemovals()
    renderDialog()

    await userEvent.click(screen.getByRole('button', { name: 'Remove Ivan Student' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Cancel' }))

    expect(removed).toEqual([])
  })
})
