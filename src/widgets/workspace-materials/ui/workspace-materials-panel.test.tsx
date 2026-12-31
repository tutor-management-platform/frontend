import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'

import { dataResponse } from '@/test/mocks/responses'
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
import { queryWrapper } from '@/test/query-client'

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

function renderPanel(attached: WorkspaceMaterialResponse[] = []) {
  const state = { attached: [...attached] }
  const attachedBodies: unknown[] = []
  const detached: string[] = []

  server.use(
    http.get('*/api/v1/workspaces/:workspaceId/materials', () =>
      dataResponse(workspaceMaterialsPageResponse(state.attached)),
    ),
    http.post('*/api/v1/workspaces/:workspaceId/materials', async ({ request }) => {
      const body = (await request.json()) as { materialId: string }
      attachedBodies.push(body)

      if (state.attached.some((material) => material.id === body.materialId)) {
        return new HttpResponse(null, { status: 409 })
      }

      const material = workspaceMaterialResponse({ id: body.materialId })
      state.attached = [material, ...state.attached]
      return dataResponse(material, { status: 201 })
    }),
    http.delete('*/api/v1/workspaces/:workspaceId/materials/:materialId', ({ params }) => {
      detached.push(params.materialId as string)
      state.attached = state.attached.filter((material) => material.id !== params.materialId)
      return new HttpResponse(null, { status: 204 })
    }),
    http.get('*/api/v1/materials', () =>
      dataResponse(materialsPageResponse([materialSummaryResponse()])),
    ),
  )

  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })

  const Wrapper = queryWrapper(queryClient)

  render(
    <WorkspaceMaterialsPanel
      workspaceId={UUID.workspace}
      archived={false}
      page={0}
      onPageChange={vi.fn()}
    />,
    {
      wrapper: Wrapper,
    },
  )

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

  it('says only that the material was not attached when the request is refused', async () => {
    const user = userEvent.setup()
    renderPanel()
    server.use(
      http.post(
        '*/api/v1/workspaces/:workspaceId/materials',
        () => new HttpResponse(null, { status: 409 }),
      ),
    )
    await screen.findByText('No materials in this workspace')

    await user.click(screen.getAllByRole('button', { name: 'Attach material' })[0])
    const dialog = await screen.findByRole('dialog')
    await user.click(await within(dialog).findByRole('button', { name: 'Attach' }))

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledExactlyOnceWith('Could not attach the material.'),
    )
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

  it('reports a library that fails to load inside the dialog', async () => {
    const user = userEvent.setup()
    renderPanel()
    await screen.findByText('No materials in this workspace')

    server.use(http.get('*/api/v1/materials', () => new HttpResponse(null, { status: 500 })))

    await user.click(screen.getAllByRole('button', { name: 'Attach material' })[0])

    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('Materials did not load')).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })

  it('pages through the library inside the dialog', async () => {
    const user = userEvent.setup()
    renderPanel()
    await screen.findByText('No materials in this workspace')

    server.use(
      http.get('*/api/v1/materials', ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get('page') ?? 0)
        return dataResponse({
          content: [
            materialSummaryResponse({
              id: page === 0 ? UUID.material : UUID.otherMaterial,
              title: page === 0 ? 'First page material' : 'Second page material',
            }),
          ],
          page,
          size: 8,
          totalElements: 2,
          totalPages: 2,
        })
      }),
    )

    await user.click(screen.getAllByRole('button', { name: 'Attach material' })[0])
    const dialog = await screen.findByRole('dialog')
    expect(await within(dialog).findByText('First page material')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('button', { name: 'Next' }))

    expect(await within(dialog).findByText('Second page material')).toBeInTheDocument()
    expect(within(dialog).getByText('Page 2 of 2')).toBeInTheDocument()
  })

  it('offers a retry when the list fails to load', async () => {
    server.use(
      http.get(
        '*/api/v1/workspaces/:workspaceId/materials',
        () => new HttpResponse(null, { status: 500 }),
      ),
    )
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: 0 } },
    })

    render(
      <WorkspaceMaterialsPanel
        workspaceId={UUID.workspace}
        archived={false}
        page={0}
        onPageChange={vi.fn()}
      />,
      {
        wrapper: ({ children }: { children: ReactNode }) => (
          <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
        ),
      },
    )

    expect(await screen.findByText('Could not load the workspace materials.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
