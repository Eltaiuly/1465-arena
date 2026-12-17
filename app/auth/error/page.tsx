import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { LinkButton } from '@/components/blocks'

export const metadata: Metadata = { title: 'Ошибка авторизации' }

export default function AuthErrorPage() {
  return (
    <AuthShell
      title="Ссылка недействительна"
      description="Срок действия ссылки истёк или она уже была использована. Попробуйте войти снова или запросите новое письмо."
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <LinkButton href="/auth/login" className="flex-1">Войти</LinkButton>
        <LinkButton href="/auth/forgot-password" variant="outline" className="flex-1">Восстановить пароль</LinkButton>
      </div>
    </AuthShell>
  )
}
