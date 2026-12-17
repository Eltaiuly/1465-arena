import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { LinkButton } from '@/components/blocks'

export const metadata: Metadata = { title: 'Подтвердите email' }

export default function SignUpSuccessPage() {
  return (
    <AuthShell
      title="Проверьте почту"
      description="Мы отправили письмо со ссылкой для подтверждения. Перейдите по ней, чтобы активировать аккаунт."
    >
      <div className="flex flex-col gap-4">
        <p className="text-sm leading-relaxed text-muted-foreground">
          Не видите письмо? Проверьте папку «Спам». После подтверждения вы автоматически войдёте в личный кабинет.
        </p>
        <LinkButton href="/auth/login">Перейти ко входу</LinkButton>
      </div>
    </AuthShell>
  )
}
