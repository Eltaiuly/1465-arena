import Link from 'next/link'
import type { Metadata } from 'next'
import { requireUser } from '@/lib/session'
import { Container, LinkButton, PageHeader, Panel, Pill, StatusBadge } from '@/components/blocks'
import { ProfileForm } from '@/components/dashboard/profile-form'
import { InviteActions } from '@/components/dashboard/invite-actions'
import { UpdatePasswordForm } from '@/components/auth/password-forms'
import { TeamLogo } from '@/components/user-avatar'
import { REGISTRATION_STATUS, TEAM_ROLES, formatDate } from '@/lib/labels'
import type { RegistrationStatus, TeamRole, TournamentStatus } from '@/lib/types'

export const metadata: Metadata = { title: 'Личный кабинет' }

type MembershipRow = {
  role: TeamRole
  status: 'invited' | 'active'
  team: { id: string; name: string; tag: string; logo_url: string | null; captain_id: string }
}

type RegRow = {
  id: string
  status: RegistrationStatus
  tournament: { id: string; title: string; start_date: string; status: TournamentStatus }
}

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireUser('/dashboard')

  const { data: memberships } = await supabase
    .from('team_members')
    .select('role, status, team:teams(id, name, tag, logo_url, captain_id)')
    .eq('user_id', user.id)
  const rows = (memberships ?? []) as unknown as MembershipRow[]
  const active = rows.find((m) => m.status === 'active')
  const invites = rows.filter((m) => m.status === 'invited')

  let regs: RegRow[] = []
  if (active) {
    const { data } = await supabase
      .from('tournament_registrations')
      .select('id, status, tournament:tournaments(id, title, start_date, status)')
      .eq('team_id', active.team.id)
      .order('created_at', { ascending: false })
      .limit(10)
    regs = (data ?? []) as unknown as RegRow[]
  }

  const incomplete = !profile.nickname || !profile.player_id

  return (
    <Container>
      <PageHeader eyebrow="Личный кабинет" title={profile.nickname ?? profile.username} description={`@${profile.username} · на платформе с ${formatDate(profile.created_at, false)}`}>
        <LinkButton href={`/players/${profile.username}`} variant="outline">Публичный профиль</LinkButton>
        <LinkButton href="/support" variant="ghost">Поддержка</LinkButton>
      </PageHeader>

      {profile.is_banned && (
        <p role="alert" className="mt-6 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          Ваш аккаунт заблокирован администратором. Создание команд и участие в турнирах ограничено. Вы можете обратиться в{' '}
          <Link href="/support" className="underline">поддержку</Link>.
        </p>
      )}

      {incomplete && (
        <p role="alert" className="mt-6 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
          Заполните игровой ник и ID игрока — без них вас не допустят к турнирам.
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div className="flex flex-col gap-6">
          <Panel>
            <h2 className="mb-5 text-xl">Редактирование профиля</h2>
            <ProfileForm profile={profile} />
          </Panel>
          <Panel>
            <h2 className="mb-5 text-xl">Смена пароля</h2>
            <UpdatePasswordForm redirectTo={null} />
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel>
            <h2 className="mb-4 text-xl">Статистика</h2>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-secondary/60 p-4">
                <dt className="text-xs text-muted-foreground">Победы</dt>
                <dd className="font-display text-3xl text-success">{profile.wins}</dd>
              </div>
              <div className="rounded-xl bg-secondary/60 p-4">
                <dt className="text-xs text-muted-foreground">Поражения</dt>
                <dd className="font-display text-3xl text-primary">{profile.losses}</dd>
              </div>
            </dl>
          </Panel>

          <Panel>
            <h2 className="mb-4 text-xl">Моя команда</h2>
            {active ? (
              <Link href={`/teams/${active.team.id}`} className="flex items-center gap-3 rounded-xl border border-border p-3 hover:bg-secondary/50">
                <TeamLogo src={active.team.logo_url} tag={active.team.tag} size={48} />
                <div className="flex flex-col">
                  <span className="font-display">{active.team.name}</span>
                  <span className="text-xs text-muted-foreground">{TEAM_ROLES[active.role]}</span>
                </div>
              </Link>
            ) : (
              <div className="flex flex-col gap-3">
                <p className="text-sm text-muted-foreground">Вы пока не состоите в команде.</p>
                <LinkButton href="/teams/new" className="w-fit">Создать команду</LinkButton>
              </div>
            )}
          </Panel>

          <Panel>
            <h2 className="mb-4 text-xl">Приглашения</h2>
            {invites.length ? (
              <ul className="flex flex-col gap-3">
                {invites.map((inv) => (
                  <li key={inv.team.id} className="flex flex-col gap-3 rounded-xl border border-border p-3">
                    <div className="flex items-center gap-3">
                      <TeamLogo src={inv.team.logo_url} tag={inv.team.tag} size={40} />
                      <div className="flex flex-col">
                        <Link href={`/teams/${inv.team.id}`} className="font-display hover:text-primary">{inv.team.name}</Link>
                        <span className="text-xs text-muted-foreground">Роль: {TEAM_ROLES[inv.role]}</span>
                      </div>
                    </div>
                    <InviteActions teamId={inv.team.id} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">Новых приглашений нет.</p>
            )}
          </Panel>

          {active && (
            <Panel>
              <h2 className="mb-4 text-xl">Заявки на турниры</h2>
              {regs.length ? (
                <ul className="flex flex-col gap-2">
                  {regs.map((r) => (
                    <li key={r.id}>
                      <Link href={`/tournaments/${r.tournament.id}`} className="flex flex-col gap-1.5 rounded-lg p-2 hover:bg-secondary/50">
                        <span className="font-semibold">{r.tournament.title}</span>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={r.tournament.status} />
                          <Pill tone={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'default'}>
                            {REGISTRATION_STATUS[r.status]}
                          </Pill>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Команда ещё не подавала заявки.</p>
              )}
            </Panel>
          )}
        </div>
      </div>
    </Container>
  )
}
