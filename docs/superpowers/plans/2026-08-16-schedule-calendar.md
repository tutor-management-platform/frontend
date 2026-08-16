# Schedule Calendar Tab Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the `/schedule` tab — a tutor lesson calendar with day/week/month views, workspace filter, and a create-lesson dialog, per `SCHEDULE.md`.

**Architecture:** FSD slices: `entities/lesson` (domain + queries), `features/lesson-create` + `features/schedule-filter` (interactions), `widgets/schedule-calendar` (composition + views), thin `pages/schedule` + route adapter. All times cross the API as UTC instants; conversion to the user's IANA timezone happens only in `shared/lib/datetime.ts` (window computation) and formatting helpers. Calendar state (`view`, `date`, `workspaceId`) lives in route search params.

**Tech Stack:** React 19, TanStack Router/Query/Form, zod, date-fns + @date-fns/tz, framer-motion, shadcn/Base UI primitives from `@/shared/ui`, react-i18next, Vitest + Testing Library + MSW.

## Global Constraints

- Definition of done: `pnpm lint`, `pnpm test`, `pnpm build` all green + `DESIGN.md` §6 checklist.
- Decisions confirmed with user: **week** is the default view; clicking an empty day/week slot opens the create dialog with date+time prefilled; **no** lesson detail popover/dialog this iteration; status filter **not** rendered (param plumbed through data layer only).
- API: `GET /api/lessons?from&to[&status][&workspaceId]` (from inclusive, to exclusive, window ≤ 62 days, overlap semantics), `POST /api/lessons` (201). No PATCH/DELETE.
- `price` is a decimal **string** on the wire; domain uses `number` via existing `toAmount` from `@/shared/lib`.
- `price`+`currency` only as a pair, validated client-side.
- Timezone resolution priority: `user.timezone` → device (`Intl`) → `'UTC'`. `locale` drives language/format/first-day-of-week only.
- All copy via i18n under `schedule.*` in `src/app/i18n/locales/{en,uk}.ts`; month/day names from `Intl`, not the dictionary.
- Motion: period switch slides grid toward navigation direction (transform+opacity), `useReducedMotion` respected, entrance via `useEntranceVariants`.
- Import rules: `@/` alias cross-slice through barrels; relative within a slice; layers only point down.
- Branch `feature/44-schedule-ui`, issue #44. Commits per task, conventional format.

---

### Task 1: Regenerate API client + carry-over fixes commit

**Files:**
- Modify: `openapi.json` (via `pnpm spec:pull`), `src/shared/api/generated/` (via `pnpm generate:api`, git-ignored)
- Already-modified working tree files (photoUrl rename in mappers/fixtures/.gitignore) get committed here.

**Interfaces:**
- Produces: generated `getLessons`, `createLesson` client functions + `LessonResponse`, `CreateLessonRequest`, `LessonStatus` types re-exported from `@/shared/api`.

- [ ] Run `API_SPEC_URL=http://localhost:8000/openapi.json pnpm spec:pull && pnpm generate:api`
- [ ] Verify `grep '"/api/lessons"' openapi.json` hits and generated client exports lesson functions; check `src/shared/api/index.ts` re-exports pattern and extend if the barrel enumerates functions explicitly.
- [ ] Run `pnpm test` — existing suite must be green (carried mapper fixes were made for this).
- [ ] Commit: `fix(api): sync openapi spec, align user/student mappers with photoUrl contract`

### Task 2: `timezone`/`locale` in User domain

**Files:**
- Modify: `src/entities/user/model/types.ts`, `src/entities/user/model/mapper.ts`, `src/entities/user/model/mapper.test.ts`, `src/test/fixtures.ts` (fixture already carries `timezone`/`locale` on the DTO — assert mapping).

**Interfaces:**
- Produces: `User.timezone: string` (IANA), `User.locale: string` (BCP-47).

- [ ] Failing test in `mapper.test.ts`: `toUser` maps `timezone: 'Europe/Kyiv'`, `locale` from DTO fixture. Run: `pnpm vitest run src/entities/user` → FAIL.
- [ ] Add fields to `User` interface + `toUser`. Run test → PASS.
- [ ] Commit: `feat(user): expose timezone and locale in the domain model`

