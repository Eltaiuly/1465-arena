'use client'

import Link from 'next/link'
import { useActionState, useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Crown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import {
  deleteTeamAction,
  invitePlayerAction,
  leaveTeamAction,
  removeMemberAction,
  setRoleAction,
  transferCaptainAction,
} from '@/lib/actions/teams'
import { FormAlert, SubmitButton, inputClass, useActionToast } from '@/components/form'
import { UserAvatar } from '@/components/user-avatar'
import { Pill } from '@/components/blocks'
import { TEAM_ROLES } from '@/lib/labels'
import type { ActionState, TeamRole } from '@/lib/types'

export type RosterMember = {
  user_id: string
  role: TeamRole
  status: 'invited' | 'active'
  profile: { username: string; nickname: string | null; player_id: string | null; avatar_url: string | null }
}

function useRun() {
  const [pending, start] = useTransition()
  const router = useRouter()
  const run = (fn: () => Promise<ActionState>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return
    start(async () => {
      const res = await fn()
      if (res?.error) toast.error(res.error)
      else {
        if (res?.success) toast.success(res.success)
        router.refresh()
      }
    })
  }
  return { pending, run }
}

export function Roster({
  teamId,
  members,
  isCaptain,
  currentUserId,
}: {
  teamId: string
  members: RosterMember[]
  isCaptain: boolean
  currentUserId: string | null
}) {
  const { pending, run } = useRun()
  const sections: { title: string; items: RosterMember[] }[] = [
    { title: 'Основной состав', items: members.filter((m) => m.status === 'active' && m.role !== 'substitute') },
    { title: 'Запасные', items: members.filter((m) => m.status === 'active' && m.role === 'substitute') },
  ]
  if (isCaptain) sections.push({ title: 'Ожидают ответа', items: members.filter((m) => m.status === 'invited') })

  return (
    <div className="flex flex-col gap-6">
      {sections.map((s) => (
        <div key={s.title}>
          <h3 className="mb-3 flex items-center justify-between text-sm font-semibold text-muted-foreground">
            {s.title}
            {s.title === 'Основной состав' && <span className="tabular-nums">{s.items.length}/5</span>}
            {s.title === 'Запасные' && <span className="tabular-nums">{s.items.length}/2</span>}
          </h3>
          {s.items.length ? (
            <ul className="flex flex-col gap-2">
              {s.items.map((m) => (
                <li key={m.user_id} className="flex flex-col gap-3 rounded-xl border border-border bg-background/40 p-3 sm:flex-row sm:items-center">
                  <Link href={`/players/${m.profile.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <UserAvatar src={m.profile.avatar_url} name={m.profile.username} size={40} />
                    <div className="flex min-w-0 flex-col">
                      <span className="flex items-center gap-1.5 truncate font-semibold">
                        {m.role === 'captain' && <Crown className="size-4 text-primary" aria-label="Капитан" />}
                        {m.profile.nickname ?? m.profile.username}
                      </span>
                      <span className="truncate text-xs text-muted-foreground">
                        @{m.profile.username} · ID {m.profile.player_id ?? 'не указан'}
                      </span>
                    </div>
                  </Link>
                  <div className="flex flex-wrap items-center gap-2">
                    {m.status === 'invited' ? <Pill>Приглашён · {TEAM_ROLES[m.role]}</Pill> : <Pill tone={m.role === 'captain' ? 'primary' : 'default'}>{TEAM_ROLES[m.role]}</Pill>}
                    {isCaptain && m.role !== 'captain' && (
                      <>
                        {m.status === 'active' && (
                          <>
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => run(() => setRoleAction(teamId, m.user_id, m.role === 'player' ? 'substitute' : 'player'))}
                              className="rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-secondary disabled:opacity-50"
                            >
                              {m.role === 'player' ? 'В запас' : 'В основу'}
                            </button>
                            <button
                              type="button"
                              disabled={pending}
                              onClick={() => run(() => transferCaptainAction(teamId, m.user_id), `Передать капитанство игроку ${m.profile.username}?`)}
                              className="rounded-md border border-border px-2 py-1 text-xs font-semibold hover:bg-secondary disabled:opacity-50"
                            >
                              Сделать капитаном
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => run(() => removeMemberAction(teamId, m.user_id), m.status === 'invited' ? 'Отозвать приглашение?' : `Исключить ${m.profile.username} из команды?`)}
                          className="rounded-md border border-destructive/40 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                        >
                          {m.status === 'invited' ? 'Отозвать' : 'Исключить'}
                        </button>
                      </>
                    )}
                    {!isCaptain && currentUserId === m.user_id && m.role !== 'captain' && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => run(() => leaveTeamAction(teamId), 'Покинуть команду?')}
                        className="rounded-md border border-destructive/40 px-2 py-1 text-xs font-semibold text-destructive hover:bg-destructive/10 disabled:opacity-50"
                      >
                        Покинуть команду
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-border px-4 py-4 text-sm text-muted-foreground">Пусто</p>
          )}
        </div>
      ))}
      {pending && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Обновление состава...
        </p>
      )}
    </div>
  )
}

type PlayerHit = { id: string; username: string; nickname: string | null; avatar_url: string | null }

export function InviteForm({ teamId }: { teamId: string }) {
  const [state, action] = useActionState(invitePlayerAction, null)
  const [query, setQuery] = useState('')
  const [hits, setHits] = useState<PlayerHit[]>([])
  const router = useRouter()
  useActionToast(state, () => {
    setQuery('')
    setHits([])
    router.refresh()
  })

  useEffect(() => {
    const clean = query.trim().replace(/[%\\,().*"']/g, '')
    if (clean.length < 2) {
      setHits([])
      return
    }
    const pattern = clean.replace(/_/g, '\\_')
    const timer = setTimeout(async () => {
      const supabase = createClient()
      const { data } = await supabase
        .from('profiles')
        .select('id, username, nickname, avatar_url')
        .eq('is_banned', false)
        .or(`username.ilike.%${pattern}%,nickname.ilike.%${pattern}%`)
        .limit(5)
      setHits((data ?? []) as PlayerHit[])
    }, 250)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="team_id" value={teamId} />
      <label htmlFor="invite-username" className="text-sm font-semibold">Логин игрока</label>
      <div className="relative">
        <input
          id="invite-username"
          name="username"
          required
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          placeholder="например, sniper_pro"
          className={inputClass}
        />
        {hits.length > 0 && (
          <ul className="mt-1.5 flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
            {hits.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => {
                    setQuery(p.username)
                    setHits([])
                  }}
                  className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors hover:bg-secondary"
                >
                  <UserAvatar src={p.avatar_url} name={p.username} size={28} />
                  <span className="min-w-0 flex-1 truncate font-semibold">{p.nickname ?? p.username}</span>
                  <span className="text-xs text-muted-foreground">@{p.username}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <label htmlFor="invite-role" className="text-sm font-semibold">Роль в составе</label>
      <select id="invite-role" name="role" className={inputClass} defaultValue="player">
        <option value="player">Основной игрок</option>
        <option value="substitute">Запасной</option>
      </select>
      <FormAlert state={state} />
      <SubmitButton pendingText="Отправка...">Пригласить</SubmitButton>
    </form>
  )
}

export function DeleteTeamButton({ teamId }: { teamId: string }) {
  const { pending, run } = useRun()
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => run(() => deleteTeamAction(teamId), 'Удалить команду безвозвратно? Это действие нельзя отменить.')}
      className="inline-flex items-center gap-2 rounded-lg border border-destructive/40 px-4 py-2 text-sm font-bold text-destructive hover:bg-destructive/10 disabled:opacity-60"
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      Удалить команду
    </button>
  )
}
