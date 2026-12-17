import Link from 'next/link'
import type { Metadata } from 'next'
import { requireUser } from '@/lib/session'
import { Container, PageHeader, Panel, EmptyState } from '@/components/blocks'

export const metadata: Metadata = { title: 'Уведомления' }

export default async function NotificationsPage() {
  const { supabase } = await requireUser('/notifications')
  const { data } = await supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(100)
  const ids = (data ?? []).filter((n) => !n.is_read).map((n) => n.id)
  if (ids.length) await supabase.from('notifications').update({ is_read: true }).in('id', ids)

  return (
    <Container>
      <PageHeader eyebrow="Личный кабинет" title="Уведомления" description="Новости о приглашениях, заявках и матчах." />
      <Panel className="mt-8">
        {data?.length ? (
          <div className="flex flex-col gap-3">
            {data.map((n) => {
              const content = (
                <>
                  <div className="flex items-center justify-between gap-2">
                    <b>{n.title}</b>
                    {!n.is_read && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Новое" />}
                  </div>
                  {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                  <p className="mt-2 text-xs text-muted-foreground">{new Date(n.created_at).toLocaleString('ru-RU')}</p>
                </>
              )
              return n.link ? (
                <Link key={n.id} href={n.link} className="block rounded-xl border border-border p-4 transition-colors hover:border-primary/50">
                  {content}
                </Link>
              ) : (
                <div key={n.id} className="rounded-xl border border-border p-4">
                  {content}
                </div>
              )
            })}
          </div>
        ) : (
          <EmptyState title="Пока нет уведомлений" />
        )}
      </Panel>
    </Container>
  )
}
