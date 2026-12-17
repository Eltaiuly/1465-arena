import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { getSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { Container, Panel, Pill, StatusBadge } from '@/components/blocks'
import { TeamLogo } from '@/components/user-avatar'
import { TeamForm } from '@/components/teams/team-form'
import { InviteActions } from '@/components/dashboard/invite-actions'
import { DeleteTeamButton, InviteForm, Roster, type RosterMember } from '@/components/teams/roster-manager'
import { REGISTRATION_STATUS, formatDate } from '@/lib/labels'
import type { RegistrationStatus, Team, TournamentStatus } from '@/lib/types'

type Props = { params: Promise<{ id: string }> }
const UUID = /^[0-9a-f-]{36}$/i

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  if (!UUID.test(id)) return { title: 'Команда не найдена' }
  const supabase = await createClient()
  const { data } = await supabase.from('teams').select('name').eq('id', id).maybeSingle()
  return { title: data ? `Команда ${data.name}` : 'Команда не найдена' }
}

type RegRow = { id: string; status: RegistrationStatus; tournament: { id: string; title: string; start_date: string; status: TournamentStatus; winner_team_id: string | null } }

export default async function TeamPage({ params }: Props) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const { supabase, user, profile } = await getSession()
  const { data: team } = await supabase.from('teams').select('*').eq('id', id).maybeSingle<Team>()
  if (!team) notFound()

  const isCaptain = !!user && team.captain_id === user.id
  const { data: membersData } = await supabase
    .from('team_members')
    .select('user_id, role, status, profile:profiles!team_members_user_id_fkey(username, nickname, player_id, avatar_url)')
    .eq('team_id', id)
    .order('created_at')
  const order = { captain: 0, player: 1, substitute: 2 }
  const members = ((membersData ?? []) as unknown as RosterMember[]).sort((a, b) => order[a.role] - order[b.role])
  const active = members.filter((m) => m.status === 'active')
  const myInvite = user ? members.find((m) => m.user_id === user.id && m.status === 'invited') : undefined

  const { data: regData } = await supabase
    .from('tournament_registrations')
    .select('id, status, tournament:tournaments(id, title, start_date, status, winner_team_id)')
    .eq('team_id', id)
    .order('created_at', { ascending: false })
  const regs = (regData ?? []) as unknown as RegRow[]

  const total = team.wins + team.losses
  const winrate = total ? Math.round((team.wins / total) * 100) : 0

  return (
    <Container>
      <div className="flex flex-col gap-6 border-b border-border pb-8 md:flex-row md:items-center">
        <TeamLogo src={team.logo_url} tag={team.tag} size={112} className="rounded-2xl" />
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-3xl md:text-5xl">{team.name}</h1>
            <Pill tone="primary">{team.tag}</Pill>
          </div>
          {team.description && <p className="max-w-2xl leading-relaxed text-muted-foreground">{team.description}</p>}
          <p className="text-xs text-muted-foreground">Основана {formatDate(team.created_at, false)}</p>
        </div>
      </div>

      {myInvite && (
        <Panel className="mt-6 border-primary/40 bg-primary/5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-lg">Вас пригласили в эту команду</h2>
              <p className="text-sm text-muted-foreground">Примите приглашение, чтобы войти в состав и участвовать в турнирах.</p>
            </div>
            <InviteActions teamId={team.id} />
          </div>
        </Panel>
      )}

      <dl className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-5">
        {[
          ['Победы', team.wins, 'text-success'],
          ['Поражения', team.losses, 'text-primary'],
          ['Винрейт', `${winrate}%`, ''],
          ['Титулы', team.tournaments_won, 'text-primary'],
          ['Игроков', active.length, ''],
        ].map(([label, value, cls]) => (
          <div key={label as string} className="glass rounded-xl p-4">
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className={`font-display text-3xl ${cls}`}>{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel>
          <h2 className="mb-5 text-xl">Состав команды</h2>
          <Roster teamId={team.id} members={members} isCaptain={isCaptain} currentUserId={user?.id ?? null} />
        </Panel>

        <div className="flex flex-col gap-6">
          {isCaptain && (
            <Panel>
              <h2 className="mb-4 text-xl">Пригласить игрока</h2>
              <InviteForm teamId={team.id} />
            </Panel>
          )}
          <Panel>
            <h2 className="mb-4 text-xl">Турниры команды</h2>
            {regs.length ? (
              <ul className="flex flex-col gap-2">
                {regs.map((r) => (
                  <li key={r.id}>
                    <Link href={`/tournaments/${r.tournament.id}`} className="flex flex-col gap-1.5 rounded-lg p-2 hover:bg-secondary/50">
                      <span className="font-semibold">{r.tournament.title}</span>
                      <div className="flex flex-wrap gap-2">
                        <StatusBadge status={r.tournament.status} />
                        {r.tournament.winner_team_id === team.id ? (
                          <Pill tone="primary">Чемпион</Pill>
                        ) : (
                          <Pill tone={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'default'}>{REGISTRATION_STATUS[r.status]}</Pill>
                        )}
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Команда ещё не участвовала в турнирах.</p>
            )}
          </Panel>
        </div>
      </div>

      {isCaptain && profile && (
        <Panel className="mt-6">
          <h2 className="mb-5 text-xl">Настройки команды</h2>
          <TeamForm userId={profile.id} team={team} />
          <div className="mt-8 flex flex-col gap-3 border-t border-border pt-6">
            <p className="text-sm text-muted-foreground">Удаление команды необратимо. Все заявки на турниры будут отменены.</p>
            <DeleteTeamButton teamId={team.id} />
          </div>
        </Panel>
      )}
    </Container>
  )
}
