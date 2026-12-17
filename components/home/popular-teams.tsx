import { createClient } from '@/lib/supabase/server'
import { memberCounts } from '@/lib/queries'
import { TeamCard } from '@/components/cards'
import { EmptyState } from '@/components/blocks'
import { SectionHeading } from './section-heading'
import type { Team } from '@/lib/types'

export async function PopularTeams() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('teams')
    .select('*')
    .order('tournaments_won', { ascending: false })
    .order('wins', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(4)
  const teams = (data ?? []) as Team[]
  const counts = await memberCounts(supabase, teams.map((t) => t.id))

  return (
    <section className="border-y border-border bg-card/30">
      <div className="mx-auto max-w-7xl px-4 py-16 md:px-6">
        <SectionHeading eyebrow="Сильнейшие" title="Популярные команды" href="/leaderboard" linkLabel="Рейтинг" />
        {teams.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {teams.map((t) => (
              <TeamCard key={t.id} team={t} members={counts[t.id] ?? 0} />
            ))}
          </div>
        ) : (
          <EmptyState title="Команд пока нет" description="Станьте первой командой на арене." action={{ href: '/teams/new', label: 'Создать команду' }} />
        )}
      </div>
    </section>
  )
}
