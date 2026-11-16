import { useEffect, useState } from 'react'
import type { LucideIcon } from 'lucide-react'
import type { Variants } from 'framer-motion'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Link } from '@tanstack/react-router'
import {
  BanknoteIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CreditCardIcon,
  LandmarkIcon,
  PlusIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  Trash2Icon,
  WalletIcon,
} from 'lucide-react'
import type { Payment, PaymentMethod, StudentBalance } from '@/entities/payment'
import { groupByStudent, owedTotals, shiftMonth, useBalances, useMonthPayments } from '@/entities/payment'
import type { RosterStudent } from '@/entities/student'
import { useRoster } from '@/entities/student'
import { useSession, useTimezone, useUserLocale } from '@/entities/user'
import { DeletePaymentDialog } from '@/features/payment-delete'
import type { RecordPaymentPrefill } from '@/features/payment-record'
import { RecordPaymentDialog } from '@/features/payment-record'
import {
  DataSwap,
  dataState,
  formatDate,
  formatMoney,
  initialsOf,
  localDateKey,
  useEntranceVariants,
} from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Skeleton,
  Spinner,
} from '@/shared/ui'

const METHOD_ICONS: Record<PaymentMethod, LucideIcon> = {
  CASH: BanknoteIcon,
  CARD: CreditCardIcon,
  BANK_TRANSFER: LandmarkIcon,
}

type StudentLookup = (id: string) => { student?: RosterStudent; name: string }

// Dates without time ('YYYY-MM-DD') parse as UTC midnight; format them in UTC
// so a tutor west of Greenwich does not see the day before.
function formatDay(day: string, locale: string): string {
  return formatDate(day, 'UTC', locale, { day: 'numeric', month: 'short' })
}

function formatMonth(month: string, currentMonth: string, locale: string): string {
  const sameYear = month.slice(0, 4) === currentMonth.slice(0, 4)
  return formatDate(`${month}-01`, 'UTC', locale, sameYear ? { month: 'long' } : { month: 'long', year: 'numeric' })
}

// Month switching slides the way the user paged: back comes in from the left.
// The old month leaves before the new one arrives, so the two never blur together;
// critically damped, opacity only with reduced motion.
function useMonthSlide(distance: number): Variants {
  const shift = useReducedMotion() ? 0 : distance
  return {
    enter: (direction: number) => ({ opacity: 0, x: direction * shift }),
    center: {
      opacity: 1,
      x: 0,
      transition: { type: 'spring', visualDuration: 0.3, bounce: 0, delay: 0.1 },
    },
    exit: (direction: number) => ({
      opacity: 0,
      x: -direction * shift,
      transition: { duration: 0.12, ease: [0.22, 1, 0.36, 1] },
    }),
  }
}

function StudentAvatar({ student, name }: { student?: RosterStudent; name: string }) {
  return (
    <Avatar>
      {student?.avatarUrl && <AvatarImage src={student.avatarUrl} alt="" />}
      <AvatarFallback className="text-xs">{initialsOf(name)}</AvatarFallback>
    </Avatar>
  )
}

function ListSkeleton() {
  return (
    <div className="flex flex-col gap-4 px-6 py-2">
      {Array.from({ length: 4 }).map((_, row) => (
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <div key={`skeleton-${row}`} className="flex items-center gap-3">
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <div className="flex flex-1 flex-col gap-1.5">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-4 w-20" />
        </div>
      ))}
    </div>
  )
}

function LoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useTranslation()
  return (
    <div role="alert" className="flex flex-col items-center justify-center gap-3 p-10 text-center">
      <p className="text-sm text-muted-foreground">{t('finances.loadError')}</p>
      <Button variant="outline" onClick={onRetry}>
        <RefreshCwIcon data-icon="inline-start" />
        {t('common.retry')}
      </Button>
    </div>
  )
}

function Amounts({
  totals,
  locale,
  tone,
}: {
  totals: { currency: string; amount: number }[]
  locale: string
  tone: 'owed' | 'received'
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-baseline gap-x-4 gap-y-1',
        tone === 'owed' ? 'text-destructive' : 'text-success',
      )}
    >
      {totals.map(({ currency, amount }) => (
        <span key={currency} className="text-3xl font-semibold tracking-tight whitespace-nowrap tabular-nums">
          {formatMoney(amount, currency, locale)}
        </span>
      ))}
    </div>
  )
}

