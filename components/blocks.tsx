import Link from 'next/link'
import { cn } from '@/lib/utils'
import type { TournamentStatus } from '@/lib/types'
import { TOURNAMENT_STATUS } from '@/lib/labels'

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string
  title: string
  description?: string
  children?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-end md:justify-between">
      <div className="flex max-w-2xl flex-col gap-3">
        {eyebrow && (
          <span className="text-xs font-bold tracking-[0.3em] text-primary uppercase">{eyebrow}</span>
        )}
        <h1 className="text-3xl text-balance md:text-5xl">{title}</h1>
        {description && <p className="leading-relaxed text-pretty text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  )
}

export function Container({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('mx-auto w-full max-w-7xl px-4 py-10 md:px-6 md:py-14', className)}>{children}</div>
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('glass rounded-2xl p-5 md:p-6', className)}>{children}</div>
}

const STATUS_STYLES: Record<TournamentStatus, string> = {
  upcoming: 'border-border text-muted-foreground',
  registration: 'border-primary/50 bg-primary/15 text-primary',
  ongoing: 'border-foreground/40 bg-foreground/10 text-foreground',
  finished: 'border-border bg-secondary text-muted-foreground',
  cancelled: 'border-destructive/40 text-destructive line-through',
}

export function StatusBadge({ status }: { status: TournamentStatus }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        STATUS_STYLES[status],
      )}
    >
      {status === 'ongoing' && <span className="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden="true" />}
      {TOURNAMENT_STATUS[status]}
    </span>
  )
}

export function Pill({ children, tone = 'default' }: { children: React.ReactNode; tone?: 'default' | 'primary' | 'success' | 'danger' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        tone === 'default' && 'border-border text-muted-foreground',
        tone === 'primary' && 'border-primary/40 bg-primary/10 text-primary',
        tone === 'success' && 'border-success/40 bg-success/10 text-success',
        tone === 'danger' && 'border-destructive/40 bg-destructive/10 text-destructive',
      )}
    >
      {children}
    </span>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: { href: string; label: string }
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border px-6 py-14 text-center">
      <p className="font-display text-lg">{title}</p>
      {description && <p className="max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>}
      {action && (
        <Link
          href={action.href}
          className="mt-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/85"
        >
          {action.label}
        </Link>
      )}
    </div>
  )
}

export function LinkButton({
  href,
  children,
  variant = 'primary',
  className,
}: {
  href: string
  children: React.ReactNode
  variant?: 'primary' | 'outline' | 'ghost'
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-bold transition-all',
        variant === 'primary' && 'bg-primary text-primary-foreground hover:bg-primary/85 hover:shadow-[0_0_24px_-4px] hover:shadow-primary',
        variant === 'outline' && 'border border-foreground/25 text-foreground hover:border-foreground hover:bg-foreground/5',
        variant === 'ghost' && 'text-muted-foreground hover:text-foreground',
        className,
      )}
    >
      {children}
    </Link>
  )
}
