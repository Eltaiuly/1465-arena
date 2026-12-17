'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { respondInviteAction } from '@/lib/actions/profile'

export function InviteActions({ teamId }: { teamId: string }) {
  const [pending, start] = useTransition()
  const router = useRouter()

  function respond(accept: boolean) {
    start(async () => {
      const res = await respondInviteAction(teamId, accept)
      if (res?.error) toast.error(res.error)
      else {
        toast.success(res?.success)
        router.refresh()
      }
    })
  }

  return (
    <div className="flex gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={() => respond(true)}
        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground hover:bg-primary/85 disabled:opacity-60"
      >
        {pending && <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />}
        Принять
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => respond(false)}
        className="rounded-lg border border-border px-3 py-1.5 text-sm font-semibold hover:bg-secondary disabled:opacity-60"
      >
        Отклонить
      </button>
    </div>
  )
}
