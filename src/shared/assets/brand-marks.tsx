import { cn } from '@/shared/lib/utils'

// Official brand marks — their colours belong to the brand, not the theme.
// Decorative by default; pass `label` when the mark carries meaning on its own.
interface BrandMarkProps {
  className?: string
  label?: string
}

function a11y(label?: string) {
  return label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true }
}

export function GoogleMark({ className, label }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 24 24" {...a11y(label)} className={cn('shrink-0', className)}>
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.87c2.26-2.09 3.57-5.16 3.57-8.8Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.92l-3.87-3c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.29v3.1A11.99 11.99 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.29a11.99 11.99 0 0 0 0 10.76l3.99-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.53 11.53 0 0 0 12 0 11.99 11.99 0 0 0 1.29 6.62l3.99 3.1C6.23 6.88 8.88 4.77 12 4.77Z"
      />
    </svg>
  )
}

export function GoogleMeetMark({ className, label }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 87.5 72" {...a11y(label)} className={cn('shrink-0', className)}>
      <path fill="#00832d" d="M49.5 36l8.53 9.75 11.47 7.33 2-17.02-2-16.64-11.69 6.44z" />
      <path fill="#0066da" d="M0 51.5V66c0 3.315 2.685 6 6 6h14.5l3-10.96-3-9.54-9.95-3z" />
      <path fill="#e94235" d="M20.5 0L0 20.5l10.55 3 9.95-3 2.95-9.41z" />
      <path fill="#2684fc" d="M20.5 20.5H0v31h20.5z" />
      <path
        fill="#00ac47"
        d="M82.6 8.68L69.5 19.42v33.66l13.16 10.79c1.97 1.54 4.85.135 4.85-2.37V11c0-2.535-2.945-3.925-4.91-2.32zM49.5 36v15.5h-29V72h43c3.315 0 6-2.685 6-6V53.08z"
      />
      <path fill="#ffba00" d="M63.5 0h-43v20.5h29V36l20-16.57V6c0-3.315-2.685-6-6-6z" />
    </svg>
  )
}

export function ZoomMark({ className, label }: BrandMarkProps) {
  return (
    <svg viewBox="0 0 24 24" {...a11y(label)} className={cn('shrink-0', className)}>
      <rect width="24" height="24" rx="5.5" fill="#0B5CFF" />
      <path
        fill="#fff"
        d="M4.5 9.25A2.25 2.25 0 0 1 6.75 7h6.5a2.25 2.25 0 0 1 2.25 2.25v5.5A2.25 2.25 0 0 1 13.25 17h-6.5a2.25 2.25 0 0 1-2.25-2.25v-5.5Z"
      />
      <path
        fill="#fff"
        d="m16.5 10.5 2.71-1.94a.5.5 0 0 1 .79.4v6.08a.5.5 0 0 1-.79.4L16.5 13.5v-3Z"
      />
    </svg>
  )
}
