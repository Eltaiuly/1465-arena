'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { CalendarDays, Trophy } from 'lucide-react'
import { TeamLogo } from '@/components/user-avatar'
import { MATCH_STATUS, formatDate } from '@/lib/labels'
import { cn } from '@/lib/utils'
import type { BracketType, MatchStatus, TournamentFormat } from '@/lib/types'

export type BracketTeam = {
  id: string
  name: string
  tag: string
  logo_url: string | null
}

export type BracketMatch = {
  id: string
  bracket: BracketType
  round: number
  position: number
  team1_id: string | null
  team2_id: string | null
  score1: number | null
  score2: number | null
  winner_id: string | null
  status: MatchStatus
  scheduled_at: string | null
  team1: BracketTeam | null
  team2: BracketTeam | null
  result?: { notes: string | null }[] | { notes: string | null } | null
}

function roundTitle(round: number, totalRounds: number, bracket: BracketType) {
  if (bracket === 'grand_final') return 'Гранд-финал'
  if (bracket === 'group') return `Тур ${round}`
  if (bracket === 'lower') {
    if (round === totalRounds) return 'Финал нижней сетки'
    return `Нижняя сетка · Раунд ${round}`
  }
  const fromEnd = totalRounds - round
  if (fromEnd === 0) return 'Финал'
  if (fromEnd === 1) return 'Полуфинал'
  if (fromEnd === 2) return 'Четвертьфинал'
  if (fromEnd === 3) return '1/8 финала'
  return `Раунд ${round}`
}

function getNotes(result: BracketMatch['result']) {
  if (!result) return null
  if (Array.isArray(result)) return result[0]?.notes ?? null
  return result.notes ?? null
}

