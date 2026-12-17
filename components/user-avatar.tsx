import { cn } from '@/lib/utils'

export function UserAvatar({
  src,
  name,
  size = 40,
  className,
}: {
  src: string | null | undefined
  name: string
  size?: number
  className?: string
}) {
  const style = { width: size, height: size }
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`Аватар ${name}`}
        width={size}
        height={size}
        style={style}
        className={cn('shrink-0 rounded-full object-cover ring-1 ring-border', className)}
      />
    )
  }
  return (
    <span
      style={{ ...style, fontSize: size * 0.4 }}
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-secondary font-display text-muted-foreground uppercase ring-1 ring-border',
        className,
      )}
    >
      {name.slice(0, 1)}
    </span>
  )
}

export function TeamLogo({
  src,
  tag,
  size = 48,
  className,
}: {
  src: string | null | undefined
  tag: string
  size?: number
  className?: string
}) {
  const style = { width: size, height: size }
  if (src) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={`Логотип команды ${tag}`}
        width={size}
        height={size}
        style={style}
        className={cn('shrink-0 rounded-lg object-cover ring-1 ring-border', className)}
      />
    )
  }
  return (
    <span
      style={{ ...style, fontSize: Math.max(10, size * 0.28) }}
      aria-hidden="true"
      className={cn(
        'flex shrink-0 items-center justify-center rounded-lg bg-accent font-display text-primary ring-1 ring-primary/30',
        className,
      )}
    >
      {tag}
    </span>
  )
}
