import { AxiosError, AxiosHeaders } from 'axios'
import { toast } from 'sonner'
import { handleApiError } from '../error-handler'

vi.mock('sonner', () => ({
  toast: { error: vi.fn() },
}))

beforeEach(() => {
  vi.clearAllMocks()
})

function makeAxiosError(
  status: number,
  data?: unknown,
  code?: string,
): AxiosError {
  const error = new AxiosError(
    'Request failed',
    code ?? 'ERR_BAD_REQUEST',
    { headers: new AxiosHeaders() } as never,
    {},
    {
      status,
      statusText: 'Error',
      headers: {},
      config: { headers: new AxiosHeaders() },
      data,
    },
  )
  return error
}

describe('handleApiError', () => {
  it('shows backend error message from ErrorResponse', () => {
    const error = makeAxiosError(400, {
      status: 400,
      message: 'email: must not be blank',
      timestamp: '2026-01-01T00:00:00Z',
    })

    handleApiError(error)

    expect(toast.error).toHaveBeenCalledWith('email: must not be blank')
  })

  it('shows generic message for 500 with backend message', () => {
    const error = makeAxiosError(500, {
      status: 500,
      message: 'Internal server error',
    })

    handleApiError(error)

    expect(toast.error).toHaveBeenCalledWith('Internal server error')
  })

  it('falls back to axios error message when no response data', () => {
    const error = new AxiosError('Network Error', 'ERR_NETWORK')

    handleApiError(error)

    expect(toast.error).toHaveBeenCalledWith('Network Error')
  })

  it('shows fallback for non-axios errors', () => {
    handleApiError(new Error('random'))

    expect(toast.error).toHaveBeenCalledWith('An unexpected error occurred')
  })

  it('does not toast on cancelled requests', () => {
    const error = new AxiosError('canceled', 'ERR_CANCELED')

    handleApiError(error)

    expect(toast.error).not.toHaveBeenCalled()
  })

  it('handles response with no message field', () => {
    const error = makeAxiosError(422, { foo: 'bar' })

    handleApiError(error)

    expect(toast.error).toHaveBeenCalledWith('Request failed')
  })
})
