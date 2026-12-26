import { AxiosError, AxiosHeaders } from 'axios'
import { toast } from 'sonner'
import { handleApiError, isBadRequestError, validationErrors } from '../error-handler'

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

const validationFailed = {
  status: 400,
  message: 'Validation failed',
  timestamp: '2026-01-01T00:00:00Z',
  errors: [
    { field: 'durationMinutes', message: 'Input should be greater than 0' },
    { message: 'price and currency must be given together' },
  ],
}

describe('handleApiError', () => {
  it('shows backend error message from ErrorResponse', () => {
    const error = makeAxiosError(400, {
      status: 400,
      message: 'Current password is incorrect',
      timestamp: '2026-01-01T00:00:00Z',
    })

    handleApiError(error)

    expect(toast.error).toHaveBeenCalledWith('Current password is incorrect')
  })

  it('shows every problem of a failed validation instead of the general message', () => {
    handleApiError(makeAxiosError(400, validationFailed))

    expect(toast.error).toHaveBeenCalledWith(
      'durationMinutes: Input should be greater than 0, price and currency must be given together',
    )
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

describe('validationErrors', () => {
  it('returns the problems of a failed validation', () => {
    expect(validationErrors(makeAxiosError(400, validationFailed))).toEqual(validationFailed.errors)
  })

  it('is empty for any other error', () => {
    expect(validationErrors(makeAxiosError(409, { status: 409, message: 'Taken' }))).toEqual([])
    expect(validationErrors(new AxiosError('Network Error', 'ERR_NETWORK'))).toEqual([])
    expect(validationErrors(new Error('random'))).toEqual([])
  })
})

describe('isBadRequestError', () => {
  it('tells a refused request from a failed validation', () => {
    const refused = { status: 400, message: 'Current password is incorrect' }

    expect(isBadRequestError(makeAxiosError(400, refused))).toBe(true)
    expect(isBadRequestError(makeAxiosError(400, validationFailed))).toBe(false)
  })
})
