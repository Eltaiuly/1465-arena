'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { requireAdmin, requireUser } from '@/lib/session'

const uuid = /^[0-9a-f-]{36}$/i

function bannerUrl(value: string) {
  if (!value) return null
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL
  if (!base || !value.startsWith(`${base}/storage/v1/object/public/banners/`)) return undefined
  return value
}

function seedOrder(size: number): number[] {
  let order = [0, 1]
  while (order.length < size) {
    const nextSize = order.length * 2
    order = order.flatMap((s) => [s, nextSize - 1 - s])
  }
  return order
}

export async function registerTournamentAction(formData: FormData) {
  const tournamentId = String(formData.get('tournament_id') ?? '')
  const teamId = String(formData.get('team_id') ?? '')
  const accepted = formData.get('rules_accepted') === 'on'
  if (!uuid.test(tournamentId) || !uuid.test(teamId)) throw new Error('Некорректные данные')
  const { supabase } = await requireUser(`/tournaments/${tournamentId}`)
  const { error } = await supabase.rpc('register_team', {
    p_tournament_id: tournamentId,
    p_team_id: teamId,
    p_rules_accepted: accepted,
  })
  if (error) redirect(`/tournaments/${tournamentId}?error=${encodeURIComponent(error.message)}`)
  revalidatePath(`/tournaments/${tournamentId}`)
  revalidatePath('/dashboard')
  redirect(`/tournaments/${tournamentId}?success=${encodeURIComponent('Заявка отправлена')}`)
}

export async function withdrawRegistrationAction(formData: FormData) {
  const tournamentId = String(formData.get('tournament_id') ?? '')
  const teamId = String(formData.get('team_id') ?? '')
  if (!uuid.test(tournamentId) || !uuid.test(teamId)) redirect('/tournaments')
  const { supabase } = await requireUser(`/tournaments/${tournamentId}`)
  const { data, error } = await supabase
    .from('tournament_registrations')
    .delete()
    .eq('tournament_id', tournamentId)
    .eq('team_id', teamId)
    .select('id')
  if (error || !data?.length) {
    redirect(
      `/tournaments/${tournamentId}?error=${encodeURIComponent('Не удалось отозвать заявку. Возможно, дедлайн уже прошёл.')}`,
    )
  }
  revalidatePath(`/tournaments/${tournamentId}`)
  revalidatePath('/dashboard')
  redirect(`/tournaments/${tournamentId}?success=${encodeURIComponent('Заявка отозвана')}`)
}

