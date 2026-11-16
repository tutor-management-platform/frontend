import { useState } from 'react'
import { useForm } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import type { Balance, Payment, PaymentMethod } from '@/entities/payment'
import {
  PAYMENT_METHODS,
  balancesQueryOptions,
  groupByStudent,
  hasCharges,
  isChargedIn,
  suggestCurrency,
  toPayment,
  useBalances,
} from '@/entities/payment'
import { useRoster } from '@/entities/student'
import { useTimezone, useUserLocale } from '@/entities/user'
import { CURRENCIES } from '@/entities/workspace'
import { isApiError } from '@/shared/api'
import { formatMoney, localDateKey } from '@/shared/lib'
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  Input,
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
  Textarea,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'
import { useRecordPayment } from '../api/mutations'

// The account currency comes from the tutor profile once LMN-137 exposes it.
const ACCOUNT_CURRENCY = 'PLN'
const AMOUNT_PATTERN = /^\d+([.,]\d{1,2})?$/

export interface RecordPaymentPrefill {
  tutorStudentId: string
  currency: string
  amount: number
}

interface RecordPaymentDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  // Starts the form for a known debt; the parent remounts the dialog with a new
  // `key` to start a fresh form, so a dismissed draft survives a reopen.
  prefill?: RecordPaymentPrefill
  onRecorded?: (payment: Payment) => void
  onCancel?: () => void
}

function normalizeAmount(raw: string): string {
  return raw.trim().replace(',', '.')
}

function amountInput(amount: number, locale: string): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, useGrouping: false }).format(amount)
}

