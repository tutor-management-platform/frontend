import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { CheckIcon, PlusIcon, RefreshCwIcon, SearchIcon, UserPlusIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { useActiveRoster } from '@/entities/student'
import type { RosterStudent } from '@/entities/student'
import type { WorkspaceMember } from '@/entities/workspace'
import { initialsOf } from '@/shared/lib'
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldSeparator,
  Input,
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  Skeleton,
  Spinner,
} from '@/shared/ui'
import { useAddRosterStudent, useAddStudentByEmail } from '../api/mutations'
import { failureOf } from '../model/errors'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface AddMemberDialogProps {
  workspaceId: string
  /** Roster entries already in the workspace. */
  memberIds: readonly string[]
}

// The dialog stays open so a tutor can add several students in a row. The
// roster lists every active student; the ones already in the workspace are
// marked instead of hidden, so rows do not jump after each add.
export function AddMemberDialog({ workspaceId, memberIds }: AddMemberDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string>()
  const roster = useActiveRoster(open)
  const addRosterStudent = useAddRosterStudent(workspaceId)
  const addByEmail = useAddStudentByEmail(workspaceId)
  const members = new Set(memberIds)

  const added = (member: WorkspaceMember) =>
    toast.success(t('workspaceMembers.add.success', { name: member.fullName }))

  const addFromRoster = (student: RosterStudent) =>
    addRosterStudent.mutate(student.id, {
      onSuccess: added,
      onError: (error) => toast.error(t(`workspaceMembers.add.errors.${failureOf(error)}`)),
    })

  const submitEmail = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const address = email.trim()
    if (!EMAIL.test(address)) {
      setEmailError(t('workspaceMembers.add.errors.invalidEmail'))
      return
    }
    const onRoster = roster.data?.find(
      (student) => student.email.toLowerCase() === address.toLowerCase(),
    )
    if (onRoster && members.has(onRoster.id)) {
      setEmailError(t('workspaceMembers.add.errors.duplicate'))
      return
    }
    const handlers = {
      onSuccess: (member: WorkspaceMember) => {
        added(member)
        setEmail('')
        setEmailError(undefined)
      },
      onError: (error: unknown) =>
        setEmailError(t(`workspaceMembers.add.errors.${failureOf(error)}`)),
    }
    if (onRoster) addRosterStudent.mutate(onRoster.id, handlers)
    else addByEmail.mutate(address, handlers)
  }

  const emailPending = addByEmail.isPending
  const query = search.trim().toLowerCase()
  const matches = (roster.data ?? []).filter(
    (student) =>
      student.fullName.toLowerCase().includes(query) || student.email.toLowerCase().includes(query),
  )

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) {
          setSearch('')
          setEmail('')
          setEmailError(undefined)
        }
      }}
    >
      <DialogTrigger
        render={
          <Button size="sm">
            <UserPlusIcon data-icon="inline-start" />
            {t('workspaceMembers.add.trigger')}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('workspaceMembers.add.title')}</DialogTitle>
          <DialogDescription>{t('workspaceMembers.add.description')}</DialogDescription>
        </DialogHeader>

        <div className="flex min-w-0 flex-col gap-3">
          <InputGroup>
            <InputGroupAddon>
              <SearchIcon />
            </InputGroupAddon>
            <InputGroupInput
              id="workspace-member-search"
              type="search"
              aria-label={t('workspaceMembers.add.search')}
              placeholder={t('workspaceMembers.add.search')}
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </InputGroup>

          {roster.isPending && (
            <div className="flex flex-col divide-y rounded-xl border">
              {Array.from({ length: 3 }, (_, index) => (
                <div key={index} className="flex items-center gap-3 px-3 py-2.5">
                  <Skeleton className="size-8 rounded-full" />
                  <div className="flex flex-1 flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-3 w-44" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {roster.isError && (
            <Alert variant="destructive">
              <AlertTitle>{t('workspaceMembers.add.rosterError')}</AlertTitle>
              <AlertDescription>{t('workspaceMembers.error.description')}</AlertDescription>
              <Button
                variant="outline"
                size="sm"
                className="mt-3 w-fit"
                onClick={() => void roster.refetch()}
              >
                <RefreshCwIcon data-icon="inline-start" />
                {t('common.retry')}
              </Button>
            </Alert>
          )}

          {roster.isSuccess && (
            <RosterList
              students={matches}
              rosterEmpty={roster.data.length === 0}
              search={search.trim()}
              renderAction={(student) => {
                if (members.has(student.id)) {
                  return (
                    <Button variant="ghost" size="sm" disabled className="shrink-0">
                      <CheckIcon data-icon="inline-start" />
                      {t('workspaceMembers.add.inWorkspace')}
                    </Button>
                  )
                }
                const busy = addRosterStudent.isPending && addRosterStudent.variables === student.id
                return (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    disabled={busy}
                    aria-label={t('workspaceMembers.add.addName', { name: student.fullName })}
                    onClick={() => addFromRoster(student)}
                  >
                    {busy ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <PlusIcon data-icon="inline-start" />
                    )}
                    {t('workspaceMembers.add.submit')}
                  </Button>
                )
              }}
            />
          )}

          <FieldSeparator>{t('workspaceMembers.add.or')}</FieldSeparator>

          <form noValidate onSubmit={submitEmail}>
            <Field data-invalid={emailError ? true : undefined}>
              <FieldLabel htmlFor="workspace-member-email">
                {t('workspaceMembers.add.byEmail')}
              </FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="workspace-member-email"
                  type="email"
                  autoComplete="off"
                  placeholder={t('workspaceMembers.add.emailPlaceholder')}
                  value={email}
                  aria-invalid={emailError ? true : undefined}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setEmailError(undefined)
                  }}
                />
                <Button type="submit" variant="outline" disabled={emailPending || !email.trim()}>
                  {emailPending && <Spinner data-icon="inline-start" />}
                  {t('workspaceMembers.add.submit')}
                </Button>
              </div>
              {emailError ? (
                <FieldError>{emailError}</FieldError>
              ) : (
                <FieldDescription>{t('workspaceMembers.add.emailHint')}</FieldDescription>
              )}
            </Field>
          </form>
        </div>

        <DialogFooter>
          <DialogClose
            render={<Button variant="outline">{t('workspaceMembers.add.done')}</Button>}
          />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function RosterList({
  students,
  rosterEmpty,
  search,
  renderAction,
}: {
  students: RosterStudent[]
  rosterEmpty: boolean
  search: string
  renderAction: (student: RosterStudent) => ReactNode
}) {
  const { t } = useTranslation()

  if (rosterEmpty) {
    return (
      <p className="text-muted-foreground px-1 text-sm">{t('workspaceMembers.add.rosterEmpty')}</p>
    )
  }
  if (students.length === 0) {
    return (
      <p className="text-muted-foreground px-1 text-sm">
        {t('workspaceMembers.add.noMatch', { query: search })}
      </p>
    )
  }

  return (
    <ul
      aria-label={t('workspaceMembers.add.roster')}
      className="flex max-h-[min(18rem,40vh)] flex-col divide-y overflow-y-auto rounded-xl border"
    >
      {students.map((student) => (
        <li key={student.id} className="flex min-w-0 items-center gap-3 px-3 py-2.5">
          <Avatar size="sm">
            {student.avatarUrl && <AvatarImage src={student.avatarUrl} alt="" />}
            <AvatarFallback>{initialsOf(student.fullName)}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col">
            <p className="truncate text-sm font-medium">{student.fullName}</p>
            <p className="text-muted-foreground truncate text-xs">{student.email}</p>
          </div>
          {renderAction(student)}
        </li>
      ))}
    </ul>
  )
}