export async function createTournamentAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const game_mode = String(formData.get('game_mode') ?? 'Defuse 5x5').trim()
  const format = String(formData.get('format') ?? 'single_elimination')
  const max_teams = Number(formData.get('max_teams'))
  const prize = String(formData.get('prize') ?? '').trim()
  const start_date = String(formData.get('start_date') ?? '')
  const registration_deadline = String(formData.get('registration_deadline') ?? '')
  const rules = String(formData.get('rules') ?? '').trim()
  const banner = bannerUrl(String(formData.get('banner_url') ?? '').trim())

  if (
    title.length < 3 ||
    title.length > 80 ||
    !['single_elimination', 'double_elimination', 'round_robin'].includes(format) ||
    !Number.isInteger(max_teams) ||
    max_teams < 2 ||
    max_teams > 64 ||
    !start_date ||
    !registration_deadline ||
    new Date(registration_deadline) > new Date(start_date) ||
    banner === undefined
  ) {
    redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Проверьте поля турнира и даты')}`)
  }

  const { data: userData } = await supabase.auth.getUser()
  const { error } = await supabase.from('tournaments').insert({
    title,
    description: description || null,
    rules: rules || null,
    banner_url: banner,
    game_mode,
    format,
    max_teams,
    prize: prize || null,
    start_date: new Date(start_date).toISOString(),
    registration_deadline: new Date(registration_deadline).toISOString(),
    status: 'registration',
    created_by: userData.user?.id,
  })
  if (error) redirect(`/admin?tab=tournaments&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/')
  revalidatePath('/tournaments')
  revalidatePath('/admin')
  redirect(`/admin?tab=tournaments&success=${encodeURIComponent('Турнир создан')}`)
}

export async function updateTournamentAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = String(formData.get('tournament_id') ?? '')
  const title = String(formData.get('title') ?? '').trim()
  const description = String(formData.get('description') ?? '').trim()
  const game_mode = String(formData.get('game_mode') ?? 'Defuse 5x5').trim()
  const format = String(formData.get('format') ?? 'single_elimination')
  const status = String(formData.get('status') ?? 'registration')
  const max_teams = Number(formData.get('max_teams'))
  const prize = String(formData.get('prize') ?? '').trim()
  const start_date = String(formData.get('start_date') ?? '')
  const registration_deadline = String(formData.get('registration_deadline') ?? '')
  const rules = String(formData.get('rules') ?? '').trim()
  const banner = bannerUrl(String(formData.get('banner_url') ?? '').trim())

  if (
    !uuid.test(id) ||
    title.length < 3 ||
    title.length > 80 ||
    !['single_elimination', 'double_elimination', 'round_robin'].includes(format) ||
    !['upcoming', 'registration', 'ongoing', 'finished', 'cancelled'].includes(status) ||
    !Number.isInteger(max_teams) ||
    max_teams < 2 ||
    max_teams > 64 ||
    !start_date ||
    !registration_deadline ||
    new Date(registration_deadline) > new Date(start_date) ||
    banner === undefined
  ) {
    redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Проверьте поля редактирования турнира')}`)
  }

  const { error } = await supabase
    .from('tournaments')
    .update({
      title,
      description: description || null,
      rules: rules || null,
      banner_url: banner,
      game_mode,
      format,
      status,
      max_teams,
      prize: prize || null,
      start_date: new Date(start_date).toISOString(),
      registration_deadline: new Date(registration_deadline).toISOString(),
    })
    .eq('id', id)

  if (error) redirect(`/admin?tab=tournaments&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/')
  revalidatePath('/tournaments')
  revalidatePath(`/tournaments/${id}`)
  revalidatePath('/admin')
  redirect(`/admin?tab=tournaments&success=${encodeURIComponent('Турнир обновлён')}`)
}

export async function deleteTournamentAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = String(formData.get('tournament_id') ?? '')
  if (!uuid.test(id)) redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Некорректный турнир')}`)
  const { error } = await supabase.from('tournaments').delete().eq('id', id)
  if (error) redirect(`/admin?tab=tournaments&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/')
  revalidatePath('/tournaments')
  revalidatePath('/admin')
  redirect(`/admin?tab=tournaments&success=${encodeURIComponent('Турнир удалён')}`)
}

export async function updateRegistrationAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = String(formData.get('registration_id') ?? '')
  const status = String(formData.get('status') ?? '')
  if (!uuid.test(id) || !['approved', 'rejected'].includes(status)) {
    redirect(`/admin?tab=registrations&error=${encodeURIComponent('Некорректная заявка')}`)
  }
  const { error } = await supabase.from('tournament_registrations').update({ status }).eq('id', id)
  if (error) redirect(`/admin?tab=registrations&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/admin')
  revalidatePath('/tournaments')
  redirect(`/admin?tab=registrations&success=${encodeURIComponent('Статус заявки обновлён')}`)
}

type MatchRow = {
  id: string
  tournament_id: string
  bracket: 'upper' | 'lower' | 'grand_final' | 'group'
  round: number
  position: number
  team1_id: string | null
  team2_id: string | null
  winner_id: string | null
  status: 'pending' | 'scheduled' | 'live' | 'finished'
  next_match_id: string | null
  next_slot: number | null
  loser_next_match_id: string | null
  loser_next_slot: number | null
}

function buildSingleElimination(tournamentId: string, teams: string[]): MatchRow[] {
  const size = 2 ** Math.ceil(Math.log2(teams.length))
  const rounds = Math.log2(size)
  const order = seedOrder(size)
  const grid: MatchRow[][] = []

  for (let r = 0; r < rounds; r++) {
    const countRound = size / 2 ** (r + 1)
    const rowList: MatchRow[] = []
    for (let pos = 0; pos < countRound; pos++) {
      rowList.push({
        id: crypto.randomUUID(),
        tournament_id: tournamentId,
        bracket: 'upper',
        round: r + 1,
        position: pos,
        team1_id: null,
        team2_id: null,
        winner_id: null,
        status: 'pending',
        next_match_id: null,
        next_slot: null,
        loser_next_match_id: null,
        loser_next_slot: null,
      })
    }
    grid.push(rowList)
  }

  for (let r = 0; r < rounds - 1; r++) {
    for (let pos = 0; pos < grid[r].length; pos++) {
      grid[r][pos].next_match_id = grid[r + 1][Math.floor(pos / 2)].id
      grid[r][pos].next_slot = pos % 2 === 0 ? 1 : 2
    }
  }

  for (let pos = 0; pos < grid[0].length; pos++) {
    const first = teams[order[pos * 2]] ?? null
    const second = teams[order[pos * 2 + 1]] ?? null
    const m = grid[0][pos]
    m.team1_id = first
    m.team2_id = second
    if (first && !second) {
      m.winner_id = first
      m.status = 'finished'
      if (rounds > 1) {
        const nextMatch = grid[1][Math.floor(pos / 2)]
        if (pos % 2 === 0) nextMatch.team1_id = first
        else nextMatch.team2_id = first
      }
    } else if (!first && second) {
      m.winner_id = second
      m.status = 'finished'
      if (rounds > 1) {
        const nextMatch = grid[1][Math.floor(pos / 2)]
        if (pos % 2 === 0) nextMatch.team1_id = second
        else nextMatch.team2_id = second
      }
    }
  }

  return grid.flat()
}