function MatchCard({ match }: { match: BracketMatch }) {
  const notes = getNotes(match.result)
  const isBye =
    match.status === 'finished' &&
    match.score1 === null &&
    match.score2 === null &&
    (!match.team1_id || !match.team2_id)

  const row = (
    team: BracketTeam | null,
    score: number | null,
    isWinner: boolean,
    isLoser: boolean,
  ) => (
    <div
      className={cn(
        'flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors',
        isWinner && 'bg-success/10 text-foreground',
        isLoser && 'opacity-55',
        !team && 'text-muted-foreground',
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        {team ? (
          <>
            <TeamLogo src={team.logo_url} tag={team.tag} size={24} className="rounded" />
            <Link href={`/teams/${team.id}`} className="truncate font-semibold hover:text-primary">
              {team.name}
            </Link>
            <span className="hidden text-[0.65rem] text-muted-foreground sm:inline">[{team.tag}]</span>
          </>
        ) : (
          <span className="text-xs italic">{isBye ? 'Автопроход (BYE)' : 'Ожидает команду'}</span>
        )}
      </div>
      <strong className={cn('shrink-0 font-display text-base tabular-nums', isWinner && 'text-success')}>
        {score !== null ? score : isBye ? '—' : '–'}
      </strong>
    </div>
  )

  return (
    <div
      className={cn(
        'flex flex-col gap-1.5 rounded-xl border bg-background/60 p-2.5',
        match.status === 'live' ? 'border-primary/60 shadow-[0_0_20px_-8px] shadow-primary' : 'border-border',
      )}
    >
      <div className="flex items-center justify-between gap-2 px-1 text-[0.7rem] text-muted-foreground">
        <span className={cn('inline-flex items-center gap-1.5 font-semibold', match.status === 'live' && 'text-primary')}>
          {match.status === 'live' && <span className="size-1.5 animate-pulse rounded-full bg-primary" />}
          {isBye ? 'Автопроход' : MATCH_STATUS[match.status]}
        </span>
        {match.scheduled_at && (
          <span className="flex items-center gap-1 tabular-nums">
            <CalendarDays className="size-3" aria-hidden="true" />
            {formatDate(match.scheduled_at)}
          </span>
        )}
      </div>
      {row(
        match.team1,
        match.score1,
        !!match.winner_id && match.winner_id === match.team1_id,
        !!match.winner_id && match.winner_id !== match.team1_id && !!match.team1_id,
      )}
      <div className="h-px bg-border/60" />
      {row(
        match.team2,
        match.score2,
        !!match.winner_id && match.winner_id === match.team2_id,
        !!match.winner_id && match.winner_id !== match.team2_id && !!match.team2_id,
      )}
      {notes && <p className="px-1 pt-0.5 text-[0.7rem] text-muted-foreground">Примечание: {notes}</p>}
    </div>
  )
}

function EliminationSection({
  title,
  bracket,
  matches,
}: {
  title?: string
  bracket: BracketType
  matches: BracketMatch[]
}) {
  const byRound = useMemo(() => {
    const map = new Map<number, BracketMatch[]>()
    for (const m of matches) {
      const list = map.get(m.round) ?? []
      list.push(m)
      map.set(m.round, list)
    }
    return [...map.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([round, list]) => ({
        round,
        matches: list.sort((a, b) => a.position - b.position),
      }))
  }, [matches])

  const [mobileRound, setMobileRound] = useState<number | 'all'>('all')
  const totalRounds = byRound.length ? byRound[byRound.length - 1].round : 0
  const visibleRounds = mobileRound === 'all' ? byRound : byRound.filter((r) => r.round === mobileRound)

  if (!byRound.length) return null

  return (
    <div className="flex flex-col gap-4">
      {title && <h3 className="text-base font-bold text-primary">{title}</h3>}

      {byRound.length > 1 && (
        <div className="flex flex-wrap gap-1.5 md:hidden">
          <button
            type="button"
            onClick={() => setMobileRound('all')}
            className={cn(
              'rounded-lg border px-2.5 py-1 text-xs font-semibold',
              mobileRound === 'all' ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground',
            )}
          >
            Все раунды
          </button>
          {byRound.map((r) => (
            <button
              key={r.round}
              type="button"
              onClick={() => setMobileRound(r.round)}
              className={cn(
                'rounded-lg border px-2.5 py-1 text-xs font-semibold',
                mobileRound === r.round ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground',
              )}
            >
              {roundTitle(r.round, totalRounds, bracket)}
            </button>
          ))}
        </div>
      )}

      <div className="flex gap-5 overflow-x-auto pb-2">
        {visibleRounds.map((r) => (
          <div key={r.round} className="flex min-w-[270px] flex-1 flex-col gap-3 sm:min-w-[290px]">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <span className="text-xs font-bold tracking-wider text-muted-foreground uppercase">
                {roundTitle(r.round, totalRounds, bracket)}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">{r.matches.length}</span>
            </div>
            <div className="flex flex-1 flex-col justify-around gap-3">
              {r.matches.map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function RoundRobinView({ matches }: { matches: BracketMatch[] }) {
  const standings = useMemo(() => {
    const stats = new Map<string, { team: BracketTeam; played: number; wins: number; losses: number; diff: number }>()
    const ensure = (t: BracketTeam | null) => {
      if (!t) return null
      let row = stats.get(t.id)
      if (!row) {
        row = { team: t, played: 0, wins: 0, losses: 0, diff: 0 }
        stats.set(t.id, row)
      }
      return row
    }

    for (const m of matches) {
      const s1 = ensure(m.team1)
      const s2 = ensure(m.team2)
      if (m.status === 'finished' && m.winner_id && s1 && s2) {
        s1.played += 1
        s2.played += 1
        const diff = (m.score1 ?? 0) - (m.score2 ?? 0)
        s1.diff += diff
        s2.diff -= diff
        if (m.winner_id === s1.team.id) {
          s1.wins += 1
          s2.losses += 1
        } else {
          s2.wins += 1
          s1.losses += 1
        }
      }
    }

    return [...stats.values()].sort((a, b) => b.wins - a.wins || b.diff - a.diff || a.losses - b.losses)
  }, [matches])

  const rounds = useMemo(() => {
    const map = new Map<number, BracketMatch[]>()
    for (const m of matches) {
      const list = map.get(m.round) ?? []
      list.push(m)
      map.set(m.round, list)
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0])
  }, [matches])

  return (
    <div className="flex flex-col gap-6">
      {standings.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[480px] text-left text-sm">
            <thead className="border-b border-border bg-secondary/50 text-xs text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">Команда</th>
                <th className="px-3 py-3 text-center">И</th>
                <th className="px-3 py-3 text-center">В</th>
                <th className="px-3 py-3 text-center">П</th>
                <th className="px-3 py-3 text-center">Разница</th>
                <th className="px-4 py-3 text-right">Очки</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {standings.map((row, idx) => (
                <tr key={row.team.id} className="hover:bg-secondary/30">
                  <td className="px-4 py-3 font-display text-primary">{idx + 1}</td>
                  <td className="px-4 py-3">
                    <Link href={`/teams/${row.team.id}`} className="flex items-center gap-2 font-semibold hover:text-primary">
                      <TeamLogo src={row.team.logo_url} tag={row.team.tag} size={24} className="rounded" />
                      <span>{row.team.name}</span>
                      <span className="text-xs text-muted-foreground">[{row.team.tag}]</span>
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-center tabular-nums">{row.played}</td>
                  <td className="px-3 py-3 text-center font-semibold text-success tabular-nums">{row.wins}</td>
                  <td className="px-3 py-3 text-center text-primary tabular-nums">{row.losses}</td>
                  <td className="px-3 py-3 text-center tabular-nums">{row.diff > 0 ? `+${row.diff}` : row.diff}</td>
                  <td className="px-4 py-3 text-right font-display tabular-nums">{row.wins * 3}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {rounds.map(([round, list]) => (
          <div key={round} className="flex flex-col gap-3 rounded-xl border border-border bg-card/30 p-4">
            <h3 className="text-sm font-bold tracking-wider text-muted-foreground uppercase">Тур {round}</h3>
            <div className="flex flex-col gap-3">
              {list.sort((a, b) => a.position - b.position).map((m) => (
                <MatchCard key={m.id} match={m} />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export function TournamentBracket({
  format,
  matches,
  winnerTeam,
}: {
  format: TournamentFormat
  matches: BracketMatch[]
  winnerTeam?: BracketTeam | null
}) {
  if (!matches.length) {
    return <p className="mt-3 text-sm text-muted-foreground">Сетка ещё не опубликована администрацией.</p>
  }

  const upper = matches.filter((m) => m.bracket === 'upper')
  const lower = matches.filter((m) => m.bracket === 'lower')
  const grandFinal = matches.filter((m) => m.bracket === 'grand_final')

  return (
    <div className="mt-5 flex flex-col gap-8">
      {winnerTeam && (
        <div className="flex items-center gap-3 rounded-xl border border-primary/40 bg-primary/10 px-4 py-3">
          <Trophy className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <TeamLogo src={winnerTeam.logo_url} tag={winnerTeam.tag} size={32} />
          <div className="min-w-0">
            <p className="text-xs font-bold tracking-wider text-primary uppercase">Чемпион турнира</p>
            <Link href={`/teams/${winnerTeam.id}`} className="truncate font-display text-lg hover:underline">
              {winnerTeam.name} [{winnerTeam.tag}]
            </Link>
          </div>
        </div>
      )}

      {format === 'round_robin' ? (
        <RoundRobinView matches={matches} />
      ) : (
        <>
          <EliminationSection
            title={format === 'double_elimination' ? 'Верхняя сетка' : undefined}
            bracket="upper"
            matches={upper}
          />
          {lower.length > 0 && <EliminationSection title="Нижняя сетка" bracket="lower" matches={lower} />}
          {grandFinal.length > 0 && <EliminationSection title="Гранд-финал" bracket="grand_final" matches={grandFinal} />}
        </>
      )}
    </div>
  )
}
