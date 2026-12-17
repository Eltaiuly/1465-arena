import type { Metadata } from 'next'
import { getSession } from '@/lib/session'
import { Container, LinkButton, PageHeader, Panel } from '@/components/blocks'
import { SupportForm } from '@/components/support-form'

export const metadata: Metadata = { title: 'Поддержка' }

export default async function SupportPage() {
  const { user, profile } = await getSession()

  return (
    <Container className="max-w-3xl">
      <PageHeader
        eyebrow="Помощь"
        title="Поддержка 1465 ARENA"
        description="Напишите администрации по вопросам аккаунта, команды, спорных матчей или найденных ошибок."
      >
        <LinkButton href="/faq" variant="outline">Частые вопросы</LinkButton>
      </PageHeader>
      <Panel className="mt-8">
        <SupportForm
          defaultName={profile?.nickname ?? profile?.username ?? ''}
          defaultEmail={user?.email ?? ''}
        />
      </Panel>
    </Container>
  )
}
