import type { Metadata } from 'next'
import Link from 'next/link'
import { Trophy } from 'lucide-react'
import { Container, EmptyState, PageHeader, Panel } from '@/components/blocks'
import { TeamLogo, UserAvatar } from '@/components/user-avatar'
import { createClient } from '@/lib/supabase/server'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Рейтинг' }

type Search = { searchParams: Promise<{ tab?: string }> }

export default async function LeaderboardPage({ searchParams }: Search) {
  const { tab } = await searchParams
  const showTeams = tab === 'teams'
  const supabase = await createClient()

  const [{ data: players }, { data: teams }] = await Promise.all([
    showTeams
      ? Promise.resolve({ data: null })
      : supabase
          .from('profiles')
          .select('id,username,nickname,avatar_url,wins,losses')
          .eq('is_banned', false)
          .order('wins', { ascending: false })
          .order('losses', { ascending: true })
          .limit(50),
    showTeams
      ? supabase
          .from('teams')
          .select('id,name,tag,logo_url,wins,losses,tournaments_won')
          .order('tournaments_won', { ascending: false })
          .order('wins', { ascending: false })
          .order('losses', { ascending: true })
          .limit(50)
      : Promise.resolve({ data: null }),
  ])

  return (
    <Container>
      <PageHeader
        eyebrow="Сообщество"
        title={showTeams ? 'Рейтинг команд' : 'Рейтинг игроков'}
        description={showTeams ? 'Сильнейшие составы 1465 ARENA по титулам и победам.' : 'Лидеры 1465 ARENA по количеству побед.'}
      >
        <div className="flex rounded-xl border border-border bg-card/60 p-1">
          <Link
            href="/leaderboard"
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
              !showTeams ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Игроки
          </Link>
          <Link
            href="/leaderboard?tab=teams"
            className={cn(
              'rounded-lg px-4 py-2 text-sm font-semibold transition-colors',
              showTeams ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            Команды
          </Link>
        </div>
      </PageHeader>

      <Panel className="mt-8">
        {!showTeams ? (
          players?.length ? (
            <div className="flex flex-col gap-2">
              {players.map((p, i) => {
                const total = p.wins + p.losses
                const wr = total ? Math.round((p.wins / total) * 100) : 0
                return (
                  <Link
                    key={p.id}
                    href={`/players/${p.username}`}
                    className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/50 sm:gap-4"
                  >
                    <span className="w-8 shrink-0 font-display text-lg text-primary sm:text-xl">#{i + 1}</span>
                    <UserAvatar src={p.avatar_url} name={p.username} size={40} />
                    <div className="min-w-0 flex-1">
                      <b className="block truncate">{p.nickname || p.username}</b>
                      <p className="truncate text-xs text-muted-foreground">@{p.username}</p>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <b className="text-sm text-success sm:text-base">{p.wins} побед</b>
                      <p className="text-xs text-muted-foreground">
                        {p.losses} пораж. · {wr}%
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          ) : (
            <EmptyState title="Игроков пока нет" description="Зарегистрируйтесь и станьте первым в рейтинге." />
          )
        ) : teams?.length ? (
          <div className="flex flex-col gap-2">
            {teams.map((t, i) => {
              const total = t.wins + t.losses
              const wr = total ? Math.round((t.wins / total) * 100) : 0
              return (
                <Link
                  key={t.id}
                  href={`/teams/${t.id}`}
                  className="flex items-center gap-3 rounded-xl border border-border p-3 transition-colors hover:border-primary/50 sm:gap-4"
                >
                  <span className="w-8 shrink-0 font-display text-lg text-primary sm:text-xl">#{i + 1}</span>
                  <TeamLogo src={t.logo_url} tag={t.tag} size={40} />
                  <div className="min-w-0 flex-1">
                    <b className="block truncate">{t.name}</b>
                    <p className="truncate text-xs text-muted-foreground">
                      [{t.tag}]
                      {t.tournaments_won > 0 && ` · титулов: ${t.tournaments_won}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3 text-right tabular-nums">
                    {t.tournaments_won > 0 && (
                      <span className="hidden items-center gap-1 rounded-full border border-primary/40 bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary sm:inline-flex">
                        <Trophy className="size-3" aria-hidden="true" />
                        {t.tournaments_won}
                      </span>
                    )}
                    <div>
                      <b className="text-sm text-success sm:text-base">{t.wins} побед</b>
                      <p className="text-xs text-muted-foreground">
                        {t.losses} пораж. · {wr}%
                      </p>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <EmptyState title="Команд пока нет" description="Создайте первую команду на платформе." />
        )}
      </Panel>
    </Container>
  )
}
