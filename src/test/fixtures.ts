import type {
  BalanceResponse,
  DashboardHomeworkResponse,
  DashboardLessonResponse,
  DashboardResponse,
  HomeworkAttachmentResponse,
  HomeworkResponse,
  HomeworkSummaryResponse,
  HomeworkSubmissionResponse,
  SubmissionAttachmentResponse,
  IntegrationResponse,
  InvitationPreviewResponse,
  InvitationResponse,
  LessonParticipantResponse,
  LessonResponse,
  LessonSeriesResponse,
  LessonSummaryResponse,
  MaterialCategoryResponse,
  MaterialResponse,
  MaterialSummaryResponse,
  MeetingResponse,
  MonthlyFigureResponse,
  PageResponseMaterialSummaryResponse,
  PageResponseWorkspaceMaterialResponse,
  PaymentResponse,
  WorkspaceMaterialResponse,
  WorkspaceMemberResponse,
  StudentResponse,
  UserResponse,
  WorkspaceResponse,
  WorkspaceSummaryResponse,
} from '@/shared/api'

// Wire-shaped fixtures for MSW handlers. The generated SDK validates every
// response against the spec's Zod schema, so a handler that returns a partial
// DTO — or a stand-in id like 'u-1' where the spec says `format: uuid` — fails
// the request instead of the assertion. Build payloads from these factories
// rather than hand-writing object literals. Note that money crosses the wire as
// a decimal string.

export const UUID = {
  user: '11111111-1111-4111-8111-111111111111',
  workspace: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  otherWorkspace: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
  newWorkspace: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
  rosterEntry: 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
  student: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
  lesson: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
  material: '12121212-1212-4121-8121-121212121212',
  materialCategory: '14141414-1414-4141-8141-141414141414',
  otherMaterialCategory: '15151515-1515-4151-8151-151515151515',
  otherMaterial: '13131313-1313-4131-8131-131313131313',
  homework: '16161616-1616-4161-8161-161616161616',
  homeworkFile: '17171717-1717-4171-8171-171717171717',
  homeworkLink: '18181818-1818-4181-8181-181818181818',
  membership: '19191919-1919-4191-8191-191919191919',
  otherRosterEntry: '1a1a1a1a-1a1a-41a1-81a1-1a1a1a1a1a1a',
  otherStudent: '1b1b1b1b-1b1b-41b1-81b1-1b1b1b1b1b1b',
  payment: '1c1c1c1c-1c1c-41c1-81c1-1c1c1c1c1c1c',
  invitation: '1d1d1d1d-1d1d-41d1-81d1-1d1d1d1d1d1d',
  submission: '1e1e1e1e-1e1e-41e1-81e1-1e1e1e1e1e1e',
  submissionFile: '1f1f1f1f-1f1f-41f1-81f1-1f1f1f1f1f1f',
  series: '20202020-2020-4202-8202-202020202020',
  otherSeries: '21212121-2121-4212-8212-212121212121',
} as const

export function userResponse(overrides: Partial<UserResponse> = {}): UserResponse {
  return {
    id: UUID.user,
    email: 'ann@example.com',
    fullName: 'John Doe',
    phone: '+1234567890',
    photoUrl: null,
    bio: 'Experienced tutor',
    role: 'TUTOR',
    timezone: 'Europe/Kyiv',
    locale: 'uk',
    isActive: true,
    hasPassword: true,
    createdAt: '2026-07-01T10:00:00Z',
    ...overrides,
  } as UserResponse
}

export function workspaceResponse(overrides: Partial<WorkspaceResponse> = {}): WorkspaceResponse {
  return {
    id: UUID.workspace,
    tutorId: UUID.user,
    name: 'Math tutoring',
    description: 'Algebra & geometry',
    lessonPrice: '25.50',
    currency: 'EUR',
    status: 'ACTIVE',
    createdAt: '2026-07-01T10:00:00Z',
    updatedAt: '2026-07-02T10:00:00Z',
    ...overrides,
  }
}

export function workspaceSummaryResponse(
  overrides: Partial<WorkspaceSummaryResponse> = {},
): WorkspaceSummaryResponse {
  return {
    id: UUID.workspace,
    name: 'Math tutoring',
    description: 'Algebra & geometry',
    status: 'ACTIVE',
    ...overrides,
  }
}