function OwedTile({ locale }: { locale: string }) {
  const { t } = useTranslation()
  const balances = useBalances()
  const rows = balances.data ?? []
  const totals = owedTotals(rows)
  const debtors = groupByStudent(rows).filter((group) => group.status === 'debt').length

  return (
    <Card className="gap-2 px-6 py-5">
      <h2 className="flex min-h-8 items-center text-sm text-muted-foreground">{t('finances.owed')}</h2>
      {balances.isPending ? (
        <Skeleton className="h-9 w-48" />
      ) : debtors === 0 ? (
        <p className="text-3xl font-semibold tracking-tight">{t('finances.nobodyOwes')}</p>
      ) : (
        <Amounts totals={totals} locale={locale} tone="owed" />
      )}
      {debtors > 0 && <p className="text-sm text-muted-foreground">{t('finances.debtors', { count: debtors })}</p>}
    </Card>
  )
}

interface MonthNav {
  month: string
  currentMonth: string
  minMonth?: string
  direction: number
  goTo: (delta: number) => void
}

function ReceivedTile({ nav, locale }: { nav: MonthNav; locale: string }) {
  const { t } = useTranslation()
  const payments = useMonthPayments(nav.month)
  const shownMonth = payments.data?.month ?? nav.month
  const totals = payments.data?.totals ?? []
  const count = payments.data?.payments.length ?? 0
  const labelSlide = useMonthSlide(6)
  const valueSlide = useMonthSlide(12)
  const monthLabel = formatMonth(nav.month, nav.currentMonth, locale)

  return (
    <Card className="gap-2 px-6 py-5">
      <div className="flex min-h-8 items-center justify-between gap-2">
        <h2 aria-live="polite" className="grid min-w-0 text-sm text-muted-foreground">
          <AnimatePresence initial={false} custom={nav.direction}>
            <motion.span
              key={nav.month}
              custom={nav.direction}
              variants={labelSlide}
              initial="enter"
              animate="center"
              exit="exit"
              className="col-start-1 row-start-1 truncate"
            >
              {t('finances.received', { month: monthLabel })}
            </motion.span>
          </AnimatePresence>
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          {payments.isPlaceholderData && <Spinner className="text-muted-foreground" />}
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground max-md:size-11"
            aria-label={t('finances.payments.previousMonth')}
            disabled={nav.minMonth !== undefined && nav.month <= nav.minMonth}
            onClick={() => nav.goTo(-1)}
          >
            <ChevronLeftIcon />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground max-md:size-11"
            aria-label={t('finances.payments.nextMonth')}
            disabled={nav.month >= nav.currentMonth}
            onClick={() => nav.goTo(1)}
          >
            <ChevronRightIcon />
          </Button>
        </div>
      </div>
      {payments.isPending ? (
        <Skeleton className="h-9 w-48" />
      ) : (
        <div className={cn('grid overflow-hidden transition-opacity', payments.isPlaceholderData && 'opacity-50')}>
          <AnimatePresence initial={false} custom={nav.direction}>
            <motion.div
              key={shownMonth}
              custom={nav.direction}
              variants={valueSlide}
              initial="enter"
              animate="center"
              exit="exit"
              className="col-start-1 row-start-1 flex flex-col gap-2"
            >
              {count === 0 ? (
                <p className="text-3xl font-semibold tracking-tight">{t('finances.receivedNothing')}</p>
              ) : (
                <Amounts totals={totals} locale={locale} tone="received" />
              )}
              <p className="text-sm text-muted-foreground">{t('finances.payments.count', { count })}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </Card>
  )
}

function BalanceAmounts({ group, locale }: { group: StudentBalance; locale: string }) {
  const { t } = useTranslation()
  const open = group.rows.filter((row) => row.balance !== 0)
  if (open.length === 0) {
    return <span className="text-sm text-muted-foreground">{t('finances.balances.settled')}</span>
  }
  return open.map((row) => (
    <span key={row.currency} className="flex items-baseline gap-1.5 text-sm whitespace-nowrap">
      <span className="text-xs text-muted-foreground">
        {row.balance < 0 ? t('finances.balances.owes') : t('finances.balances.prepaid')}
      </span>
      <span className={cn('font-medium tabular-nums', row.balance < 0 ? 'text-destructive' : 'text-success')}>
        {formatMoney(Math.abs(row.balance), row.currency, locale)}
      </span>
    </span>
  ))
}

function BalanceRow({
  group,
  studentOf,
  locale,
  highlighted,
  onRecord,
}: {
  group: StudentBalance
  studentOf: StudentLookup
  locale: string
  highlighted: boolean
  onRecord: (prefill: RecordPaymentPrefill) => void
}) {
  const { t } = useTranslation()
  const { student, name } = studentOf(group.tutorStudentId)
  const debt = group.rows.find((row) => row.balance < 0)

  return (
    <li
      className={cn(
        'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 px-6 py-2.5 transition-colors duration-700 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]',
        highlighted && 'bg-success/10',
      )}
    >
      <div className="row-span-2 sm:row-span-1">
        <StudentAvatar student={student} name={name} />
      </div>
      <div className="col-start-2 flex min-w-0 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">
          {student ? (
            <Link
              to="/students/$studentId"
              params={{ studentId: group.tutorStudentId }}
              className="min-w-0 truncate rounded-sm text-sm font-medium hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {name}
            </Link>
          ) : (
            <span className="min-w-0 truncate text-sm font-medium">{name}</span>
          )}
          {student?.status === 'ARCHIVED' && (
            <Badge variant="secondary" className="shrink-0 rounded-full">
              {t('finances.balances.archived')}
            </Badge>
          )}
        </span>
        <span className="truncate text-xs text-muted-foreground max-sm:hidden">
          {group.lastPaidOn
            ? t('finances.balances.lastPaid', { date: formatDay(group.lastPaidOn, locale) })
            : t('finances.balances.neverPaid')}
        </span>
      </div>
      <div className="col-start-2 row-start-2 flex flex-wrap gap-x-3 sm:col-start-3 sm:row-start-1 sm:flex-col sm:items-end">
        <BalanceAmounts group={group} locale={locale} />
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="col-start-3 row-span-2 row-start-1 shrink-0 text-muted-foreground max-md:size-11 sm:col-start-4 sm:row-span-1"
        aria-label={t('finances.balances.recordFor', { name })}
        title={t('finances.balances.recordFor', { name })}
        onClick={() =>
          onRecord({
            tutorStudentId: group.tutorStudentId,
            currency: (debt ?? group.rows[0]).currency,
            amount: debt ? -debt.balance : 0,
          })
        }
      >
        <PlusIcon />
      </Button>
    </li>
  )
}

function BalancesCard({
  studentOf,
  locale,
  highlight,
  onRecord,
}: {
  studentOf: StudentLookup
  locale: string
  highlight: string | null
  onRecord: (prefill: RecordPaymentPrefill) => void
}) {
  const { t } = useTranslation()
  const balances = useBalances()
  const [showSettled, setShowSettled] = useState(false)
  const groups = groupByStudent(balances.data ?? [])
  const settled = groups.filter((group) => group.status === 'settled')
  const visible = showSettled ? groups : groups.filter((group) => group.status !== 'settled')

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('finances.balances.title')}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <DataSwap state={dataState(balances.status, groups.length === 0)}>
          {balances.isPending && <ListSkeleton />}
          {balances.isError && <LoadError onRetry={() => void balances.refetch()} />}
          {balances.isSuccess && groups.length === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <WalletIcon />
                </EmptyMedia>
                <EmptyTitle>{t('finances.balances.empty.title')}</EmptyTitle>
                <EmptyDescription>{t('finances.balances.empty.description')}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
          {balances.isSuccess && groups.length > 0 && (
            <div className="flex flex-col">
              <ul className="flex flex-col">
                {visible.map((group) => (
                  <BalanceRow
                    key={group.tutorStudentId}
                    group={group}
                    studentOf={studentOf}
                    locale={locale}
                    highlighted={highlight === group.tutorStudentId}
                    onRecord={onRecord}
                  />
                ))}
              </ul>
              {settled.length > 0 && (
                <div className="px-6 pt-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground"
                    aria-expanded={showSettled}
                    onClick={() => setShowSettled((shown) => !shown)}
                  >
                    {showSettled
                      ? t('finances.balances.hideSettled')
                      : t('finances.balances.showSettled', { count: settled.length })}
                  </Button>
                </div>
              )}
            </div>
          )}
        </DataSwap>
      </CardContent>
    </Card>
  )
}

function PaymentRow({
  payment,
  studentOf,
  locale,
  disabled,
  onDelete,
}: {
  payment: Payment
  studentOf: StudentLookup
  locale: string
  disabled: boolean
  onDelete: () => void
}) {
  const { t } = useTranslation()
  const { name } = studentOf(payment.tutorStudentId)
  const MethodIcon = METHOD_ICONS[payment.method]
  const method = t(`finances.method.${payment.method}`)
  const amount = formatMoney(payment.amount, payment.currency, locale)
  const day = formatDay(payment.paidOn, locale)

  return (
    <motion.li
      layout="position"
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="flex items-center gap-3 px-6 py-2.5"
    >
      <span
        title={method}
        className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground [&>svg]:size-4"
      >
        <MethodIcon aria-hidden />
        <span className="sr-only">{method}</span>
      </span>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-sm font-medium">{name}</span>
        {payment.note && (
          <span className="truncate text-xs text-muted-foreground" title={payment.note}>
            {payment.note}
          </span>
        )}
      </div>
      <div className="flex shrink-0 flex-col items-end">
        <span className="text-sm font-medium whitespace-nowrap tabular-nums">{amount}</span>
        <span className="text-xs whitespace-nowrap text-muted-foreground">{day}</span>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        className="shrink-0 text-muted-foreground max-md:size-11"
        aria-label={t('finances.payments.deleteFor', { amount, name, date: day })}
        disabled={disabled}
        onClick={onDelete}
      >
        <Trash2Icon />
      </Button>
    </motion.li>
  )
}

function PaymentsCard({
  nav,
  studentOf,
  locale,
  onRecord,
}: {
  nav: MonthNav
  studentOf: StudentLookup
  locale: string
  onRecord: () => void
}) {
  const { t } = useTranslation()
  const [deleting, setDeleting] = useState<Payment | null>(null)
  const payments = useMonthPayments(nav.month)
  const shownMonth = payments.data?.month ?? nav.month
  const content = payments.data?.payments ?? []
  const stale = payments.isPlaceholderData
  const listSlide = useMonthSlide(12)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="first-letter:uppercase">
            {t('finances.payments.titleFor', { month: formatMonth(shownMonth, nav.currentMonth, locale) })}
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="px-0">
        <DataSwap state={dataState(payments.status, content.length === 0)}>
          {payments.isPending && <ListSkeleton />}
          {payments.isError && <LoadError onRetry={() => void payments.refetch()} />}
          {payments.isSuccess && content.length === 0 && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <ReceiptTextIcon />
                </EmptyMedia>
                <EmptyTitle>
                  {t('finances.payments.empty.title', {
                    month: formatMonth(shownMonth, nav.currentMonth, locale),
                  })}
                </EmptyTitle>
                <EmptyDescription>{t('finances.payments.empty.description')}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button variant="outline" onClick={onRecord}>
                  <PlusIcon data-icon="inline-start" />
                  {t('finances.record.trigger')}
                </Button>
              </EmptyContent>
            </Empty>
          )}
          {payments.isSuccess && content.length > 0 && (
            <div className={cn('grid overflow-hidden transition-opacity', stale && 'opacity-50')}>
              <AnimatePresence initial={false} custom={nav.direction}>
                <motion.div
                  key={shownMonth}
                  custom={nav.direction}
                  variants={listSlide}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  className="col-start-1 row-start-1 min-w-0 md:max-h-[30rem] md:overflow-y-auto md:overscroll-contain md:pb-6 md:[mask-image:linear-gradient(to_bottom,black_calc(100%-1.5rem),transparent)]"
                >
                  <ul className="flex flex-col">
                    <AnimatePresence initial={false}>
                      {content.map((payment) => (
                        <PaymentRow
                          key={payment.id}
                          payment={payment}
                          studentOf={studentOf}
                          locale={locale}
                          disabled={stale}
                          onDelete={() => setDeleting(payment)}
                        />
                      ))}
                    </AnimatePresence>
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>
          )}
        </DataSwap>
      </CardContent>
      {deleting && (
        <DeletePaymentDialog
          paymentId={deleting.id}
          summary={t('finances.delete.summary', {
            amount: formatMoney(deleting.amount, deleting.currency, locale),
            name: studentOf(deleting.tutorStudentId).name,
            date: formatDay(deleting.paidOn, locale),
          })}
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
        />
      )}
    </Card>
  )
}

