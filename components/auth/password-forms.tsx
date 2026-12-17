'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { Field, inputClass } from '@/components/form'

function Submit({ loading, children, pending }: { loading: boolean; children: string; pending: string }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="flex h-11 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-bold text-primary-foreground transition-colors hover:bg-primary/85 disabled:opacity-60"
    >
      {loading && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
      {loading ? pending : children}
    </button>
  )
}

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setError('Введите корректный email')
    setLoading(true)
    const base = process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`
    const sep = base.includes('?') ? '&' : '?'
    const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${base}${sep}next=/auth/update-password`,
    })
    setLoading(false)
    if (error && error.status === 429) return setError('Слишком много запросов. Попробуйте через несколько минут.')
    setSent(true)
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-sm leading-relaxed text-success">
          Если аккаунт с таким email существует, мы отправили на него ссылку для сброса пароля.
        </p>
        <Link href="/auth/login" className="text-center text-sm font-semibold text-primary hover:underline">
          Вернуться ко входу
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Field label="Email" htmlFor="email">
        <input id="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
      </Field>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Submit loading={loading} pending="Отправка...">Отправить ссылку</Submit>
      <Link href="/auth/login" className="text-center text-sm text-muted-foreground hover:text-foreground">
        Вспомнили пароль? Войти
      </Link>
    </form>
  )
}

export function UpdatePasswordForm({ redirectTo = '/dashboard' }: { redirectTo?: string | null }) {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (password.length < 8 || !/\d/.test(password) || !/[A-Za-zА-Яа-я]/.test(password))
      return setError('Минимум 8 символов, буквы и цифры')
    if (password !== confirm) return setError('Пароли не совпадают')
    setLoading(true)
    const { error } = await createClient().auth.updateUser({ password })
    setLoading(false)
    if (error) {
      if (error.code === 'same_password') return setError('Новый пароль должен отличаться от текущего')
      if (error.code === 'weak_password') return setError('Пароль слишком простой')
      return setError('Не удалось обновить пароль. Войдите снова и повторите попытку.')
    }
    toast.success('Пароль обновлён')
    setPassword('')
    setConfirm('')
    if (redirectTo) {
      router.push(redirectTo)
      router.refresh()
    }
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      <Field label="Новый пароль" htmlFor="new-password">
        <input id="new-password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Повторите пароль" htmlFor="confirm-password">
        <input id="confirm-password" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={inputClass} />
      </Field>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <Submit loading={loading} pending="Сохранение...">Сохранить пароль</Submit>
    </form>
  )
}
