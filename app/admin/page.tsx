import Link from 'next/link'
import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/session'
import { Container, EmptyState, PageHeader, Panel, Pill, StatusBadge } from '@/components/blocks'
import { ImageUpload } from '@/components/image-upload'
import { TeamLogo, UserAvatar } from '@/components/user-avatar'
import { FORMATS, MATCH_STATUS, REGISTRATION_STATUS, TEAM_ROLES, TOURNAMENT_STATUS, formatDate } from '@/lib/labels'
import { escapeIlike, searchTerm } from '@/lib/queries'
import { cn } from '@/lib/utils'
import {
  confirmMatchAction,
  createBracketAction,
  createTournamentAction,
  deleteBracketAction,
  deleteSupportMessageAction,
  deleteTournamentAction,
  scheduleMatchAction,
  setPlayerFlagsAction,
  toggleSupportResolvedAction,
  updateRegistrationAction,
  updateTournamentAction,
} from '@/lib/actions/tournaments'
import type { BracketType, MatchStatus, RegistrationStatus, RosterEntry, Tournament, TournamentStatus } from '@/lib/types'

export const metadata: Metadata = { title: 'Админ-панель' }

type Tab = 'tournaments' | 'registrations' | 'matches' | 'players' | 'support'
type Search = { searchParams: Promise<{ tab?: string; q?: string; error?: string; success?: string }> }

const TABS: { id: Tab; label: string }[] = [
  { id: 'tournaments', label: 'Турниры' },
  { id: 'registrations', label: 'Заявки' },
  { id: 'matches', label: 'Матчи' },
  { id: 'players', label: 'Игроки' },
  { id: 'support', label: 'Поддержка' },
]

const SUPPORT_TOPICS: Record<string, string> = {
  account: 'Аккаунт',
  team: 'Команда',
  tournament: 'Турнир',
  bug: 'Ошибка',
  other: 'Другое',
}

