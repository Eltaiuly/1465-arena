import { createClient } from '@/lib/supabase/server'
import { registrationCounts } from '@/lib/queries'
import { TournamentCard } from '@/components/cards'
import { EmptyState } from '@/components/blocks'
import { SectionHeading } from './section-heading'
import type { Tournament } from '@/lib/types'

export async function UpcomingTournaments() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('tournaments')
    .select('*')
    .in('status', ['registration', 'upcoming', 'ongoing'])
    .order('start_date', { ascending: true })
    .limit(3)
  const tournaments = (data ?? []) as Tournament[]
  const counts = await registrationCounts(supabase, tournaments.map((t) => t.id))

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
      <SectionHeading eyebrow="Расписание" title="Ближайшие турниры" href="/tournaments" linkLabel="Все турниры" />
      {tournaments.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => (
            <TournamentCard key={t.id} tournament={t} registered={counts[t.id] ?? 0} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Турниров пока нет"
          description="Администраторы скоро объявят новые соревнования. Пока соберите команду, чтобы быть готовыми."
          action={{ href: '/teams/new', label: 'Создать команду' }}
        />
      )}
    </section>
  )
}
