// Central query-key factory. Every useQuery / invalidateQueries / setQueryData
// references queryKeys.* — never inline arrays like ['session'].
// Status params stay plain strings here: `shared` must not import entity types.
export const queryKeys = {
  session: ['session'] as const,
  dashboard: ['dashboard'] as const,
  googleSignup: ['google-signup'] as const,
  integrations: {
    all: ['integrations'] as const,
  },
  workspaces: {
    all: ['workspaces'] as const,
    list: (status?: string, page?: number) =>
      ['workspaces', { status: status ?? null, page: page ?? 0 }] as const,
    allPages: (status?: string) => ['workspaces', 'all-pages', { status: status ?? null }] as const,
    detail: (id: string) => ['workspaces', id] as const,
    members: (id: string) => ['workspaces', id, 'members'] as const,
    deletion: (id: string) => ['workspaces', id, 'deletion'] as const,
  },
  students: {
    all: ['students'] as const,
    list: (status?: string, page?: number) => ['students', { status: status ?? null, page: page ?? 0 }] as const,
    active: ['students', 'active'] as const,
    roster: ['students', 'roster'] as const,
    detail: (id: string) => ['students', id] as const,
  },
  invitations: {
    all: ['invitations'] as const,
    pending: ['invitations', 'pending'] as const,
    preview: (token: string) => ['invitations', 'preview', token] as const,
  },
  homework: {
    all: ['homework'] as const,
    lists: ['homework', 'list'] as const,
    list: (params: Record<string, unknown> = {}) =>
      [...queryKeys.homework.lists, params] as const,
    detail: (homeworkId: string) => [...queryKeys.homework.all, 'detail', homeworkId] as const,
    attachments: (homeworkId: string) =>
      [...queryKeys.homework.all, 'attachments', homeworkId] as const,
    submission: (homeworkId: string) =>
      [...queryKeys.homework.all, 'submission', homeworkId] as const,
  },
  materialCategories: {
    all: ['material-categories'] as const,
  },
  materials: {
    all: ['materials'] as const,
    list: (categoryId?: string, page?: number) =>
      ['materials', { categoryId: categoryId ?? null, page: page ?? 0 }] as const,
    detail: (id: string) => ['materials', id] as const,
  },
  workspaceMaterials: {
    all: ['workspace-materials'] as const,
    byWorkspace: (workspaceId: string) => ['workspace-materials', workspaceId] as const,
    list: (workspaceId: string, page?: number) =>
      ['workspace-materials', workspaceId, { page: page ?? 0 }] as const,
  },
  payments: {
    all: ['payments'] as const,
    month: (month: string) => ['payments', { month }] as const,
  },
  // Money derived from lessons and payments: whatever charges or pays for a
  // lesson invalidates `finance.all`, balances and monthly figures alike.
  finance: {
    all: ['finance'] as const,
    balances: ['finance', 'balances'] as const,
    monthly: ['finance', 'monthly'] as const,
  },
  lessons: {
    all: ['lessons'] as const,
    // The visible window is part of the key: navigating back to an already
    // fetched period serves instantly from cache.
    range: (from: string, to: string, status?: string, workspaceId?: string) =>
      ['lessons', { from, to, status: status ?? null, workspaceId: workspaceId ?? null }] as const,
    detail: (id: string) => ['lessons', 'detail', id] as const,
    attendance: (id: string) => ['lessons', 'attendance', id] as const,
    upcomingCount: (workspaceId: string) => ['lessons', 'upcoming-count', workspaceId] as const,
    // Under `lessons` on purpose: a change to any lesson moves the counters and
    // the next lesson of its series, so `lessons.all` has to refresh both.
    series: ['lessons', 'series'] as const,
    seriesDetail: (id: string) => ['lessons', 'series', id] as const,
  },
} as const