function buildDoubleElimination(tournamentId: string, teams: string[]): MatchRow[] {
  const size = teams.length
  const k = Math.log2(size)
  const order = seedOrder(size)

  if (k === 1) {
    return [
      {
        id: crypto.randomUUID(),
        tournament_id: tournamentId,
        bracket: 'grand_final',
        round: 1,
        position: 0,
        team1_id: teams[0] ?? null,
        team2_id: teams[1] ?? null,
        winner_id: null,
        status: 'pending',
        next_match_id: null,
        next_slot: null,
        loser_next_match_id: null,
        loser_next_slot: null,
      },
    ]
  }

  const mk = (bracket: MatchRow['bracket'], round: number, position: number): MatchRow => ({
    id: crypto.randomUUID(),
    tournament_id: tournamentId,
    bracket,
    round,
    position,
    team1_id: null,
    team2_id: null,
    winner_id: null,
    status: 'pending',
    next_match_id: null,
    next_slot: null,
    loser_next_match_id: null,
    loser_next_slot: null,
  })

  const ub: MatchRow[][] = []
  for (let r = 0; r < k; r++) {
    const cnt = size / 2 ** (r + 1)
    ub.push(Array.from({ length: cnt }, (_, pos) => mk('upper', r + 1, pos)))
  }

  const lbRounds = 2 * (k - 1)
  const lb: MatchRow[][] = []
  for (let lr = 0; lr < lbRounds; lr++) {
    const step = Math.floor(lr / 2)
    const cnt = size / 2 ** (step + 2)
    lb.push(Array.from({ length: cnt }, (_, pos) => mk('lower', lr + 1, pos)))
  }

  const gf = mk('grand_final', 1, 0)

  // Seed UB Round 1
  for (let pos = 0; pos < ub[0].length; pos++) {
    ub[0][pos].team1_id = teams[order[pos * 2]]
    ub[0][pos].team2_id = teams[order[pos * 2 + 1]]
  }

  // Wire UB
  for (let r = 0; r < k; r++) {
    for (let pos = 0; pos < ub[r].length; pos++) {
      if (r < k - 1) {
        ub[r][pos].next_match_id = ub[r + 1][Math.floor(pos / 2)].id
        ub[r][pos].next_slot = pos % 2 === 0 ? 1 : 2
        if (r === 0) {
          ub[r][pos].loser_next_match_id = lb[0][Math.floor(pos / 2)].id
          ub[r][pos].loser_next_slot = pos % 2 === 0 ? 1 : 2
        } else {
          const targetIdx = ub[r].length - 1 - pos
          ub[r][pos].loser_next_match_id = lb[2 * r - 1][targetIdx].id
          ub[r][pos].loser_next_slot = 2
        }
      } else {
        ub[r][pos].next_match_id = gf.id
        ub[r][pos].next_slot = 1
        ub[r][pos].loser_next_match_id = lb[lbRounds - 1][0].id
        ub[r][pos].loser_next_slot = 2
      }
    }
  }

  // Wire LB
  for (let lr = 0; lr < lbRounds; lr++) {
    for (let pos = 0; pos < lb[lr].length; pos++) {
      if (lr === lbRounds - 1) {
        lb[lr][pos].next_match_id = gf.id
        lb[lr][pos].next_slot = 2
      } else if (lr % 2 === 0) {
        lb[lr][pos].next_match_id = lb[lr + 1][pos].id
        lb[lr][pos].next_slot = 1
      } else {
        lb[lr][pos].next_match_id = lb[lr + 1][Math.floor(pos / 2)].id
        lb[lr][pos].next_slot = pos % 2 === 0 ? 1 : 2
      }
    }
  }

  return [...ub.flat(), ...lb.flat(), gf]
}

