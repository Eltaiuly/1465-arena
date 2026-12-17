import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { ForgotPasswordForm } from '@/components/auth/password-forms'

export const metadata: Metadata = { title: 'Восстановление пароля' }

export default function ForgotPasswordPage() {
  return (
    <AuthShell title="Восстановление пароля" description="Укажите email, и мы пришлём ссылку для создания нового пароля.">
      <ForgotPasswordForm />
    </AuthShell>
  )
}
