import Link from 'next/link'
import { Container, PageHeader, Panel } from '@/components/blocks'
export default function AdminAccess(){return <Container><PageHeader title="Нет доступа" description="Эта страница доступна только администраторам платформы."/><Panel className="mt-8"><Link href="/admin/setup" className="text-primary underline">Перейти к первичной настройке администратора</Link></Panel></Container>}
