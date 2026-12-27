import { http, HttpResponse } from 'msw'

import type { CreateMeetingRequest } from '@/shared/api'
import {
  integrationResponse,
  pageResponse,
  userResponse,
  materialResponse,
  materialsPageResponse,
  meetingResponse,
  workspaceMaterialResponse,
  workspaceMaterialsPageResponse,
  zoomMeetingResponse,
} from '../fixtures'
import { dataResponse } from './responses'

export const handlers = [
  http.get('*/api/v1/users/me', () => dataResponse(userResponse())),
  http.get('*/api/v1/students/invitations', () => dataResponse(pageResponse([]))),
  http.get('*/api/v1/health', () => {
    return HttpResponse.json({ status: 'ok' })
  }),
  http.get('*/api/v1/integrations', () => dataResponse([integrationResponse()])),
  http.delete(
    '*/api/v1/integrations/:provider/permissions/:permission',
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.post('*/api/v1/lessons/meetings', async ({ request }) => {
    const { platform } = (await request.json()) as CreateMeetingRequest
    return dataResponse(platform === 'ZOOM' ? zoomMeetingResponse() : meetingResponse())
  }),
  http.get('*/api/v1/lessons/:lessonId/attendance', () => dataResponse([])),
  http.get('*/api/v1/materials', () => dataResponse(materialsPageResponse([]))),
  http.post('*/api/v1/materials', () =>
    dataResponse(
      {
        material: materialResponse(),
        upload: {
          url: 'https://storage.test/upload',
          requiredHeaders: { 'Content-Type': 'application/pdf' },
          expiresAt: '2026-09-01T10:15:00Z',
        },
      },
      { status: 201 },
    ),
  ),
  http.patch('*/api/v1/materials/:materialId', () => dataResponse(materialResponse())),
  http.delete('*/api/v1/materials/:materialId', () => new HttpResponse(null, { status: 204 })),
  http.get('*/api/v1/materials/:materialId/download-url', () =>
    dataResponse({ url: 'https://storage.test/download' }),
  ),
  http.get('*/api/v1/workspaces/:workspaceId/materials', () =>
    dataResponse(workspaceMaterialsPageResponse([])),
  ),
  http.post('*/api/v1/workspaces/:workspaceId/materials', () =>
    dataResponse(workspaceMaterialResponse(), { status: 201 }),
  ),
  http.delete(
    '*/api/v1/workspaces/:workspaceId/materials/:materialId',
    () => new HttpResponse(null, { status: 204 }),
  ),
]
