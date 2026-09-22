import { Card, Skeleton } from '@/shared/ui'

export function MaterialCardSkeleton() {
  return (
    <Card className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-start gap-3">
        <Skeleton className="size-11 rounded-xl" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-10 w-full rounded-xl" />
    </Card>
  )
}
