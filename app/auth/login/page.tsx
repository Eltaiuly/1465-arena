import { Suspense } from 'react'
import type { Metadata } from 'next'
import { AuthShell } from '@/components/auth/auth-shell'
import { LoginForm } from '@/components/auth/login-form'

export const metadata: Metadata = { title: 'Вход' }

export default function LoginPage() {
  return (
    <AuthShell title="Вход на арену" description="Войдите, чтобы управлять командой и участвовать в турнирах.">
      <Suspense>
        <LoginForm />
      </Suspense>
    </AuthShell>
  )
}
