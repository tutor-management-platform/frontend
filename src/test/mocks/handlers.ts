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

export const handlers = [
  http.get('*/api/users/me', () => HttpResponse.json(userResponse())),
  http.get('*/api/students/invitations', () => HttpResponse.json(pageResponse([]))),
  http.get('*/api/health', () => {
    return HttpResponse.json({ status: 'ok' })
  }),
  http.get('*/api/integrations', () => HttpResponse.json([integrationResponse()])),
  http.delete(
    '*/api/integrations/:provider/permissions/:permission',
    () => new HttpResponse(null, { status: 204 }),
  ),
  http.post('*/api/lessons/meetings', async ({ request }) => {
    const { platform } = (await request.json()) as CreateMeetingRequest
    return HttpResponse.json(platform === 'ZOOM' ? zoomMeetingResponse() : meetingResponse())
  }),
  http.get('*/api/lessons/:lessonId/attendance', () => HttpResponse.json([])),
  http.get('*/api/materials', () => HttpResponse.json(materialsPageResponse([]))),
  http.post('*/api/materials', () =>
    HttpResponse.json(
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
  http.patch('*/api/materials/:materialId', () => HttpResponse.json(materialResponse())),
  http.delete('*/api/materials/:materialId', () => new HttpResponse(null, { status: 204 })),
  http.get('*/api/materials/:materialId/download-url', () =>
    HttpResponse.json({ url: 'https://storage.test/download' }),
  ),
  http.get('*/api/workspaces/:workspaceId/materials', () =>
    HttpResponse.json(workspaceMaterialsPageResponse([])),
  ),
  http.post('*/api/workspaces/:workspaceId/materials', () =>
    HttpResponse.json(workspaceMaterialResponse(), { status: 201 }),
  ),
  http.delete(
    '*/api/workspaces/:workspaceId/materials/:materialId',
    () => new HttpResponse(null, { status: 204 }),
  ),
]