### Task 3: `shared/lib/datetime.ts`

**Files:**
- Create: `src/shared/lib/datetime.ts`, `src/shared/lib/datetime.test.ts`
- Modify: `src/shared/lib/index.ts` (export)

**Interfaces (produces, exact):**
```ts
export type CalendarView = 'day' | 'week' | 'month'
export interface Range { from: string; to: string } // UTC ISO, from inclusive, to exclusive
export function deviceTimezone(): string
export function firstDayOfWeek(locale: string): 0 | 1 // 0=Sunday, 1=Monday; getWeekInfo fallback → 1
export function visibleRange(view: CalendarView, anchor: Date, timezone: string, weekStartsOn: 0 | 1): Range
export function shiftAnchor(view: CalendarView, anchor: Date, direction: 1 | -1): Date
export function localDateKey(iso: string | Date, timezone: string): string // 'YYYY-MM-DD'
export function formatTime(iso: string | Date, timezone: string, locale: string): string
export function formatDate(iso: string | Date, timezone: string, locale: string, style?: Intl.DateTimeFormatOptions): string
export function minutesIntoDay(iso: string | Date, timezone: string): number // for grid positioning
```
Month `visibleRange` covers the whole visible 6×7 grid (tails of adjacent months), computed with `TZDate` in the user zone, emitted as UTC ISO.

- [ ] Install: `pnpm add date-fns @date-fns/tz`
- [ ] Failing unit tests: month boundaries in `Europe/Warsaw` (Sep 2026, weekStartsOn 1 → from `2026-08-30T22:00:00Z`) and `Pacific/Kiritimati` (UTC+14); week with `weekStartsOn` 0 vs 1; DST month (Oct 2026 Warsaw — range end minus start ≠ exact weeks×168h); `localDateKey` of `2026-09-01T23:30:00Z` in Warsaw = `2026-09-02`; `firstDayOfWeek('en-US')` = 0, `('uk')` = 1; `minutesIntoDay` across DST.
- [ ] Implement with `TZDate` + `startOfWeek/endOfWeek/startOfMonth/addDays`. Run → PASS.
- [ ] Commit: `feat(shared): add timezone-aware datetime helpers for the calendar`

### Task 4: `entities/lesson`

**Files:**
- Create: `src/entities/lesson/model/types.ts`, `model/mapper.ts`, `model/mapper.test.ts`, `model/form.ts`, `api/queries.ts`, `ui/lesson-card.tsx`, `index.ts`
- Modify: `src/shared/api/query-keys.ts`, `src/test/fixtures.ts` (add `lessonResponse` fixture)

**Interfaces (produces):**
```ts
export type LessonStatus = 'SCHEDULED'
export interface Lesson {
  id: string; tutorId: string; workspaceId?: string
  title?: string; description?: string; meetingUrl?: string
  scheduledStart: string // UTC ISO
  durationMinutes: number; status: LessonStatus
  price?: number; currency?: string
  createdAt: string; updatedAt: string
}
export function toLesson(dto: LessonResponse): Lesson // price via toAmount, nullable → optional
export function lessonEnd(lesson: Lesson): Date
export interface LessonsFilter { from: string; to: string; status?: string; workspaceId?: string }
export function lessonsQueryOptions(filter: LessonsFilter) // staleTime 30_000, skipErrorToast
export function lessonFormSchema(t: TFunction) // zod: date/time required, duration>0, title ≤255, meetingUrl URL, price+currency pair
export function LessonCard(props: { lesson: Lesson; workspaceName?: string; timezone: string; locale: string; compact?: boolean })
```
Query key added to `queryKeys`: `lessons.all` / `lessons.range(from, to, status?, workspaceId?)` exactly as SCHEDULE.md §4.

- [ ] Failing mapper tests: decimal string `"150.00"` → `150`, nulls → undefined, fixture roundtrip. → FAIL, implement, → PASS.
- [ ] Query options + keys (no test beyond typecheck; covered by widget MSW tests).
- [ ] Commit: `feat(lesson): add lesson entity with mapper, queries and form schema`

