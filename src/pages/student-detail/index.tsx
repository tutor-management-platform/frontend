import type { QueryClient } from '@tanstack/react-query'
import { useSuspenseQuery } from '@tanstack/react-query'
import { Link, notFound, useRouter } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { ArrowLeftIcon, BanknoteIcon, FileTextIcon, RefreshCwIcon, UserXIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { studentQueryOptions } from '@/entities/student'
import { isNotFoundError } from '@/shared/api'
import { useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { Avatar, AvatarFallback, AvatarImage, Badge, Button, buttonVariants, Card, Skeleton } from '@/shared/ui'

export async function ensureStudent(queryClient: QueryClient, id: string) {
  try {
    await queryClient.ensureQueryData(studentQueryOptions(id))
  } catch (error) {
    if (isNotFoundError(error)) throw notFound()
    throw error
  }
}

function ValueWell({ label, icon, children }: { label: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl p-2">
      <div className="rounded-xl bg-muted/60 p-1.5">
        <div className="flex items-center justify-between px-2.5 py-1.5">
          <span className="text-[11px] font-medium tracking-widest text-muted-foreground uppercase">
            {label}
          </span>
          {icon}
        </div>
        <div className="rounded-lg bg-card px-3 py-3 shadow-xs">{children}</div>
      </div>
    </Card>
  )
}

export function StudentDetailPage({ studentId }: { studentId: string }) {
  const { t, i18n } = useTranslation()
  const { container, item } = useEntranceVariants()
  const { data: student } = useSuspenseQuery(studentQueryOptions(studentId))

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' }).format(new Date(iso))
    
  const price = student.customPrice != null && student.currency
    ? new Intl.NumberFormat(i18n.language, { style: 'currency', currency: student.currency }).format(student.customPrice)
    : null

  const getInitials = (name: string) => name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className={cn('flex flex-1 flex-col gap-6 p-4 md:p-6', student.status === 'ARCHIVED' && 'opacity-90')}
    >
      <motion.div variants={item}>
        <Link to="/students" className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }))}>
          <ArrowLeftIcon data-icon="inline-start" />
          {t('students.detail.back' as any)}
        </Link>
      </motion.div>

      <motion.div variants={item} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar size="lg" className="size-16 text-lg">
            {student.avatarUrl && <AvatarImage src={student.avatarUrl} alt="" />}
            <AvatarFallback>{getInitials(student.fullName)}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-semibold tracking-tight md:text-2xl">{student.fullName}</h1>
              <Badge variant="secondary" className={cn('rounded-full border-transparent', student.status === 'ACTIVE' ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground')}>
                {student.status === 'ACTIVE' ? 'Active' : 'Archived'}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">{student.email}</p>
          </div>
        </div>
        
        <div className="flex shrink-0 items-center gap-2">
           <Button variant="outline" disabled>Edit</Button>
           <Button variant="destructive" disabled>Archive</Button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        <motion.div variants={item}>
          <ValueWell label={t('students.detail.price.label' as any)} icon={<BanknoteIcon aria-hidden className="size-3.5 text-muted-foreground" />}>
            {price ? (
              <span className="text-2xl leading-none font-semibold tracking-tight tabular-nums">{price}</span>
            ) : (
              <span className="text-sm text-muted-foreground">{t('students.detail.price.empty' as any)}</span>
            )}
          </ValueWell>
        </motion.div>

        <motion.div variants={item}>
          <ValueWell label={t('students.detail.meta.label' as any)}>
            <div className="flex flex-col gap-1.5 text-sm">
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-muted-foreground">{t('students.detail.meta.added' as any)}</span>
                <span className="font-medium tabular-nums">{formatDate(student.createdAt)}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-muted-foreground">{t('students.detail.meta.updated' as any)}</span>
                <span className="font-medium tabular-nums">{formatDate(student.updatedAt)}</span>
              </div>
            </div>
          </ValueWell>
        </motion.div>

        <motion.div variants={item} className="sm:col-span-2">
          <ValueWell label={t('students.detail.notes.label' as any)} icon={<FileTextIcon aria-hidden className="size-3.5 text-muted-foreground" />}>
            {student.notes ? (
              <p className="text-sm whitespace-pre-wrap">{student.notes}</p>
            ) : (
              <span className="text-sm text-muted-foreground">{t('students.detail.notes.empty' as any)}</span>
            )}
          </ValueWell>
        </motion.div>
      </div>
    </motion.div>
  )
}

export function StudentDetailSkeleton() {
  return (
    <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
      <Skeleton className="h-7 w-32" />
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-full" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-28 rounded-2xl sm:col-span-2" />
      </div>
    </div>
  )
}

export function StudentNotFound() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="flex size-10 items-center justify-center rounded-lg bg-muted text-muted-foreground">
        <UserXIcon className="size-5" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">{t('students.detail.notFound.title' as any)}</p>
        <p className="max-w-sm text-sm text-muted-foreground">{t('students.detail.notFound.description' as any)}</p>
      </div>
      <Link to="/students" className={cn(buttonVariants({ variant: 'outline' }))}>
        <ArrowLeftIcon data-icon="inline-start" />
        {t('students.detail.back' as any)}
      </Link>
    </div>
  )
}

export function StudentLoadError() {
  const router = useRouter()
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
      <p className="text-sm text-muted-foreground">Could not load student.</p>
      <Button variant="outline" onClick={() => void router.invalidate()}>
        <RefreshCwIcon data-icon="inline-start" />
        Retry
      </Button>
    </div>
  )
}
