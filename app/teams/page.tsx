import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { Container, EmptyState, LinkButton, PageHeader } from '@/components/blocks'
import { SearchBar } from '@/components/search-bar'
import { TeamCard } from '@/components/cards'
import { memberCounts, escapeIlike, searchTerm } from '@/lib/queries'
import type { Team } from '@/lib/types'

export const metadata: Metadata = { title: 'Команды' }

export default async function TeamsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams
  const term = searchTerm(q)
  const pattern = escapeIlike(term)
  const supabase = await createClient()
  let query = supabase.from('teams').select('*').order('wins', { ascending: false }).order('created_at').limit(60)
  if (pattern) query = query.or(`name.ilike.%${pattern}%,tag.ilike.%${pattern}%`)
  const { data } = await query
  const teams = (data ?? []) as Team[]
  const counts = await memberCounts(supabase, teams.map((t) => t.id))

  return (
    <Container>
      <PageHeader eyebrow="Сообщество" title="Команды" description="Составы, готовые к бою. Найдите соперников или соберите свою команду.">
        <LinkButton href="/teams/new">Создать команду</LinkButton>
      </PageHeader>
      <div className="mt-8">
        <SearchBar action="/teams" placeholder="Название или тег команды" defaultValue={term} />
      </div>
      {teams.length ? (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {teams.map((t) => (
            <TeamCard key={t.id} team={t} members={counts[t.id] ?? 0} />
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState title="Команды не найдены" description={term ? 'Попробуйте другой запрос.' : 'Создайте первую команду на платформе.'} action={{ href: '/teams/new', label: 'Создать команду' }} />
        </div>
      )}
    </Container>
  )
}
