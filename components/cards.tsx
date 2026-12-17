import Link from 'next/link'
import { CalendarDays, Clock, Trophy, Users } from 'lucide-react'
import type { Team, Tournament } from '@/lib/types'
import { FORMATS, formatDate } from '@/lib/labels'
import { StatusBadge } from '@/components/blocks'
import { TeamLogo } from '@/components/user-avatar'

export function TournamentCard({ tournament, registered }: { tournament: Tournament; registered: number }) {
  const fill = Math.min(100, Math.round((registered / tournament.max_teams) * 100))
  return (
    <Link
      href={`/tournaments/${tournament.id}`}
      className="group glass flex flex-col overflow-hidden rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-primary/50"
    >
      <div className="relative aspect-[16/8] overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={tournament.banner_url || '/images/tournament-default.png'}
          alt=""
          className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
        <div className="absolute top-3 left-3">
          <StatusBadge status={tournament.status} />
        </div>
        {tournament.prize && (
          <span className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-background/80 px-2.5 py-0.5 text-xs font-bold text-foreground backdrop-blur">
            <Trophy className="size-3 text-primary" aria-hidden="true" />
            {tournament.prize}
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-col gap-1.5">
          <h3 className="text-lg leading-snug text-balance transition-colors group-hover:text-primary">
            {tournament.title}
          </h3>
          <p className="text-xs font-semibold text-muted-foreground">
            {tournament.game_mode} · {FORMATS[tournament.format]}
          </p>
        </div>
        <dl className="grid grid-cols-2 gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <dt className="flex items-center gap-1 text-muted-foreground">
              <CalendarDays className="size-3.5" aria-hidden="true" /> Старт
            </dt>
            <dd className="font-semibold">{formatDate(tournament.start_date)}</dd>
          </div>
          <div className="flex flex-col gap-1">
            <dt className="flex items-center gap-1 text-muted-foreground">
              <Clock className="size-3.5" aria-hidden="true" /> Регистрация до
            </dt>
            <dd className="font-semibold">{formatDate(tournament.registration_deadline)}</dd>
          </div>
        </dl>
        <div className="mt-auto flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-muted-foreground">
              <Users className="size-3.5" aria-hidden="true" /> Команды
            </span>
            <span className="font-bold">
              {registered} / {tournament.max_teams}
            </span>
          </div>
          <div
            className="h-1.5 overflow-hidden rounded-full bg-secondary"
            role="progressbar"
            aria-valuenow={registered}
            aria-valuemin={0}
            aria-valuemax={tournament.max_teams}
            aria-label="Заполненность турнира"
          >
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${fill}%` }} />
          </div>
        </div>
      </div>
    </Link>
  )
}

export function TeamCard({ team, members }: { team: Team; members?: number }) {
  const total = team.wins + team.losses
  const winrate = total ? Math.round((team.wins / total) * 100) : 0
  return (
    <Link
      href={`/teams/${team.id}`}
      className="group glass flex items-center gap-4 rounded-2xl p-4 transition-all hover:-translate-y-0.5 hover:border-primary/50"
    >
      <TeamLogo src={team.logo_url} tag={team.tag} size={56} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="truncate font-display text-base transition-colors group-hover:text-primary">{team.name}</p>
        <p className="text-xs text-muted-foreground">
          [{team.tag}]{members !== undefined && ` · игроков: ${members}`}
        </p>
      </div>
      <div className="flex flex-col items-end gap-0.5 text-right">
        <span className="font-display text-lg">{winrate}%</span>
        <span className="text-[0.65rem] text-muted-foreground">
          {team.wins}В / {team.losses}П
        </span>
      </div>
    </Link>
  )
}
