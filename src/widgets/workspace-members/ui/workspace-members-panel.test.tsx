import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/mocks/server'
import { UUID, workspaceMemberResponse } from '@/test/fixtures'
import { WorkspaceMembersPanel } from './workspace-members-panel'

function renderPanel() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
  render(<WorkspaceMembersPanel workspaceId={UUID.workspace} />, { wrapper })
}

function serveMembers(response: HttpResponse<string> | ReturnType<typeof HttpResponse.json>) {
  server.use(http.get('*/api/workspaces/:workspaceId/students', () => response))
}

describe('WorkspaceMembersPanel', () => {
  it('lists the students with their email', async () => {
    serveMembers(HttpResponse.json([workspaceMemberResponse()]))
    renderPanel()

    expect(await screen.findByText('Ivan Student')).toBeInTheDocument()
    expect(screen.getByText('ivan@example.com')).toBeInTheDocument()
    expect(screen.getByText('1 student')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Remove Ivan Student' })).toBeInTheDocument()
  })

  it('invites the tutor to add students to an empty workspace', async () => {
    serveMembers(HttpResponse.json([]))
    renderPanel()

    expect(await screen.findByText('No students yet')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Add student' })).toHaveLength(2)
  })

  it('offers a retry when the students do not load', async () => {
    serveMembers(new HttpResponse(null, { status: 500 }))
    renderPanel()

    expect(await screen.findByText('Could not load the students')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
