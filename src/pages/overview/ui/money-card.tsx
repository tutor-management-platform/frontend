import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import type { DashboardDebt, DashboardMonth } from '@/entities/dashboard'
import { groupByStudent, owedTotals } from '@/entities/payment'
import { formatDate, formatMoney, initialsOf } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Avatar,
  AvatarFallback,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Progress,
  ProgressLabel,
} from '@/shared/ui'
import { rowLinkClass, titleLinkClass } from '../lib'

const SHOWN = 5

interface MoneyCardProps {
  debts: readonly DashboardDebt[]
  month: readonly DashboardMonth[]
  now: Date
  timezone: string
  locale: string
}

/** What is owed, by whom, and how much of this month's work is paid for. */
export function MoneyCard({ debts, month, now, timezone, locale }: MoneyCardProps) {
  const { t } = useTranslation()
  const debtors = groupByStudent(debts)
  const figures = month.filter(({ earned, received }) => earned > 0 || received > 0)
  const monthName = formatDate(now, timezone, locale, { month: 'long' })

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>
          <h2>
            <Link to="/finances" className={titleLinkClass}>
              {t('finances.owed')}
            </Link>
          </h2>
        </CardTitle>
        {debtors.length > 0 && (
          <CardDescription>{t('finances.debtors', { count: debtors.length })}</CardDescription>
        )}
      </CardHeader>

      <CardContent className="flex flex-1 flex-col gap-3">
        {debtors.length === 0 ? (
          <p className="text-2xl font-semibold tracking-tight">{t('finances.nobodyOwes')}</p>
        ) : (
          <>
            <p className="text-destructive flex flex-wrap items-baseline gap-x-4 gap-y-1">
              {owedTotals(debts).map(({ currency, amount }) => (
                <span
                  key={currency}
                  className="text-2xl font-semibold tracking-tight whitespace-nowrap tabular-nums"
                >
                  {formatMoney(amount, currency, locale)}
                </span>
              ))}
            </p>
            <ul className="-mx-2 flex flex-col">
              {debtors.slice(0, SHOWN).map(({ tutorStudentId, rows }) => (
                <li key={tutorStudentId}>
                  <Link
                    to="/students/$studentId"
                    params={{ studentId: tutorStudentId }}
                    className={cn(rowLinkClass, 'flex items-center gap-3 p-2')}
                  >
                    <Avatar>
                      <AvatarFallback className="text-xs">
                        {initialsOf(rows[0].fullName)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="min-w-0 flex-1 truncate font-medium">{rows[0].fullName}</span>
                    <span className="text-destructive flex flex-col items-end font-medium tabular-nums">
                      {rows.map(({ currency, balance }) => (
                        <span key={currency}>{formatMoney(-balance, currency, locale)}</span>
                      ))}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>

      {figures.length > 0 && (
        <CardFooter className="flex-col items-stretch gap-4 bg-transparent">
          {figures.map(({ currency, earned, received }, index) => (
            // Paid ahead, a month can bring in more than it earned; the bar stops at full.
            <Progress
              key={currency}
              value={earned > 0 ? Math.min(100, (received / earned) * 100) : 100}
              className="gap-2"
            >
              <ProgressLabel
                className={cn('text-muted-foreground font-normal', index > 0 && 'sr-only')}
              >
                {t('finances.received', { month: monthName })}
              </ProgressLabel>
              <span className="ml-auto tabular-nums">
                {t('overview.money.received', {
                  received: formatMoney(received, currency, locale),
                  earned: formatMoney(earned, currency, locale),
                })}
              </span>
            </Progress>
          ))}
        </CardFooter>
      )}
    </Card>
  )
}