function buildRoundRobin(tournamentId: string, teams: string[]): MatchRow[] {
  const list: (string | null)[] = [...teams]
  if (list.length % 2 === 1) list.push(null)
  const n = list.length
  const totalRounds = n - 1
  const matches: MatchRow[] = []

  for (let r = 0; r < totalRounds; r++) {
    let pos = 0
    for (let i = 0; i < n / 2; i++) {
      const a = list[i]
      const b = list[n - 1 - i]
      if (a && b) {
        matches.push({
          id: crypto.randomUUID(),
          tournament_id: tournamentId,
          bracket: 'group',
          round: r + 1,
          position: pos++,
          team1_id: a,
          team2_id: b,
          winner_id: null,
          status: 'pending',
          next_match_id: null,
          next_slot: null,
          loser_next_match_id: null,
          loser_next_slot: null,
        })
      }
    }
    const fixed = list[0]
    const rest = list.slice(1)
    rest.unshift(rest.pop()!)
    list.splice(0, list.length, fixed, ...rest)
  }

  return matches
}

export async function createBracketAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const tournamentId = String(formData.get('tournament_id') ?? '')
  if (!uuid.test(tournamentId)) redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Некорректный турнир')}`)

  const { data: tournament } = await supabase.from('tournaments').select('format').eq('id', tournamentId).single()
  if (!tournament) redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Турнир не найден')}`)

  const { data: registrations } = await supabase
    .from('tournament_registrations')
    .select('team_id')
    .eq('tournament_id', tournamentId)
    .eq('status', 'approved')
    .order('created_at')
  const teams = (registrations ?? []).map((r) => r.team_id)
  if (teams.length < 2) {
    redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Нужно минимум две одобренные команды')}`)
  }

  const { count } = await supabase.from('matches').select('id', { count: 'exact', head: true }).eq('tournament_id', tournamentId)
  if ((count ?? 0) > 0) redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Сетка уже создана')}`)

  let rows: MatchRow[]
  if (tournament.format === 'single_elimination') {
    rows = buildSingleElimination(tournamentId, teams)
  } else if (tournament.format === 'double_elimination') {
    if ((teams.length & (teams.length - 1)) !== 0) {
      redirect(
        `/admin?tab=tournaments&error=${encodeURIComponent('Для Double Elimination нужно 2, 4, 8, 16 или 32 одобренные команды')}`,
      )
    }
    rows = buildDoubleElimination(tournamentId, teams)
  } else {
    if (teams.length > 16) {
      redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Для Round Robin поддерживается до 16 команд')}`)
    }
    rows = buildRoundRobin(tournamentId, teams)
  }

  const { error } = await supabase.from('matches').insert(rows)
  if (error) redirect(`/admin?tab=tournaments&error=${encodeURIComponent(error.message)}`)
  await supabase.from('tournaments').update({ status: 'ongoing' }).eq('id', tournamentId)
  revalidatePath(`/tournaments/${tournamentId}`)
  revalidatePath('/tournaments')
  revalidatePath('/admin')
  redirect(`/admin?tab=tournaments&success=${encodeURIComponent('Турнирная сетка создана')}`)
}

export const createSingleEliminationBracketAction = createBracketAction

export async function deleteBracketAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const tournamentId = String(formData.get('tournament_id') ?? '')
  if (!uuid.test(tournamentId)) redirect(`/admin?tab=tournaments&error=${encodeURIComponent('Некорректный турнир')}`)
  const { count: finishedCount } = await supabase
    .from('matches')
    .select('id', { count: 'exact', head: true })
    .eq('tournament_id', tournamentId)
    .eq('status', 'finished')
    .not('score1', 'is', null)
  if ((finishedCount ?? 0) > 0) {
    redirect(
      `/admin?tab=tournaments&error=${encodeURIComponent('Нельзя удалить сетку, в которой уже подтверждены результаты матчей')}`,
    )
  }
  const { error } = await supabase.from('matches').delete().eq('tournament_id', tournamentId)
  if (error) redirect(`/admin?tab=tournaments&error=${encodeURIComponent(error.message)}`)
  await supabase.from('tournaments').update({ status: 'registration', winner_team_id: null }).eq('id', tournamentId)
  revalidatePath(`/tournaments/${tournamentId}`)
  revalidatePath('/admin')
  redirect(`/admin?tab=tournaments&success=${encodeURIComponent('Сетка удалена')}`)
}

