import { RefreshCwIcon, UsersIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useLessonAttendance } from '@/entities/lesson'
import type { LessonDetails, LessonParticipant } from '@/entities/lesson'
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
  Button,
  Checkbox,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  Field,
  FieldLabel,
  FieldLegend,
  FieldSet,
  Item,
  ItemActions,
  ItemContent,
  ItemFooter,
  ItemGroup,
  ItemMedia,
  ItemTitle,
  Skeleton,
  ToggleGroup,
  ToggleGroupItem,
} from '@/shared/ui'
import { useMarkAbsent, useMarkPresent } from '../api/mutations'
import { absenceDefaults } from '../model/absence'

export function LessonParticipants({ lesson }: { lesson: LessonDetails }) {
  const { t } = useTranslation()
  return (
    <section aria-labelledby="lesson-participants-title" className="flex flex-col gap-2">
      <h3 id="lesson-participants-title" className="text-muted-foreground text-xs">
        {t('schedule.attendance.title')}
      </h3>
      {lesson.workspaceId ? (
        <ParticipantList lesson={lesson} />
      ) : (
        <NoParticipants description={t('schedule.attendance.standalone')} />
      )}
    </section>
  )
}

function ParticipantList({ lesson }: { lesson: LessonDetails }) {
  const { t } = useTranslation()
  const attendance = useLessonAttendance(lesson.id)

  if (attendance.isPending) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 2 }, (_, index) => (
          <Skeleton key={index} className="h-12 w-full rounded-lg" />
        ))}
      </div>
    )
  }

  if (attendance.isError) {
    return (
      <div className="flex flex-col items-start gap-2 text-sm">
        <p className="font-medium">{t('schedule.attendance.error.title')}</p>
        <p className="text-muted-foreground">{t('schedule.attendance.error.description')}</p>
        <Button variant="outline" size="sm" onClick={() => void attendance.refetch()}>
          <RefreshCwIcon data-icon="inline-start" />
          {t('schedule.error.retry')}
        </Button>
      </div>
    )
  }

  if (attendance.data.length === 0) {
    return <NoParticipants description={t('schedule.attendance.empty')} />
  }

  return (
    <ItemGroup className="gap-2">
      {attendance.data.map((participant) => (
        <ParticipantRow
          key={participant.tutorStudentId}
          lesson={lesson}
          participant={participant}
        />
      ))}
    </ItemGroup>
  )
}

function ParticipantRow({
  lesson,
  participant,
}: {
  lesson: LessonDetails
  participant: LessonParticipant
}) {
  const { t } = useTranslation()
  const markAbsent = useMarkAbsent(lesson.id, participant.tutorStudentId)
  const markPresent = useMarkPresent(lesson.id, participant.tutorStudentId)
  const pending = markAbsent.isPending || markPresent.isPending
  const absent = participant.status === 'ABSENT'
  const name = participant.fullName
  const fieldId = `lesson-absence-${participant.tutorStudentId}`

  return (
    <Item variant="outline" size="sm">
      <ItemMedia>
        <Avatar size="sm">
          {participant.photoUrl && <AvatarImage src={participant.photoUrl} alt="" />}
          <AvatarFallback>{initialsOf(name)}</AvatarFallback>
        </Avatar>
      </ItemMedia>
      <ItemContent className="min-w-0">
        <ItemTitle className="truncate">{name}</ItemTitle>
      </ItemContent>
      <ItemActions>
        <ToggleGroup
          aria-label={t('schedule.attendance.toggle', { name })}
          value={[absent ? 'absent' : 'present']}
          disabled={pending}
          onValueChange={(groupValue) => {
            const next = groupValue.at(0)
            if (next === 'absent' && !absent) markAbsent.mutate(absenceDefaults(lesson))
            if (next === 'present' && absent) markPresent.mutate()
          }}
        >
          <ToggleGroupItem value="present" variant="outline" size="sm">
            {t('schedule.attendance.present')}
          </ToggleGroupItem>
          <ToggleGroupItem value="absent" variant="outline" size="sm">
            {t('schedule.attendance.absent')}
          </ToggleGroupItem>
        </ToggleGroup>
      </ItemActions>
      {absent && (
        <ItemFooter>
          <FieldSet className="gap-2">
            <FieldLegend className="sr-only">
              {t('schedule.attendance.absence', { name })}
            </FieldLegend>
            <Field orientation="horizontal">
              <Checkbox
                id={`${fieldId}-notified`}
                checked={participant.notified}
                disabled={pending}
                onCheckedChange={(notified) =>
                  markAbsent.mutate({ notified, chargeable: participant.chargeable })
                }
              />
              <FieldLabel htmlFor={`${fieldId}-notified`} className="font-normal">
                {t('schedule.attendance.notified')}
              </FieldLabel>
            </Field>
            <Field orientation="horizontal">
              <Checkbox
                id={`${fieldId}-pays`}
                checked={participant.chargeable}
                disabled={pending}
                onCheckedChange={(chargeable) =>
                  markAbsent.mutate({ notified: participant.notified, chargeable })
                }
              />
              <FieldLabel htmlFor={`${fieldId}-pays`} className="font-normal">
                {t('schedule.attendance.pays')}
              </FieldLabel>
            </Field>
          </FieldSet>
        </ItemFooter>
      )}
    </Item>
  )
}

function NoParticipants({ description }: { description: string }) {
  return (
    <Empty className="border p-4">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <UsersIcon />
        </EmptyMedia>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}