/** An active workspace and two archived ones, for the forms that choose a workspace. */
export function mixedWorkspaces(): WorkspaceSummaryResponse[] {
  return [
    workspaceSummaryResponse(),
    workspaceSummaryResponse({
      id: UUID.otherWorkspace,
      name: 'Old physics',
      status: 'ARCHIVED',
    }),
    workspaceSummaryResponse({
      id: UUID.newWorkspace,
      name: 'Old chemistry',
      status: 'ARCHIVED',
    }),
  ]
}

export function studentResponse(overrides: Partial<StudentResponse> = {}): StudentResponse {
  return {
    id: UUID.rosterEntry,
    studentId: UUID.student,
    fullName: 'Ivan Student',
    email: 'ivan@example.com',
    photoUrl: null,
    notes: null,
    customLessonPrice: null,
    currency: null,
    status: 'ACTIVE',
    createdAt: '2026-07-01T10:00:00Z',
    updatedAt: '2026-07-02T10:00:00Z',
    ...overrides,
  } as StudentResponse
}

export function meetingResponse(overrides: Partial<MeetingResponse> = {}): MeetingResponse {
  return {
    meetingUrl: 'https://meet.google.com/abc-mnop-xyz',
    ...overrides,
  }
}

export function zoomMeetingResponse(overrides: Partial<MeetingResponse> = {}): MeetingResponse {
  return {
    meetingUrl: 'https://us05web.zoom.us/j/85746065432?pwd=abc',
    ...overrides,
  }
}

export function lessonResponse(overrides: Partial<LessonResponse> = {}): LessonResponse {
  return {
    id: UUID.lesson,
    tutorId: UUID.user,
    workspaceId: null,
    seriesId: null,
    isSeriesException: false,
    title: null,
    description: null,
    meetingUrl: null,
    scheduledStart: '2026-09-01T17:00:00Z',
    durationMinutes: 60,
    status: 'SCHEDULED',
    chargeable: false,
    price: null,
    currency: null,
    createdAt: '2026-08-16T10:00:00Z',
    updatedAt: '2026-08-16T10:00:00Z',
    ...overrides,
  }
}

export function lessonSeriesResponse(
  overrides: Partial<LessonSeriesResponse> = {},
): LessonSeriesResponse {
  return {
    id: UUID.series,
    workspaceId: null,
    title: null,
    description: null,
    meetingUrl: null,
    durationMinutes: 60,
    price: null,
    currency: null,
    weekdays: ['TU', 'TH'],
    intervalWeeks: 1,
    startTime: '18:00:00',
    timezone: 'Europe/Warsaw',
    firstDate: '2026-09-01',
    endDate: '2026-12-29',
    nextLessonStart: '2026-09-01T16:00:00Z',
    startedLessons: 0,
    remainingLessons: 35,
    createdAt: '2026-08-16T10:00:00Z',
    updatedAt: '2026-08-16T10:00:00Z',
    ...overrides,
  }
}

export function lessonSummaryResponse(
  overrides: Partial<LessonSummaryResponse> = {},
): LessonSummaryResponse {
  return {
    id: UUID.lesson,
    workspaceId: null,
    seriesId: null,
    isSeriesException: false,
    title: null,
    scheduledStart: '2026-09-01T17:00:00Z',
    durationMinutes: 60,
    status: 'SCHEDULED',
    chargeable: false,
    ...overrides,
  }
}

export function lessonParticipantResponse(
  overrides: Partial<LessonParticipantResponse> = {},
): LessonParticipantResponse {
  return {
    tutorStudentId: UUID.rosterEntry,
    studentId: UUID.student,
    fullName: 'John Doe',
    photoUrl: null,
    status: 'ATTENDED',
    chargeable: true,
    notified: false,
    ...overrides,
  }
}

export function homeworkResponse(overrides: Partial<HomeworkResponse> = {}): HomeworkResponse {
  return {
    id: UUID.homework,
    workspaceId: UUID.workspace,
    title: 'Grammar exercises',
    description: 'Exercises 1-5 on page 42.\nWrite the answers in the notebook.',
    dueDate: '2026-10-10T00:00:00Z',
    status: 'TODO',
    createdAt: '2026-10-01T09:30:00Z',
    updatedAt: '2026-10-02T14:15:00Z',
    ...overrides,
  }
}

// A row of the homework list: the fields of the homework that the list sends.
export function homeworkSummaryResponse(
  homework: HomeworkResponse = homeworkResponse(),
): HomeworkSummaryResponse {
  const { id, workspaceId, title, dueDate, status, createdAt } = homework
  return { id, workspaceId, title, dueDate, status, createdAt }
}

