import { useState } from 'react'
import { initialsOf } from '@/shared/lib'
import { Avatar, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage } from '@/shared/ui'

const SHOWN = 3

interface FacesProps {
  people: readonly { fullName: string; photoUrl?: string }[]
  /** Everyone, when `people` holds only the first few. */
  total?: number
  locale: string
}

/** Up to three overlapping photos and how many people there are besides. */
export function Faces({ people, total = people.length, locale }: FacesProps) {
  const shown = people.slice(0, SHOWN)
  const rest = total - shown.length > 0 ? [`+${total - shown.length}`] : []
  const label = new Intl.ListFormat(locale).format([
    ...shown.map(({ fullName }) => fullName),
    ...rest,
  ])

  return (
    <AvatarGroup
      role="img"
      aria-label={label}
      title={label}
      className="*:data-[slot=avatar]:ring-card *:data-[slot=avatar-group-count]:ring-card shrink-0 -space-x-1.5"
    >
      {shown.map(({ fullName, photoUrl }, index) => (
        // Two students may share a name, and the order never changes.
        // eslint-disable-next-line @eslint-react/no-array-index-key
        <Avatar key={index}>
          {photoUrl && <Photo url={photoUrl} />}
          <AvatarFallback className="text-xs">{initialsOf(fullName)}</AvatarFallback>
        </Avatar>
      ))}
      {rest.length > 0 && <AvatarGroupCount className="text-xs">{rest}</AvatarGroupCount>}
    </AvatarGroup>
  )
}

const fileOf = (url: string) => url.split('?')[0]

// Every answer signs the link to a photo anew. The one already loaded stays for
// as long as it is the same file, or each refetch would blink the initials.
function Photo({ url }: { url: string }) {
  const [loaded, setLoaded] = useState<string>()
  const src = loaded && fileOf(loaded) === fileOf(url) ? loaded : url

  return (
    <AvatarImage
      src={src}
      alt=""
      onLoadingStatusChange={(status) => {
        if (status === 'loaded') setLoaded(src)
      }}
    />
  )
}
