import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'

import { server } from '@/test/mocks/server'
import {
  materialSummaryResponse,
  materialsPageResponse,
  UUID,
  workspaceMaterialResponse,
  workspaceMaterialsPageResponse,
} from '@/test/fixtures'
import type { WorkspaceMaterialResponse } from '@/shared/api'
import { WorkspaceMaterialsPanel } from './workspace-materials-panel'

function renderPanel(attached: WorkspaceMaterialResponse[] = []) {
  const state = { attached: [...attached] }
  const attachedBodies: unknown[] = []
  const detached: string[] = []

  server.use(
    http.get('*/api/workspaces/:workspaceId/materials', () =>
      HttpResponse.json(workspaceMaterialsPageResponse(state.attached)),
    ),
    http.post('*/api/workspaces/:workspaceId/materials', async ({ request }) => {
      const body = (await request.json()) as { materialId: string }
      attachedBodies.push(body)

      if (state.attached.some((material) => material.id === body.materialId)) {
        return new HttpResponse(null, { status: 409 })
      }

      const material = workspaceMaterialResponse({ id: body.materialId })
      state.attached = [material, ...state.attached]
      return HttpResponse.json(material, { status: 201 })
    }),
    http.delete('*/api/workspaces/:workspaceId/materials/:materialId', ({ params }) => {
      detached.push(params.materialId as string)
      state.attached = state.attached.filter((material) => material.id !== params.materialId)
      return new HttpResponse(null, { status: 204 })
    }),
    http.get('*/api/materials', () =>
      HttpResponse.json(materialsPageResponse([materialSummaryResponse()])),
    ),
  )

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })

  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }

  render(<WorkspaceMaterialsPanel workspaceId={UUID.workspace} />, { wrapper: Wrapper })

  return { attachedBodies, detached }
}

describe('WorkspaceMaterialsPanel', () => {
  it('lists the attached materials with the attachment date', async () => {
    renderPanel([workspaceMaterialResponse()])

    expect(await screen.findByText('Present perfect')).toBeInTheDocument()
    expect(screen.getByText('present-perfect.pdf')).toBeInTheDocument()
    expect(screen.getByText('1 material attached')).toBeInTheDocument()
    expect(screen.getByText('Sep 10, 2026')).toBeInTheDocument()
    expect(screen.queryByText('Sep 1, 2026')).not.toBeInTheDocument()
  })

  it('invites attaching a material when the workspace has none', async () => {
    renderPanel()

    expect(await screen.findByText('No materials in this workspace')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Attach material' })).not.toHaveLength(0)
  })

  it('attaches a material from the library and shows it in the list', async () => {
    const user = userEvent.setup()
    const { attachedBodies } = renderPanel()
    await screen.findByText('No materials in this workspace')

    await user.click(screen.getAllByRole('button', { name: 'Attach material' })[0])

    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByRole('button', { name: 'Attach' }))

    await waitFor(() => expect(attachedBodies).toEqual([{ materialId: UUID.material }]))
    await user.click(within(dialog).getByRole('button', { name: 'Done' }))

    expect(await screen.findByText('1 material attached')).toBeInTheDocument()
  })

  it('marks a library material that is already attached as attached', async () => {
    const user = userEvent.setup()
    const { attachedBodies } = renderPanel([workspaceMaterialResponse()])
    await screen.findByText('Present perfect')

    await user.click(screen.getByRole('button', { name: 'Attach material' }))
    const dialog = await screen.findByRole('dialog')

    const attached = await within(dialog).findByRole('button', { name: 'Attached' })
    expect(attached).toBeDisabled()
    expect(within(dialog).queryByRole('button', { name: 'Attach' })).not.toBeInTheDocument()
    expect(attachedBodies).toHaveLength(0)
  })

  it('detaches a material and leaves the list empty', async () => {
    const user = userEvent.setup()
    const { detached } = renderPanel([workspaceMaterialResponse()])
    await screen.findByText('Present perfect')

    await user.click(screen.getByRole('button', { name: 'Actions for Present perfect' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Remove from workspace' }))

    await waitFor(() => expect(detached).toEqual([UUID.material]))
    expect(await screen.findByText('No materials in this workspace')).toBeInTheDocument()
  })

  it('offers a retry when the list fails to load', async () => {
    server.use(
      http.get('*/api/workspaces/:workspaceId/materials', () => new HttpResponse(null, { status: 500 })),
    )
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })

    render(<WorkspaceMaterialsPanel workspaceId={UUID.workspace} />, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    })

    expect(await screen.findByText('Could not load the workspace materials.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
