import type { ReactNode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { toUser } from '@/entities/user'
import { queryKeys } from '@/shared/api'
import { userResponse } from '@/test/fixtures'
import { server } from '@/test/mocks/server'
import { AvatarPicker } from './avatar-picker'

vi.mock('sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

function renderPicker(photoUrl: string | null = null) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const user = toUser(userResponse({ photoUrl }))
  queryClient.setQueryData(queryKeys.session, user)
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  }
  render(<AvatarPicker user={user} />, { wrapper: Wrapper })
  return { queryClient }
}

function photo(type = 'image/png', size = 1024) {
  return new File([new Uint8Array(size)], 'me.png', { type })
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AvatarPicker', () => {
  it('uploads the photo to storage, then confirms it', async () => {
    const calls: string[] = []
    server.use(
      http.post('*/api/users/me/avatar/uploads', async ({ request }) => {
        calls.push(`reserve ${JSON.stringify(await request.json())}`)
        return HttpResponse.json(
          {
            key: 'avatars/u1/a.png',
            url: 'https://storage.test/avatar',
            requiredHeaders: { 'Content-Type': 'image/png' },
            expiresAt: '2026-12-15T10:15:00Z',
          },
          { status: 201 },
        )
      }),
      http.put('https://storage.test/avatar', () => {
        calls.push('upload')
        return new HttpResponse(null, { status: 200 })
      }),
      http.put('*/api/users/me/avatar', async ({ request }) => {
        calls.push(`confirm ${JSON.stringify(await request.json())}`)
        return HttpResponse.json(userResponse({ photoUrl: 'https://storage.test/a.png' }))
      }),
    )
    const { queryClient } = renderPicker()

    await userEvent.upload(screen.getByLabelText('Upload photo'), photo())

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Photo updated'))
    expect(calls).toEqual([
      'reserve {"mimeType":"image/png","fileSizeBytes":1024}',
      'upload',
      'confirm {"key":"avatars/u1/a.png"}',
    ])
    expect(queryClient.getQueryData(queryKeys.session)).toMatchObject({
      avatarUrl: 'https://storage.test/a.png',
    })
  })

  it('turns away a file that is not an image', async () => {
    renderPicker()

    await userEvent.upload(screen.getByLabelText('Upload photo'), photo('application/pdf'), {
      applyAccept: false,
    })

    expect(screen.getByText('Choose a JPG, PNG, WebP or GIF image.')).toBeInTheDocument()
  })

  it('turns away a photo over 5 MB', async () => {
    renderPicker()

    await userEvent.upload(screen.getByLabelText('Upload photo'), photo('image/png', 5 * 1024 * 1024 + 1))

    expect(screen.getByText('The photo must be 5 MB or smaller.')).toBeInTheDocument()
  })

  it('offers no removal without a photo', () => {
    renderPicker()

    expect(screen.getByRole('button', { name: 'Upload photo' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
  })

  it('removes the photo', async () => {
    server.use(http.delete('*/api/users/me/avatar', () => new HttpResponse(null, { status: 204 })))
    const { queryClient } = renderPicker('https://storage.test/a.png')

    await userEvent.click(screen.getByRole('button', { name: 'Remove' }))

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Photo removed'))
    expect(queryClient.getQueryData(queryKeys.session)).toMatchObject({ avatarUrl: undefined })
  })
})
