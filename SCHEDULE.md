# Spec — Schedule tab

Вкладка `Schedule`: календарь уроков тьютора с переключением день / неделя / месяц, фильтрами и созданием урока из модалки.

Документ описывает **что** должно получиться и **какими контрактами** это связано с бэкендом. Как это должно выглядеть и двигаться — `DESIGN.md` (binding). Как раскладывать код — `CLAUDE.md` (FSD).

---

## 1. Что уже есть на бэкенде

Оба эндпоинта готовы и покрыты тестами. Регенерировать клиент перед началом работы:

```bash
API_SPEC_URL=http://localhost:8000/openapi.json pnpm spec:pull && pnpm generate:api
```

### `GET /api/lessons`

Возвращает плоский массив уроков, отсортированный по `scheduledStart`.

| Параметр | Тип | Обязателен | Замечание |
|---|---|---|---|
| `from` | ISO-8601 с таймзоной | да | включительно |
| `to` | ISO-8601 с таймзоной | да | **исключительно** |
| `status` | `SCHEDULED` | нет | регистрозависимо, только UPPERCASE |
| `workspaceId` | UUID | нет | отсутствие = без фильтра |

```
GET /api/lessons?from=2026-08-30T22:00:00Z&to=2026-10-11T22:00:00Z&workspaceId=...
```

Ответ — `LessonResponse[]`:

```jsonc
[{
  "id": "019ff2...",
  "tutorId": "019ff2...",
  "workspaceId": null,             // null = урок не привязан к воркспейсу
  "title": null,
  "description": null,
  "meetingUrl": null,
  "scheduledStart": "2026-09-01T17:00:00Z",
  "durationMinutes": 60,
  "status": "SCHEDULED",
  "price": "150.00",               // строка-decimal, не число
  "currency": "PLN",
  "createdAt": "2026-08-16T10:00:00Z",
  "updatedAt": "2026-08-16T10:00:00Z"
}]
```

Ошибки:

| Код | Когда |
|---|---|
| 400 | `from >= to`; окно больше **62 дней**; дата без таймзоны; параметры не переданы; неизвестный `status` |
| 401 | нет сессии |

Урок попадает в выборку, если **пересекается** с окном, а не только начинается внутри него. Урок 23:30 + 60 минут виден в обоих сутках. Урок, начинающийся ровно в `to`, не виден.

### `POST /api/lessons`

```jsonc
{
  "workspaceId": null,                        // опционально
  "title": "Past simple",                     // опционально, 1..255, пробелы обрезаются
  "description": null,                        // опционально
  "meetingUrl": null,                         // опционально
  "scheduledStart": "2026-09-01T17:00:00Z",   // обязательно, только с таймзоной
  "durationMinutes": 60,                      // обязательно, > 0
  "price": "150.00",                          // опционально
  "currency": "PLN"                           // опционально
}
```

201 + `LessonResponse`.

| Код | Когда |
|---|---|
| 400 | `price` без `currency` и наоборот; `durationMinutes <= 0`; наивная дата; пустой/длинный `title` |
| 404 | `workspaceId` чужой или несуществующий |
| 401 | нет сессии |

Если `workspaceId` передан, а `price` нет — бэк сам подставит цену воркспейса. Не дублировать эту логику на фронте.

**Редактирования и удаления пока нет.** `PATCH`/`DELETE /api/lessons/{id}` не существуют — карточка урока открывается только на просмотр.

---

## 2. Таймзоны — главное правило

**В API ходят моменты времени в UTC. В календаре рисуется локальное время пользователя.** Конвертация живёт только на фронте, ровно в двух местах: при вычислении окна запроса и при форматировании.

Зона резолвится по приоритету:

1. `user.timezone` из `/api/users/me` (IANA, например `Europe/Warsaw`)
2. `Intl.DateTimeFormat().resolvedOptions().timeZone` — зона устройства
3. `'UTC'`

