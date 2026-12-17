import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { Container, Panel, PageHeader } from '@/components/blocks'
import { claimAdminAction } from './actions'
export const metadata={title:'Первичная настройка администратора'}
export default async function AdminSetup({searchParams}:{searchParams:Promise<{error?:string}>}) {
 const supabase=await createClient()
 const {data:{user}}=await supabase.auth.getUser()
 const {data:hasAdmin,error}=await supabase.rpc('has_admin')
 const q=await searchParams
 return <Container><PageHeader eyebrow="Первичная настройка" title="Администратор 1465 ARENA" description="Назначить первый аккаунт администратором можно только один раз — пока на платформе ещё нет администраторов."/><Panel className="mt-8 max-w-2xl">
 {q.error&&<p className="mb-4 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{q.error}</p>}
 {error?<p className="text-sm text-muted-foreground">Функции базы данных не найдены. Сначала выполните SQL-файлы проекта в Supabase.</p>
 :hasAdmin?<p className="text-sm">Администратор уже назначен. <Link className="text-primary underline" href="/admin/access">Открыть страницу доступа</Link>.</p>
 :!user?<><p className="text-sm text-muted-foreground">Сначала войдите в свой аккаунт, который хотите сделать администраторским.</p><Link className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-bold" href="/auth/login?next=/admin/setup">Войти</Link></>
 :<form action={claimAdminAction} className="flex flex-col gap-4"><p className="text-sm text-muted-foreground">Текущий аккаунт: <b>{user.email}</b>. После назначения он получит полный доступ к управлению турнирами и пользователями.</p><button className="w-fit rounded-lg bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Назначить меня администратором</button></form>}
 </Panel></Container>
}