export async function scheduleMatchAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const matchId = String(formData.get('match_id') ?? '')
  const scheduledAt = String(formData.get('scheduled_at') ?? '').trim()
  const status = String(formData.get('status') ?? 'scheduled')
  if (!uuid.test(matchId) || !['pending', 'scheduled', 'live'].includes(status)) {
    redirect(`/admin?tab=matches&error=${encodeURIComponent('Некорректные данные расписания')}`)
  }

  const { data: match } = await supabase.from('matches').select('tournament_id').eq('id', matchId).maybeSingle()
  const payload: { status: string; scheduled_at?: string | null } = { status }
  if (scheduledAt) {
    payload.scheduled_at = new Date(scheduledAt).toISOString()
  }

  const { error } = await supabase.from('matches').update(payload).eq('id', matchId)
  if (error) redirect(`/admin?tab=matches&error=${encodeURIComponent(error.message)}`)
  if (match?.tournament_id) revalidatePath(`/tournaments/${match.tournament_id}`)
  revalidatePath('/admin')
  redirect(`/admin?tab=matches&success=${encodeURIComponent('Расписание матча обновлено')}`)
}

export async function confirmMatchAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const matchId = String(formData.get('match_id') ?? '')
  const score1 = Number(formData.get('score1'))
  const score2 = Number(formData.get('score2'))
  const notes = String(formData.get('notes') ?? '')
  if (!uuid.test(matchId) || !Number.isInteger(score1) || !Number.isInteger(score2)) {
    redirect(`/admin?tab=matches&error=${encodeURIComponent('Некорректный счёт')}`)
  }

  const { data: match } = await supabase.from('matches').select('tournament_id').eq('id', matchId).maybeSingle()
  const { error } = await supabase.rpc('confirm_match_result', {
    p_match_id: matchId,
    p_score1: score1,
    p_score2: score2,
    p_notes: notes,
  })
  if (error) redirect(`/admin?tab=matches&error=${encodeURIComponent(error.message)}`)
  if (match?.tournament_id) revalidatePath(`/tournaments/${match.tournament_id}`)
  revalidatePath('/')
  revalidatePath('/admin')
  revalidatePath('/tournaments')
  revalidatePath('/leaderboard')
  redirect(`/admin?tab=matches&success=${encodeURIComponent('Результат подтверждён')}`)
}

export async function setPlayerFlagsAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const userId = String(formData.get('user_id') ?? '')
  const banned = String(formData.get('banned') ?? '') === 'true'
  const isAdmin = String(formData.get('is_admin') ?? '') === 'true'
  if (!uuid.test(userId)) redirect(`/admin?tab=players&error=${encodeURIComponent('Некорректный игрок')}`)
  const { error } = await supabase.rpc('admin_set_user_flags', {
    p_user_id: userId,
    p_is_admin: isAdmin,
    p_is_banned: banned,
  })
  if (error) redirect(`/admin?tab=players&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/admin')
  revalidatePath('/players')
  revalidatePath('/leaderboard')
  redirect(`/admin?tab=players&success=${encodeURIComponent('Статус игрока обновлён')}`)
}

export async function toggleSupportResolvedAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = String(formData.get('message_id') ?? '')
  const resolved = String(formData.get('resolved') ?? '') === 'true'
  if (!uuid.test(id)) redirect(`/admin?tab=support&error=${encodeURIComponent('Некорректное обращение')}`)
  const { error } = await supabase.from('support_messages').update({ is_resolved: resolved }).eq('id', id)
  if (error) redirect(`/admin?tab=support&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/admin')
  redirect(`/admin?tab=support&success=${encodeURIComponent(resolved ? 'Обращение закрыто' : 'Обращение открыто заново')}`)
}

export async function deleteSupportMessageAction(formData: FormData) {
  const { supabase } = await requireAdmin()
  const id = String(formData.get('message_id') ?? '')
  if (!uuid.test(id)) redirect(`/admin?tab=support&error=${encodeURIComponent('Некорректное обращение')}`)
  const { error } = await supabase.from('support_messages').delete().eq('id', id)
  if (error) redirect(`/admin?tab=support&error=${encodeURIComponent(error.message)}`)
  revalidatePath('/admin')
  redirect(`/admin?tab=support&success=${encodeURIComponent('Обращение удалено')}`)
}