function toDatetimeLocal(iso: string | null | undefined) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default async function AdminPage({ searchParams }: Search) {
  const { supabase, profile } = await requireAdmin()
  const q = await searchParams
  const activeTab: Tab = TABS.some((t) => t.id === q.tab) ? (q.tab as Tab) : 'tournaments'
  const playerSearch = searchTerm(q.q)
  const playerPattern = escapeIlike(playerSearch)

  let usersQuery = supabase
    .from('profiles')
    .select('id,username,nickname,player_id,avatar_url,is_banned,is_admin,wins,losses')
    .order('created_at', { ascending: false })
    .limit(80)
  if (playerPattern) {
    usersQuery = usersQuery.or(`username.ilike.%${playerPattern}%,nickname.ilike.%${playerPattern}%,player_id.ilike.%${playerPattern}%`)
  }

  const [
    { data: tournamentsData, count: tournamentsCount },
    { data: regsData },
    { data: matchesData },
    { count: playersCount },
    { count: teamsCount },
    { data: userRows },
    { data: supportRows },
  ] = await Promise.all([
    supabase.from('tournaments').select('*', { count: 'exact' }).order('created_at', { ascending: false }).limit(40),
    supabase
      .from('tournament_registrations')
      .select('id,tournament_id,status,roster,created_at,tournament:tournaments(id,title),team:teams(id,name,tag,logo_url)')
      .order('created_at', { ascending: false })
      .limit(100),
    supabase
      .from('matches')
      .select(
        'id,tournament_id,bracket,round,position,team1_id,team2_id,score1,score2,status,scheduled_at,tournament:tournaments(title),team1:teams!matches_team1_id_fkey(name,tag),team2:teams!matches_team2_id_fkey(name,tag)',
      )
      .order('round')
      .order('position')
      .limit(150),
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('teams').select('id', { count: 'exact', head: true }),
    usersQuery,
    supabase.from('support_messages').select('*').order('is_resolved').order('created_at', { ascending: false }).limit(80),
  ])

  const tournaments = (tournamentsData ?? []) as Tournament[]
  const registrations = (regsData ?? []) as unknown as {
    id: string
    tournament_id: string
    status: RegistrationStatus
    roster: RosterEntry[]
    created_at: string
    tournament: { id: string; title: string } | null
    team: { id: string; name: string; tag: string; logo_url: string | null } | null
  }[]
  const allMatches = (matchesData ?? []) as unknown as {
    id: string
    tournament_id: string
    bracket: BracketType
    round: number
    position: number
    team1_id: string | null
    team2_id: string | null
    score1: number | null
    score2: number | null
    status: MatchStatus
    scheduled_at: string | null
    tournament: { title: string } | null
    team1: { name: string; tag: string } | null
    team2: { name: string; tag: string } | null
  }[]
  const supportMessages = (supportRows ?? []) as {
    id: string
    name: string
    email: string
    topic: string
    message: string
    is_resolved: boolean
    created_at: string
  }[]

  const pendingRegs = registrations.filter((r) => r.status === 'pending')
  const openSupport = supportMessages.filter((s) => !s.is_resolved)
  const readyMatches = allMatches.filter((m) => m.status !== 'finished' && m.team1_id && m.team2_id)
  const waitingMatches = allMatches.filter((m) => m.status !== 'finished' && (!m.team1_id || !m.team2_id))
  const finishedMatches = allMatches.filter((m) => m.status === 'finished' && m.score1 !== null).slice(0, 20)

  const approvedByTournament = new Map<string, number>()
  for (const r of registrations) {
    if (r.status === 'approved') approvedByTournament.set(r.tournament_id, (approvedByTournament.get(r.tournament_id) ?? 0) + 1)
  }
  const matchesByTournament = new Map<string, { total: number; played: number }>()
  for (const m of allMatches) {
    const cur = matchesByTournament.get(m.tournament_id) ?? { total: 0, played: 0 }
    cur.total += 1
    if (m.status === 'finished' && m.score1 !== null) cur.played += 1
    matchesByTournament.set(m.tournament_id, cur)
  }

  return (
    <Container>
      <PageHeader
        eyebrow="Управление платформой"
        title="Админ-панель"
        description={`Вы вошли как @${profile.username}. Управляйте турнирами, заявками, матчами, игроками и поддержкой.`}
      />

      {q.error && (
        <p role="alert" className="mt-5 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          {q.error}
        </p>
      )}
      {q.success && (
        <p role="status" className="mt-5 rounded-lg border border-success/40 bg-success/10 p-3 text-sm text-success">
          {q.success}
        </p>
      )}

      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          ['Игроки', playersCount ?? 0],
          ['Команды', teamsCount ?? 0],
          ['Турниры', tournamentsCount ?? tournaments.length],
          ['Новые заявки', pendingRegs.length],
          ['Обращения', openSupport.length],
        ].map(([label, value]) => (
          <div key={label} className="glass rounded-xl p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <strong className="font-display text-2xl sm:text-3xl">{value}</strong>
          </div>
        ))}
      </div>

      <nav aria-label="Разделы админ-панели" className="mt-8 flex flex-wrap gap-2 border-b border-border pb-4">
        {TABS.map((tab) => {
          const badge =
            tab.id === 'registrations'
              ? pendingRegs.length
              : tab.id === 'matches'
                ? readyMatches.length
                : tab.id === 'support'
                  ? openSupport.length
                  : 0
          return (
            <Link
              key={tab.id}
              href={`/admin?tab=${tab.id}`}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors',
                activeTab === tab.id
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border bg-card/40 text-muted-foreground hover:text-foreground',
              )}
            >
              {tab.label}
              {badge > 0 && (
                <span
                  className={cn(
                    'rounded-full px-1.5 py-0.5 text-[0.7rem] font-bold tabular-nums',
                    activeTab === tab.id ? 'bg-background/20 text-primary-foreground' : 'bg-primary/20 text-primary',
                  )}
                >
                  {badge}
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      {activeTab === 'tournaments' && (
        <div className="mt-6 flex flex-col gap-6">
          <Panel>
            <h2 className="text-xl">Создать турнир</h2>
            <form action={createTournamentAction} className="mt-5 grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <ImageUpload bucket="banners" folder="tournaments" name="banner_url" label="Загрузить баннер турнира" maxMb={5} preview="wide" />
              </div>
              <label className="flex flex-col gap-1 text-sm">
                Название
                <input required minLength={3} maxLength={80} name="title" className="h-11 rounded-lg border border-input bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Игровой режим
                <input name="game_mode" defaultValue="Defuse 5x5" className="h-11 rounded-lg border border-input bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Формат
                <select name="format" className="h-11 rounded-lg border border-input bg-background px-3">
                  <option value="single_elimination">Single Elimination</option>
                  <option value="double_elimination">Double Elimination</option>
                  <option value="round_robin">Round Robin</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Максимум команд
                <input required type="number" name="max_teams" min="2" max="64" defaultValue="16" className="h-11 rounded-lg border border-input bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Дата окончания регистрации
                <input required type="datetime-local" name="registration_deadline" className="h-11 rounded-lg border border-input bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm">
                Дата начала
                <input required type="datetime-local" name="start_date" className="h-11 rounded-lg border border-input bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm md:col-span-2">
                Приз
                <input name="prize" maxLength={100} placeholder="Например: 5 000 ₽ или кубок" className="h-11 rounded-lg border border-input bg-background px-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm md:col-span-2">
                Описание
                <textarea name="description" maxLength={2000} rows={3} className="rounded-lg border border-input bg-background p-3" />
              </label>
              <label className="flex flex-col gap-1 text-sm md:col-span-2">
                Правила
                <textarea name="rules" maxLength={5000} rows={4} className="rounded-lg border border-input bg-background p-3" />
              </label>
              <button className="w-fit rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground hover:bg-primary/85">
                Создать турнир
              </button>
            </form>
          </Panel>

          <Panel>
            <h2 className="text-xl">Управление турнирами ({tournaments.length})</h2>
            {tournaments.length ? (
              <div className="mt-4 flex flex-col gap-4">
                {tournaments.map((t) => {
                  const approved = approvedByTournament.get(t.id) ?? 0
                  const mInfo = matchesByTournament.get(t.id) ?? { total: 0, played: 0 }
                  return (
                    <div key={t.id} className="rounded-xl border border-border bg-background/40 p-4">
                      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                        <div>
                          <Link href={`/tournaments/${t.id}`} className="font-bold hover:text-primary">
                            {t.title}
                          </Link>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatDate(t.start_date)} · {FORMATS[t.format]} · одобрено {approved}/{t.max_teams} · матчей {mInfo.total}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusBadge status={t.status} />
                          {mInfo.total === 0 ? (
                            <form action={createBracketAction}>
                              <input type="hidden" name="tournament_id" value={t.id} />
                              <button
                                disabled={approved < 2}
                                className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                Создать сетку ({approved})
                              </button>
                            </form>
                          ) : (
                            mInfo.played === 0 && (
                              <form action={deleteBracketAction}>
                                <input type="hidden" name="tournament_id" value={t.id} />
                                <button className="rounded-lg border border-destructive/40 px-3 py-2 text-xs font-bold text-destructive hover:bg-destructive/10">
                                  Удалить сетку
                                </button>
                              </form>
                            )
                          )}
                        </div>
                      </div>

                      <details className="mt-3 border-t border-border/60 pt-3">
                        <summary className="cursor-pointer text-xs font-semibold text-primary hover:underline">
                          Редактировать или удалить турнир
                        </summary>
                        <form action={updateTournamentAction} className="mt-4 grid gap-3 md:grid-cols-2">
                          <input type="hidden" name="tournament_id" value={t.id} />
                          <div className="md:col-span-2">
                            <ImageUpload
                              bucket="banners"
                              folder="tournaments"
                              name="banner_url"
                              defaultUrl={t.banner_url}
                              label="Обновить баннер"
                              maxMb={5}
                              preview="wide"
                            />
                          </div>
                          <label className="flex flex-col gap-1 text-xs">
                            Название
                            <input required minLength={3} maxLength={80} name="title" defaultValue={t.title} className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Статус
                            <select name="status" defaultValue={t.status} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                              {(Object.keys(TOURNAMENT_STATUS) as TournamentStatus[]).map((st) => (
                                <option key={st} value={st}>{TOURNAMENT_STATUS[st]}</option>
                              ))}
                            </select>
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Формат
                            <select name="format" defaultValue={t.format} className="h-10 rounded-lg border border-input bg-background px-3 text-sm">
                              <option value="single_elimination">Single Elimination</option>
                              <option value="double_elimination">Double Elimination</option>
                              <option value="round_robin">Round Robin</option>
                            </select>
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Максимум команд
                            <input required type="number" name="max_teams" min="2" max="64" defaultValue={t.max_teams} className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Игровой режим
                            <input name="game_mode" defaultValue={t.game_mode} className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Приз
                            <input name="prize" maxLength={100} defaultValue={t.prize ?? ''} className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Дедлайн регистрации
                            <input required type="datetime-local" name="registration_deadline" defaultValue={toDatetimeLocal(t.registration_deadline)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs">
                            Дата начала
                            <input required type="datetime-local" name="start_date" defaultValue={toDatetimeLocal(t.start_date)} className="h-10 rounded-lg border border-input bg-background px-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs md:col-span-2">
                            Описание
                            <textarea name="description" maxLength={2000} rows={2} defaultValue={t.description ?? ''} className="rounded-lg border border-input bg-background p-3 text-sm" />
                          </label>
                          <label className="flex flex-col gap-1 text-xs md:col-span-2">
                            Правила
                            <textarea name="rules" maxLength={5000} rows={3} defaultValue={t.rules ?? ''} className="rounded-lg border border-input bg-background p-3 text-sm" />
                          </label>
                          <div className="flex flex-wrap gap-3 md:col-span-2">
                            <button className="rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/85">
                              Сохранить изменения
                            </button>
                          </div>
                        </form>
                        <form action={deleteTournamentAction} className="mt-3">
                          <input type="hidden" name="tournament_id" value={t.id} />
                          <button className="rounded-lg border border-destructive/40 px-4 py-2 text-xs font-bold text-destructive hover:bg-destructive/10">
                            Удалить турнир
                          </button>
                        </form>
                      </details>
                    </div>
                  )
                })}
              </div>
            ) : (
              <div className="mt-4">
                <EmptyState title="Турниров пока нет" />
              </div>
            )}
          </Panel>
        </div>
      )}

      {activeTab === 'registrations' && (
        <Panel className="mt-6">
          <h2 className="text-xl">Заявки команд ({registrations.length})</h2>
          {registrations.length ? (
            <div className="mt-4 flex flex-col gap-3">
              {registrations.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-background/40 p-4">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-3">
                      {r.team && <TeamLogo src={r.team.logo_url} tag={r.team.tag} size={40} />}
                      <div>
                        <Link href={`/teams/${r.team?.id}`} className="font-bold hover:text-primary">
                          {r.team?.name} [{r.team?.tag}]
                        </Link>
                        <p className="text-xs text-muted-foreground">
                          <Link href={`/tournaments/${r.tournament?.id}`} className="hover:underline">
                            {r.tournament?.title}
                          </Link>
                          {' · '}
                          {formatDate(r.created_at)}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone={r.status === 'approved' ? 'success' : r.status === 'rejected' ? 'danger' : 'default'}>
                        {REGISTRATION_STATUS[r.status]}
                      </Pill>
                      {r.status !== 'approved' && (
                        <form action={updateRegistrationAction}>
                          <input type="hidden" name="registration_id" value={r.id} />
                          <input type="hidden" name="status" value="approved" />
                          <button className="rounded-lg bg-primary px-3 py-2 text-xs font-bold text-primary-foreground">
                            Одобрить
                          </button>
                        </form>
                      )}
                      {r.status !== 'rejected' && (
                        <form action={updateRegistrationAction}>
                          <input type="hidden" name="registration_id" value={r.id} />
                          <input type="hidden" name="status" value="rejected" />
                          <button className="rounded-lg border border-destructive/40 px-3 py-2 text-xs font-bold text-destructive">
                            Отклонить
                          </button>
                        </form>
                      )}
                    </div>
                  </div>
                  {r.roster?.length > 0 && (
                    <details className="mt-3 border-t border-border/60 pt-2">
                      <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
                        Заявленный состав ({r.roster.length})
                      </summary>
                      <ul className="mt-2 grid gap-1.5 text-xs sm:grid-cols-2">
                        {r.roster.map((p) => (
                          <li key={p.user_id} className="flex items-center justify-between rounded bg-secondary/40 px-2.5 py-1.5">
                            <span>
                              <b>{p.nickname}</b> (@{p.username})
                            </span>
                            <span className="text-muted-foreground tabular-nums">
                              {TEAM_ROLES[p.role]} · ID {p.player_id}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Заявок пока нет.</p>
          )}
        </Panel>
      )}

      {activeTab === 'matches' && (
        <div className="mt-6 flex flex-col gap-6">
          <Panel>
            <h2 className="text-xl">Готовые к проведению матчи ({readyMatches.length})</h2>
            {readyMatches.length ? (
              <div className="mt-4 grid gap-4 md:grid-cols-2">
                {readyMatches.map((m) => (
                  <div key={m.id} className="flex flex-col gap-4 rounded-xl border border-border bg-background/40 p-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <Link href={`/tournaments/${m.tournament_id}`} className="truncate font-semibold hover:text-primary">
                        {m.tournament?.title} · раунд {m.round}
                      </Link>
                      <Pill tone={m.status === 'live' ? 'primary' : 'default'}>{MATCH_STATUS[m.status]}</Pill>
                    </div>

                    <form action={scheduleMatchAction} className="flex flex-wrap items-end gap-2 border-b border-border pb-3">
                      <input type="hidden" name="match_id" value={m.id} />
                      <label className="flex flex-1 flex-col gap-1 text-xs">
                        Время матча
                        <input
                          type="datetime-local"
                          name="scheduled_at"
                          defaultValue={toDatetimeLocal(m.scheduled_at)}
                          className="h-9 rounded border border-input bg-background px-2 text-xs"
                        />
                      </label>
                      <label className="flex flex-col gap-1 text-xs">
                        Статус
                        <select name="status" defaultValue={m.status} className="h-9 rounded border border-input bg-background px-2 text-xs">
                          <option value="pending">Ожидание</option>
                          <option value="scheduled">Запланирован</option>
                          <option value="live">В эфире</option>
                        </select>
                      </label>
                      <button className="h-9 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-secondary">
                        Сохранить
                      </button>
                    </form>

                    <form action={confirmMatchAction} className="flex flex-col gap-3">
                      <input type="hidden" name="match_id" value={m.id} />
                      <div className="grid grid-cols-[1fr_72px] items-center gap-2">
                        <b className="truncate text-sm">
                          {m.team1?.name} <span className="text-xs text-muted-foreground">[{m.team1?.tag}]</span>
                        </b>
                        <input
                          aria-label="Счёт команды 1"
                          required
                          type="number"
                          min="0"
                          max="99"
                          name="score1"
                          className="h-10 rounded border border-input bg-background px-2 text-center font-display"
                          defaultValue={m.score1 ?? ''}
                        />
                        <b className="truncate text-sm">
                          {m.team2?.name} <span className="text-xs text-muted-foreground">[{m.team2?.tag}]</span>
                        </b>
                        <input
                          aria-label="Счёт команды 2"
                          required
                          type="number"
                          min="0"
                          max="99"
                          name="score2"
                          className="h-10 rounded border border-input bg-background px-2 text-center font-display"
                          defaultValue={m.score2 ?? ''}
                        />
                      </div>
                      <input
                        name="notes"
                        placeholder="Комментарий (напр. счёт по картам: 13:8 Sandstone)"
                        className="h-10 w-full rounded border border-input bg-background px-3 text-xs"
                      />
                      <button className="w-fit rounded-lg bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary/85">
                        Подтвердить результат
                      </button>
                    </form>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-muted-foreground">Нет матчей с обеими определёнными командами.</p>
            )}
          </Panel>

          {waitingMatches.length > 0 && (
            <Panel>
              <h2 className="text-lg">Ожидают участников ({waitingMatches.length})</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {waitingMatches.map((m) => (
                  <div key={m.id} className="rounded-lg border border-border p-3 text-xs">
                    <p className="text-muted-foreground">
                      {m.tournament?.title} · раунд {m.round}
                    </p>
                    <p className="mt-1 font-semibold">
                      {m.team1?.name ?? 'Ожидает команду'} vs {m.team2?.name ?? 'Ожидает команду'}
                    </p>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {finishedMatches.length > 0 && (
            <Panel>
              <h2 className="text-lg">Завершённые матчи</h2>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {finishedMatches.map((m) => (
                  <div key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-border p-3 text-xs">
                    <div className="min-w-0">
                      <p className="text-muted-foreground">{m.tournament?.title} · раунд {m.round}</p>
                      <p className="truncate font-semibold">
                        {m.team1?.name} vs {m.team2?.name}
                      </p>
                    </div>
                    <strong className="font-display text-base tabular-nums">
                      {m.score1}:{m.score2}
                    </strong>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}

      {activeTab === 'players' && (
        <Panel className="mt-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h2 className="text-xl">Управление игроками</h2>
            <form action="/admin" className="flex gap-2">
              <input type="hidden" name="tab" value="players" />
              <input
                name="q"
                defaultValue={playerSearch}
                placeholder="Поиск по логину, нику или ID"
                className="h-10 rounded-lg border border-input bg-background px-3 text-sm"
              />
              <button className="h-10 rounded-lg bg-primary px-4 text-xs font-bold text-primary-foreground">Найти</button>
            </form>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {(userRows ?? []).map((p) => (
              <div key={p.id} className="flex flex-col justify-between gap-3 rounded-xl border border-border p-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <UserAvatar src={p.avatar_url} name={p.username} size={36} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link href={`/players/${p.username}`} className="font-bold hover:text-primary">
                        {p.nickname || p.username}
                      </Link>
                      {p.is_admin && <Pill tone="primary">Админ</Pill>}
                      {p.is_banned && <Pill tone="danger">Заблокирован</Pill>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      @{p.username} · ID {p.player_id ?? '—'} · {p.wins}В / {p.losses}П
                    </p>
                  </div>
                </div>
                {p.id !== profile.id && (
                  <div className="flex flex-wrap gap-2">
                    <form action={setPlayerFlagsAction}>
                      <input type="hidden" name="user_id" value={p.id} />
                      <input type="hidden" name="is_admin" value={String(!p.is_admin)} />
                      <input type="hidden" name="banned" value={String(p.is_banned)} />
                      <button className="rounded-lg border border-border px-3 py-2 text-xs font-semibold hover:bg-secondary">
                        {p.is_admin ? 'Снять админа' : 'Назначить админом'}
                      </button>
                    </form>
                    <form action={setPlayerFlagsAction}>
                      <input type="hidden" name="user_id" value={p.id} />
                      <input type="hidden" name="is_admin" value={String(p.is_admin)} />
                      <input type="hidden" name="banned" value={String(!p.is_banned)} />
                      <button
                        className={cn(
                          'rounded-lg border px-3 py-2 text-xs font-bold',
                          p.is_banned
                            ? 'border-success/40 text-success hover:bg-success/10'
                            : 'border-destructive/40 text-destructive hover:bg-destructive/10',
                        )}
                      >
                        {p.is_banned ? 'Разблокировать' : 'Заблокировать'}
                      </button>
                    </form>
                  </div>
                )}
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'support' && (
        <Panel className="mt-6">
          <h2 className="text-xl">Обращения в поддержку ({supportMessages.length})</h2>
          {supportMessages.length ? (
            <div className="mt-4 flex flex-col gap-3">
              {supportMessages.map((msg) => (
                <div key={msg.id} className="rounded-xl border border-border bg-background/40 p-4">
                  <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <div className="flex flex-wrap items-center gap-2">
                      <Pill tone={msg.is_resolved ? 'success' : 'primary'}>
                        {msg.is_resolved ? 'Решено' : 'Новое'}
                      </Pill>
                      <Pill>{SUPPORT_TOPICS[msg.topic] ?? msg.topic}</Pill>
                      <b>{msg.name}</b>
                      <span className="text-xs text-muted-foreground">{msg.email}</span>
                    </div>
                    <span className="text-xs text-muted-foreground">{formatDate(msg.created_at)}</span>
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-foreground/90">{msg.message}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <form action={toggleSupportResolvedAction}>
                      <input type="hidden" name="message_id" value={msg.id} />
                      <input type="hidden" name="resolved" value={String(!msg.is_resolved)} />
                      <button className="rounded-lg border border-border px-3 py-1.5 text-xs font-semibold hover:bg-secondary">
                        {msg.is_resolved ? 'Открыть заново' : 'Отметить как решённое'}
                      </button>
                    </form>
                    <form action={deleteSupportMessageAction}>
                      <input type="hidden" name="message_id" value={msg.id} />
                      <button className="rounded-lg border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/10">
                        Удалить
                      </button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">Обращений в поддержку пока нет.</p>
          )}
        </Panel>
      )}
    </Container>
  )
}
