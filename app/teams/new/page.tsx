import Link from 'next/link'
import type { Metadata } from 'next'
import { requireUser } from '@/lib/session'
import { Container, PageHeader, Panel } from '@/components/blocks'
import { TeamForm } from '@/components/teams/team-form'

export const metadata: Metadata = { title: 'Создание команды' }

export default async function NewTeamPage() {
  const { supabase, user, profile } = await requireUser('/teams/new')
  const { data: current } = await supabase
    .from('team_members')
    .select('team_id, team:teams(name)')
    .eq('user_id', user.id)
    .eq('status', 'active')
    .maybeSingle()
  const team = current as unknown as { team_id: string; team: { name: string } } | null

  return (
    <Container className="max-w-3xl">
      <PageHeader eyebrow="Новая команда" title="Создание команды" description="Вы станете капитаном и сможете приглашать до 4 основных и 2 запасных игроков." />
      <Panel className="mt-8">
        {profile.is_banned ? (
          <p role="alert" className="text-sm text-destructive">
            Ваш аккаунт заблокирован администратором. Создание новых команд недоступно.
          </p>
        ) : team ? (
          <p className="leading-relaxed">
            Вы уже состоите в команде{' '}
            <Link href={`/teams/${team.team_id}`} className="font-semibold text-primary hover:underline">
              «{team.team.name}»
            </Link>
            . Чтобы создать новую, сначала покиньте текущую команду.
          </p>
        ) : (
          <TeamForm userId={user.id} />
        )}
      </Panel>
    </Container>
  )
}
