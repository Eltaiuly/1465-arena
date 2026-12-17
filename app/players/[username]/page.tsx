import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { Container, Panel, Pill, StatusBadge } from '@/components/blocks'
import { TeamLogo, UserAvatar } from '@/components/user-avatar'
import { GAME_ROLES, TEAM_ROLES, formatDate } from '@/lib/labels'
import type { Profile, TeamRole, TournamentStatus } from '@/lib/types'

type Props = { params: Promise<{ username: string }> }

async function load(username: string) {
  const supabase = await createClient()
  const clean = username.replace(/[^A-Za-z0-9_]/g, '').slice(0, 20)
  const { data } = await supabase.from('profiles').select('*').ilike('username', clean.replace(/_/g, '\\_')).maybeSingle<Profile>()
  return { supabase, profile: data }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params
  const { profile } = await load(username)
  return { title: profile ? `${profile.nickname ?? profile.username} — профиль игрока` : 'Игрок не найден' }
}

type HistoryRow = { id: string; tournament: { id: string; title: string; start_date: string; status: TournamentStatus; winner_team_id: string | null } }

export default async function PlayerPage({ params }: Props) {
  const { username } = await params
  const { supabase, profile } = await load(username)
  if (!profile) notFound()

  const { data: membership } = await supabase
    .from('team_members')
    .select('role, team:teams(id, name, tag, logo_url)')
    .eq('user_id', profile.id)
    .eq('status', 'active')
    .maybeSingle()
  const m = membership as unknown as { role: TeamRole; team: { id: string; name: string; tag: string; logo_url: string | null } } | null

  const { data: historyData } = await supabase
    .from('tournament_registrations')
    .select('id, roster, tournament:tournaments(id, title, start_date, status, winner_team_id), team_id')
    .eq('status', 'approved')
    .contains('roster', [{ user_id: profile.id }])
    .order('created_at', { ascending: false })
    .limit(20)
  const history = (historyData ?? []) as unknown as (HistoryRow & { team_id: string })[]

  const total = profile.wins + profile.losses
  const winrate = total ? Math.round((profile.wins / total) * 100) : 0

  return (
    <Container>
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <UserAvatar src={profile.avatar_url} name={profile.username} size={112} className="rounded-2xl" />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-3xl md:text-5xl">{profile.nickname ?? profile.username}</h1>
            {profile.is_admin && <Pill tone="primary">Администратор</Pill>}
            {profile.is_banned && <Pill tone="danger">Заблокирован</Pill>}
          </div>
          <p className="text-muted-foreground">@{profile.username}</p>
          {profile.bio && <p className="max-w-xl text-sm leading-relaxed">{profile.bio}</p>}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel>
          <h2 className="mb-4 text-xl">Данные игрока</h2>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
            <div><dt className="text-muted-foreground">Игровой ник</dt><dd className="font-semibold">{profile.nickname ?? '—'}</dd></div>
            <div><dt className="text-muted-foreground">ID игрока</dt><dd className="font-semibold tabular-nums">{profile.player_id ?? '—'}</dd></div>
            <div><dt className="text-muted-foreground">Роль</dt><dd className="font-semibold">{profile.game_role ? GAME_ROLES[profile.game_role] : '—'}</dd></div>
            <div><dt className="text-muted-foreground">Страна</dt><dd className="font-semibold">{profile.country ?? '—'}</dd></div>
            <div className="col-span-2"><dt className="text-muted-foreground">Дата регистрации</dt><dd className="font-semibold">{formatDate(profile.created_at, false)}</dd></div>
          </dl>
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-xl bg-secondary/60 p-3"><p className="text-xs text-muted-foreground">Победы</p><p className="font-display text-2xl text-success">{profile.wins}</p></div>
            <div className="rounded-xl bg-secondary/60 p-3"><p className="text-xs text-muted-foreground">Поражения</p><p className="font-display text-2xl text-primary">{profile.losses}</p></div>
            <div className="rounded-xl bg-secondary/60 p-3"><p className="text-xs text-muted-foreground">Винрейт</p><p className="font-display text-2xl">{winrate}%</p></div>
          </div>
          <div className="mt-6">
            <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Команда</h3>
            {m ? (
              <Link href={`/teams/${m.team.id}`} className="flex items-center gap-3 rounded-xl border border-border p-3 hover:bg-secondary/50">
                <TeamLogo src={m.team.logo_url} tag={m.team.tag} size={44} />
                <div className="flex flex-col"><span className="font-display">{m.team.name}</span><span className="text-xs text-muted-foreground">{TEAM_ROLES[m.role]}</span></div>
              </Link>
            ) : (
              <p className="text-sm text-muted-foreground">Свободный агент</p>
            )}
          </div>
        </Panel>

        <Panel>
          <h2 className="mb-4 text-xl">История турниров</h2>
          {history.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {history.map((h) => (
                <li key={h.id}>
                  <Link href={`/tournaments/${h.tournament.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-primary">
                    <div className="flex flex-col">
                      <span className="font-semibold">{h.tournament.title}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(h.tournament.start_date, false)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {h.tournament.winner_team_id === h.team_id && <Pill tone="primary">Чемпион</Pill>}
                      <StatusBadge status={h.tournament.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Игрок ещё не участвовал в турнирах.</p>
          )}
        </Panel>
      </div>
    </Container>
  )
}
