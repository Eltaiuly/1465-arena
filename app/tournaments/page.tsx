import type { Metadata } from 'next'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Container, EmptyState, PageHeader } from '@/components/blocks'
import { SearchBar } from '@/components/search-bar'
import { TournamentCard } from '@/components/cards'
import { TOURNAMENT_STATUS } from '@/lib/labels'
import { escapeIlike, registrationCounts, searchTerm } from '@/lib/queries'
import { cn } from '@/lib/utils'
import type { Tournament, TournamentStatus } from '@/lib/types'

export const metadata: Metadata = { title: 'Турниры' }

const STATUS_TABS: { value: string; label: string }[] = [
  { value: 'all', label: 'Все' },
  { value: 'registration', label: TOURNAMENT_STATUS.registration },
  { value: 'ongoing', label: TOURNAMENT_STATUS.ongoing },
  { value: 'upcoming', label: TOURNAMENT_STATUS.upcoming },
  { value: 'finished', label: TOURNAMENT_STATUS.finished },
]

export default async function TournamentsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string }>
}) {
  const { status, q } = await searchParams
  const activeStatus = STATUS_TABS.some((t) => t.value === status) ? (status as string) : 'all'
  const term = searchTerm(q)
  const pattern = escapeIlike(term)

  const supabase = await createClient()
  let query = supabase.from('tournaments').select('*').order('start_date', { ascending: activeStatus !== 'finished' }).limit(100)
  if (activeStatus !== 'all') query = query.eq('status', activeStatus as TournamentStatus)
  if (pattern) query = query.or(`title.ilike.%${pattern}%,game_mode.ilike.%${pattern}%`)

  const { data } = await query
  const tournaments = (data ?? []) as Tournament[]
  const counts = await registrationCounts(
    supabase,
    tournaments.map((t) => t.id),
  )

  return (
    <Container>
      <PageHeader
        eyebrow="Соревнования"
        title="Турниры"
        description="Выбирайте соревнование, собирайте состав и подавайте заявку от своей команды."
      />

      <div className="mt-8 flex flex-col gap-4">
        <SearchBar action="/tournaments" placeholder="Название турнира или режим (например, Defuse 5x5)" defaultValue={term}>
          {activeStatus !== 'all' && <input type="hidden" name="status" value={activeStatus} />}
        </SearchBar>

        <nav aria-label="Фильтр турниров по статусу" className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => {
            const params = new URLSearchParams()
            if (tab.value !== 'all') params.set('status', tab.value)
            if (term) params.set('q', term)
            const qs = params.toString()
            const href = qs ? `/tournaments?${qs}` : '/tournaments'
            const isCurrent = activeStatus === tab.value
            return (
              <Link
                key={tab.value}
                href={href}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
                  isCurrent
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-card/40 text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                )}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>
      </div>

      {tournaments.length ? (
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {tournaments.map((t) => (
            <TournamentCard key={t.id} tournament={t} registered={counts[t.id] ?? 0} />
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState
            title="Турниры не найдены"
            description={
              term || activeStatus !== 'all'
                ? 'Попробуйте сбросить фильтр или изменить поисковый запрос.'
                : 'Следите за обновлениями — новые соревнования появятся здесь.'
            }
            action={term || activeStatus !== 'all' ? { href: '/tournaments', label: 'Показать все' } : undefined}
          />
        </div>
      )}
    </Container>
  )
}
