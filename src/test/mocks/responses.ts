import { HttpResponse, type HttpResponseInit, type JsonBodyType } from 'msw'
import type { ErrorResponse, FieldError } from '@/shared/api'
import { UUID } from '../fixtures'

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

// The answer to a change of a series whose dates other lessons already take.
export function datesTaken(...scheduledStarts: string[]) {
  const body: ErrorResponse = {
    status: 409,
    message: `Dates taken by other lessons: ${scheduledStarts.length}`,
    timestamp,
    conflicts: scheduledStarts.map((scheduledStart) => ({
      scheduledStart,
      conflictingId: UUID.lesson,
    })),
  }
  return HttpResponse.json(body, { status: 409 })
}
