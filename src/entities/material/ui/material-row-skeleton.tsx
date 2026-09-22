import { Skeleton } from '@/shared/ui'

export function MaterialRowSkeleton() {
  return (
    <div className="flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4">
      <Skeleton className="size-10 rounded-lg" />
      <div className="flex flex-1 flex-col gap-2">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="h-3 w-24" />
      </div>
      <Skeleton className="hidden h-5 w-12 rounded-full sm:block" />
      <Skeleton className="hidden h-3 w-16 sm:block" />
      <Skeleton className="size-11 rounded-lg" />
    </div>
  )
}
