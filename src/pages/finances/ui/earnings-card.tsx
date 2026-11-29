import { useState } from 'react'
import type { CSSProperties } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { ChartColumnIcon } from 'lucide-react'
import type { MouseHandlerDataParam, XAxisTickContentProps } from 'recharts'
import { Bar, BarChart, CartesianGrid, ReferenceArea, XAxis, YAxis } from 'recharts'
import type { MonthlyFigure } from '@/entities/payment'
import { defaultCurrency, figureCurrencies, methodTotals, useMonthlyFigures, useMonthPayments } from '@/entities/payment'
import { ACCOUNT_CURRENCY } from '@/shared/config'
import { formatDate, formatMoney, useIsMobile } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import type { ChartConfig } from '@/shared/ui'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Progress,
  ProgressLabel,
  Separator,
  Skeleton,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'
import { METHOD_ICONS, formatMonth, useMonthSlide } from '../lib'
import { LoadError } from './load-error'

// Earned is the backdrop a month's payments are measured against: the same hue,
// a quarter strength, so received reads as the fill of the earned column.
const EARNED_COLOR = 'color-mix(in oklab, var(--chart-1) 25%, transparent)'
const RECEIVED_COLOR = 'var(--chart-1)'

// Four steps of 1, 2, 2.5 or 5 × 10ⁿ: the axis reads 0 / 1K / 2K / 3K, never 0 / 850 / 1.7K.
function valueTicks(max: number): number[] {
  const rough = Math.max(max, 1) / 4
  const magnitude = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 2.5, 5, 10].map((factor) => factor * magnitude).find((candidate) => candidate >= rough) ?? rough
  return Array.from({ length: Math.ceil(max / step) + 1 }, (_, index) => index * step)
}

interface EarningsCardProps {
  month: string
  currentMonth: string
  // Months before it predate the account: charted as zeros, never selectable.
  minMonth?: string
  direction: number
  locale: string
  onSelectMonth: (month: string) => void
}