Границы день/неделя/месяц считаются **в зоне пользователя**, потом переводятся в UTC-инстанты. Месяц у тьютора в Варшаве начинается в `2026-08-31T22:00:00Z`, у тьютора в Киеве — в `21:00Z`. Бэк про это не знает и знать не должен.

Отдельно: `locale` (`user.locale`) отвечает за язык, формат времени и первый день недели — это **не** таймзона, не смешивать.

---

## 3. Что нужно сделать до календаря

### 3.1 Дотащить `timezone` и `locale` до домена

API их отдаёт, но `toUser` теряет. Без этого весь пункт 2 не на чем строить.

```ts
// src/entities/user/model/types.ts
export interface User {
  ...
  timezone: string
  locale: string
}

// src/entities/user/model/mapper.ts
timezone: dto.timezone,
locale: dto.locale,
```

Обновить `src/test/fixtures.ts` и тесты маппера.

### 3.2 Библиотека дат

Сейчас в проекте только голый `Intl`. Для форматирования его хватает, для вычисления границ месяца в произвольной зоне — нет.

```bash
pnpm add date-fns @date-fns/tz
```

### 3.3 `src/shared/lib/datetime.ts`

```ts
import { TZDate } from '@date-fns/tz'
import { addDays, endOfMonth, endOfWeek, startOfMonth, startOfWeek } from 'date-fns'

export type CalendarView = 'day' | 'week' | 'month'

export interface Range {
  from: string   // UTC ISO
  to: string     // UTC ISO
}

export function deviceTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
}

export function firstDayOfWeek(locale: string): 0 | 1 {
  return new Intl.Locale(locale).getWeekInfo?.().firstDay === 7 ? 0 : 1
}

// Видимое окно представления → пара UTC-инстантов для API.
// Для месяца это НЕ 1..30 число, а вся видимая сетка вместе с хвостами
// соседних месяцев — запрашиваем ровно то, что рисуем.
export function visibleRange(
  view: CalendarView,
  anchor: Date,
  timezone: string,
  weekStartsOn: 0 | 1,
): Range { /* ... */ }

export function formatTime(iso: string, timezone: string, locale: string): string
export function formatDate(iso: string, timezone: string, locale: string, style?: Intl.DateTimeFormatOptions): string

// Локальная дата-ключ 'YYYY-MM-DD' в зоне пользователя — для раскладки по клеткам
export function localDateKey(iso: string, timezone: string): string

// Конец урока: scheduledStart + durationMinutes
export function lessonEnd(lesson: Lesson): Date
```

Хук резолва зоны:

```ts
// src/entities/user/model/use-timezone.ts
export function useTimezone(): string {
  const { data: user } = useSession()
  return user?.timezone ?? deviceTimezone()
}
```

Покрыть `datetime.ts` юнит-тестами: границы месяца в `Europe/Warsaw` и `Pacific/Kiritimati`, неделя с `weekStartsOn` 0 и 1, переход на летнее время внутри месяца (месяц с DST — это 30 дней и 23 часа, не ровно 720 часов).

---

## 4. Раскладка по FSD

```
src/entities/lesson/
  model/types.ts            Lesson, LessonStatus, CalendarView
  model/mapper.ts           toLesson(dto) — price: string → number, nullable → optional
  model/form.ts             zod-схема формы создания
  api/queries.ts            lessonsQueryOptions({ from, to, status, workspaceId })
  ui/lesson-card.tsx        карточка урока в сетке (время, заголовок, воркспейс-чип)
  ui/status-pill.tsx        по образцу entities/workspace/ui/status-pill.tsx

src/features/lesson-create/
  api/mutations.ts          useCreateLesson()
  ui/create-lesson-dialog.tsx

src/features/schedule-filter/
  ui/schedule-filters.tsx   селект воркспейса (+ статус, см. §6.2)

src/widgets/schedule-calendar/
  ui/schedule-calendar.tsx  шапка + переключатель + сетка
  ui/day-view.tsx
  ui/week-view.tsx
  ui/month-view.tsx
  model/use-calendar-state.ts   view + anchor + фильтры, синхронизация с URL

src/pages/schedule/index.tsx
src/routes/_authenticated/_workspace/schedule.tsx
```

