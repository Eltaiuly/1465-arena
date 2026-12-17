'use client'

import { useEffect, useRef } from 'react'
import { useFormStatus } from 'react-dom'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'
import type { ActionState } from '@/lib/types'

export function SubmitButton({
  children,
  pendingText = 'Сохранение...',
  variant = 'primary',
  className,
  disabled,
  name,
  value,
}: {
  children: React.ReactNode
  pendingText?: string
  variant?: 'primary' | 'outline' | 'danger' | 'ghost'
  className?: string
  disabled?: boolean
  name?: string
  value?: string
}) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-bold transition-all disabled:cursor-not-allowed disabled:opacity-60',
        variant === 'primary' && 'bg-primary text-primary-foreground hover:bg-primary/85',
        variant === 'outline' && 'border border-border text-foreground hover:bg-secondary',
        variant === 'danger' && 'border border-destructive/40 text-destructive hover:bg-destructive/10',
        variant === 'ghost' && 'text-muted-foreground hover:bg-secondary hover:text-foreground',
        className,
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {pending ? pendingText : children}
    </button>
  )
}

export function FormAlert({ state }: { state: ActionState }) {
  if (!state?.error && !state?.success) return null
  return (
    <p
      role={state.error ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3 py-2 text-sm leading-relaxed',
        state.error ? 'border-destructive/40 bg-destructive/10 text-destructive' : 'border-success/40 bg-success/10 text-success',
      )}
    >
      {state.error ?? state.success}
    </p>
  )
}

export function useActionToast(state: ActionState, onSuccess?: () => void) {
  const last = useRef<ActionState>(null)
  useEffect(() => {
    if (!state || state === last.current) return
    last.current = state
    if (state.error) toast.error(state.error)
    else if (state.success) {
      toast.success(state.success)
      onSuccess?.()
    }
  }, [state, onSuccess])
}

export const inputClass =
  'h-11 w-full rounded-lg border border-input bg-background/60 px-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted-foreground/70 focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60 aria-invalid:border-destructive'

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-sm font-semibold text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive">{error}</p>
      ) : (
        hint && <p className="text-xs text-muted-foreground">{hint}</p>
      )}
    </div>
  )
}