### Task 5: `useTimezone` hook

**Files:**
- Create: `src/entities/user/model/use-timezone.ts`
- Modify: `src/entities/user/index.ts`

**Interfaces:** `useTimezone(): string`; also `useUserLocale(): string` (user.locale → i18n.language fallback).

- [ ] Implement per spec priority chain on top of `useSession()`. Covered indirectly by widget tests; typecheck only.
- [ ] Commit: `feat(user): resolve user timezone and locale with device fallback`

### Task 6: i18n `schedule.*` keys

**Files:**
- Modify: `src/app/i18n/locales/en.ts`, `src/app/i18n/locales/uk.ts`

Keys: header (`today`, `prev`, `next`, view names), filters (`allWorkspaces`), empty/error states (`empty.title`, `empty.cta`, `error.title`, `error.retry`), month cell `more` (count interpolation), create dialog (trigger, title, description, all field labels/placeholders, duration options, `noWorkspace`, price-from-workspace hint with interpolated amount, errors incl. pair rule + nonexistent local time, success toast, cancel/submit).

- [ ] Add both locales in same shape. Commit folded into Task 8 (dialog) or standalone: `feat(i18n): add schedule namespace`

### Task 7: `features/schedule-filter`

**Files:**
- Create: `src/features/schedule-filter/ui/schedule-filters.tsx`, `index.ts`

**Interfaces:** `ScheduleFilters({ workspaceId, onWorkspaceChange }: { workspaceId?: string; onWorkspaceChange: (id?: string) => void })` — Select fed by `workspacesQueryOptions()`, first item "All workspaces" (`undefined`). No status control.

- [ ] Implement; behavior covered by page-level test (filter change → new query key/request).
- [ ] Commit: `feat(schedule): add workspace filter`

### Task 8: `features/lesson-create`

**Files:**
- Create: `src/features/lesson-create/api/mutations.ts`, `ui/create-lesson-dialog.tsx`, `index.ts`, `ui/create-lesson-dialog.test.tsx`

**Interfaces:**
- `useCreateLesson()` — mutation on generated `createLesson`, `skipErrorToast` + `handleApiError`, invalidates `queryKeys.lessons.all` on success.
- `CreateLessonDialog({ open, onOpenChange, initialDate, initialTime, timezone }: { open: boolean; onOpenChange: (o: boolean) => void; initialDate?: string /* YYYY-MM-DD */; initialTime?: string /* HH:mm */; timezone: string })` — controlled (opened from header button and from slot clicks).

Fields per SCHEDULE.md §7 (date, time step 900s, duration select 30/45/60/90/120 default 60, workspace select with "No workspace", title, description, meetingUrl, price+currency pair using `CURRENCIES` from `@/entities/workspace`). Submit builds `new TZDate(y, m, d, hh, mm, 0, 0, timezone).toISOString()`. Validate nonexistent local time (DST gap): round-trip TZDate back to wall-clock, mismatch → error. Workspace-with-price + empty price → hint text, field left empty.

- [ ] Failing tests (MSW): submit sends correct UTC instant for Warsaw wall-clock; price without currency blocked client-side (no request); success closes dialog + invalidates.
- [ ] Implement following `create-workspace-dialog.tsx` pattern. → PASS.
- [ ] Commit: `feat(schedule): add create lesson dialog`

### Task 9: `widgets/schedule-calendar` — state + shell

**Files:**
- Create: `src/widgets/schedule-calendar/model/use-calendar-state.ts`, `ui/schedule-calendar.tsx`, `index.ts`

