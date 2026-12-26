import { HttpResponse, type HttpResponseInit, type JsonBodyType } from 'msw'
import type { ErrorResponse, FieldError } from '@/shared/api'

const timestamp = '2026-09-01T10:00:00Z'

// A successful answer of the backend: the payload inside its envelope.
export function dataResponse(data: JsonBodyType, init?: HttpResponseInit) {
  return HttpResponse.json({ status: init?.status ?? 200, timestamp, data }, init)
}

// The answer to a request that failed validation, with one entry per problem.
export function validationFailed(...errors: FieldError[]) {
  const body: ErrorResponse = { status: 400, message: 'Validation failed', timestamp, errors }
  return HttpResponse.json(body, { status: 400 })
}
