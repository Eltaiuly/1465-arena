import 'server-only'
import type { SupabaseClient } from '@supabase/supabase-js'

export async function registrationCounts(supabase: SupabaseClient, tournamentIds: string[]) {
  const counts: Record<string, number> = {}
  if (!tournamentIds.length) return counts
  const { data } = await supabase
    .from('tournament_registrations')
    .select('tournament_id')
    .in('tournament_id', tournamentIds)
    .in('status', ['pending', 'approved'])
  for (const row of data ?? []) counts[row.tournament_id] = (counts[row.tournament_id] ?? 0) + 1
  return counts
}

export async function memberCounts(supabase: SupabaseClient, teamIds: string[]) {
  const counts: Record<string, number> = {}
  if (!teamIds.length) return counts
  const { data } = await supabase
    .from('team_members')
    .select('team_id')
    .in('team_id', teamIds)
    .eq('status', 'active')
  for (const row of data ?? []) counts[row.team_id] = (counts[row.team_id] ?? 0) + 1
  return counts
}

export async function platformStats(supabase: SupabaseClient) {
  const [players, teams, tournaments, matches] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('teams').select('id', { count: 'exact', head: true }),
    supabase.from('tournaments').select('id', { count: 'exact', head: true }),
    supabase.from('matches').select('id', { count: 'exact', head: true }).eq('status', 'finished').not('team2_id', 'is', null),
  ])
  return {
    players: players.count ?? 0,
    teams: teams.count ?? 0,
    tournaments: tournaments.count ?? 0,
    matches: matches.count ?? 0,
  }
}

/** Sanitize user search input for display and PostgREST ilike / or() filters. */
export function searchTerm(q: string | undefined) {
  return (q ?? '').trim().slice(0, 40).replace(/[%\\,().*"']/g, '')
}

export function escapeIlike(value: string) {
  return value.replace(/[%_\\]/g, '\\$&')
}
