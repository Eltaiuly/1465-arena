import Link from 'next/link'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { CalendarDays, CheckCircle2, Clock, Trophy, Users, AlertCircle } from 'lucide-react'
import { getSession } from '@/lib/session'
import { createClient } from '@/lib/supabase/server'
import { Container, PageHeader, Panel, Pill, StatusBadge } from '@/components/blocks'
import { TeamLogo } from '@/components/user-avatar'
import { TournamentBracket, type BracketMatch, type BracketTeam } from '@/components/tournaments/bracket'
import { formatDate, FORMATS, REGISTRATION_STATUS, TEAM_ROLES } from '@/lib/labels'
import { registerTournamentAction, withdrawRegistrationAction } from '@/lib/actions/tournaments'
import type { RegistrationStatus, RosterEntry, Tournament } from '@/lib/types'

const UUID = /^[0-9a-f-]{36}$/i
type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; success?: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  if (!UUID.test(id)) return { title: 'Турнир не найден' }
  const supabase = await createClient()
  const { data } = await supabase.from('tournaments').select('title').eq('id', id).maybeSingle()
  return { title: data?.title ?? 'Турнир' }
}

type MyTeam = { id: string; name: string; tag: string; captain_id: string }
type RegRow = {
  id: string
  status: RegistrationStatus
  roster: RosterEntry[]
  team: { id: string; name: string; tag: string; logo_url: string | null } | null
}