Роут — под `_authenticated/_workspace`, чтобы попасть внутрь сайдбара и гварда. Добавить пункт в `src/widgets/sidebar/nav.ts`.

### Состояние в URL

`view`, `date` и фильтры живут в search-параметрах роута (TanStack Router `validateSearch`), а не в `useState`. Ссылка на конкретную неделю должна открываться, F5 не должен сбрасывать вид.

```
/schedule?view=week&date=2026-09-01&workspaceId=...
```

### Query keys

Дописать в `src/shared/api/query-keys.ts`:

```ts
lessons: {
  all: ['lessons'] as const,
  range: (from: string, to: string, status?: string, workspaceId?: string) =>
    ['lessons', { from, to, status: status ?? null, workspaceId: workspaceId ?? null }] as const,
},
```

Окно — часть ключа: переключение месяцев не сбрасывает уже загруженное, «назад» отдаёт данные из кэша мгновенно. После создания урока — `invalidateQueries({ queryKey: queryKeys.lessons.all })`.

`staleTime` 30 секунд. Префетч соседнего периода на `onMouseEnter` стрелок навигации.

---

## 5. Экран

```
┌────────────────────────────────────────────────────────────────┐
│  ‹  ›   Today      September 2026        [Day|Week|Month]      │   ← шапка
│  Workspace ▾                                   [+ Add lesson]  │   ← фильтры
├────────────────────────────────────────────────────────────────┤
│                                                                │
│                         сетка представления                    │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

Шапка — sticky, `data-chrome="translucent"`, как в `pages/workspace/index.tsx`. Заголовок периода форматируется через `Intl` по `user.locale`.

### 5.1 Day

Вертикальная шкала часов (по умолчанию 07:00–22:00, с автоскроллом к первому уроку дня), уроки — блоки с высотой пропорционально `durationMinutes`. Пересекающиеся уроки делят ширину. Линия «сейчас», если открыт сегодняшний день.

### 5.2 Week

7 колонок × та же шкала часов. Первый день недели — из `locale`. Колонка сегодняшнего дня подсвечена. На мобильном (<768px) неделя схлопывается в день с горизонтальным свайпом по дням.

### 5.3 Month

Сетка 6×7. В клетке — до 3 уроков компактными строками (время + заголовок), дальше «+N more» открывает день. Дни соседних месяцев приглушены (`text-muted-foreground`), но кликабельны.

### 5.4 Состояния

| Состояние | Что показываем |
|---|---|
| Загрузка | скелетон сетки (`shared/ui/skeleton`), не спиннер по центру |
| Пусто | тихий empty-state в сетке + кнопка «Add lesson», без иллюстраций-заглушек |
| Ошибка запроса | инлайн-сообщение с «Retry», глобальный тост уже отключается через `skipErrorToast` |
| 400 из-за окна | не должно случаться: окно считает фронт. Если случилось — это баг, логировать |

---

## 6. Фильтры

Строка фильтров над сеткой. Значение фильтра идёт в URL и в query-key, то есть меняет запрос, а не фильтрует уже полученное.

### 6.1 Workspace

Селект (`shared/ui/select`) со списком воркспейсов тьютора. Данные — существующий `workspacesQueryOptions` из `entities/workspace`. Первый пункт — «All workspaces» (значение не передаётся в API).

В API уходит **только `workspaceId`**, никаких названий.

Ограничение контракта: выразить «показать только уроки без воркспейса» сейчас нечем — отсутствие параметра означает «все». Если такой фильтр понадобится, это доработка бэка, не фронта.

### 6.2 Status

`LessonStatus` пока имеет единственное значение `SCHEDULED`, поэтому фильтр по статусу де-факто холостой. **Не рисовать его в UI**, пока на бэке не появятся `CANCELLED`/`COMPLETED`; параметр в `lessonsQueryOptions` предусмотреть, чтобы потом не переписывать слой данных.

---

## 7. Диалог создания урока

Кнопка `+ Add lesson` в шапке. Модалка на `shared/ui/dialog`, форма на TanStack Form + zod, по образцу `features/workspace-create/ui/create-workspace-dialog.tsx`.

| Поле | Контрол | Правила |
|---|---|---|
| Date | date picker | обязательно, дефолт — выбранный в календаре день |
| Start time | time picker | обязательно, шаг 15 минут |
| Duration | select | 30 / 45 / 60 / 90 / 120 минут, дефолт 60 |
| Workspace | select | опционально, «No workspace» первым пунктом |
| Title | input | опционально, 1..255 |
| Description | textarea | опционально |
| Meeting URL | input | опционально, валидировать как URL |
| Price + Currency | input + select | опционально, **только парой** |

Правила поведения:

- Дата и время вводятся в **локальной зоне пользователя**, наружу уходит UTC:
  ```ts
  const start = new TZDate(year, month, day, hours, minutes, 0, 0, timezone)
  createLesson({ scheduledStart: start.toISOString(), ... })
  ```
- `price` и `currency` — либо оба, либо ни одного. Показывать ошибку на клиенте, не ждать 400.
- Если выбран воркспейс с ценой, а поле цены пустое — подсказка «Цена возьмётся из воркспейса: 90.00 PLN». Само поле не заполнять.
- Нельзя выбрать несуществующее локальное время (переход на летнее время, например 02:30 29 марта в Варшаве) — валидировать и отбивать.
- После успеха: закрыть модалку, `invalidateQueries(queryKeys.lessons.all)`, тост об успехе.
- Ошибки мутации — через `skipErrorToast` + свой `onError`, как в `features/auth/api/mutations.ts`.

---

## 8. Дизайн и i18n

- `DESIGN.md` — binding. Календарь = белая карточка на сером канвасе, hairline-бордеры, крупные радиусы, один акцент.
- Уроки в сетке — не пёстрые. Базовый вид нейтральный, воркспейс обозначается тонким цветным маркером слева или чипом, а не заливкой всей карточки.
- Motion: переключение периодов — сдвиг сетки в сторону навигации, не fade. Модалка — стандартный dialog-переход. `prefers-reduced-motion` обязателен.
- Тёмная тема и адаптив — обязательны, отдельного «мобильного календаря» не делаем, схлопываем представления.
- Вся копия — через `react-i18next`, ключи в `src/app/i18n/locales/{en,uk}.ts` под `schedule.*`. Названия месяцев и дней недели брать из `Intl`, не из словаря.

---

## 9. Тесты

Vitest + Testing Library + MSW.

- `shared/lib/datetime.ts` — юниты на границы окон, DST, первый день недели по locale.
- `entities/lesson/model/mapper.ts` — decimal-строка → число, nullable → optional.
- Календарь — рендер месяца с моком MSW: урок в UTC отрисован в правильной клетке при `timezone: 'Europe/Warsaw'` и при `'America/New_York'` (это главный регрессионный тест всей вкладки).
- Урок через полночь виден в обоих днях.
- Диалог: успешное создание шлёт корректный UTC-инстант; цена без валюты не отправляется.
- Фильтр по воркспейсу меняет query-key и вызывает новый запрос.

**Definition of done:** `pnpm lint`, `pnpm test`, `pnpm build` зелёные + чеклист `DESIGN.md` §6.

---

## 10. Вне скоупа

Не делаем в этой итерации, потому что нет API или нет требований:

- Редактирование и удаление урока (нет `PATCH`/`DELETE`)
- Drag & drop и ресайз блоков (нужен `PATCH`)
- Повторяющиеся уроки — отдельная модель на бэке, там нужно хранить исходную зону
- Статусы `CANCELLED`/`COMPLETED` и фильтр по ним
- Вид ученика на календарь — уроки сейчас принадлежат тьютору
- Экспорт в iCal, напоминания, интеграция с Google Calendar
