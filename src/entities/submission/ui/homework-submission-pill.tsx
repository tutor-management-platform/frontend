import { useState } from 'react'

import { Skeleton } from '@/shared/ui'
import { useSubmission } from '../api/queries'
import { submissionState } from '../model/state'
import { SubmissionStatePill } from './submission-state-pill'

interface HomeworkSubmissionPillProps {
  homeworkId: string
  dueDate?: string
}

// One row of the student's list: reads that homework's submission on its own,
// since the list endpoint carries no submission state.
export function HomeworkSubmissionPill({ homeworkId, dueDate }: HomeworkSubmissionPillProps) {
  const { data: submission, isPending, isError } = useSubmission(homeworkId)
  const [now] = useState(() => new Date())

  if (isPending) return <Skeleton className="h-5 w-20 rounded-full" />
  if (isError) return null
  return (
    <SubmissionStatePill
      state={submissionState(submission, dueDate, now)}
      grade={submission?.grade}
    />
  )
}
