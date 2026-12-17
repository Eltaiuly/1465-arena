import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthShell } from '@/components/auth/auth-shell'
import { UpdatePasswordForm } from '@/components/auth/password-forms'
import { getSession } from '@/lib/session'

export const metadata: Metadata = { title: 'Новый пароль' }

export default async function UpdatePasswordPage() {
  const { user } = await getSession()
  if (!user) redirect('/auth/forgot-password')
  return (
    <AuthShell title="Новый пароль" description="Придумайте новый надёжный пароль для вашего аккаунта.">
      <UpdatePasswordForm />
    </AuthShell>
  )
}
