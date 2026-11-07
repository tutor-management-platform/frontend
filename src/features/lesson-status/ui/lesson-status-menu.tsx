import { useState } from 'react'
import type { ReactNode } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { LessonStatusIcon, LessonStatusTile, lessonEnd } from '@/entities/lesson'
import type { LessonDetails } from '@/entities/lesson'
import { cn } from '@/shared/lib/utils'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Spinner,
} from '@/shared/ui'
import { useChangeLessonStatus } from '../api/mutations'

type Step = 'status' | 'charge'
type Charge = 'free' | 'paid'

const stepTransition = { type: 'spring', visualDuration: 0.25, bounce: 0 } as const

// Cancelling is a second step of the same menu: the lesson is only cancelled
// once the tutor says who pays. Until the API answers, the menu shows what was
// picked. A finished lesson set back to SCHEDULED is still reported as
// completed, so that choice is not offered once the lesson is over.
export function LessonStatusMenu({
  lesson,
  className,
}: {
  lesson: LessonDetails
  className?: string
}) {
  const { t } = useTranslation()
  const reducedMotion = useReducedMotion() ?? false
  const changeStatus = useChangeLessonStatus(lesson.id)
  const [step, setStep] = useState<Step>('status')
  const [now] = useState(() => Date.now())
  const finished = lessonEnd(lesson).getTime() <= now
  const pending = changeStatus.isPending ? changeStatus.variables : undefined
  const status = pending?.status ?? lesson.status
  const chargeable = pending ? Boolean(pending.chargeable) : lesson.chargeable
  const cancelledCharge: Charge | undefined =
    status === 'CANCELLED' ? (chargeable ? 'paid' : 'free') : undefined
  const label = t(`schedule.details.status.${status}`)

  const setHeld = (next: 'SCHEDULED' | 'COMPLETED') => {
    if (next === status) return
    changeStatus.mutate(
      { status: next },
      {
        onSuccess: () =>
          toast.success(
            t(next === 'COMPLETED' ? 'schedule.status.completed' : 'schedule.status.restored'),
          ),
      },
    )
  }

  const cancel = (charge: Charge) => {
    if (charge === cancelledCharge) return
    changeStatus.mutate(
      { status: 'CANCELLED', chargeable: charge === 'paid' },
      { onSuccess: () => toast.success(t('schedule.status.cancel.success')) },
    )
  }

  const slide = (direction: 1 | -1) => ({
    initial: { opacity: 0, x: reducedMotion ? 0 : 8 * direction },
    animate: { opacity: 1, x: 0 },
    transition: stepTransition,
  })

  return (
    <DropdownMenu onOpenChange={(open) => open && setStep('status')}>
      <DropdownMenuTrigger
        aria-label={t('schedule.status.menu.trigger', { status: label })}
        render={
          <Button
            type="button"
            variant="secondary"
            size="sm"
            className={cn('data-[popup-open]:bg-accent rounded-full', className)}
          />
        }
      >
        {pending ? (
          <Spinner data-icon="inline-start" />
        ) : (
          <LessonStatusIcon status={status} chargeable={chargeable} data-icon="inline-start" />
        )}
        {label}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {step === 'status' ? (
          <motion.div key="status" {...slide(-1)}>
            <DropdownMenuRadioGroup
              value={status}
              disabled={Boolean(pending)}
              onValueChange={(value) => setHeld(value as 'SCHEDULED' | 'COMPLETED')}
            >
              {(['SCHEDULED', 'COMPLETED'] as const)
                .filter((choice) => !(finished && choice === 'SCHEDULED'))
                .map((choice) => (
                  <DropdownMenuRadioItem
                    key={choice}
                    value={choice}
                    closeOnClick
                    className="gap-3 py-1.5"
                  >
                    <ChoiceLabel
                      tile={<LessonStatusTile status={choice} chargeable={false} />}
                      title={t(`schedule.status.menu.${choice}.title`)}
                      hint={t(`schedule.status.menu.${choice}.hint`)}
                    />
                  </DropdownMenuRadioItem>
                ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              closeOnClick={false}
              disabled={Boolean(pending)}
              className="gap-3 py-1.5"
              onClick={() => setStep('charge')}
            >
              <ChoiceLabel
                tile={
                  <LessonStatusTile status="CANCELLED" chargeable={cancelledCharge === 'paid'} />
                }
                title={t('schedule.status.menu.CANCELLED.title')}
                hint={
                  cancelledCharge
                    ? t(`schedule.status.menu.${cancelledCharge}.title`)
                    : t('schedule.status.menu.CANCELLED.hint')
                }
              />
              <ChevronRightIcon aria-hidden className="text-muted-foreground ml-auto" />
            </DropdownMenuItem>
          </motion.div>
        ) : (
          <motion.div key="charge" {...slide(1)}>
            <DropdownMenuItem
              closeOnClick={false}
              className="text-muted-foreground"
              onClick={() => setStep('status')}
            >
              <ChevronLeftIcon aria-hidden />
              {t('schedule.status.menu.back')}
            </DropdownMenuItem>
            <DropdownMenuRadioGroup
              value={cancelledCharge ?? ''}
              disabled={Boolean(pending)}
              onValueChange={(value) => cancel(value as Charge)}
            >
              {(['free', 'paid'] as const).map((charge) => (
                <DropdownMenuRadioItem
                  key={charge}
                  value={charge}
                  closeOnClick
                  className="gap-3 py-1.5"
                >
                  <ChoiceLabel
                    tile={<LessonStatusTile status="CANCELLED" chargeable={charge === 'paid'} />}
                    title={t(`schedule.status.menu.${charge}.title`)}
                    hint={t(`schedule.status.menu.${charge}.hint`)}
                  />
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </motion.div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ChoiceLabel({ tile, title, hint }: { tile: ReactNode; title: string; hint: string }) {
  return (
    <>
      {tile}
      <span className="flex min-w-0 flex-col">
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground text-xs">{hint}</span>
      </span>
    </>
  )
}
