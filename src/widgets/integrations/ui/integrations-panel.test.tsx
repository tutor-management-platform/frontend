import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { leaveFor } from '@/features/integration-access/model/navigation'
import { integrationResponse } from '@/test/fixtures'
import { server } from '@/test/mocks/server'
import { IntegrationsPanel } from './integrations-panel'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))
vi.mock('@/features/integration-access/model/navigation', () => ({ leaveFor: vi.fn() }))

function renderPanel() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
  return render(<IntegrationsPanel />, { wrapper: Wrapper })
}

function serveIntegrations(...integrations: ReturnType<typeof integrationResponse>[]) {
  server.use(http.get('*/api/integrations', () => HttpResponse.json(integrations)))
}

function allowRefresh() {
  server.use(http.post('*/api/auth/refresh', () => new HttpResponse(null, { status: 204 })))
}

const meetOff = [{ permission: 'MEET' as const, enabled: false }]

beforeEach(() => {
  vi.clearAllMocks()
})

describe('IntegrationsPanel', () => {
  describe('a Google account that was never linked', () => {
    beforeEach(() => {
      serveIntegrations(
        integrationResponse({ connected: false, accountEmail: null, permissions: meetOff }),
      )
    })

    it('offers to connect Google', async () => {
      renderPanel()

      expect(await screen.findByText('Not connected')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Connect Google' })).toBeInTheDocument()
      expect(screen.getByRole('switch', { name: 'Google Meet' })).not.toBeChecked()
    })

    it('connects with every permission', async () => {
      allowRefresh()
      renderPanel()

      await userEvent.click(await screen.findByRole('button', { name: 'Connect Google' }))

      await waitFor(() => expect(leaveFor).toHaveBeenCalledOnce())
      const url = new URL(vi.mocked(leaveFor).mock.calls[0]![0])
      expect(url.pathname).toBe('/api/integrations/GOOGLE/connect')
      expect(url.searchParams.getAll('permission')).toEqual([])
    })
  })

  describe('a Google sign-in without Meet', () => {
    beforeEach(() => {
      serveIntegrations(integrationResponse({ permissions: meetOff }))
    })

    it('shows the account and Meet turned off', async () => {
      renderPanel()

      expect(await screen.findByText('ann@gmail.com')).toBeInTheDocument()
      expect(screen.getByText('Connected')).toBeInTheDocument()
      expect(screen.getByRole('switch', { name: 'Google Meet' })).not.toBeChecked()
      expect(screen.getByRole('button', { name: 'Allow all' })).toBeInTheDocument()
    })

    it('turns Meet on through the Google consent', async () => {
      allowRefresh()
      renderPanel()

      await userEvent.click(await screen.findByRole('switch', { name: 'Google Meet' }))

      await waitFor(() => expect(leaveFor).toHaveBeenCalledOnce())
      const url = new URL(vi.mocked(leaveFor).mock.calls[0]![0])
      expect(url.searchParams.getAll('permission')).toEqual(['MEET'])
      expect(screen.getByRole('switch', { name: 'Google Meet' })).toBeChecked()
    })
  })

  describe('a Google account with Meet', () => {
    it('shows Meet turned on and nothing left to allow', async () => {
      renderPanel()

      expect(await screen.findByRole('switch', { name: 'Google Meet' })).toBeChecked()
      expect(screen.queryByRole('button', { name: 'Allow all' })).not.toBeInTheDocument()
    })

    it('turns Meet off', async () => {
      let disabled: unknown
      server.use(
        http.delete('*/api/integrations/:provider/permissions/:permission', ({ params }) => {
          disabled = params
          serveIntegrations(integrationResponse({ permissions: meetOff }))
          return new HttpResponse(null, { status: 204 })
        }),
      )
      renderPanel()

      await userEvent.click(await screen.findByRole('switch', { name: 'Google Meet' }))

      await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Google Meet turned off'))
      expect(disabled).toMatchObject({ provider: 'GOOGLE', permission: 'MEET' })
      expect(screen.getByRole('switch', { name: 'Google Meet' })).not.toBeChecked()
      expect(await screen.findByRole('button', { name: 'Allow all' })).toBeInTheDocument()
      expect(leaveFor).not.toHaveBeenCalled()
    })

    it('puts the switch back when turning Meet off fails', async () => {
      server.use(
        http.delete(
          '*/api/integrations/:provider/permissions/:permission',
          () => new HttpResponse(null, { status: 500 }),
        ),
      )
      renderPanel()

      await userEvent.click(await screen.findByRole('switch', { name: 'Google Meet' }))

      await waitFor(() => expect(toast.error).toHaveBeenCalled())
      expect(screen.getByRole('switch', { name: 'Google Meet' })).toBeChecked()
    })
  })

  it('offers a retry when the integrations do not load', async () => {
    server.use(http.get('*/api/integrations', () => new HttpResponse(null, { status: 500 })))
    renderPanel()

    expect(await screen.findByText('Integrations did not load')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})
