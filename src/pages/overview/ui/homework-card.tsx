import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { BookOpenCheckIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { DashboardHomework } from '@/entities/dashboard'
import { formatDate, localDateKey } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/shared/ui'
import { daysBetween, relativeDay, rowLinkClass, titleLinkClass } from '../lib'
import { Faces } from './faces'

const SHOWN = 8
// Further than this a date says more than a number of days.
const NEAR_DAYS = 7

interface HomeworkCardProps {
  homeworks: readonly DashboardHomework[]
  /** The local date today, 'YYYY-MM-DD'. */
  today: string
  timezone: string
  locale: string
}

/** Homework with work handed in and not reviewed, the earliest deadline first. */
export function HomeworkCard({ homeworks, today, timezone, locale }: HomeworkCardProps) {
  const { t } = useTranslation()
  const [showAll, setShowAll] = useState(false)

  return (
    <Card className="@container">
      <CardHeader>
        <CardTitle>
          <h2>
            <Link to="/homeworks" search={{ page: 0 }} className={titleLinkClass}>
              {t('overview.homework.title')}
            </Link>
          </h2>
        </CardTitle>
        {homeworks.length > 0 && (
          <CardDescription>
            {t('homeworks.header.count', { count: homeworks.length })}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2 px-2">
        {homeworks.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <BookOpenCheckIcon />
              </EmptyMedia>
              <EmptyTitle>{t('overview.homework.empty.title')}</EmptyTitle>
              <EmptyDescription>{t('overview.homework.empty.description')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="grid grid-cols-1 gap-x-4 @3xl:grid-cols-2">
            {(showAll ? homeworks : homeworks.slice(0, SHOWN)).map((homework) => (
              <HomeworkRow
                key={homework.id}
                homework={homework}
                today={today}
                timezone={timezone}
                locale={locale}
              />
            ))}
          </ul>
        )}
        {homeworks.length > SHOWN && (
          <Button
            variant="ghost"
            size="sm"
            className="text-muted-foreground self-start max-md:h-11"
            aria-expanded={showAll}
            onClick={() => setShowAll((shown) => !shown)}
          >
            {t(showAll ? 'overview.homework.showLess' : 'overview.homework.showAll')}
          </Button>
        )}
      </CardContent>
    </Card>
  )
}

interface HomeworkRowProps extends Omit<HomeworkCardProps, 'homeworks'> {
  homework: DashboardHomework
}

// shortcut: leads to the list until the page /homeworks/{id} exists (LMN-325).
function HomeworkRow({ homework, today, timezone, locale }: HomeworkRowProps) {
  const { t } = useTranslation()
  const { title, workspaceName, dueDate, students, toReview } = homework
  const days = dueDate ? daysBetween(today, localDateKey(dueDate, timezone)) : undefined

  let due = t('homeworks.table.noDueDate')
  if (dueDate && days !== undefined) {
    due =
      Math.abs(days) > NEAR_DAYS ? formatDate(dueDate, timezone, locale) : relativeDay(days, locale)
  }

  return (
    <li>
      <Link
        to="/homeworks"
        search={{ page: 0 }}
        className={cn(rowLinkClass, 'flex items-center gap-3 p-2')}
      >
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-medium">{title}</span>
          <span className="text-muted-foreground truncate text-xs">{workspaceName}</span>
        </span>
        <span
          className={cn(
            'shrink-0',
            days === undefined && 'text-muted-foreground',
            days !== undefined && days < 0 && 'text-destructive',
          )}
        >
          {due}
        </span>
        <Faces people={students} total={toReview} locale={locale} />
      </Link>
    </li>
  )
}