export function EarningsCard({ month, currentMonth, minMonth, direction, locale, onSelectMonth }: EarningsCardProps) {
  const { t } = useTranslation()
  const figures = useMonthlyFigures()
  const currencies = figureCurrencies(figures.data ?? [])
  const [chosen, setChosen] = useState<string>()
  const currency = chosen && currencies.includes(chosen) ? chosen : defaultCurrency(currencies, ACCOUNT_CURRENCY)
  const rows = (figures.data ?? []).filter((figure) => figure.currency === currency)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{t('finances.trend.title')}</h2>
        </CardTitle>
        <CardDescription>{t('finances.trend.description')}</CardDescription>
        {currencies.length > 1 && (
          <CardAction>
            <ToggleGroup
              aria-label={t('finances.trend.currency')}
              variant="outline"
              size="sm"
              value={currency ? [currency] : []}
              onValueChange={(value: string[]) => {
                if (value[0]) setChosen(value[0])
              }}
            >
              {currencies.map((code) => (
                <ToggleGroupItem key={code} value={code}>
                  {code}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {figures.isPending ? (
          <Skeleton className="h-72 w-full" />
        ) : figures.isError ? (
          <LoadError onRetry={() => void figures.refetch()} />
        ) : !currency ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ChartColumnIcon />
              </EmptyMedia>
              <EmptyTitle>{t('finances.trend.empty.title')}</EmptyTitle>
              <EmptyDescription>{t('finances.trend.empty.description')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_15rem] lg:gap-8">
            <EarningsChart
              rows={rows}
              currency={currency}
              month={month}
              minMonth={minMonth}
              locale={locale}
              onSelectMonth={onSelectMonth}
            />
            <MonthBreakdown
              rows={rows}
              currency={currency}
              month={month}
              currentMonth={currentMonth}
              direction={direction}
              locale={locale}
            />
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function EarningsChart({
  rows,
  currency,
  month,
  minMonth,
  locale,
  onSelectMonth,
}: {
  rows: MonthlyFigure[]
  currency: string
  month: string
  minMonth?: string
  locale: string
  onSelectMonth: (month: string) => void
}) {
  const { t } = useTranslation()
  const animate = !useReducedMotion()
  const isMobile = useIsMobile()
  const [pointer, setPointer] = useState(false)
  const selectableAt = ({ activeTooltipIndex }: MouseHandlerDataParam) => {
    const row = activeTooltipIndex == null ? undefined : rows[Number(activeTooltipIndex)]
    return row && (minMonth === undefined || row.month >= minMonth) ? row.month : undefined
  }
  const ticks = valueTicks(Math.max(...rows.map((row) => Math.max(row.earned, row.received))))
  const config = {
    earned: { label: t('finances.trend.earned'), color: EARNED_COLOR },
    received: { label: t('finances.trend.received'), color: RECEIVED_COLOR },
  } satisfies ChartConfig
  const compact = new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 })
  const monthName = (key: string, options: Intl.DateTimeFormatOptions) =>
    formatDate(`${key}-01`, 'UTC', locale, options)

  return (
    <div className="flex min-w-0 flex-col">
      <ChartContainer
        config={config}
        className={cn(
          'aspect-auto h-72 w-full [&_:focus:not(:focus-visible)]:outline-none',
          pointer && 'cursor-pointer',
        )}
      >
        <BarChart
          data={rows}
          barCategoryGap="14%"
          margin={{ top: 4, right: 4, bottom: 0, left: 0 }}
          onClick={(state) => {
            const target = selectableAt(state)
            if (target) onSelectMonth(target)
          }}
          onMouseMove={(state) => setPointer(selectableAt(state) !== undefined)}
          onMouseLeave={() => setPointer(false)}
        >
          <CartesianGrid vertical={false} xAxisId="earned" />
          <ReferenceArea
            xAxisId="earned"
            x1={month}
            x2={month}
            fill="var(--primary)"
            fillOpacity={0.07}
            radius={8}
            ifOverflow="hidden"
          />
          <XAxis
            xAxisId="earned"
            dataKey="month"
            tickLine={false}
            axisLine={false}
            tickMargin={10}
            fontSize={10}
            interval={0}
            tick={({ x, y, payload, index }: XAxisTickContentProps) => (
              <text
                visibility={isMobile && (rows.length - 1 - index) % 2 === 1 ? 'hidden' : undefined}
                x={x}
                y={y}
                dy={8}
                textAnchor="middle"
                className={cn(
                  'text-[10px] tracking-widest uppercase',
                  payload?.value === month ? 'fill-foreground font-semibold' : 'fill-muted-foreground',
                )}
              >
                {monthName(String(payload?.value), { month: 'short' })}
              </text>
            )}
          />
          <XAxis xAxisId="received" dataKey="month" hide />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={44}
            ticks={ticks}
            domain={[0, ticks.at(-1) ?? 0]}
            tickFormatter={(value: number) => compact.format(value)}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--muted)', radius: 8 }}
            content={
              <ChartTooltipContent
                className="min-w-44"
                labelFormatter={(_, payload) =>
                  monthName(String(payload[0]?.payload.month), { month: 'long', year: 'numeric' })
                }
                formatter={(value, name, item) => (
                  <>
                    <span
                      aria-hidden
                      className="size-2.5 shrink-0 rounded-[2px] bg-(--swatch)"
                      style={{ '--swatch': item.color } as CSSProperties}
                    />
                    <span className="flex flex-1 items-center justify-between gap-4 leading-none">
                      <span className="text-muted-foreground">{config[name as keyof typeof config].label}</span>
                      <span className="font-mono font-medium text-foreground tabular-nums">
                        {formatMoney(Number(value), currency, locale)}
                      </span>
                    </span>
                  </>
                )}
              />
            }
          />
          <ChartLegend verticalAlign="top" content={<ChartLegendContent verticalAlign="top" />} />
          <Bar
            xAxisId="earned"
            dataKey="earned"
            fill="var(--color-earned)"
            radius={[4, 4, 0, 0]}
            maxBarSize={24}
            isAnimationActive={animate}
            animationDuration={500}
            animationEasing="ease-out"
          />
          <Bar
            xAxisId="received"
            dataKey="received"
            fill="var(--color-received)"
            radius={[4, 4, 0, 0]}
            maxBarSize={isMobile ? 6 : 10}
            isAnimationActive={animate}
            animationBegin={150}
            animationDuration={500}
            animationEasing="ease-out"
          />
        </BarChart>
      </ChartContainer>
      <div className="sr-only">
        <Table>
          <TableCaption>{t('finances.trend.table')}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>{t('finances.trend.month')}</TableHead>
              <TableHead>{t('finances.trend.earned')}</TableHead>
              <TableHead>{t('finances.trend.received')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.month}>
                <TableCell>{monthName(row.month, { month: 'long', year: 'numeric' })}</TableCell>
                <TableCell>{formatMoney(row.earned, currency, locale)}</TableCell>
                <TableCell>{formatMoney(row.received, currency, locale)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

function MonthBreakdown({
  rows,
  currency,
  month,
  currentMonth,
  direction,
  locale,
}: {
  rows: MonthlyFigure[]
  currency: string
  month: string
  currentMonth: string
  direction: number
  locale: string
}) {
  const { t } = useTranslation()
  const payments = useMonthPayments(month)
  const shownMonth = payments.data?.month ?? month
  const methods = methodTotals(payments.data?.payments ?? [], currency)
  const received = methods.reduce((sum, { amount }) => sum + amount, 0)
  const earned = rows.find((row) => row.month === shownMonth)?.earned
  const slide = useMonthSlide(8)

  return (
    <div className={cn('grid overflow-hidden transition-opacity', payments.isPlaceholderData && 'opacity-50')}>
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={shownMonth}
          custom={direction}
          variants={slide}
          initial="enter"
          animate="center"
          exit="exit"
          className="col-start-1 row-start-1 flex flex-col gap-4"
        >
          <h3 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">
            {formatMonth(shownMonth, currentMonth, locale)}
          </h3>
          <dl className="grid gap-2 text-sm">
            {earned !== undefined && (
              <MonthFigure label={t('finances.trend.earned')} color={EARNED_COLOR}>
                {formatMoney(earned, currency, locale)}
              </MonthFigure>
            )}
            <MonthFigure label={t('finances.trend.received')} color={RECEIVED_COLOR}>
              {formatMoney(received, currency, locale)}
            </MonthFigure>
          </dl>
          <Separator />
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted-foreground">{t('finances.trend.byMethod')}</p>
            {received === 0 ? (
              <p className="text-sm">{t('finances.trend.noPayments')}</p>
            ) : (
              methods.map(({ method, amount }) => {
                const MethodIcon = METHOD_ICONS[method]
                return (
                  <Progress key={method} value={(amount / received) * 100} className="gap-2">
                    <ProgressLabel className="flex items-center gap-2 font-normal [&_svg]:size-4 [&_svg]:text-muted-foreground">
                      <MethodIcon aria-hidden />
                      {t(`finances.method.${method}`)}
                    </ProgressLabel>
                    <span className="ml-auto text-sm tabular-nums">{formatMoney(amount, currency, locale)}</span>
                  </Progress>
                )
              })
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

function MonthFigure({ label, color, children }: { label: string; color: string; children: string }) {
  return (
    <div className="flex items-center gap-2">
      <span
        aria-hidden
        className="size-2.5 shrink-0 rounded-[2px] bg-(--swatch)"
        style={{ '--swatch': color } as CSSProperties}
      />
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="ml-auto font-medium tabular-nums">{children}</dd>
    </div>
  )
}
