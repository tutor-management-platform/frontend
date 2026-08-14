import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, RefreshCwIcon, UsersIcon } from 'lucide-react'
import type { StudentStatus, RosterStudent } from '@/entities/student'
import { useStudents } from '@/entities/student'
import { useEntranceVariants } from '@/shared/lib'
import { cn } from '@/shared/lib/utils'
import { AddStudentDialog } from '@/features/student-add'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Badge,
  Button,
  Card,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'

interface StudentsPageProps {
  page: number
  status?: StudentStatus
}

function StudentStatusPill({ status }: { status: StudentStatus }) {
  const isActive = status === 'ACTIVE'
  return (
    <Badge
      variant="secondary"
      className={cn(
        'rounded-full border-transparent',
        isActive ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
      )}
    >
      {isActive ? 'Active' : 'Archived'}
    </Badge>
  )
}

function TableSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <Skeleton className="size-8 rounded-full shrink-0" />
          <div className="flex flex-col gap-1.5 flex-1">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-48" />
          </div>
          <Skeleton className="h-5 w-16 rounded-full" />
          <Skeleton className="h-4 w-12" />
        </div>
      ))}
    </div>
  )
}

export function StudentsPage({ page, status }: StudentsPageProps) {
  const { i18n } = useTranslation()
  const navigate = useNavigate()
  const { container, item } = useEntranceVariants()
  
  const queryStatus = status ?? undefined
  const studentsQuery = useStudents(page, queryStatus)

  useEffect(() => {
    if (
      studentsQuery.isSuccess && 
      studentsQuery.data.content.length === 0 && 
      studentsQuery.data.totalElements > 0 && 
      page > 0
    ) {
      void navigate({ to: '/students', search: { status, page: page - 1 } as any })
    }
  }, [studentsQuery.isSuccess, studentsQuery.data, page, status, navigate])

  const formatDate = (iso: string) =>
    new Intl.DateTimeFormat(i18n.language, { dateStyle: 'short' }).format(new Date(iso))

  const formatPrice = (price?: number, currency?: string) => {
    if (price == null || !currency) return '—'
    return new Intl.NumberFormat(i18n.language, {
      style: 'currency',
      currency: currency,
    }).format(price)
  }

  const getInitials = (name: string) =>
    name.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('')

  const setFilter = (next: string) => {
    void navigate({
      to: '/students',
      search: {
        page: 0,
        status: next === 'ALL' ? undefined : (next as StudentStatus),
      } as any, 
    })
  }

  const currentFilter = status ?? 'ALL'
  const totalPages = studentsQuery.data?.totalPages ?? 0

  return (
    <motion.div
      variants={container}
      initial="hidden"
      animate="visible"
      className="flex flex-1 flex-col gap-4 p-4 md:gap-6 md:p-6"
    >
      <motion.div variants={item} className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ToggleGroup
          value={[currentFilter]}
          onValueChange={(val) => setFilter(val.at(0) ?? 'ALL')}
        >
          <ToggleGroupItem value="ALL" variant="outline" size="sm">All</ToggleGroupItem>
          <ToggleGroupItem value="ACTIVE" variant="outline" size="sm">Active</ToggleGroupItem>
          <ToggleGroupItem value="ARCHIVED" variant="outline" size="sm">Archived</ToggleGroupItem>
        </ToggleGroup>
        
        <AddStudentDialog />
      </motion.div>

      <motion.div variants={item}>
        <Card className="overflow-hidden">
          {studentsQuery.isPending && <TableSkeleton />}

          {studentsQuery.isError && (
            <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
              <p className="text-sm text-muted-foreground">Could not load students.</p>
              <Button variant="outline" onClick={() => void studentsQuery.refetch()}>
                <RefreshCwIcon data-icon="inline-start" />
                Retry
              </Button>
            </div>
          )}

          {studentsQuery.isSuccess && studentsQuery.data.totalElements === 0 && (
            <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
              <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UsersIcon className="size-5" />
              </div>
              <div className="flex flex-col gap-1">
                <p className="text-sm font-medium">You don't have any students yet</p>
                <p className="max-w-sm text-sm text-muted-foreground">
                  Your roster is currently empty. Add a student to start tracking.
                </p>
              </div>
            </div>
          )}

          {studentsQuery.isSuccess && studentsQuery.data.content.length > 0 && (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead className="text-right">Added</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {studentsQuery.data.content.map((student: RosterStudent) => (
                    <TableRow 
                      key={student.id}
                      className="group transition-colors hover:bg-muted/30"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar size="sm">
                            {student.avatarUrl && <AvatarImage src={student.avatarUrl} alt="" />}
                            <AvatarFallback>{getInitials(student.fullName)}</AvatarFallback>
                          </Avatar>
                          <Link 
                            to="/students/$studentId" 
                            params={{ studentId: student.id } as any}
                            className="font-medium outline-none focus-visible:underline before:absolute before:inset-0"
                          >
                            {student.fullName}
                          </Link>
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {student.email}
                      </TableCell>
                      <TableCell>
                        <StudentStatusPill status={student.status} />
                      </TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">
                        {formatPrice(student.customPrice, student.currency)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums text-muted-foreground">
                        {formatDate(student.createdAt)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </motion.div>

      {totalPages > 1 && (
        <motion.div variants={item} className="flex items-center justify-between px-2">
          <p className="text-xs text-muted-foreground">
            Page {page + 1} of {totalPages}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              // @ts-ignore
              onClick={() => void navigate({ to: '/students', search: { status, page: page - 1 } as any })}
            >
              <ChevronLeftIcon data-icon="inline-start" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              // @ts-ignore
              onClick={() => void navigate({ to: '/students', search: { status, page: page + 1 } as any })}
            >
              Next
              <ChevronRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </motion.div>
      )}
    </motion.div>
  )
}