export function homeworkFileResponse(
  overrides: Partial<HomeworkAttachmentResponse> = {},
): HomeworkAttachmentResponse {
  return {
    id: UUID.homeworkFile,
    kind: 'FILE',
    source: 'UPLOAD',
    name: 'variant-for-ivan.pdf',
    mimeType: 'application/pdf',
    fileSizeBytes: 20_480,
    attachedAt: '2026-10-04T10:05:00Z',
    ...overrides,
  }
}

export function homeworkLinkResponse(
  overrides: Partial<HomeworkAttachmentResponse> = {},
): HomeworkAttachmentResponse {
  return {
    id: UUID.homeworkLink,
    kind: 'LINK',
    source: 'UPLOAD',
    name: 'Walkthrough on YouTube',
    url: 'https://www.youtube.com/watch?v=abc',
    attachedAt: '2026-10-04T10:07:00Z',
    ...overrides,
  }
}

export function submissionFileResponse(
  overrides: Partial<SubmissionAttachmentResponse> = {},
): SubmissionAttachmentResponse {
  return {
    id: UUID.submissionFile,
    kind: 'FILE',
    name: 'my-answers.pdf',
    mimeType: 'application/pdf',
    fileSizeBytes: 4_096,
    attachedAt: '2026-10-08T18:00:00Z',
    ...overrides,
  }
}

export function submissionResponse(
  overrides: Partial<HomeworkSubmissionResponse> = {},
): HomeworkSubmissionResponse {
  return {
    id: UUID.submission,
    homeworkId: UUID.homework,
    answer: null,
    status: 'DRAFT',
    submittedAt: null,
    grade: null,
    feedback: null,
    feedbackAt: null,
    attachments: [],
    ...overrides,
  }
}

export function dashboardLessonResponse(
  overrides: Partial<DashboardLessonResponse> = {},
): DashboardLessonResponse {
  return {
    id: UUID.lesson,
    title: 'Algebra',
    description: null,
    workspaceId: UUID.workspace,
    workspaceName: 'Math tutoring',
    scheduledStart: '2026-09-01T17:00:00Z',
    durationMinutes: 60,
    status: 'SCHEDULED',
    meetingUrl: null,
    ...overrides,
  }
}

export function dashboardHomeworkResponse(
  overrides: Partial<DashboardHomeworkResponse> = {},
): DashboardHomeworkResponse {
  return {
    id: UUID.homework,
    title: 'Grammar exercises',
    workspaceId: UUID.workspace,
    workspaceName: 'Math tutoring',
    dueDate: null,
    students: [{ fullName: 'Ivan Student', photoUrl: null }],
    toReview: 1,
    ...overrides,
  }
}

export function dashboardResponse(overrides: Partial<DashboardResponse> = {}): DashboardResponse {
  return { lessons: [], homeworks: [], debts: [], month: [], ...overrides }
}

export function pageResponse<T>(content: T[]) {
  return {
    content,
    page: 0,
    size: 20,
    totalElements: content.length,
    totalPages: content.length === 0 ? 0 : 1,
  }
}

// The page of `items` that the request asks for; like the backend, 20 items by
// default and 100 at most.
export function requestedPage<T>(items: T[], request: Request) {
  const query = new URL(request.url).searchParams
  const page = Number(query.get('page') ?? 0)
  const size = Math.min(Number(query.get('size') ?? 20), 100)
  return {
    content: items.slice(page * size, (page + 1) * size),
    page,
    size,
    totalElements: items.length,
    totalPages: Math.ceil(items.length / size),
  }
}

// `count` workspaces named "Workspace 1", "Workspace 2" and so on.
export function manyWorkspaces(count: number) {
  return Array.from({ length: count }, (_, index) =>
    workspaceSummaryResponse({
      id: `22222222-2222-4222-8222-${String(index).padStart(12, '0')}`,
      name: `Workspace ${index + 1}`,
    }),
  )
}

export function materialSummaryResponse(
  overrides: Partial<MaterialSummaryResponse> = {},
): MaterialSummaryResponse {
  return {
    id: UUID.material,
    title: 'Present perfect',
    description: 'Bring the workbook',
    fileName: 'present-perfect.pdf',
    mimeType: 'application/pdf',
    fileSizeBytes: 24_576,
    categoryId: null,
    createdAt: '2026-09-01T10:00:00Z',
    ...overrides,
  } as MaterialSummaryResponse
}

