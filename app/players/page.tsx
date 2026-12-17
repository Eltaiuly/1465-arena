import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { Container, EmptyState, PageHeader } from '@/components/blocks'
import { SearchBar } from '@/components/search-bar'
import { UserAvatar } from '@/components/user-avatar'
import { GAME_ROLES } from '@/lib/labels'
import { escapeIlike, searchTerm } from '@/lib/queries'
import { Pill } from '@/components/blocks'
import type { Profile } from '@/lib/types'

export const metadata: Metadata = { title: 'Игроки' }

export default async function PlayersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const term = searchTerm(q)
  const pattern = escapeIlike(term)
  const supabase = await createClient()
  let query = supabase
    .from('profiles')
    .select('id, username, nickname, avatar_url, country, game_role, wins, losses, is_banned')
    .order('wins', { ascending: false })
    .limit(60)
  if (pattern) query = query.or(`username.ilike.%${pattern}%,nickname.ilike.%${pattern}%,player_id.ilike.%${pattern}%`)
  const { data } = await query
  const players = (data ?? []) as Profile[]

  return (
    <Container>
      <PageHeader eyebrow="Сообщество" title="Игроки" description="Найдите игроков по логину, нику или игровому ID." />
      <div className="mt-8">
        <SearchBar action="/players" placeholder="Логин, ник или ID игрока" defaultValue={term} />
      </div>
      {players.length ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((p) => (
            <li key={p.id}>
              <Link href={`/players/${p.username}`} className="glass flex items-center gap-3 rounded-xl p-4 transition-colors hover:border-primary/40">
                <UserAvatar src={p.avatar_url} name={p.username} size={48} />
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-center gap-2 truncate font-display">
                    <span className="truncate">{p.nickname ?? p.username}</span>
                    {p.is_banned && <Pill tone="danger">Бан</Pill>}
                  </span>
                  <span className="truncate text-xs text-muted-foreground">
                    @{p.username}
                    {p.game_role ? ` · ${GAME_ROLES[p.game_role]}` : ''}
                  </span>
                </div>
                <span className="text-sm font-semibold tabular-nums">
                  <span className="text-success">{p.wins}</span>
                  <span className="text-muted-foreground">{' / '}</span>
                  <span className="text-primary">{p.losses}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-8">
          <EmptyState title="Игроки не найдены" description="Попробуйте изменить запрос." />
        </div>
      )}
    </Container>
  )
}