export function RecordPaymentDialog({
  open,
  onOpenChange,
  prefill,
  onRecorded,
  onCancel,
}: RecordPaymentDialogProps) {
  const { t } = useTranslation()
  const timezone = useTimezone()
  const locale = useUserLocale()
  const queryClient = useQueryClient()
  const roster = useRoster()
  const balances = useBalances()
  const recordPayment = useRecordPayment()
  const [today] = useState(() => localDateKey(new Date(), timezone))

  const rows = balances.data ?? []
  const debtorOrder = new Map(
    groupByStudent(rows).map((group, index) => [group.tutorStudentId, group.status === 'debt' ? index : Infinity]),
  )
  const students = [...(roster.data ?? [])].sort(
    (a, b) =>
      (debtorOrder.get(a.id) ?? Infinity) - (debtorOrder.get(b.id) ?? Infinity) ||
      a.fullName.localeCompare(b.fullName, locale),
  )
  const studentName = (id: string) => roster.data?.find((student) => student.id === id)?.fullName
  const balanceSummary = (studentRows: readonly Balance[]) => {
    const open = studentRows.filter((row) => row.balance !== 0)
    if (open.length === 0) return t('finances.record.noBalance')
    return open
      .map(
        (row) =>
          `${row.balance < 0 ? t('finances.balances.owes') : t('finances.balances.prepaid')} ${formatMoney(Math.abs(row.balance), row.currency, locale)}`,
      )
      .join(', ')
  }

  const form = useForm({
    defaultValues: {
      tutorStudentId: prefill?.tutorStudentId ?? '',
      amount: prefill?.amount ? amountInput(prefill.amount, locale) : '',
      currency: prefill?.currency ?? ACCOUNT_CURRENCY,
      method: 'CASH' as PaymentMethod,
      paidOn: today,
      note: '',
    },
    onSubmit: async ({ value }) => {
      try {
        const { data: payment } = await recordPayment.mutateAsync({
          tutorStudentId: value.tutorStudentId,
          amount: normalizeAmount(value.amount),
          currency: value.currency,
          method: value.method,
          paidOn: value.paidOn,
          note: value.note.trim() || null,
        })
        const after = queryClient
          .getQueryData(balancesQueryOptions().queryKey)
          ?.find((row) => row.tutorStudentId === value.tutorStudentId && row.currency === value.currency)
        toast.success(
          t('finances.record.recorded', {
            name: studentName(value.tutorStudentId) ?? t('finances.unknownStudent'),
            amount: formatMoney(Number(normalizeAmount(value.amount)), value.currency, locale),
          }),
          after && {
            description:
              after.balance < 0
                ? t('finances.record.stillOwes', { amount: formatMoney(-after.balance, after.currency, locale) })
                : after.balance > 0
                  ? t('finances.record.nowPrepaid', { amount: formatMoney(after.balance, after.currency, locale) })
                  : t('finances.record.settled'),
          },
        )
        onRecorded?.(toPayment(payment))
      } catch (error) {
        if (!isApiError(error)) toast.error(t('finances.record.failed'))
      }
    },
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('finances.record.title')}</DialogTitle>
          <DialogDescription className="text-pretty">{t('finances.record.description')}</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            event.stopPropagation()
            void form.handleSubmit()
          }}
        >
          <FieldGroup>
            <form.Field
              name="tutorStudentId"
              validators={{
                onChange: ({ value }) => (value ? undefined : t('finances.record.errors.student')),
              }}
              listeners={{
                onChange: ({ value }) =>
                  form.setFieldValue('currency', suggestCurrency(rows, value, ACCOUNT_CURRENCY)),
              }}
            >
              {(field) => {
                const invalid = field.state.meta.errors.length > 0
                const studentRows = rows.filter((row) => row.tutorStudentId === field.state.value)
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>{t('finances.record.fields.student')}</FieldLabel>
                    <Select
                      value={field.state.value || null}
                      onValueChange={(value) => field.handleChange(String(value ?? ''))}
                    >
                      <SelectTrigger
                        id={field.name}
                        className="w-full"
                        disabled={roster.isPending}
                        aria-invalid={invalid || undefined}
                      >
                        <SelectValue>
                          {(value: unknown) =>
                            (typeof value === 'string' && studentName(value)) ||
                            t('finances.record.fields.studentPlaceholder')
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {students.map((student) => (
                            <SelectItem key={student.id} value={student.id}>
                              {student.status === 'ARCHIVED'
                                ? t('finances.record.fields.archived', { name: student.fullName })
                                : student.fullName}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {invalid ? (
                      <FieldError errors={field.state.meta.errors.map((message) => ({ message }))} />
                    ) : (
                      field.state.value && (
                        <FieldDescription>{balanceSummary(studentRows)}</FieldDescription>
                      )
                    )}
                  </Field>
                )
              }}
            </form.Field>

            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
              <form.Field
                name="amount"
                validators={{
                  onChange: ({ value }) => {
                    const amount = normalizeAmount(value)
                    if (!AMOUNT_PATTERN.test(amount) || Number(amount) <= 0) {
                      return t('finances.record.errors.amount')
                    }
                    return undefined
                  },
                }}
              >
                {(field) => {
                  const invalid = field.state.meta.isTouched && field.state.meta.errors.length > 0
                  return (
                    <Field data-invalid={invalid || undefined}>
                      <FieldLabel htmlFor={field.name}>{t('finances.record.fields.amount')}</FieldLabel>
                      <Input
                        id={field.name}
                        name={field.name}
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder={amountInput(0, locale)}
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(event) => field.handleChange(event.target.value)}
                        aria-invalid={invalid || undefined}
                      />
                      {invalid && <FieldError errors={field.state.meta.errors.map((message) => ({ message }))} />}
                    </Field>
                  )
                }}
              </form.Field>

              <form.Field name="currency">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor={field.name}>{t('finances.record.fields.currency')}</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => field.handleChange(String(value))}
                    >
                      <SelectTrigger id={field.name} className="w-24">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {[...new Set<string>([...CURRENCIES, field.state.value])].map((currency) => (
                            <SelectItem key={currency} value={currency}>
                              {currency}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.Field>
            </div>

            <form.Subscribe
              selector={(state) => [state.values.tutorStudentId, state.values.currency] as const}
            >
              {([tutorStudentId, currency]) => {
                if (!tutorStudentId || !hasCharges(rows, tutorStudentId)) return null
                if (isChargedIn(rows, tutorStudentId, currency)) return null
                return (
                  <FieldDescription className="-mt-3 text-warning">
                    {t('finances.record.currencyMismatch', { currency })}
                  </FieldDescription>
                )
              }}
            </form.Subscribe>

            <form.Field name="method">
              {(field) => (
                <Field>
                  <FieldLabel>{t('finances.record.fields.method')}</FieldLabel>
                  <ToggleGroup
                    value={[field.state.value]}
                    onValueChange={(values) => {
                      const next = values.at(0)
                      if (next) field.handleChange(next as PaymentMethod)
                    }}
                    className="w-full"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <ToggleGroupItem key={method} value={method} variant="outline" className="flex-1">
                        {t(`finances.method.${method}`)}
                      </ToggleGroupItem>
                    ))}
                  </ToggleGroup>
                  <FieldDescription>{t('finances.record.fields.methodHint')}</FieldDescription>
                </Field>
              )}
            </form.Field>

            <form.Field
              name="paidOn"
              validators={{
                onChange: ({ value }) =>
                  value && value <= today ? undefined : t('finances.record.errors.paidOn'),
              }}
            >
              {(field) => {
                const invalid = field.state.meta.errors.length > 0
                return (
                  <Field data-invalid={invalid || undefined}>
                    <FieldLabel htmlFor={field.name}>{t('finances.record.fields.paidOn')}</FieldLabel>
                    <Input
                      id={field.name}
                      name={field.name}
                      type="date"
                      max={today}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={invalid || undefined}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors.map((message) => ({ message }))} />}
                  </Field>
                )
              }}
            </form.Field>

            <form.Field name="note">
              {(field) => (
                <Field>
                  <FieldLabel htmlFor={field.name}>{t('finances.record.fields.note')}</FieldLabel>
                  <Textarea
                    id={field.name}
                    name={field.name}
                    rows={2}
                    maxLength={1000}
                    placeholder={t('finances.record.fields.notePlaceholder')}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                  />
                </Field>
              )}
            </form.Field>
          </FieldGroup>

          <DialogFooter className="mt-6">
            <Button variant="outline" type="button" onClick={onCancel}>
              {t('common.cancel')}
            </Button>
            <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
              {([canSubmit, isSubmitting]) => (
                <Button type="submit" disabled={!canSubmit || isSubmitting}>
                  {isSubmitting && <Spinner data-icon="inline-start" />}
                  {t('finances.record.submit')}
                </Button>
              )}
            </form.Subscribe>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