**Interfaces:**
- `useCalendarState()` — reads route search (`view`, `date`, `workspaceId`) via `useSearch({ from: '/_authenticated/_workspace/schedule' })`, exposes `{ view, anchor, workspaceId, range, setView, goToday, shift(direction), setWorkspaceId }`; navigation via `useNavigate` search updates; computes `range = visibleRange(...)` from `useTimezone()` + `firstDayOfWeek(locale)`.
- `ScheduleCalendar()` — sticky translucent header (period title via `Intl`, ‹ › Today, view `ToggleGroup`), filters row (`ScheduleFilters` + Add-lesson button opening `CreateLessonDialog`), body renders view component with framer-motion directional slide (`AnimatePresence` keyed by range.from, x offset sign = nav direction, reduced-motion → opacity).
- Prefetch neighbor period on arrow `onMouseEnter` via `queryClient.prefetchQuery(lessonsQueryOptions(...))`.
- Loading = grid skeletons; error = inline message + Retry (`refetch`); empty = quiet state + Add-lesson button. Mobile <768px: week renders day view with swipeable day tabs.

- [ ] Implement shell with day/week/month placeholders wired to Task 10/11 components.
- [ ] Commit: `feat(schedule): add calendar widget shell with url state and motion`

### Task 10: Day + Week views

**Files:**
- Create: `src/widgets/schedule-calendar/ui/time-grid.tsx` (shared hour-axis grid), `ui/day-view.tsx`, `ui/week-view.tsx`

**Interfaces:** `DayView/WeekView({ lessons, anchor, timezone, locale, onSlotClick(date: string, time: string), weekStartsOn })`.
- Hour rows 07:00–22:00 rendered, container scrolls, auto-scroll to first lesson (or 07:00).
- Lesson block: `top = (minutesIntoDay(start) - 7*60) / 60 * HOUR_PX`, `height = durationMinutes/60 * HOUR_PX`; overlapping lessons split width (simple column-assignment algorithm: sort by start, greedy columns within an overlap cluster).
- Cross-midnight lesson clipped per day (appears in both days via `localDateKey` of each displayed day vs lesson interval overlap).
- Now-line when today visible. Today column highlighted. Empty 15-min slot click → `onSlotClick`.
- Lesson visual: neutral card, 3px workspace accent bar (deterministic hue from workspaceId), time + title.

- [ ] Implement; core rendering assertions live in Task 12 MSW tests.
- [ ] Commit: `feat(schedule): add day and week time-grid views`

### Task 11: Month view

**Files:**
- Create: `src/widgets/schedule-calendar/ui/month-view.tsx`

**Interfaces:** `MonthView({ lessons, anchor, timezone, locale, weekStartsOn, onDayOpen(dateKey: string), onSlotClick })`.
- 6×7 grid; lessons bucketed by `localDateKey`; ≤3 compact rows (time + title) then `+N more` → `onDayOpen` switches to day view at that date; adjacent-month days `text-muted-foreground`, clickable; cell click (empty area) → create dialog prefilled with that date.

- [ ] Implement. Commit: `feat(schedule): add month view`

### Task 12: Page, route, nav + regression tests

**Files:**
- Create: `src/pages/schedule/index.tsx`, `src/routes/_authenticated/_workspace/schedule.tsx`, `src/pages/schedule/schedule.test.tsx`
- Modify: `src/widgets/sidebar/nav.ts` (`schedule` gets `to: '/schedule'`, extend `NavRoute`), `src/test/mocks/handlers.ts` (GET/POST `/api/lessons`)

Route: `validateSearch` zod — `view: z.enum(['day','week','month']).default('week')` (actually `.optional()` + default applied in state hook to keep URLs clean), `date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()`, `workspaceId: z.string().uuid().optional()`.

- [ ] MSW tests (the tab's main regression suite): UTC lesson lands in correct month cell for `timezone: 'Europe/Warsaw'` vs `'America/New_York'`; cross-midnight lesson visible in both days (week view); workspace filter change issues request with `workspaceId` param; request `from`/`to` match Warsaw month boundaries.
- [ ] Sidebar entry + route; `pnpm generate:routes`.
- [ ] Commit: `feat(schedule): wire schedule page, route and navigation`

### Task 13: Definition of done

- [ ] `pnpm lint` green
- [ ] `pnpm test` green
- [ ] `pnpm build` green
- [ ] `DESIGN.md` §6 checklist pass (responsive, dark/light, i18n en+uk, reduced motion, a11y)
- [ ] Verify in browser against local backend (`pnpm dev`), light+dark, mobile width
- [ ] Push branch, open PR → `dev`, closes #44