interface RecordState {
  key: number
  open: boolean
  prefill?: RecordPaymentPrefill
}

export function FinancesPage() {
  const { t } = useTranslation()
  const locale = useUserLocale()
  const timezone = useTimezone()
  const session = useSession()
  const { container, item } = useEntranceVariants()
  const roster = useRoster()

  const [currentMonth] = useState(() => localDateKey(new Date(), timezone).slice(0, 7))
  const [month, setMonth] = useState(currentMonth)
  const [direction, setDirection] = useState(0)
  const [record, setRecord] = useState<RecordState>({ key: 0, open: false })
  const [highlight, setHighlight] = useState<string | null>(null)

  useEffect(() => {
    if (!highlight) return
    const timer = setTimeout(() => setHighlight(null), 1600)
    return () => clearTimeout(timer)
  }, [highlight])

  const nav: MonthNav = {
    month,
    currentMonth,
    minMonth: session.data ? localDateKey(session.data.createdAt, timezone).slice(0, 7) : undefined,
    direction,
    goTo: (delta) => {
      setDirection(delta)
      setMonth(shiftMonth(month, delta))
    },
  }

  const studentOf: StudentLookup = (id) => {
    const student = roster.data?.find((entry) => entry.id === id)
    return { student, name: student?.fullName ?? t('finances.unknownStudent') }
  }

  // A draft survives a dismissed dialog; a new key starts a clean form.
  const openRecord = (prefill?: RecordPaymentPrefill) =>
    setRecord((current) =>
      prefill || current.prefill
        ? { key: current.key + 1, open: true, prefill }
        : { ...current, open: true },
    )

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-4 p-4 pb-24 md:gap-6 md:p-6"
    >
      <motion.div variants={item} className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-medium tracking-tight">{t('finances.title')}</h1>
        <Button className="max-md:hidden" onClick={() => openRecord()}>
          <PlusIcon data-icon="inline-start" />
          {t('finances.record.trigger')}
        </Button>
      </motion.div>

      <motion.div variants={item} className="grid gap-4 md:gap-6 lg:grid-cols-2">
        <OwedTile locale={locale} />
        <ReceivedTile nav={nav} locale={locale} />
      </motion.div>

      <motion.div variants={item} className="grid gap-4 md:gap-6 lg:grid-cols-2 lg:items-start">
        <BalancesCard studentOf={studentOf} locale={locale} highlight={highlight} onRecord={openRecord} />
        <PaymentsCard nav={nav} studentOf={studentOf} locale={locale} onRecord={() => openRecord()} />
      </motion.div>

      <Button
        size="lg"
        className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] h-12 rounded-full px-5 shadow-lg md:hidden"
        onClick={() => openRecord()}
      >
        <PlusIcon data-icon="inline-start" />
        {t('finances.record.trigger')}
      </Button>

      <RecordPaymentDialog
        key={record.key}
        open={record.open}
        prefill={record.prefill}
        onOpenChange={(open) => setRecord((current) => ({ ...current, open }))}
        onCancel={() => setRecord((current) => ({ key: current.key + 1, open: false }))}
        onRecorded={(payment) => {
          setRecord((current) => ({ key: current.key + 1, open: false }))
          setHighlight(payment.tutorStudentId)
        }}
      />
    </motion.div>
  )
}
