import Link from 'next/link'
import { Trophy } from 'lucide-react'
import { createClient } from '@/lib/supabase/server'
import { TeamLogo } from '@/components/user-avatar'
import { formatDate } from '@/lib/labels'
import { SectionHeading } from './section-heading'

type Row = {
  id: string
  title: string
  start_date: string
  prize: string | null
  winner: { id: string; name: string; tag: string; logo_url: string | null } | null
}

export async function LatestWinners() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('tournaments')
    .select('id, title, start_date, prize, winner:teams!tournaments_winner_team_id_fkey(id, name, tag, logo_url)')
    .eq('status', 'finished')
    .not('winner_team_id', 'is', null)
    .order('start_date', { ascending: false })
    .limit(4)
  const rows = (data ?? []) as unknown as Row[]

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
      <SectionHeading eyebrow="Зал славы" title="Последние чемпионы" href="/tournaments?status=finished" linkLabel="История" />
      {rows.length ? (
        <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border">
          {rows.map((r) => (
            <li key={r.id}>
              <Link href={`/tournaments/${r.id}`} className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-secondary/50 md:px-6">
                <Trophy className="size-5 shrink-0 text-primary" aria-hidden="true" />
                {r.winner && <TeamLogo src={r.winner.logo_url} tag={r.winner.tag} size={40} />}
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate font-display text-lg">{r.winner?.name}</span>
                  <span className="truncate text-sm text-muted-foreground">{r.title}</span>
                </div>
                <div className="hidden flex-col items-end text-right sm:flex">
                  {r.prize && <span className="text-sm font-semibold">{r.prize}</span>}
                  <span className="text-xs text-muted-foreground">{formatDate(r.start_date, false)}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
          Первый чемпион ещё не определён. Возможно, это будет ваша команда.
        </p>
      )}
    </section>
  )
}