export function materialsPageResponse(
  content: MaterialSummaryResponse[],
): PageResponseMaterialSummaryResponse {
  return {
    content,
    page: 0,
    size: 12,
    totalElements: content.length,
    totalPages: content.length === 0 ? 0 : 1,
  }
}

export function materialResponse(overrides: Partial<MaterialResponse> = {}): MaterialResponse {
  return {
    id: UUID.material,
    tutorId: UUID.user,
    title: 'Present perfect',
    description: 'Bring the workbook',
    fileName: 'present-perfect.pdf',
    mimeType: 'application/pdf',
    fileSizeBytes: 24_576,
    categoryId: null,
    createdAt: '2026-09-01T10:00:00Z',
    updatedAt: '2026-09-01T10:00:00Z',
    ...overrides,
  } as MaterialResponse
}

export function materialCategoryResponse(
  overrides: Partial<MaterialCategoryResponse> = {},
): MaterialCategoryResponse {
  return {
    id: UUID.materialCategory,
    name: 'Grammar',
    color: 'SLATE',
    createdAt: '2026-09-01T10:00:00Z',
    updatedAt: '2026-09-01T10:00:00Z',
    ...overrides,
  } as MaterialCategoryResponse
}

export function workspaceMaterialResponse(
  overrides: Partial<WorkspaceMaterialResponse> = {},
): WorkspaceMaterialResponse {
  return {
    ...materialSummaryResponse(),
    attachedAt: '2026-09-10T10:00:00Z',
    ...overrides,
  } as WorkspaceMaterialResponse
}

export function workspaceMaterialsPageResponse(
  content: WorkspaceMaterialResponse[],
): PageResponseWorkspaceMaterialResponse {
  return {
    content,
    page: 0,
    size: 10,
    totalElements: content.length,
    totalPages: content.length === 0 ? 0 : 1,
  }
}

// A Google account linked with Meet turned on; override for the other states.
export function integrationResponse(
  overrides: Partial<IntegrationResponse> = {},
): IntegrationResponse {
  return {
    provider: 'GOOGLE',
    connected: true,
    accountEmail: 'ann@gmail.com',
    permissions: [{ permission: 'MEET', enabled: true }],
    ...overrides,
  }
}

export function workspaceMemberResponse(
  overrides: Partial<WorkspaceMemberResponse> = {},
): WorkspaceMemberResponse {
  return {
    id: UUID.membership,
    tutorStudentId: UUID.rosterEntry,
    studentId: UUID.student,
    fullName: 'Ivan Student',
    email: 'ivan@example.com',
    addedAt: '2026-07-03T10:00:00Z',
    ...overrides,
  }
}

export function paymentResponse(overrides: Partial<PaymentResponse> = {}): PaymentResponse {
  return {
    id: UUID.payment,
    tutorStudentId: UUID.rosterEntry,
    amount: '200.00',
    currency: 'PLN',
    method: 'CASH',
    paidOn: '2026-11-05',
    note: null,
    createdAt: '2026-11-05T10:00:00Z',
    ...overrides,
  }
}

export function balanceResponse(overrides: Partial<BalanceResponse> = {}): BalanceResponse {
  return {
    tutorStudentId: UUID.rosterEntry,
    currency: 'PLN',
    charged: '270.00',
    paid: '200.00',
    balance: '-70.00',
    lastChargedOn: '2026-11-13',
    lastPaidOn: '2026-11-05',
    ...overrides,
  }
}

export function monthlyFigureResponse(
  overrides: Partial<MonthlyFigureResponse> = {},
): MonthlyFigureResponse {
  return {
    month: '2026-11-01',
    currency: 'PLN',
    earned: '270.00',
    received: '200.00',
    ...overrides,
  }
}

export function invitationResponse(
  overrides: Partial<InvitationResponse> = {},
): InvitationResponse {
  return {
    id: UUID.invitation,
    email: 'john@example.com',
    status: 'PENDING',
    expired: false,
    expiresAt: '2026-12-11T10:00:00Z',
    lastSentAt: '2026-12-04T10:00:05Z',
    sendFailedAt: null,
    createdAt: '2026-12-04T10:00:00Z',
    ...overrides,
  }
}

export function invitationPreviewResponse(
  overrides: Partial<InvitationPreviewResponse> = {},
): InvitationPreviewResponse {
  return {
    tutorName: 'Iryna Melnyk',
    tutorPhotoUrl: null,
    email: 'john@example.com',
    status: 'PENDING',
    expired: false,
    expiresAt: '2026-12-11T10:00:00Z',
    ...overrides,
  }
}