export default async function TournamentPage({ params, searchParams }: Props) {
  const { id } = await params
  if (!UUID.test(id)) notFound()
  const query = await searchParams
  const { supabase, user, profile } = await getSession()

  const { data: t } = await supabase.from('tournaments').select('*').eq('id', id).maybeSingle<Tournament>()
  if (!t) notFound()

  const [{ data: regsData }, { data: matchesData }, { data: winnerData }] = await Promise.all([
    supabase
      .from('tournament_registrations')
      .select('id,status,roster,team:teams(id,name,tag,logo_url)')
      .eq('tournament_id', id)
      .order('created_at'),
    supabase
      .from('matches')
      .select(
        'id,bracket,round,position,team1_id,team2_id,score1,score2,winner_id,status,scheduled_at,team1:teams!matches_team1_id_fkey(id,name,tag,logo_url),team2:teams!matches_team2_id_fkey(id,name,tag,logo_url),result:match_results(notes)',
      )
      .eq('tournament_id', id)
      .order('round')
      .order('position'),
    t.winner_team_id
      ? supabase.from('teams').select('id,name,tag,logo_url').eq('id', t.winner_team_id).maybeSingle<BracketTeam>()
      : Promise.resolve({ data: null }),
  ])

  const allRegs = (regsData ?? []) as unknown as RegRow[]
  const activeRegs = allRegs.filter((r) => r.status === 'pending' || r.status === 'approved')
  const matches = (matchesData ?? []) as unknown as BracketMatch[]

  let myTeam: MyTeam | null = null
  let teamMainCount = 0
  let missingProfiles: string[] = []
  let hasBannedMember = false

  if (user) {
    const { data: m } = await supabase
      .from('team_members')
      .select('team:teams(id,name,tag,captain_id)')
      .eq('user_id', user.id)
      .eq('status', 'active')
      .maybeSingle()
    myTeam = (m as unknown as { team: MyTeam | null } | null)?.team ?? null

    if (myTeam && myTeam.captain_id === user.id) {
      const { data: rosterData } = await supabase
        .from('team_members')
        .select('role, profile:profiles!team_members_user_id_fkey(username,nickname,player_id,is_banned)')
        .eq('team_id', myTeam.id)
        .eq('status', 'active')
      const list = (rosterData ?? []) as unknown as {
        role: string
        profile: { username: string; nickname: string | null; player_id: string | null; is_banned: boolean }
      }[]
      teamMainCount = list.filter((x) => x.role === 'captain' || x.role === 'player').length
      missingProfiles = list
        .filter((x) => !x.profile?.nickname || !x.profile?.player_id)
        .map((x) => `@${x.profile?.username}`)
      hasBannedMember = list.some((x) => x.profile?.is_banned)
    }
  }

  const isCaptain = !!user && !!myTeam && myTeam.captain_id === user.id
  const myReg = myTeam ? allRegs.find((r) => r.team?.id === myTeam?.id) : undefined
  const deadlinePassed = new Date(t.registration_deadline) <= new Date()
  const regOpen = t.status === 'registration' && !deadlinePassed
  const slotsAvailable = activeRegs.length < t.max_teams
  const teamReady = teamMainCount >= 5 && missingProfiles.length === 0 && !hasBannedMember && slotsAvailable

  return (
    <Container>
      {t.banner_url && (
        <div className="mb-8 overflow-hidden rounded-2xl border border-border">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={t.banner_url} alt={t.title} className="aspect-[21/7] w-full object-cover" />
        </div>
      )}

      <PageHeader
        eyebrow="Турнир 1465 ARENA"
        title={t.title}
        description={t.description ?? 'Официальная страница соревнования.'}
      >
        <StatusBadge status={t.status} />
      </PageHeader>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <Panel>
          <h2 className="text-xl">Информация о турнире</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-secondary/60 p-4">
              <CalendarDays className="mb-2 size-5 text-primary" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">Начало</p>
              <b>{formatDate(t.start_date)}</b>
            </div>
            <div className="rounded-xl bg-secondary/60 p-4">
              <Clock className="mb-2 size-5 text-primary" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">Регистрация до</p>
              <b>{formatDate(t.registration_deadline)}</b>
            </div>
            <div className="rounded-xl bg-secondary/60 p-4">
              <Users className="mb-2 size-5 text-primary" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">Команды</p>
              <b>
                {activeRegs.length} / {t.max_teams}
              </b>
            </div>
            <div className="rounded-xl bg-secondary/60 p-4">
              <Trophy className="mb-2 size-5 text-primary" aria-hidden="true" />
              <p className="text-xs text-muted-foreground">Формат и режим</p>
              <b>
                {FORMATS[t.format]} · {t.game_mode}
              </b>
            </div>
          </div>
          {t.prize && (
            <p className="mt-4 text-sm">
              Призовой фонд: <strong className="text-primary">{t.prize}</strong>
            </p>
          )}
          {t.rules && (
            <div className="mt-6 border-t border-border pt-5">
              <h3 className="font-bold">Правила</h3>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{t.rules}</p>
            </div>
          )}
        </Panel>

        <Panel>
          <h2 className="text-xl">Регистрация команды</h2>
          {query.error && (
            <p role="alert" className="mt-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
              {query.error}
            </p>
          )}
          {query.success && (
            <p role="status" className="mt-3 rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-success">
              {query.success}
            </p>
          )}

          {!user ? (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground">Войдите, чтобы подать заявку от своей команды.</p>
              <Link className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground" href={`/auth/login?next=/tournaments/${id}`}>
                Войти
              </Link>
            </div>
          ) : profile?.is_banned ? (
            <p className="mt-4 text-sm text-destructive">Ваш аккаунт заблокирован — участие в турнирах недоступно.</p>
          ) : !myTeam ? (
            <div className="mt-4 flex flex-col gap-3">
              <p className="text-sm text-muted-foreground">Сначала создайте команду или вступите в существующую.</p>
              <Link href="/teams/new" className="w-fit rounded-lg bg-primary px-4 py-2 text-sm font-bold text-primary-foreground">
                Создать команду
              </Link>
            </div>
          ) : myReg && myReg.status !== 'rejected' ? (
            <div className="mt-4 flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-2">
                <Pill tone={myReg.status === 'approved' ? 'success' : 'default'}>
                  {REGISTRATION_STATUS[myReg.status]}
                </Pill>
                <span className="text-sm font-semibold">{myTeam.name}</span>
              </div>
              {isCaptain && !deadlinePassed && (t.status === 'upcoming' || t.status === 'registration') && (
                <form action={withdrawRegistrationAction}>
                  <input type="hidden" name="tournament_id" value={id} />
                  <input type="hidden" name="team_id" value={myTeam.id} />
                  <button className="rounded-lg border border-destructive/40 px-3 py-2 text-xs font-bold text-destructive hover:bg-destructive/10">
                    Отозвать заявку
                  </button>
                </form>
              )}
            </div>
          ) : !isCaptain ? (
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
              Подать заявку может только капитан вашей команды <b>«{myTeam.name}»</b>.
            </p>
          ) : !regOpen ? (
            <p className="mt-4 text-sm text-muted-foreground">Регистрация на этот турнир закрыта.</p>
          ) : (
            <form action={registerTournamentAction} className="mt-4 flex flex-col gap-4">
              {myReg?.status === 'rejected' && (
                <p className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                  Предыдущая заявка была отклонена. Исправьте состав/профили и отправьте повторно.
                </p>
              )}
              <input type="hidden" name="tournament_id" value={id} />
              <input type="hidden" name="team_id" value={myTeam.id} />
              <div className="rounded-lg border border-border p-3">
                <p className="text-xs text-muted-foreground">Ваша команда</p>
                <b>
                  {myTeam.name} [{myTeam.tag}]
                </b>
              </div>

              <ul className="flex flex-col gap-1.5 rounded-lg border border-border bg-background/40 p-3 text-xs">
                <li className="flex items-center gap-2">
                  {teamMainCount >= 5 ? (
                    <CheckCircle2 className="size-4 shrink-0 text-success" />
                  ) : (
                    <AlertCircle className="size-4 shrink-0 text-destructive" />
                  )}
                  <span>Основной состав: {teamMainCount}/5 активных игроков</span>
                </li>
                <li className="flex items-center gap-2">
                  {missingProfiles.length === 0 ? (
                    <CheckCircle2 className="size-4 shrink-0 text-success" />
                  ) : (
                    <AlertCircle className="size-4 shrink-0 text-destructive" />
                  )}
                  <span>
                    {missingProfiles.length === 0
                      ? 'Ники и Standoff 2 ID заполнены у всех'
                      : `Не заполнен ник/ID: ${missingProfiles.join(', ')}`}
                  </span>
                </li>
                {hasBannedMember && (
                  <li className="flex items-center gap-2 text-destructive">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>В составе есть заблокированный игрок</span>
                  </li>
                )}
                {!slotsAvailable && (
                  <li className="flex items-center gap-2 text-destructive">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>Все слоты на турнир заняты</span>
                  </li>
                )}
              </ul>

              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="rules_accepted" required className="mt-1" />
                <span>Подтверждаю, что команда ознакомилась с правилами турнира.</span>
              </label>
              <button
                disabled={!teamReady}
                className="rounded-lg bg-primary px-4 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {myReg?.status === 'rejected' ? 'Отправить заявку повторно' : 'Подать заявку'}
              </button>
            </form>
          )}
        </Panel>
      </div>

      <Panel className="mt-6">
        <h2 className="text-xl">Участники ({activeRegs.length})</h2>
        {activeRegs.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {activeRegs.map((r) => (
              <details key={r.id} className="group rounded-xl border border-border bg-background/40 p-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {r.team && <TeamLogo src={r.team.logo_url} tag={r.team.tag} size={36} />}
                    <div className="min-w-0">
                      <Link href={`/teams/${r.team?.id}`} className="block truncate font-bold hover:text-primary">
                        {r.team?.name}
                      </Link>
                      <p className="text-xs text-muted-foreground">
                        [{r.team?.tag}] · состав ({r.roster?.length ?? 0})
                      </p>
                    </div>
                  </div>
                  <Pill tone={r.status === 'approved' ? 'success' : 'default'}>
                    {REGISTRATION_STATUS[r.status]}
                  </Pill>
                </summary>
                {r.roster?.length > 0 && (
                  <ul className="mt-3 flex flex-col gap-1 border-t border-border pt-2.5 text-xs">
                    {r.roster.map((p) => (
                      <li key={p.user_id} className="flex items-center justify-between gap-2">
                        <Link href={`/players/${p.username}`} className="truncate font-medium hover:text-primary">
                          {p.nickname} <span className="text-muted-foreground">(@{p.username})</span>
                        </Link>
                        <span className="shrink-0 text-muted-foreground tabular-nums">
                          {TEAM_ROLES[p.role]} · ID {p.player_id}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </details>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">Пока нет заявок.</p>
        )}
      </Panel>

      <Panel className="mt-6">
        <h2 className="text-xl">Турнирная сетка и матчи</h2>
        <TournamentBracket format={t.format} matches={matches} winnerTeam={winnerData} />
      </Panel>
    </Container>
  )
}
